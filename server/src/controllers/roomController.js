import Room from "../models/Room.js";
import Contract from "../models/Contract.js";
const STATUSES = ["available", "occupied", "maintenance"];
const isOwner = (req) => req.user?.role === "owner";

export const getRooms = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 6,
      status,
      buildingId,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      q,
    } = req.query;

    const query = {};
    // Khách và người thuê chỉ thấy phòng trống. Chủ trọ lọc tùy ý
    if (!isOwner(req)) query.status = "available";
    else if (STATUSES.includes(status)) query.status = status;
    if (buildingId) query.buildingId = buildingId;
    if (q) query.name = { $regex: q.trim(), $options: "i" };

    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && minPrice !== "") query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== "") query.price.$lte = Number(maxPrice);
    }

    if (minArea !== undefined || maxArea !== undefined) {
      query.area = {};
      if (minArea !== undefined && minArea !== "") query.area.$gte = Number(minArea);
      if (maxArea !== undefined && maxArea !== "") query.area.$lte = Number(maxArea);
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const skip = (pageNum - 1) * limitNum;

    const [rooms, total] = await Promise.all([
      Room.find(query)
        .populate("buildingId", "name address electricPrice waterPrice serviceFee")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Room.countDocuments(query),
    ]);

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
    const room = await Room.findById(req.params.id).populate(
      "buildingId",
      "name address electricPrice waterPrice serviceFee"
    );
    if (!room || (!isOwner(req) && room.status !== "available")) {
      return res.status(404).json({ message: "Không tìm thấy phòng" });
    }
    res.json({ data: room });
  } catch (err) {
    next(err);
  }
};

export const createRoom = async (req, res, next) => {
  try {
    const { buildingId, name, price, deposit, area, description, images } = req.body;

    // Tiền cọc không bắt buộc, nhưng nếu nhập thì phải là số không âm
    const hasDeposit = deposit !== undefined && deposit !== null;
    if (hasDeposit && (deposit === "" || !Number.isFinite(Number(deposit)) || Number(deposit) < 0)) {
      return res.status(400).json({ message: "Tiền cọc không hợp lệ" });
    }

    const room = await Room.create({
      buildingId,
      name,
      price,
      deposit: hasDeposit ? Number(deposit) : 0,
      area,
      description,
      images,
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
      deposit !== null &&
      (deposit === "" || !Number.isFinite(Number(deposit)) || Number(deposit) < 0)
    ) {
      return res.status(400).json({ message: "Tiền cọc không hợp lệ" });
    }

    if (req.body.status === "occupied") {
      return res
        .status(400)
        .json({ message: "Không thể tự đặt trạng thái đang thuê ngoài hợp đồng" });
    }
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    res.json({ data: room });
  } catch (err) {
    next(err);
  }
};

export const deleteRoom = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    if (await Contract.exists({ roomId: room._id, status: "active" })) {
      return res.status(409).json({ message: "Không thể xóa phòng đang có hợp đồng hiệu lực" });
    }
    await room.deleteOne();
    res.json({ message: "Đã xóa phòng" });
  } catch (err) {
    next(err);
  }
};