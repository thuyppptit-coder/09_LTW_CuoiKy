import mongoose from "mongoose";
import Building from "../models/Building.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import { notify } from "../services/notificationService.js";
import { getMonthRange } from "../utils/billing.js";
import { processPastEndDateContracts, syncHeldRooms } from "../jobs/nonRenewalJob.js";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const VALID_STATUSES = ["active", "expired", "ended"];
const OPEN_INVOICE_STATUSES = ["draft", "issued"];
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const getTodayVnUtc = () => {
  const vnNow = new Date(Date.now() + VN_OFFSET_MS);
  return new Date(Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate()));
};

const checkContractOwner = async (contract, ownerId) => {
  const roomId = contract.roomId?._id ?? contract.roomId;
  const room = await Room.findById(roomId).select("buildingId");
  if (!room) return "Phòng của hợp đồng không còn tồn tại";
  return await Building.exists({ _id: room.buildingId, ownerId })
    ? ""
    : "Bạn không có quyền quản lý hợp đồng này";
};

export const parseIsoDate = (value) => {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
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

const addMonths = (date, months) => {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const day = date.getUTCDate();
  const firstOfTargetMonth = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(
    Date.UTC(firstOfTargetMonth.getUTCFullYear(), firstOfTargetMonth.getUTCMonth() + 1, 0)
  ).getUTCDate();
  firstOfTargetMonth.setUTCDate(Math.min(day, lastDay));
  return firstOfTargetMonth;
};

const updateRoomAvailability = async (roomId) => {
  const startOfToday = getTodayVnUtc();
  // Hợp đồng đang chạy hoặc sắp bắt đầu đều giữ phòng ở trạng thái Đang thuê
  const holdingContract = await Contract.exists({
    roomId,
    status: "active",
    endDate: { $gte: startOfToday },
  });
  if (holdingContract) {
    // Chỉ đổi Trống -> Đang thuê. Không ghi đè phòng đang sửa.
    await Room.updateOne({ _id: roomId, status: "available" }, { status: "occupied" });
    return;
  }
  await Room.updateOne({ _id: roomId, status: "occupied" }, { status: "available" });
};

// Xử lý hợp đồng quá hạn theo cùng quy tắc với cron (tự gia hạn hoặc hết hạn),
// sau đó đồng bộ lại trạng thái phòng.
export const expirePastContracts = async () => {
  const startOfToday = getTodayVnUtc();
  const affected = await Contract.find({
    status: "active",
    $or: [{ endDate: { $lt: startOfToday } }, { startDate: { $lte: startOfToday } }],
  }).select("roomId");

  await processPastEndDateContracts(new Date());

  const roomIds = new Set(affected.map((contract) => String(contract.roomId)));
  for (const roomId of roomIds) {
    await updateRoomAvailability(roomId);
  }

  // Đồng bộ cả dữ liệu cũ: phòng có hợp đồng bắt đầu trong tương lai mà vẫn đang Trống
  await syncHeldRooms();
};

// Trả hợp đồng đã populate để client cập nhật state mà không mất tên phòng, người thuê
const findPopulatedContract = (id) =>
  Contract.findById(id)
    .populate("roomId", "name price deposit area status buildingId")
    .populate("tenantId", "name email phone");

const CONTRACT_LOCK_MS = 15000;

// Khóa phòng bằng một lệnh cập nhật nguyên tử; trả null nếu request khác đang giữ khóa
const acquireRoomLock = async (roomId) => {
  const lockUntil = new Date(Date.now() + CONTRACT_LOCK_MS);
  const result = await Room.updateOne(
    { _id: roomId, $or: [{ contractLockUntil: null }, { contractLockUntil: { $lt: new Date() } }] },
    { $set: { contractLockUntil: lockUntil } },
    { timestamps: false }
  );
  return result.modifiedCount === 1 ? lockUntil : null;
};

const releaseRoomLock = (roomId, lockUntil) =>
  Room.updateOne(
    { _id: roomId, contractLockUntil: lockUntil },
    { $unset: { contractLockUntil: 1 } },
    { timestamps: false }
  );

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getContracts = async (req, res, next) => {
  try {
    await expirePastContracts();
    const filters = [];
    if (req.user.role === "tenant") filters.push({ tenantId: req.user._id });
    else {
      const buildingIds = await Building.find({ ownerId: req.user._id }).distinct("_id");
      const roomIds = await Room.find({ buildingId: { $in: buildingIds } }).distinct("_id");
      filters.push({ roomId: { $in: roomIds } });
    }
    if (req.query.status && !VALID_STATUSES.includes(req.query.status)) {
      return res.status(400).json({ message: "Trạng thái hợp đồng không hợp lệ" });
    }
    if (req.query.status) filters.push({ status: req.query.status });
    if (req.query.q?.trim()) {
      const regex = new RegExp(escapeRegex(req.query.q.trim()), "i");
      const [roomIds, tenantIds] = await Promise.all([
        Room.find({ name: regex }).distinct("_id"),
        User.find({ name: regex }).distinct("_id"),
      ]);
      filters.push({ $or: [{ roomId: { $in: roomIds } }, { tenantId: { $in: tenantIds } }] });
    }

    const contracts = await Contract.find(filters.length ? { $and: filters } : {})
      .populate("roomId", "name price deposit area status buildingId")
      .populate("tenantId", "name email phone")
      .sort({ createdAt: -1 });
    res.json({ data: contracts });
  } catch (err) {
    next(err);
  }
};

export const getContractSettlement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã hợp đồng không hợp lệ" });
    }
    const contract = await Contract.findById(req.params.id).populate("roomId", "name");
    if (!contract) return res.status(404).json({ message: "Không tìm thấy hợp đồng" });
    const ownerError = await checkContractOwner(contract, req.user._id);
    if (ownerError) return res.status(403).json({ message: ownerError });
    const invoices = await Invoice.find({
      contractId: contract._id,
      status: { $in: OPEN_INVOICE_STATUSES },
    })
      .select("month status total")
      .sort({ month: 1 });
    // Tháng chốt điện nước = tháng hiện tại (giờ Việt Nam); chỉ dùng để cảnh báo, không chặn kết thúc
    const finalMonth = new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 7);
    const finalMonthBilled = Boolean(
      await Invoice.exists({ roomId: contract.roomId._id, month: finalMonth })
    );
    res.json({
      data: {
        contract,
        invoices,
        deposit: contract.deposit ?? 0,
        depositRefund: (contract.deposit ?? 0) - (contract.depositDeduction || 0),
        finalMonth,
        finalMonthBilled,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const createContract = async (req, res, next) => {
  let lock = null;
  try {
    const { roomId, tenantId } = req.body;
    const startDate = parseIsoDate(req.body.startDate);
    const endDate = parseIsoDate(req.body.endDate);
    if (!startDate || !endDate) {
      return res.status(400).json({ message: "Ngày hợp đồng không hợp lệ, vui lòng nhập dd/mm/yyyy" });
    }
    if (endDate <= startDate) {
      return res.status(400).json({ message: "Ngày kết thúc phải sau ngày bắt đầu" });
    }

    const todayUtc = getTodayVnUtc();
    const latestStartDate = addMonths(todayUtc, 12);
    if (startDate < todayUtc) {
      return res.status(400).json({ message: "Ngày bắt đầu hợp đồng không được trong quá khứ" });
    }
    if (startDate > latestStartDate) {
      return res.status(400).json({ message: "Ngày bắt đầu không được cách hôm nay quá 1 năm" });
    }
    if (endDate < addMonths(startDate, 1)) {
      return res.status(400).json({ message: "Thời hạn hợp đồng tối thiểu là 1 tháng" });
    }
    if (endDate > addMonths(startDate, 60)) {
      return res.status(400).json({ message: "Thời hạn hợp đồng tối đa là 5 năm" });
    }
    if (!mongoose.isValidObjectId(roomId) || !mongoose.isValidObjectId(tenantId)) {
      return res.status(400).json({ message: "Phòng hoặc người thuê không hợp lệ" });
    }

    const tenant = await User.findById(tenantId);
    if (!tenant || tenant.role !== "tenant" || tenant.deletedAt) {
      return res.status(400).json({ message: "Người thuê không hợp lệ, phải là tài khoản người thuê" });
    }
    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    if (!(await Building.exists({ _id: room.buildingId, ownerId: req.user._id }))) {
      return res.status(403).json({ message: "Bạn không có quyền tạo hợp đồng cho phòng này" });
    }
    if (room.status === "maintenance") {
      return res.status(400).json({ message: "Phòng đang bảo trì, không thể tạo hợp đồng" });
    }

    // Giữ khóa từ lúc kiểm tra trùng đến lúc tạo xong
    const lockUntil = await acquireRoomLock(roomId);
    if (!lockUntil) {
      return res.status(409).json({ message: "Phòng đang được lập hợp đồng, vui lòng thử lại" });
    }
    lock = { roomId, lockUntil };

    await expirePastContracts();
    const currentContract = await Contract.findOne({
      roomId,
      status: "active",
      startDate: { $lte: todayUtc },
      endDate: { $gte: todayUtc },
    });
    if (currentContract) {
      return res.status(409).json({ message: "Phòng đang có hợp đồng hiệu lực" });
    }

    const overlappingContract = await Contract.findOne({
      roomId,
      status: "active",
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    });
    if (overlappingContract) {
      return res.status(409).json({
        message: "Thời gian hợp đồng bị chồng với hợp đồng khác của phòng này",
      });
    }

    // Hợp đồng cũ kết thúc/hết hạn trong cùng tháng bắt đầu mới: mỗi phòng chỉ có 1 hóa đơn/tháng,
    // nên phải chốt điện nước cho người cũ trước, nếu không hóa đơn sẽ bị gán cho người mới.
    const startMonth = startDate.toISOString().slice(0, 7);
    const { start: monthStart } = getMonthRange(startMonth);
    const closingContract = await Contract.exists({
      roomId,
      status: { $in: ["ended", "expired"] },
      $or: [{ endedAt: { $gte: monthStart } }, { endedAt: null, endDate: { $gte: monthStart } }],
    });
    if (closingContract && !(await Invoice.exists({ roomId, month: startMonth }))) {
      return res.status(409).json({
        message: `Hợp đồng cũ của phòng kết thúc trong tháng ${startMonth}. Hãy lập hóa đơn chốt điện nước tháng ${startMonth} trước khi tạo hợp đồng mới`,
      });
    }

    const contract = await Contract.create({
      roomId,
      tenantId,
      startDate,
      endDate,
      rent: room.price,
      deposit: room.deposit ?? 0,
      status: "active",
    });
    await updateRoomAvailability(roomId);
    await notify({
      recipientId: tenantId,
      type: "contract_created",
      data: {
        contractId: contract._id,
        roomName: room.name,
        startDate,
        endDate,
        rent: contract.rent,
      },
      link: "/tenant",
      dedupeKey: `contract_created:${contract._id}`,
      contractId: contract._id,
    });
    res.status(201).json({ data: await findPopulatedContract(contract._id) });
  } catch (err) {
    next(err);
  } finally {
    if (lock) {
      await releaseRoomLock(lock.roomId, lock.lockUntil).catch((error) =>
        console.error("Không thể mở khóa phòng:", error.message)
      );
    }
  }
};

export const updateContractRent = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã hợp đồng không hợp lệ" });
    }
    const rent = Number(req.body.rent);
    if (!Number.isFinite(rent) || rent <= 0) {
      return res.status(400).json({ message: "Giá thuê mới phải lớn hơn 0" });
    }
    const contract = await Contract.findById(req.params.id).populate("roomId", "price");
    if (!contract) return res.status(404).json({ message: "Không tìm thấy hợp đồng" });
    const ownerError = await checkContractOwner(contract, req.user._id);
    if (ownerError) return res.status(403).json({ message: ownerError });
    if (contract.status !== "active") {
      return res.status(400).json({ message: "Chỉ sửa giá được cho hợp đồng đang hiệu lực" });
    }

    const roomPrice = contract.roomId?.price ?? 0;
    const deviation = roomPrice > 0
      ? Math.abs(rent - roomPrice) / roomPrice
      : rent > 0 ? 1 : 0;
    if (deviation > 0.2 && req.body.confirmPriceDeviation !== true) {
      return res.status(409).json({
        message: "Giá thuê lệch quá 20% so với giá phòng. Vui lòng xác nhận lại",
        confirmationRequired: true,
      });
    }

    const vnNow = new Date(Date.now() + VN_OFFSET_MS);
    const currentMonth = vnNow.toISOString().slice(0, 7);
    // Giá đã lên lịch trước đó mà đã đến kỳ áp dụng thì chốt thành giá hiện tại
    if (contract.nextRent != null && contract.nextRentFrom && contract.nextRentFrom <= currentMonth) {
      contract.rent = contract.nextRent;
    }
    const oldRent = contract.rent;
    const nextMonth = new Date(Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth() + 1, 1));
    contract.nextRent = rent;
    contract.nextRentFrom = nextMonth.toISOString().slice(0, 7);
    await contract.save();

    const room = await Room.findById(contract.roomId?._id ?? contract.roomId).select("name");
    await notify({
      recipientId: contract.tenantId,
      type: "contract_terms_changed",
      data: {
        contractId: contract._id,
        roomName: room?.name || "",
        oldRent,
        newRent: rent,
        effectiveFrom: contract.nextRentFrom,
      },
      link: "/tenant",
      contractId: contract._id,
    });

    res.json({ message: "Đã lên lịch sửa giá thuê", data: await findPopulatedContract(contract._id) });
  } catch (err) {
    next(err);
  }
};

