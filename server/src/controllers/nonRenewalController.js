import mongoose from "mongoose";
import Building from "../models/Building.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import NonRenewalRequest from "../models/NonRenewalRequest.js";
import Room from "../models/Room.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { notify } from "../services/notificationService.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Ho_Chi_Minh (UTC+7, không có DST)

const parseIntEnv = (raw, fallback) => {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const num = Number.parseInt(raw, 10);
  return Number.isFinite(num) ? num : NaN;
};

export const getNonRenewalPolicy = () => ({
  noticeDaysMin: parseIntEnv(process.env.NOTICE_DAYS_MIN, 30),
  noticeDaysMax: parseIntEnv(process.env.NOTICE_DAYS_MAX, 60),
  autoAckDays: parseIntEnv(process.env.AUTO_ACK_DAYS, 7),
  renewalPeriodMonths: parseIntEnv(process.env.RENEWAL_PERIOD_MONTHS, 3),
});

// Kiểm tra ràng buộc cấu hình .env khi khởi động server
export const validateNonRenewalConfig = () => {
  const { noticeDaysMin, noticeDaysMax, autoAckDays, renewalPeriodMonths } = getNonRenewalPolicy();
  if (
    !Number.isInteger(noticeDaysMin) ||
    !Number.isInteger(noticeDaysMax) ||
    !Number.isInteger(autoAckDays) ||
    !Number.isInteger(renewalPeriodMonths)
  ) {
    throw new Error(
      "Cấu hình NOTICE_DAYS_MIN, NOTICE_DAYS_MAX, AUTO_ACK_DAYS, RENEWAL_PERIOD_MONTHS phải là số nguyên hợp lệ."
    );
  }
  if (autoAckDays < 0 || noticeDaysMin <= autoAckDays) {
    throw new Error(
      `Cấu hình không hợp lệ: NOTICE_DAYS_MIN (${noticeDaysMin}) phải lớn hơn AUTO_ACK_DAYS (${autoAckDays}) và AUTO_ACK_DAYS >= 0.`
    );
  }
  if (noticeDaysMax < noticeDaysMin) {
    throw new Error(
      `Cấu hình không hợp lệ: NOTICE_DAYS_MAX (${noticeDaysMax}) phải lớn hơn hoặc bằng NOTICE_DAYS_MIN (${noticeDaysMin}).`
    );
  }
  if (renewalPeriodMonths < 1) {
    throw new Error(
      `Cấu hình không hợp lệ: RENEWAL_PERIOD_MONTHS (${renewalPeriodMonths}) phải >= 1.`
    );
  }
};

// Quy đổi ngày lịch theo múi giờ Asia/Ho_Chi_Minh thành chỉ số ngày nguyên
export const getVnDayIndex = (date = new Date()) =>
  Math.floor((new Date(date).getTime() + VN_OFFSET_MS) / MS_PER_DAY);

export const getRemainingDaysVn = (endDate, now = new Date()) =>
  getVnDayIndex(endDate) - getVnDayIndex(now);

export const addDaysToDate = (date, deltaDays) =>
  new Date(new Date(date).getTime() + deltaDays * MS_PER_DAY);

