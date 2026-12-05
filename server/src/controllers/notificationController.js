import mongoose from "mongoose";
import Contract from "../models/Contract.js";
import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  computeReadExpiry,
  formatNotificationForClient,
  notify,
} from "../services/notificationService.js";
import { NOTIFICATION_CONFIG } from "../services/notificationTemplates.js";

const VALID_CATEGORIES = ["invoice", "repair", "contract", "system"];

// Với Người thuê: hết hợp đồng -> ẩn toàn bộ thông báo cũ, chỉ hiện thông báo của kỳ hợp đồng active hiện tại
const buildScopedNotificationFilter = async (user) => {
  const base = { recipientId: user._id };
  if (user.role !== "tenant") return base;

  const activeContracts = await Contract.find({
    tenantId: user._id,
    status: "active",
  })
    .select("_id createdAt")
    .lean();

  if (activeContracts.length === 0) return null;

  const activeIds = activeContracts.map((c) => c._id);
  const earliestActiveAt = activeContracts.reduce(
    (min, c) => (c.createdAt && c.createdAt < min ? c.createdAt : min),
    activeContracts[0].createdAt || new Date(0)
  );

  return {
    recipientId: user._id,
    $or: [
      { contractId: { $in: activeIds } },
      { contractId: null, createdAt: { $gte: earliestActiveAt } },
    ],
  };
};

// GET /api/notifications?category=&unread=&page=&limit=
export const getNotifications = asyncHandler(async (req, res, next) => {
  const scopedBase = await buildScopedNotificationFilter(req.user);
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 15, 1), 50);

  if (!scopedBase) {
    return res.json({
      data: [],
      page,
      limit,
      total: 0,
      totalPages: 1,
      hasMore: false,
      unreadCount: 0,
    });
  }

  const filter = { ...scopedBase };

  if (req.query.category) {
    if (!VALID_CATEGORIES.includes(req.query.category)) {
      return next(new AppError("category không hợp lệ", 400));
    }
    filter.category = req.query.category;
  }

  if (req.query.unread === "true" || req.query.unreadOnly === "true") {
    filter.isRead = false;
  }

  const skip = (page - 1) * limit;

  const [docs, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...scopedBase, isRead: false }),
  ]);

  const totalPages = Math.max(Math.ceil(total / limit), 1);

  res.json({
    data: docs.map(formatNotificationForClient),
    page,
    limit,
    total,
    totalPages,
    hasMore: page < totalPages,
    unreadCount,
  });
});

// GET /api/notifications/unread-count
export const getUnreadCount = asyncHandler(async (req, res) => {
  const scopedBase = await buildScopedNotificationFilter(req.user);
  if (!scopedBase) {
    return res.json({ unreadCount: 0 });
  }
  const unreadCount = await Notification.countDocuments({
    ...scopedBase,
    isRead: false,
  });
  res.json({ unreadCount });
});

// PATCH /api/notifications/:id/read
export const markNotificationRead = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("ID thông báo không hợp lệ", 400));
  }

  const now = new Date();
  const doc = await Notification.findOneAndUpdate(
    { _id: id, recipientId: req.user._id },
    {
      $set: {
        isRead: true,
        readAt: now,
        expiresAt: computeReadExpiry(now),
      },
    },
    { returnDocument: "after" }
  );

  if (!doc) {
    return next(new AppError("Không tìm thấy thông báo", 404));
  }

  res.json({ data: formatNotificationForClient(doc) });
});

// PATCH /api/notifications/read-all
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const now = new Date();
  const result = await Notification.updateMany(
    { recipientId: req.user._id, isRead: false },
    {
      $set: {
        isRead: true,
        readAt: now,
        expiresAt: computeReadExpiry(now),
      },
    }
  );
  res.json({
    message: "Đã đánh dấu tất cả thông báo là đã đọc",
    modifiedCount: result.modifiedCount || 0,
  });
});

// DELETE /api/notifications/:id
export const deleteNotification = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("ID thông báo không hợp lệ", 400));
  }

  const deleted = await Notification.findOneAndDelete({
    _id: id,
    recipientId: req.user._id,
  });
  if (!deleted) {
    return next(new AppError("Không tìm thấy thông báo", 404));
  }

  res.json({ message: "Đã xóa thông báo", id: deleted._id });
});

// DEV-ONLY: POST /api/notifications/dev/simulate (tắt hoàn toàn ở production)
const DEV_SAMPLES = {
  invoice_issued: { month: "2026-12", total: 2850000, dueDate: "2026-12-12", roomName: "HD102" },
  invoice_due_soon: { month: "2026-12", total: 2850000, dueDate: "2026-12-08", daysLeft: 3 },
  invoice_overdue: { month: "2026-11", total: 2800000, dueDate: "2026-11-30", overdueDays: 5 },
  invoice_paid: { month: "2026-11", total: 2800000, roomName: "HD102" },
  invoice_updated: { month: "2026-12", total: 2790000, changeSummary: "Điều chỉnh lại chỉ số nước" },
  repair_received: { title: "Rò nước bồn rửa", roomName: "HD102" },
  repair_in_progress: { title: "Hỏng đèn nhà tắm", roomName: "HD102" },
  repair_completed: { title: "Điều hòa không mát", roomName: "HD102" },
  repair_rejected: { title: "Thay rèm cửa mới", reason: "Không thuộc phạm vi sửa chữa thiết bị cố định" },
  repair_comment: { title: "Wifi yếu", comment: "Thợ kỹ thuật sẽ qua kiểm tra router", scheduledDate: "2026-12-07" },
  nonrenewal_acknowledged: { roomName: "HD102", endDate: "2027-11-30", autoAcknowledged: false },
  contract_expiring: { roomName: "HD102", endDate: "2027-01-04", daysLeft: 30, noticeWindow: "từ 05/11/2026 đến 05/12/2026" },
  contract_renewed: { roomName: "HD102", renewalPeriodMonths: 3, newEndDate: "2028-02-29" },
  contract_expired: { roomName: "HD102", unpaidInvoicesCount: 1, unpaidInvoicesTotal: 2800000 },
  contract_terms_changed: { roomName: "HD102", oldRent: 2500000, newRent: 2700000, effectiveFrom: "2027-01" },
  announcement: { title: "Lịch bảo trì điện định kỳ", content: "Tòa nhà sẽ kiểm tra tủ điện vào 9h-10h Chủ nhật tuần này." },
};

export const simulateNotificationDev = asyncHandler(async (req, res, next) => {
  if (process.env.NODE_ENV === "production") {
    return next(new AppError("Endpoint không khả dụng ở môi trường production", 404));
  }

  const { type = "all", data = {}, dedupeKey } = req.body || {};

  if (type === "all") {
    const created = [];
    for (const [sampleType, sampleData] of Object.entries(DEV_SAMPLES)) {
      const doc = await notify({
        recipientId: req.user._id,
        type: sampleType,
        data: sampleData,
      });
      if (doc) created.push(formatNotificationForClient(doc));
    }
    return res.status(201).json({ count: created.length, data: created });
  }

  if (!NOTIFICATION_CONFIG[type]) {
    return next(
      new AppError(
        `Loại thông báo không hợp lệ. Hỗ trợ: ${Object.keys(DEV_SAMPLES).join(", ")} hoặc "all"`,
        400
      )
    );
  }

  const doc = await notify({
    recipientId: req.user._id,
    type,
    data: { ...(DEV_SAMPLES[type] || {}), ...(data || {}) },
    dedupeKey,
  });

  res.status(201).json({
    skippedDuplicate: !doc,
    data: doc ? formatNotificationForClient(doc) : null,
  });
});