// Chủ trọ cho phép (hoặc thu hồi quyền) người thuê tự kết thúc hợp đồng
export const allowTenantEnd = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã hợp đồng không hợp lệ" });
    }
    if (typeof req.body?.allowed !== "boolean") {
      return res.status(400).json({ message: "Thiếu giá trị cho phép (true/false)" });
    }
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ message: "Không tìm thấy hợp đồng" });
    const ownerError = await checkContractOwner(contract, req.user._id);
    if (ownerError) return res.status(403).json({ message: ownerError });
    if (contract.status !== "active") {
      return res.status(400).json({ message: "Hợp đồng không còn hiệu lực" });
    }

    contract.tenantEndAllowed = req.body.allowed;
    await contract.save();
    res.json({ data: await findPopulatedContract(contract._id) });
  } catch (err) {
    next(err);
  }
};

export const endContract = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã hợp đồng không hợp lệ" });
    }
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ message: "Không tìm thấy hợp đồng" });

    const isTenant = req.user.role === "tenant";
    if (isTenant) {
      if (String(contract.tenantId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Bạn không có quyền hủy hợp đồng này" });
      }
      if (!contract.tenantEndAllowed) {
        return res.status(403).json({ message: "Chủ trọ chưa cho phép bạn kết thúc hợp đồng này" });
      }
    } else {
      const ownerError = await checkContractOwner(contract, req.user._id);
      if (ownerError) return res.status(403).json({ message: ownerError });
    }
    if (contract.status !== "active") {
      return res.status(400).json({ message: "Hợp đồng không còn hiệu lực để kết thúc" });
    }

    const deposit = contract.deposit ?? 0;
    let outstandingInvoices = [];
    let deduction = 0;
    if (isTenant) {
      const unpaidCount = await Invoice.countDocuments({
        $or: [
          { contractId: contract._id },
          { tenantId: contract.tenantId, roomId: contract.roomId },
        ],
        status: "issued",
      });
      if (unpaidCount > 0) {
        return res.status(409).json({
          message: `Không thể hủy hợp đồng vì bạn còn ${unpaidCount} hóa đơn chưa thanh toán. Vui lòng thanh toán đầy đủ trước khi hủy.`,
        });
      }
    } else {
      outstandingInvoices = await Invoice.find({
        contractId: contract._id,
        status: { $in: OPEN_INVOICE_STATUSES },
      }).select("month status total");
      if (outstandingInvoices.length > 0 && req.body.confirmOutstanding !== true) {
        return res.status(409).json({
          message: "Hợp đồng còn hóa đơn nháp hoặc chưa thu; cần xác nhận rõ trước khi kết thúc",
        });
      }

      deduction = req.body.depositDeduction === undefined || req.body.depositDeduction === ""
        ? 0
        : Number(req.body.depositDeduction);
      if (!Number.isFinite(deduction) || deduction < 0 || deduction > deposit) {
        return res.status(400).json({ message: "Khoản khấu trừ phải từ 0 đến bằng tiền cọc" });
      }
    }

    contract.status = "ended";
    contract.endedAt = new Date();
    contract.depositDeduction = deduction;
    contract.depositNote = String(req.body.depositNote || "").trim();
    contract.depositRefund = deposit - deduction;
    await contract.save();
    // Tính lại trạng thái phòng theo các hợp đồng còn lại (không còn hợp đồng hiện tại thì về Trống).
    // Yêu cầu sửa chữa được giữ nguyên để chủ trọ còn xem lịch sử.
    await updateRoomAvailability(contract.roomId);

    res.json({
      message: isTenant ? "Đã hủy hợp đồng" : "Đã kết thúc hợp đồng và lưu quyết toán tiền cọc",
      data: await findPopulatedContract(contract._id),
      outstandingInvoices,
    });
  } catch (err) {
    next(err);
  }
};