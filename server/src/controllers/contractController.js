import mongoose from "mongoose";
import Building from "../models/Building.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import Room from "../models/Room.js";
import User from "../models/User.js";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const VALID_STATUSES = ["active", "expired", "ended"];
const OPEN_INVOICE_STATUSES = ["draft", "issued"];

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
  const today = new Date();
  const startOfToday = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  const currentContract = await Contract.exists({
    roomId,
    status: "active",
    startDate: { $lte: new Date() },
    endDate: { $gte: startOfToday },
  });
  if (currentContract) {
    await Room.findByIdAndUpdate(roomId, { status: "occupied" });
    return;
  }
  await Room.updateOne({ _id: roomId, status: "occupied" }, { status: "available" });
};

export const expirePastContracts = async () => {
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const [expiredContracts, currentContracts] = await Promise.all([
    Contract.find({ status: "active", endDate: { $lt: startOfToday } }).select("roomId"),
    Contract.find({
      status: "active",
      startDate: { $lte: now },
      endDate: { $gte: startOfToday },
    }).select("roomId"),
  ]);
  if (expiredContracts.length > 0) {
    await Contract.updateMany(
      { _id: { $in: expiredContracts.map((contract) => contract._id) }, status: "active" },
      { $set: { status: "expired" } }
    );
  }
  const roomIds = [...new Set(
    [...expiredContracts, ...currentContracts].map((contract) => String(contract.roomId))
  )];
  for (const roomId of roomIds) {
    await updateRoomAvailability(roomId);
  }
};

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

export const createContract = async (req, res, next) => {
  try {
    const { roomId, tenantId, startDate, endDate, rent, deposit } = req.body;

    // Ngày kết thúc phải sau ngày bắt đầu
    if (!startDate || !endDate || new Date(endDate) <= new Date(startDate)) {
      return res
        .status(400)
        .json({ message: "Ngày kết thúc phải sau ngày bắt đầu" });
    }

    const tenant = await User.findById(tenantId);
    if (!tenant || tenant.role !== "tenant") {
      return res
        .status(400)
        .json({ message: "Người thuê không hợp lệ, phải là tài khoản tenant" });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ message: "Không tìm thấy phòng" });
    }

    // Phòng đang bảo trì thì không cho tạo hợp đồng
    if (room.status === "maintenance") {
      return res
        .status(400)
        .json({ message: "Phòng đang bảo trì, không thể tạo hợp đồng" });
    }

    // Phòng đã có hợp đồng hiệu lực
    const activeContract = await Contract.findOne({ roomId, status: "active" });
    if (activeContract || room.status === "occupied") {
      return res.status(409).json({
        message: "Phòng đang có hợp đồng hiệu lực, không thể tạo hợp đồng mới",
      });
    }

    const contract = await Contract.create({
      roomId,
      tenantId,
      startDate,
      endDate,
      rent: rent !== "" && rent !== undefined && rent !== null ? Number(rent) : room.price,
      deposit:
        deposit !== "" && deposit !== undefined && deposit !== null
          ? Number(deposit)
          : room.deposit ?? 0,
      status: "active",
    });

    room.status = "occupied";
    await room.save();

    res.status(201).json({ data: contract });
  } catch (err) {
    // Lỗi trùng unique index (2 request tạo cùng lúc)
    if (err.code === 11000) {
      return res.status(409).json({
        message: "Phòng đang có hợp đồng hiệu lực, không thể tạo hợp đồng mới",
      });
    }
    next(err);
  }
};

export const endContract = async (req, res, next) => {
  try {
    const contract = await Contract.findById(req.params.id);
    if (!contract) {
      return res.status(404).json({ message: "Không tìm thấy hợp đồng" });
    }

    // Chặn kết thúc lại hợp đồng đã kết thúc
    if (contract.status === "ended") {
      return res.status(400).json({ message: "Hợp đồng đã kết thúc trước đó" });
    }

    contract.status = "ended";
    contract.endedAt = new Date(); // không ghi đè endDate
    await contract.save();

    await Room.findByIdAndUpdate(contract.roomId, { status: "available" });

    res.json({ message: "Đã kết thúc hợp đồng", data: contract });
  } catch (err) {
    next(err);
  }
};