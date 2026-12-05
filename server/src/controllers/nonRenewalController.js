import mongoose from "mongoose";
import Building from "../models/Building.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import NonRenewalRequest from "../models/NonRenewalRequest.js";
import Notification from "../models/Notification.js";
import Room from "../models/Room.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const parsePositiveInt = (raw, fallback) => {
  const num = Number.parseInt(raw, 10);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
};

export const getNonRenewalPolicy = () => ({
  minNoticeDays: parsePositiveInt(process.env.NON_RENEWAL_MIN_NOTICE_DAYS, 30),
  autoApproveDays: parsePositiveInt(process.env.NON_RENEWAL_AUTO_APPROVE_DAYS, 7),
});

export const getUtcStartOfDay = (date = new Date()) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

export const getRemainingDaysUntil = (endDate, now = new Date()) => {
  const endUtc = getUtcStartOfDay(new Date(endDate));
  const todayUtc = getUtcStartOfDay(now);
  return Math.floor((endUtc.getTime() - todayUtc.getTime()) / MS_PER_DAY);
};

export const formatVnd = (amount) =>
  `${new Intl.NumberFormat("vi-VN").format(Number(amount || 0))} đ`;

export const getUnpaidInvoicesSummary = async (contractId, session = null) => {
  const agg = Invoice.aggregate([
    {
      $match: {
        contractId: new mongoose.Types.ObjectId(contractId),
        status: "issued",
      },
    },
    {
      $group: {
        _id: "$contractId",
        count: { $sum: 1 },
        total: { $sum: "$total" },
      },
    },
  ]);
  if (session) agg.session(session);
  const rows = await agg;
  return {
    count: rows[0]?.count || 0,
    total: rows[0]?.total || 0,
  };
};

// POST /api/non-renewal-requests (Tenant)
export const createNonRenewalRequest = asyncHandler(async (req, res, next) => {
  const { contractId, reason = "" } = req.body || {};
  if (!contractId || !mongoose.Types.ObjectId.isValid(contractId)) {
    return next(new AppError("contractId không hợp lệ", 400));
  }

  const trimmedReason = typeof reason === "string" ? reason.trim() : "";
  if (trimmedReason.length > 500) {
    return next(new AppError("Lý do không được vượt quá 500 ký tự", 400));
  }

  const contract = await Contract.findById(contractId);
  if (!contract) {
    return next(new AppError("Không tìm thấy hợp đồng", 404));
  }
  if (String(contract.tenantId) !== String(req.user._id)) {
    return next(new AppError("Bạn không có quyền gửi yêu cầu cho hợp đồng này", 403));
  }
  if (contract.status !== "active") {
    return next(new AppError("Chỉ hợp đồng đang hiệu lực mới được gửi yêu cầu không gia hạn", 400));
  }
  if (!contract.endDate) {
    return next(new AppError("Hợp đồng không có ngày hết hạn cụ thể", 400));
  }

  const { minNoticeDays } = getNonRenewalPolicy();
  const remainingDays = getRemainingDaysUntil(contract.endDate);
  if (remainingDays < minNoticeDays) {
    return next(
      new AppError(
        `Phải gửi yêu cầu trước ngày hết hạn ít nhất ${minNoticeDays} ngày (hiện chỉ còn ${Math.max(remainingDays, 0)} ngày).`,
        400
      )
    );
  }

  const existingActiveRequest = await NonRenewalRequest.findOne({
    contractId: contract._id,
    status: { $in: ["pending", "approved"] },
  });
  if (existingActiveRequest?.status === "pending") {
    return next(new AppError("Hợp đồng này đã có yêu cầu không gia hạn đang chờ duyệt", 409));
  }
  if (existingActiveRequest?.status === "approved") {
    return next(new AppError("Yêu cầu không gia hạn cho hợp đồng này đã được duyệt trước đó", 409));
  }

  const room = await Room.findById(contract.roomId).select("name buildingId");
  if (!room) {
    return next(new AppError("Không tìm thấy phòng của hợp đồng", 404));
  }
  const building = await Building.findById(room.buildingId).select("ownerId name");
  if (!building?.ownerId) {
    return next(new AppError("Không tìm thấy chủ trọ quản lý phòng này", 404));
  }

  const unpaidSummary = await getUnpaidInvoicesSummary(contract._id);
  const now = new Date();

  let requestDoc;
  try {
    requestDoc = await NonRenewalRequest.create({
      contractId: contract._id,
      roomId: room._id,
      tenantId: req.user._id,
      ownerId: building.ownerId,
      reason: trimmedReason,
      status: "pending",
      requestedAt: now,
      unpaidInvoicesCountAtRequest: unpaidSummary.count,
      unpaidInvoicesTotalAtRequest: unpaidSummary.total,
      auditLogs: [
        {
          action: "created",
          fromStatus: null,
          toStatus: "pending",
          actorId: req.user._id,
          actorRole: "tenant",
          note: trimmedReason,
          at: now,
        },
      ],
    });
  } catch (err) {
    if (err?.code === 11000) {
      return next(new AppError("Hợp đồng này đã có yêu cầu không gia hạn đang chờ duyệt", 409));
    }
    throw err;
  }

  const tenantName = req.user.name || req.user.email || "Người thuê";
  const debtNote =
    unpaidSummary.count > 0
      ? ` Lưu ý: người thuê còn ${unpaidSummary.count} hóa đơn chưa thanh toán (tổng ${formatVnd(unpaidSummary.total)}).`
      : "";

  await Notification.create({
    recipientId: building.ownerId,
    type: "non_renewal_requested",
    contractId: contract._id,
    requestId: requestDoc._id,
    message: `${tenantName} đã gửi yêu cầu không gia hạn hợp đồng phòng ${room.name}.${debtNote}`,
    metadata: {
      unpaidInvoicesCount: unpaidSummary.count,
      unpaidInvoicesTotal: unpaidSummary.total,
      roomName: room.name,
      tenantName,
    },
  });

  res.status(201).json({
    data: requestDoc,
    unpaidInvoices: unpaidSummary,
    warning:
      unpaidSummary.count > 0
        ? `Cảnh báo: Bạn còn ${unpaidSummary.count} hóa đơn chưa thanh toán (tổng ${formatVnd(unpaidSummary.total)}). Yêu cầu vẫn được gửi nhưng vui lòng thanh toán trước khi trả phòng.`
        : null,
  });
});