export const addMonthsToDate = (date, months) => {
  const shifted = new Date(new Date(date).getTime() + VN_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + months;
  const day = shifted.getUTCDate();
  const firstOfTargetMonth = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(
    Date.UTC(firstOfTargetMonth.getUTCFullYear(), firstOfTargetMonth.getUTCMonth() + 1, 0)
  ).getUTCDate();
  firstOfTargetMonth.setUTCDate(Math.min(day, lastDay));
  return firstOfTargetMonth;
};

export const formatVnDate = (date) => {
  if (!date) return "";
  const shifted = new Date(new Date(date).getTime() + VN_OFFSET_MS);
  const dd = String(shifted.getUTCDate()).padStart(2, "0");
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = shifted.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export const formatVnd = (amount) =>
  `${new Intl.NumberFormat("vi-VN").format(Number(amount || 0))}đ`;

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

const parseStrictDate = (raw) => {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  let year;
  let month;
  let day;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const vnMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(s);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (vnMatch) {
    day = Number(vnMatch[1]);
    month = Number(vnMatch[2]);
    year = vnMatch[3].length === 2 ? 2000 + Number(vnMatch[3]) : Number(vnMatch[3]);
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
};

// POST /api/non-renewal-requests (Tenant)
export const createNonRenewalRequest = asyncHandler(async (req, res, next) => {
  const { contractId, reason = "", expectedMoveOutDate = null } = req.body || {};
  if (!contractId || !mongoose.Types.ObjectId.isValid(contractId)) {
    return next(new AppError("contractId không hợp lệ", 400));
  }

  const trimmedReason = typeof reason === "string" ? reason.trim() : "";
  if (trimmedReason.length > 500) {
    return next(new AppError("Lý do không được vượt quá 500 ký tự", 400));
  }

  let parsedMoveOutDate = null;
  if (expectedMoveOutDate !== null && expectedMoveOutDate !== undefined && String(expectedMoveOutDate).trim() !== "") {
    const candidate = parseStrictDate(String(expectedMoveOutDate));
    if (!candidate) {
      return next(new AppError("Ngày dự kiến chuyển đi không hợp lệ (định dạng dd/mm/yyyy)", 400));
    }
    parsedMoveOutDate = candidate;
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

  const now = new Date();
  const { noticeDaysMin, noticeDaysMax } = getNonRenewalPolicy();
  const remainingDays = getRemainingDaysVn(contract.endDate, now);
  const windowStart = addDaysToDate(contract.endDate, -noticeDaysMax);
  const windowEnd = addDaysToDate(contract.endDate, -noticeDaysMin);

  if (remainingDays < noticeDaysMin || remainingDays > noticeDaysMax) {
    const rangeText = `${formatVnDate(windowStart)} đến ${formatVnDate(windowEnd)}`;
    const prefix =
      remainingDays > noticeDaysMax
        ? "Chưa đến thời gian gửi yêu cầu không gia hạn."
        : "Đã quá thời hạn gửi yêu cầu không gia hạn.";
    return next(new AppError(`${prefix} Bạn có thể gửi từ ${rangeText}.`, 400));
  }

  if (parsedMoveOutDate) {
    if (getVnDayIndex(parsedMoveOutDate) < getVnDayIndex(now)) {
      return next(new AppError("Ngày dự kiến chuyển đi không được trước hôm nay.", 400));
    }
    if (getVnDayIndex(parsedMoveOutDate) > getVnDayIndex(contract.endDate)) {
      return next(
        new AppError(
          `Ngày dự kiến chuyển đi không được sau ngày kết thúc hợp đồng (${formatVnDate(contract.endDate)}).`,
          400
        )
      );
    }
  }

  const existingActiveRequest = await NonRenewalRequest.findOne({
    contractId: contract._id,
    contractEndDate: contract.endDate,
    status: { $in: ["pending", "acknowledged"] },
  });
  if (existingActiveRequest) {
    return next(
      new AppError("Hợp đồng này đã có yêu cầu không gia hạn đang hiệu lực cho kỳ hiện tại", 409)
    );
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

  let requestDoc;
  try {
    requestDoc = await NonRenewalRequest.create({
      contractId: contract._id,
      contractEndDate: contract.endDate,
      roomId: room._id,
      tenantId: req.user._id,
      ownerId: building.ownerId,
      reason: trimmedReason,
      expectedMoveOutDate: parsedMoveOutDate,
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
      return next(
        new AppError("Hợp đồng này đã có yêu cầu không gia hạn đang hiệu lực cho kỳ hiện tại", 409)
      );
    }
    throw err;
  }

  const tenantName = req.user.name || req.user.email || "Người thuê";

  await notify({
    recipientId: building.ownerId,
    type: "non_renewal_requested",
    data: {
      unpaidInvoicesCount: unpaidSummary.count,
      unpaidInvoicesTotal: unpaidSummary.total,
      roomName: room.name,
      tenantName,
    },
    contractId: contract._id,
    requestId: requestDoc._id,
  });

  res.status(201).json({
    data: requestDoc,
    unpaidInvoices: unpaidSummary,
    warning:
      unpaidSummary.count > 0
        ? `Bạn còn ${unpaidSummary.count} hóa đơn chưa thanh toán (tổng ${formatVnd(unpaidSummary.total)}). Bạn vẫn có thể gửi yêu cầu nhưng cần thanh toán trước ngày hết hạn.`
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
  if (!["pending", "acknowledged"].includes(requestDoc.status)) {
    return next(new AppError("Chỉ có thể rút lại yêu cầu khi đang chờ xác nhận hoặc đã xác nhận", 400));
  }

  const contract = await Contract.findById(requestDoc.contractId).select("status endDate");
  const now = new Date();
  if (!contract || contract.status !== "active" || getRemainingDaysVn(contract.endDate, now) < 0) {
    return next(new AppError("Không thể rút yêu cầu sau khi hợp đồng đã hết hạn", 400));
  }

  const fromStatus = requestDoc.status;
  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 500) : "";

  requestDoc.status = "withdrawn";
  requestDoc.withdrawnAt = now;
  requestDoc.auditLogs.push({
    action: "withdrawn",
    fromStatus,
    toStatus: "withdrawn",
    actorId: req.user._id,
    actorRole: "tenant",
    note,
    at: now,
  });
  await requestDoc.save();

  const [room, unpaidSummary] = await Promise.all([
    Room.findById(requestDoc.roomId).select("name"),
    getUnpaidInvoicesSummary(requestDoc.contractId),
  ]);
  const tenantName = req.user.name || req.user.email || "Người thuê";

  await notify({
    recipientId: requestDoc.ownerId,
    type: "non_renewal_withdrawn",
    data: {
      unpaidInvoicesCount: unpaidSummary.count,
      unpaidInvoicesTotal: unpaidSummary.total,
      roomName: room?.name || "",
      tenantName,
    },
    contractId: requestDoc.contractId,
    requestId: requestDoc._id,
  });

  res.json({ data: requestDoc });
});

// GET /api/non-renewal-requests/mine (Tenant)
export const getMyNonRenewalRequests = asyncHandler(async (req, res, next) => {
  // Hết hợp đồng -> chỉ trả yêu cầu thuộc các hợp đồng đang hiệu lực (active)
  const activeContractIds = await Contract.find({
    tenantId: req.user._id,
    status: "active",
  }).distinct("_id");

  if (activeContractIds.length === 0) {
    return res.json({ data: [], policy: getNonRenewalPolicy() });
  }

  const filter = { tenantId: req.user._id, contractId: { $in: activeContractIds } };
  if (req.query.contractId) {
    if (!mongoose.Types.ObjectId.isValid(req.query.contractId)) {
      return next(new AppError("contractId không hợp lệ", 400));
    }
    const isActiveMatch = activeContractIds.some((id) => String(id) === String(req.query.contractId));
    if (!isActiveMatch) {
      return res.json({ data: [], policy: getNonRenewalPolicy() });
    }
    filter.contractId = req.query.contractId;
  }

  const requests = await NonRenewalRequest.find(filter)
    .populate("contractId", "startDate endDate status hasOutstandingDebt renewalCount")
    .populate("roomId", "name")
    .sort({ createdAt: -1 });

  res.json({
    data: requests,
    policy: getNonRenewalPolicy(),
  });
});

// PATCH /api/non-renewal-requests/:id/acknowledge (Owner - minimal API, no UI; chủ trọ chỉ xác nhận đã nhận)
export const acknowledgeNonRenewalRequest = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("ID yêu cầu không hợp lệ", 400));
  }

  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 500) : "";

  const requestDoc = await NonRenewalRequest.findById(id);
  if (!requestDoc) {
    return next(new AppError("Không tìm thấy yêu cầu không gia hạn", 404));
  }
  if (String(requestDoc.ownerId) !== String(req.user._id)) {
    return next(new AppError("Bạn không có quyền xác nhận yêu cầu này", 403));
  }
  if (requestDoc.status !== "pending") {
    return next(new AppError("Chỉ có thể xác nhận yêu cầu đang ở trạng thái chờ xác nhận", 400));
  }

  const contract = await Contract.findById(requestDoc.contractId).select("status endDate");
  if (!contract || contract.status !== "active") {
    return next(new AppError("Hợp đồng không còn ở trạng thái hiệu lực", 400));
  }

  const now = new Date();
  requestDoc.status = "acknowledged";
  requestDoc.acknowledgedAt = now;
  requestDoc.acknowledgedBy = req.user._id;
  requestDoc.acknowledgementNote = note;
  requestDoc.autoAcknowledged = false;
  requestDoc.auditLogs.push({
    action: "acknowledged",
    fromStatus: "pending",
    toStatus: "acknowledged",
    actorId: req.user._id,
    actorRole: "owner",
    note,
    at: now,
  });
  await requestDoc.save();

  const room = await Room.findById(requestDoc.roomId).select("name");

  // Thông báo cho NGƯỜI THUÊ khi chủ trọ xác nhận đã nhận
  await notify({
    recipientId: requestDoc.tenantId,
    type: "nonrenewal_acknowledged",
    data: {
      roomName: room?.name || "",
      endDate: contract.endDate,
      autoAcknowledged: false,
    },
    link: "/tenant",
    dedupeKey: `nonrenewal_acknowledged:${requestDoc._id}`,
    contractId: requestDoc.contractId,
    requestId: requestDoc._id,
  });

  // Không đổi trạng thái phòng hay hợp đồng khi xác nhận; chỉ đổi khi hết hạn.
  res.json({ data: requestDoc });
});
