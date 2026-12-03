import mongoose from "mongoose";
import Building from "../models/Building.js";
import Contact from "../models/Contact.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import RepairRequest from "../models/RepairRequest.js";
import Room from "../models/Room.js";
import { expirePastContracts } from "./contractController.js";

const STATUSES = ["available", "occupied", "maintenance"];
const isOwner = (req) => req.user?.role === "owner";
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseNumberFilter = (value, label) => {
  if (value === undefined || value === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    const error = new Error(`${label} không hợp lệ`);
    error.statusCode = 400;
    throw error;
  }
  return parsed;
};

const findRoomForOwner = async (roomId, ownerId) => {
  const room = await Room.findById(roomId);
  if (!room) return { room: null, forbidden: false };
  const ownedBuilding = await Building.exists({ _id: room.buildingId, ownerId });
  return { room, forbidden: !ownedBuilding };
};

const getRoomDeleteReasons = async (roomIds) => {
  const [contracts, invoices, repairs, contacts] = await Promise.all([
    Contract.distinct("roomId", { roomId: { $in: roomIds } }),
    Invoice.distinct("roomId", { roomId: { $in: roomIds } }),
    RepairRequest.distinct("roomId", { roomId: { $in: roomIds } }),
    Contact.distinct("roomId", { roomId: { $in: roomIds } }),
  ]);
  return new Map(
    roomIds.map((id) => {
      const key = String(id);
      if (contracts.some((value) => String(value) === key)) {
        return [key, "Phòng có hợp đồng đang hoạt động hoặc lịch sử hợp đồng"];
      }
      if (invoices.some((value) => String(value) === key)) return [key, "Phòng có hóa đơn liên quan"];
      if (repairs.some((value) => String(value) === key)) return [key, "Phòng có yêu cầu sửa chữa liên quan"];
      if (contacts.some((value) => String(value) === key)) return [key, "Phòng có liên hệ liên quan"];
      return [key, ""];
    })
  );
};

