import mongoose from "mongoose";
import Building from "../models/Building.js";
import Room from "../models/Room.js";

const uploadedImages = (req) => (req.files || []).map((file) => file.path);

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
    const buildings = await Building.find({ ownerId: req.user.id }).sort({ name: 1 });
    const ids = buildings.map((building) => building._id);
    const rooms = await Room.aggregate([
      { $match: { buildingId: { $in: ids } } },
      { $group: { _id: "$buildingId", count: { $sum: 1 } } },
    ]);
    const roomCounts = new Map(rooms.map((item) => [String(item._id), item.count]));
    res.json({
      data: buildings.map((building) => {
        const roomCount = roomCounts.get(String(building._id)) || 0;
        return {
          ...building.toObject(),
          roomCount,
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
    const building = await Building.create({
      ...req.body,
      images: uploadedImages(req),
      ownerId: req.user.id,
    });
    res.status(201).json({ data: building });
  } catch (err) {
    next(err);
  }
};

export const updateBuilding = async (req, res, next) => {
  try {
    const building = await Building.findOne({
      _id: req.params.id,
      ownerId: req.user.id,
    });
    if (!building) {
      return res.status(404).json({ message: "Không tìm thấy dãy trọ" });
    }

    const newImages = uploadedImages(req);
    if (building.images.length + newImages.length > 3) {
      return res.status(400).json({ message: "Mỗi dãy trọ chỉ được có tối đa 3 ảnh" });
    }
    Object.assign(building, req.body, { images: [...building.images, ...newImages] });
    await building.save();
    res.json({ data: building });
  } catch (err) {
    next(err);
  }
};

export const deleteBuilding = async (req, res, next) => {
  try {
    const building = await Building.findOne({
      _id: req.params.id,
      ownerId: req.user.id,
    });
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