// PATCH /api/non-renewal-requests/:id/withdraw (Tenant)
export const withdrawNonRenewalRequest = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("ID yêu cầu không hợp lệ", 400));
  }

  const requestDoc = await NonRenewalRequest.findById(id);
  if (!requestDoc) {
    return next(new AppError("Không tìm thấy yêu cầu không gia hạn", 404));
  }
  if (String(requestDoc.tenantId) !== String(req.user._id)) {
    return next(new AppError("Bạn không có quyền rút yêu cầu này", 403));
  }
  if (requestDoc.status !== "pending") {
    return next(new AppError("Chỉ có thể rút lại yêu cầu khi đang ở trạng thái chờ duyệt", 400));
  }

  const now = new Date();
  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 500) : "";

  requestDoc.status = "withdrawn";
  requestDoc.withdrawnAt = now;
  requestDoc.auditLogs.push({
    action: "withdrawn",
    fromStatus: "pending",
    toStatus: "withdrawn",
    actorId: req.user._id,
    actorRole: "tenant",
    note,
    at: now,
  });
  await requestDoc.save();

  const room = await Room.findById(requestDoc.roomId).select("name");
  const tenantName = req.user.name || req.user.email || "Người thuê";

  await Notification.create({
    recipientId: requestDoc.ownerId,
    type: "non_renewal_withdrawn",
    contractId: requestDoc.contractId,
    requestId: requestDoc._id,
    message: `${tenantName} đã rút lại yêu cầu không gia hạn hợp đồng phòng ${room?.name || ""}.`.trim(),
    metadata: {
      unpaidInvoicesCount: 0,
      unpaidInvoicesTotal: 0,
      roomName: room?.name || "",
      tenantName,
    },
  });

  res.json({ data: requestDoc });
});

// GET /api/non-renewal-requests/mine (Tenant)
export const getMyNonRenewalRequests = asyncHandler(async (req, res, next) => {
  const filter = { tenantId: req.user._id };
  if (req.query.contractId) {
    if (!mongoose.Types.ObjectId.isValid(req.query.contractId)) {
      return next(new AppError("contractId không hợp lệ", 400));
    }
    filter.contractId = req.query.contractId;
  }

  const requests = await NonRenewalRequest.find(filter)
    .populate("contractId", "startDate endDate status hasUnpaidDebt unpaidDebtCount unpaidDebtTotal")
    .populate("roomId", "name")
    .sort({ createdAt: -1 });

  res.json({
    data: requests,
    policy: getNonRenewalPolicy(),
  });
});

// PATCH /api/non-renewal-requests/:id/review (Owner - minimal API, no UI)
export const reviewNonRenewalRequest = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("ID yêu cầu không hợp lệ", 400));
  }

  const decision = req.body?.decision || req.body?.status;
  if (!["approved", "rejected"].includes(decision)) {
    return next(new AppError("decision phải là 'approved' hoặc 'rejected'", 400));
  }

  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 500) : "";

  const requestDoc = await NonRenewalRequest.findById(id);
  if (!requestDoc) {
    return next(new AppError("Không tìm thấy yêu cầu không gia hạn", 404));
  }
  if (String(requestDoc.ownerId) !== String(req.user._id)) {
    return next(new AppError("Bạn không có quyền duyệt yêu cầu này", 403));
  }
  if (requestDoc.status !== "pending") {
    return next(new AppError("Yêu cầu này đã được xử lý trước đó", 400));
  }

  const contract = await Contract.findById(requestDoc.contractId).select("status");
  if (!contract || contract.status !== "active") {
    return next(new AppError("Hợp đồng không còn ở trạng thái hiệu lực", 400));
  }

  const now = new Date();
  requestDoc.status = decision;
  requestDoc.decidedAt = now;
  requestDoc.decidedBy = req.user._id;
  requestDoc.decisionNote = note;
  requestDoc.autoApproved = false;
  requestDoc.auditLogs.push({
    action: decision,
    fromStatus: "pending",
    toStatus: decision,
    actorId: req.user._id,
    actorRole: "owner",
    note,
    at: now,
  });
  await requestDoc.save();

  // Không đổi trạng thái phòng hay hợp đồng khi duyệt; hợp đồng chạy tới ngày hết hạn.
  res.json({ data: requestDoc });
});

// GET /api/notifications (Owner - minimal API, no UI)
export const getOwnerNotifications = asyncHandler(async (req, res) => {
  const filter = { recipientId: req.user._id };
  if (req.query.unreadOnly === "true") {
    filter.isRead = false;
  }

  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 100);
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate("contractId", "startDate endDate status hasUnpaidDebt unpaidDebtCount unpaidDebtTotal")
      .sort({ createdAt: -1 })
      .limit(limit),
    Notification.countDocuments({ recipientId: req.user._id, isRead: false }),
  ]);

  res.json({ data: notifications, unreadCount });
});

// PATCH /api/notifications/:id/read (Owner - helper API)
export const markNotificationRead = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("ID thông báo không hợp lệ", 400));
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipientId: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notification) {
    return next(new AppError("Không tìm thấy thông báo", 404));
  }

  res.json({ data: notification });
});
