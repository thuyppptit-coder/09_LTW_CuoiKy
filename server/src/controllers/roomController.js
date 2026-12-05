import mongoose from "mongoose";
import Building from "../models/Building.js";
import Contact from "../models/Contact.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import RepairRequest from "../models/RepairRequest.js";
import Room from "../models/Room.js";
import { expirePastContracts } from "./contractController.js";
import { uploadRepairImages } from "../middleware/upload.js";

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

const parseKeepImages = (rawKeepImages, currentImages = []) => {
  if (rawKeepImages === undefined) return currentImages;
  try {
    const parsed = typeof rawKeepImages === "string" ? JSON.parse(rawKeepImages) : rawKeepImages;
    if (!Array.isArray(parsed)) return null;
    const allowed = new Set(currentImages);
    return parsed.filter((item) => typeof item === "string" && allowed.has(item));
  } catch {
    return null;
  }
};

const pickRoomPayload = (body) => {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = body.price === undefined || body.price === "" ? NaN : Number(body.price);
  const deposit = body.deposit === undefined || body.deposit === null || body.deposit === ""
    ? 0
    : Number(body.deposit);
  const area = body.area === undefined || body.area === "" ? NaN : Number(body.area);
  const description = typeof body.description === "string" ? body.description.trim() : "";

  if (!name) return { error: "Vui lòng nhập tên phòng" };
  if (!Number.isFinite(price) || price < 0) return { error: "Giá thuê phòng không hợp lệ" };
  if (!Number.isFinite(deposit) || deposit < 0) return { error: "Tiền cọc không hợp lệ" };
  if (!Number.isFinite(area) || area < 1) return { error: "Diện tích phòng phải từ 1 m² trở lên" };

  return {
    data: { name, price, deposit, area, description },
  };
};

const findRoomForOwner = async (roomId, ownerId) => {
  const room = await Room.findById(roomId);
  if (!room) return { room: null, forbidden: false };
  const ownedBuilding = await Building.exists({ _id: room.buildingId, ownerId });
  return { room, forbidden: !ownedBuilding };
};

const getRoomDeleteReasons = async (roomIds) => {
  const [contracts, invoices, repairs] = await Promise.all([
    Contract.distinct("roomId", { roomId: { $in: roomIds } }),
    Invoice.distinct("roomId", { roomId: { $in: roomIds } }),
    RepairRequest.distinct("roomId", { roomId: { $in: roomIds } }),
  ]);
  return new Map(
    roomIds.map((id) => {
      const key = String(id);
      if (contracts.some((value) => String(value) === key)) {
        return [key, "Phòng đã có hợp đồng (đang hiệu lực hoặc lịch sử)"];
      }
      if (invoices.some((value) => String(value) === key)) return [key, "Phòng có hóa đơn liên quan"];
      if (repairs.some((value) => String(value) === key)) return [key, "Phòng có yêu cầu sửa chữa liên quan"];
      return [key, ""];
    })
  );
};

export const getRooms = async (req, res, next) => {
  try {
    // Khách chỉ đọc, không kích hoạt ghi DB (cron đã lo); chủ trọ thì đồng bộ ngay
    if (isOwner(req)) await expirePastContracts();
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
      buildingQuery._id = new mongoose.Types.ObjectId(buildingId);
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
      const roomIds = rooms.map((room) => room._id);
      const [deleteReasons, activeContracts] = await Promise.all([
        getRoomDeleteReasons(roomIds),
        Contract.find({ roomId: { $in: roomIds }, status: "active" })
          .populate("tenantId", "name phone email")
          .select("roomId tenantId startDate endDate rent nextRent nextRentFrom")
          .lean(),
      ]);
      const contractMap = new Map(
        activeContracts.map((contract) => [String(contract.roomId), contract])
      );
      for (const room of rooms) {
        room.deleteBlockReason = deleteReasons.get(String(room._id)) || "";
        room.canDelete = !room.deleteBlockReason;
        room.activeContract = contractMap.get(String(room._id)) || null;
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
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã phòng không hợp lệ" });
    }
    if (isOwner(req)) await expirePastContracts();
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
    if (isOwner(req)) {
      const activeContract = await Contract.findOne({ roomId: room._id, status: "active" })
        .populate("tenantId", "name phone email")
        .select("tenantId startDate endDate rent deposit nextRent nextRentFrom")
        .lean();
      return res.json({ data: { ...room.toObject(), activeContract: activeContract || null } });
    }
    res.json({ data: room });
  } catch (err) {
    next(err);
  }
};