export const getRooms = async (req, res, next) => {
  try {
    await expirePastContracts();
    const {
      page = 1,
      limit = 6,
      status,
      buildingId,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      region,
      q,
      sortPrice,
    } = req.query;

    const query = {};
    if (!isOwner(req)) query.status = "available";
    else if (STATUSES.includes(status)) query.status = status;
    if (q?.trim()) query.name = { $regex: escapeRegex(q.trim()), $options: "i" };

    const priceMin = parseNumberFilter(minPrice, "Giá tối thiểu");
    const priceMax = parseNumberFilter(maxPrice, "Giá tối đa");
    const areaMin = parseNumberFilter(minArea, "Diện tích tối thiểu");
    const areaMax = parseNumberFilter(maxArea, "Diện tích tối đa");
    if (priceMin !== undefined && priceMax !== undefined && priceMin > priceMax) {
      return res.status(400).json({ message: "Giá từ không được lớn hơn giá đến" });
    }
    if (areaMin !== undefined && areaMax !== undefined && areaMin > areaMax) {
      return res.status(400).json({ message: "Diện tích từ không được lớn hơn diện tích đến" });
    }

    if (priceMin !== undefined || priceMax !== undefined) {
      query.price = {};
      if (priceMin !== undefined) query.price.$gte = priceMin;
      if (priceMax !== undefined) query.price.$lte = priceMax;
    }
    if (areaMin !== undefined || areaMax !== undefined) {
      query.area = {};
      if (areaMin !== undefined) query.area.$gte = areaMin;
      if (areaMax !== undefined) query.area.$lte = areaMax;
    }

    const buildingQuery = {};
    if (isOwner(req)) buildingQuery.ownerId = req.user._id;
    if (buildingId) {
      if (!mongoose.isValidObjectId(buildingId)) {
        return res.status(400).json({ message: "Dãy trọ không hợp lệ" });
      }
      buildingQuery._id = buildingId;
    }
    if (region?.trim()) {
      buildingQuery.address = { $regex: escapeRegex(region.trim()), $options: "i" };
    }
    if (isOwner(req) || buildingId || region?.trim()) {
      const matchingBuildingIds = await Building.find(buildingQuery).distinct("_id");
      query.buildingId = { $in: matchingBuildingIds };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 6));
    const skip = (pageNum - 1) * limitNum;
    const sort = sortPrice === "asc"
      ? { price: 1, name: 1 }
      : sortPrice === "desc"
        ? { price: -1, name: 1 }
        : { "building.name": 1, name: 1 };

    const [rooms, total] = await Promise.all([
      Room.aggregate([
        { $match: query },
        {
          $lookup: {
            from: Building.collection.name,
            localField: "buildingId",
            foreignField: "_id",
            as: "building",
          },
        },
        { $unwind: "$building" },
        { $sort: sort },
        { $skip: skip },
        { $limit: limitNum },
        { $addFields: { buildingId: "$building", deposit: { $ifNull: ["$deposit", 0] } } },
        { $project: { building: 0 } },
      ]),
      Room.countDocuments(query),
    ]);

    if (isOwner(req) && rooms.length > 0) {
      const deleteReasons = await getRoomDeleteReasons(rooms.map((room) => room._id));
      for (const room of rooms) {
        room.deleteBlockReason = deleteReasons.get(String(room._id)) || "";
        room.canDelete = !room.deleteBlockReason;
      }
    }

    res.json({
      data: rooms,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getRoomById = async (req, res, next) => {
  try {
    await expirePastContracts();
    const room = await Room.findById(req.params.id).populate({
      path: "buildingId",
      select: "name address electricPrice waterPrice serviceFee images ownerId",
      populate: { path: "ownerId", select: "name phone email" },
    });
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    if (isOwner(req) && String(room.buildingId?.ownerId?._id) !== String(req.user._id)) {
      return res.status(403).json({ message: "Bạn không có quyền xem phòng này" });
    }
    if (!isOwner(req) && room.status !== "available") {
      return res.status(404).json({ message: "Không tìm thấy phòng" });
    }
    res.json({ data: room });
  } catch (err) {
    next(err);
  }
};

export const createRoom = async (req, res, next) => {
  try {
    const { buildingId, name, price, deposit, area, description } = req.body;
    const hasDeposit = deposit !== undefined && deposit !== null;
    if (hasDeposit && (deposit === "" || !Number.isFinite(Number(deposit)) || Number(deposit) < 0)) {
      return res.status(400).json({ message: "Tiền cọc không hợp lệ" });
    }
    if (!mongoose.isValidObjectId(buildingId)) {
      return res.status(400).json({ message: "Dãy trọ không hợp lệ" });
    }
    if (!(await Building.exists({ _id: buildingId, ownerId: req.user._id }))) {
      return res.status(403).json({ message: "Bạn không có quyền thêm phòng vào dãy trọ này" });
    }
    if ((req.files || []).length > 3) {
      return res.status(400).json({ message: "Mỗi phòng chỉ được có tối đa 3 ảnh" });
    }

    const room = await Room.create({
      buildingId,
      name,
      price,
      deposit: hasDeposit ? Number(deposit) : 0,
      area,
      description,
      images: (req.files || []).map((file) => file.path),
      status: "available",
    });
    res.status(201).json({ data: room });
  } catch (err) {
    next(err);
  }
};

export const updateRoom = async (req, res, next) => {
  try {
    const { deposit } = req.body;
    if (
      deposit !== undefined &&
      (deposit === null || deposit === "" || !Number.isFinite(Number(deposit)) || Number(deposit) < 0)
    ) {
      return res.status(400).json({ message: "Tiền cọc không hợp lệ" });
    }
    if (req.body.status === "occupied") {
      return res.status(400).json({ message: "Không thể tự đặt trạng thái đang thuê ngoài hợp đồng" });
    }

    const { room, forbidden } = await findRoomForOwner(req.params.id, req.user._id);
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    if (forbidden) return res.status(403).json({ message: "Bạn không có quyền sửa phòng này" });

    const newImages = (req.files || []).map((file) => file.path);
    if (room.images.length + newImages.length > 3) {
      return res.status(400).json({ message: "Mỗi phòng chỉ được có tối đa 3 ảnh" });
    }
    const updates = { ...req.body, images: [...room.images, ...newImages] };
    delete updates.buildingId;
    Object.assign(room, updates);
    await room.save();
    res.json({ data: room });
  } catch (err) {
    next(err);
  }
};

export const deleteRoom = async (req, res, next) => {
  try {
    const { room, forbidden } = await findRoomForOwner(req.params.id, req.user._id);
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    if (forbidden) return res.status(403).json({ message: "Bạn không có quyền xóa phòng này" });
    const reasons = await getRoomDeleteReasons([room._id]);
    const reason = reasons.get(String(room._id));
    if (reason) return res.status(409).json({ message: `Không thể xóa phòng: ${reason.toLowerCase()}` });

    await room.deleteOne();
    res.json({ message: "Đã xóa phòng" });
  } catch (err) {
    next(err);
  }
};
