import Contract from "../models/Contract.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import RepairRequest from "../models/RepairRequest.js";
import Invoice from "../models/Invoice.js";

export const getContracts = async (req, res, next) => {
  try {
    const filter = req.user.role === "tenant" ? { tenantId: req.user.id } : {};
    const contracts = await Contract.find(filter)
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

    if (
      req.user.role === "tenant" &&
      contract.tenantId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Bạn không có quyền hủy hợp đồng này" });
    }

    // Chặn kết thúc lại hợp đồng đã kết thúc
    if (contract.status === "ended") {
      return res.status(400).json({ message: "Hợp đồng đã kết thúc trước đó" });
    }

    // Người thuê chỉ được hủy hợp đồng khi không còn hóa đơn nào chưa thanh toán
    if (req.user.role === "tenant") {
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
    }

    contract.status = "ended";
    contract.endedAt = new Date(); // không ghi đè endDate
    await contract.save();

    await Room.findByIdAndUpdate(contract.roomId, { status: "available" });
    await RepairRequest.deleteMany({
      $or: [
        { contractId: contract._id },
        { tenantId: contract.tenantId, roomId: contract.roomId },
      ],
    });

    res.json({ message: "Đã kết thúc hợp đồng", data: contract });
  } catch (err) {
    next(err);
  }
};