export const createRoom = async (req, res, next) => {
  try {
    const { buildingId } = req.body;
    if (!mongoose.isValidObjectId(buildingId)) {
      return res.status(400).json({ message: "Dãy trọ không hợp lệ" });
    }
    if (!(await Building.exists({ _id: buildingId, ownerId: req.user._id }))) {
      return res.status(403).json({ message: "Bạn không có quyền thêm phòng vào dãy trọ này" });
    }

    const { data, error } = pickRoomPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    if ((req.files?.length || 0) > 3) {
      return res.status(400).json({ message: "Mỗi phòng chỉ được có tối đa 3 ảnh" });
    }
    const images = await uploadRepairImages(req.files || []);

    const initialStatus = req.body.status === "maintenance" ? "maintenance" : "available";
    const room = await Room.create({
      buildingId,
      ...data,
      images,
      status: initialStatus,
    });
    res.status(201).json({ data: room });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Tên phòng đã tồn tại trong dãy trọ này" });
    }
    next(err);
  }
};

export const updateRoom = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã phòng không hợp lệ" });
    }
    const { room, forbidden } = await findRoomForOwner(req.params.id, req.user._id);
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    if (forbidden) return res.status(403).json({ message: "Bạn không có quyền sửa phòng này" });

    const { data, error } = pickRoomPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    const nextStatus = req.body.status;
    if (nextStatus !== undefined) {
      if (!STATUSES.includes(nextStatus)) {
        return res.status(400).json({ message: "Trạng thái phòng không hợp lệ" });
      }
      if (nextStatus === "occupied" && room.status !== "occupied") {
        return res.status(400).json({ message: "Không thể tự đặt trạng thái đang thuê ngoài hợp đồng" });
      }
      if (room.status === "occupied" && nextStatus !== "occupied") {
        const hasActiveContract = await Contract.exists({ roomId: room._id, status: "active" });
        if (hasActiveContract) {
          return res.status(409).json({
            message: "Phòng đang có hợp đồng hiệu lực, hãy kết thúc hợp đồng trước khi đổi trạng thái",
          });
        }
      }
      if (nextStatus === "maintenance" && room.status !== "maintenance") {
        // Phòng Trống nhưng đã có hợp đồng sắp bắt đầu thì không cho đặt Đang sửa,
        // nếu không đến ngày bắt đầu trạng thái phòng sẽ mâu thuẫn với hợp đồng.
        await expirePastContracts();
        const hasContract = await Contract.exists({ roomId: room._id, status: "active" });
        if (hasContract) {
          return res.status(409).json({
            message: "Phòng có hợp đồng đang hiệu lực hoặc sắp bắt đầu, hãy kết thúc hợp đồng trước khi chuyển sang đang sửa",
          });
        }
      }
      data.status = nextStatus;
    }

    const keptImages = parseKeepImages(req.body.keepImages, room.images);
    if (keptImages === null) {
      return res.status(400).json({ message: "Danh sách ảnh giữ lại không hợp lệ" });
    }
    if (keptImages.length + (req.files?.length || 0) > 3) {
      return res.status(400).json({ message: "Mỗi phòng chỉ được có tối đa 3 ảnh" });
    }
    const newImages = await uploadRepairImages(req.files || []);

    Object.assign(room, data, { images: [...keptImages, ...newImages] });
    await room.save();
    res.json({ data: room });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Tên phòng đã tồn tại trong dãy trọ này" });
    }
    next(err);
  }
};

export const deleteRoom = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã phòng không hợp lệ" });
    }
    const { room, forbidden } = await findRoomForOwner(req.params.id, req.user._id);
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    if (forbidden) return res.status(403).json({ message: "Bạn không có quyền xóa phòng này" });
    const reasons = await getRoomDeleteReasons([room._id]);
    const reason = reasons.get(String(room._id));
    if (reason) return res.status(409).json({ message: `Không thể xóa phòng: ${reason.toLowerCase()}` });

    await room.deleteOne();
    await Contact.updateMany({ roomId: room._id }, { $set: { roomId: null } });
    res.json({ message: "Đã xóa phòng" });
  } catch (err) {
    next(err);
  }
};