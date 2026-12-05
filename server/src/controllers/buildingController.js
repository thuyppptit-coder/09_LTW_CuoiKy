import mongoose from "mongoose";
import Building from "../models/Building.js";
import Room from "../models/Room.js";
import { uploadRepairImages } from "../middleware/upload.js";

const parseNonNegative = (value) => {
  if (value === undefined || value === null || value === "") return NaN;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : NaN;
};

const pickBuildingPayload = (body) => {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const electricPrice = parseNonNegative(body.electricPrice);
  const waterPrice = parseNonNegative(body.waterPrice);
  const serviceFee = body.serviceFee === undefined || body.serviceFee === ""
    ? 0
    : parseNonNegative(body.serviceFee);
  const description = typeof body.description === "string" ? body.description.trim() : "";

  if (!name || !address) {
    return { error: "Vui lòng nhập đầy đủ tên và địa chỉ dãy trọ" };
  }
  if (![electricPrice, waterPrice, serviceFee].every(Number.isFinite)) {
    return { error: "Đơn giá điện, nước và phí dịch vụ phải là số không âm" };
  }
  return {
    data: { name, address, electricPrice, waterPrice, serviceFee, description },
  };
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

export const getPublicBuildings = async (req, res, next) => {
  try {
    const [buildings, roomStats] = await Promise.all([
      Building.find()
        .select("name address description electricPrice waterPrice serviceFee images ownerId")
        .populate("ownerId", "name phone email")
        .sort({ name: 1 })
        .lean(),
      Room.aggregate([
        {
          $group: {
            _id: "$buildingId",
            totalRooms: { $sum: 1 },
            availableRooms: { $sum: { $cond: [{ $eq: ["$status", "available"] }, 1, 0] } },
            minPrice: { $min: "$price" },
            maxPrice: { $max: "$price" },
            minArea: { $min: "$area" },
            maxArea: { $max: "$area" },
            roomImages: { $push: { $arrayElemAt: ["$images", 0] } },
          },
        },
      ]),
    ]);

    const statsById = new Map(roomStats.map((item) => [String(item._id), item]));
    res.json({
      data: buildings.map((building) => {
        const stats = statsById.get(String(building._id));
        return {
          ...building,
          totalRooms: stats?.totalRooms || 0,
          availableRooms: stats?.availableRooms || 0,
          minPrice: stats?.minPrice ?? null,
          maxPrice: stats?.maxPrice ?? null,
          minArea: stats?.minArea ?? null,
          maxArea: stats?.maxArea ?? null,
          previewImages: (stats?.roomImages || []).filter(Boolean).slice(0, 4),
        };
      }),
    });
  } catch (err) {
    next(err);
  }
};

export const getPublicBuildingById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Dãy trọ không hợp lệ" });
    }
    const building = await Building.findById(req.params.id)
      .select("name address description electricPrice waterPrice serviceFee images ownerId")
      .populate("ownerId", "name phone email")
      .lean();
    if (!building) {
      return res.status(404).json({ message: "Không tìm thấy dãy trọ" });
    }
    const rooms = await Room.find({ buildingId: building._id })
      .sort({ status: 1, name: 1 })
      .lean();

    res.json({
      data: {
        ...building,
        totalRooms: rooms.length,
        availableRooms: rooms.filter((r) => r.status === "available").length,
        minPrice: rooms.length ? Math.min(...rooms.map((r) => r.price)) : null,
        rooms,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getBuildings = async (req, res, next) => {
  try {
    const ownerId = req.user._id || req.user.id;
    const buildings = await Building.find({ ownerId }).sort({ name: 1 });
    const ids = buildings.map((building) => building._id);
    const rooms = await Room.aggregate([
      { $match: { buildingId: { $in: ids } } },
      {
        $group: {
          _id: "$buildingId",
          count: { $sum: 1 },
          available: { $sum: { $cond: [{ $eq: ["$status", "available"] }, 1, 0] } },
          occupied: { $sum: { $cond: [{ $eq: ["$status", "occupied"] }, 1, 0] } },
          maintenance: { $sum: { $cond: [{ $eq: ["$status", "maintenance"] }, 1, 0] } },
        },
      },
    ]);
    const roomStatsMap = new Map(rooms.map((item) => [String(item._id), item]));
    res.json({
      data: buildings.map((building) => {
        const stats = roomStatsMap.get(String(building._id));
        const roomCount = stats?.count || 0;
        return {
          ...building.toObject(),
          roomCount,
          roomStats: {
            available: stats?.available || 0,
            occupied: stats?.occupied || 0,
            maintenance: stats?.maintenance || 0,
          },
          canDelete: roomCount === 0,
          deleteBlockReason: roomCount > 0 ? "Dãy trọ vẫn còn phòng" : "",
        };
      }),
    });
  } catch (err) {
    next(err);
  }
};

export const createBuilding = async (req, res, next) => {
  try {
    const ownerId = req.user._id || req.user.id;
    const { data, error } = pickBuildingPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    if ((req.files?.length || 0) > 3) {
      return res.status(400).json({ message: "Mỗi dãy trọ chỉ được có tối đa 3 ảnh" });
    }
    const images = await uploadRepairImages(req.files || []);

    const building = await Building.create({
      ...data,
      images,
      ownerId,
    });
    res.status(201).json({ data: building });
  } catch (err) {
    next(err);
  }
};

export const updateBuilding = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã dãy trọ không hợp lệ" });
    }
    const ownerId = req.user._id || req.user.id;
    const building = await Building.findOne({ _id: req.params.id, ownerId });
    if (!building) {
      return res.status(404).json({ message: "Không tìm thấy dãy trọ" });
    }

    const { data, error } = pickBuildingPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    const keptImages = parseKeepImages(req.body.keepImages, building.images);
    if (keptImages === null) {
      return res.status(400).json({ message: "Danh sách ảnh giữ lại không hợp lệ" });
    }
    if (keptImages.length + (req.files?.length || 0) > 3) {
      return res.status(400).json({ message: "Mỗi dãy trọ chỉ được có tối đa 3 ảnh" });
    }
    const newImages = await uploadRepairImages(req.files || []);

    Object.assign(building, data, { images: [...keptImages, ...newImages] });
    await building.save();
    res.json({ data: building });
  } catch (err) {
    next(err);
  }
};

export const deleteBuilding = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã dãy trọ không hợp lệ" });
    }
    const ownerId = req.user._id || req.user.id;
    const building = await Building.findOne({ _id: req.params.id, ownerId });
    if (!building) {
      return res.status(404).json({ message: "Không tìm thấy dãy trọ" });
    }
    if (await Room.exists({ buildingId: building._id })) {
      return res.status(409).json({ message: "Không thể xóa dãy trọ đang còn phòng" });
    }
    await building.deleteOne();
    res.json({ message: "Đã xóa dãy trọ" });
  } catch (err) {
    next(err);
  }
};