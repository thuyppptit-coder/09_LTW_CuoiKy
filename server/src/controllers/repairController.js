import mongoose from "mongoose";
import RepairRequest from "../models/RepairRequest.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { uploadRepairImages } from "../middleware/upload.js";

// Chỉ cho đi tới trạng thái kế tiếp: Mới -> Đang xử lý -> Xong
const NEXT_STATUS = { new: "in_progress", in_progress: "done" };

// Tìm tất cả hợp đồng đang hiệu lực của người thuê để kiểm tra điều kiện gửi sửa chữa (BR-10)
const findTenantActiveContracts = async (tenantId) => {
    const Contract = mongoose.models.Contract;
    if (!Contract) return [];
    return Contract.find({ tenantId, status: "active" }).select("_id roomId");
};

// Tự dọn các yêu cầu sửa chữa thuộc hợp đồng đã kết thúc/không còn hiệu lực
const cleanupEndedContractRepairs = async () => {
    const Contract = mongoose.models.Contract;
    if (!Contract) return;

    const activeContracts = await Contract.find({ status: "active" })
        .select("_id tenantId roomId")
        .lean();

    if (activeContracts.length === 0) {
        await RepairRequest.deleteMany({});
        return;
    }

    const activeIds = activeContracts.map((c) => c._id);
    const activePairs = activeContracts.map((c) => ({
        tenantId: c.tenantId,
        roomId: c.roomId,
    }));

    await RepairRequest.deleteMany({
        $nor: [
            { contractId: { $in: activeIds } },
            { contractId: null, $or: activePairs },
            { contractId: { $exists: false }, $or: activePairs },
        ],
    });
};

// POST /api/repairs  (tenant, multipart/form-data)
export const createRepair = asyncHandler(async (req, res) => {
    const { title, description, roomId: requestedRoomId } = req.body;
    if (!title || !title.trim()) {
        throw new AppError("Vui lòng nhập tiêu đề", 400);
    }

    const activeContracts = await findTenantActiveContracts(req.user._id);
    if (activeContracts.length === 0) {
        throw new AppError("Bạn chưa có hợp đồng thuê phòng đang hiệu lực nên không thể gửi yêu cầu sửa chữa", 403);
    }

    let matchedContract = null;
    if (requestedRoomId) {
        matchedContract = activeContracts.find(
            (c) => c.roomId?.toString() === String(requestedRoomId)
        );
        if (!matchedContract) {
            throw new AppError("Bạn chỉ có thể gửi yêu cầu sửa chữa cho phòng mình đang thuê", 403);
        }
    } else if (activeContracts.length === 1) {
        matchedContract = activeContracts[0];
    } else {
        throw new AppError("Vui lòng chọn phòng cần sửa chữa", 400);
    }

    const images = await uploadRepairImages(req.files || []);

    const repair = await RepairRequest.create({
        tenantId: req.user._id, // lấy từ token, không tin client gửi lên
        roomId: matchedContract.roomId,
        contractId: matchedContract._id,
        title: title.trim(),
        description: description?.trim() || "",
        images,
    });

    if (mongoose.models.Room) await repair.populate("roomId");

    res.status(201).json({ repair });
});

// GET /api/repairs/mine  (tenant): chỉ yêu cầu thuộc hợp đồng đang hiệu lực của chính mình
export const getMyRepairs = asyncHandler(async (req, res) => {
    await cleanupEndedContractRepairs();
    const query = RepairRequest.find({ tenantId: req.user._id }).sort({ createdAt: -1 });
    if (mongoose.models.Room) query.populate("roomId");
    const repairs = await query;
    res.json({ repairs });
});

// GET /api/repairs?status=new&page=1&limit=10  (owner)
export const getAllRepairs = asyncHandler(async (req, res) => {
    await cleanupEndedContractRepairs();
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const query = RepairRequest.find(filter)
        .populate("tenantId", "name phone")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);
    if (mongoose.models.Room) query.populate("roomId");

    const [repairs, total] = await Promise.all([
        query,
        RepairRequest.countDocuments(filter),
    ]);

    res.json({ repairs, page, totalPages: Math.ceil(total / limit), total });
});

// PATCH /api/repairs/:id/status  (owner)
export const updateRepairStatus = asyncHandler(async (req, res) => {
    const repair = await RepairRequest.findById(req.params.id);
    if (!repair) throw new AppError("Không tìm thấy yêu cầu sửa chữa", 404);

    if (NEXT_STATUS[repair.status] !== req.body.status) {
        throw new AppError("Chỉ được chuyển theo thứ tự Mới → Đang xử lý → Xong", 400);
    }

    repair.status = req.body.status;
    await repair.save();
    res.json({ repair });
});

// DELETE /api/repairs/:id  (tenant): chỉ được hủy/xóa yêu cầu của chính mình khi còn trạng thái Mới
export const deleteMyRepair = asyncHandler(async (req, res) => {
    const repair = await RepairRequest.findById(req.params.id);
    if (!repair) throw new AppError("Không tìm thấy yêu cầu sửa chữa", 404);

    if (repair.tenantId.toString() !== req.user._id.toString()) {
        throw new AppError("Bạn không có quyền hủy yêu cầu này", 403);
    }

    if (repair.status !== "new") {
        throw new AppError("Chỉ có thể hủy yêu cầu khi vẫn đang ở trạng thái Mới", 400);
    }

    const deleted = await RepairRequest.findOneAndDelete({
        _id: repair._id,
        tenantId: req.user._id,
        status: "new",
    });
    if (!deleted) {
        throw new AppError("Chỉ có thể hủy yêu cầu khi vẫn đang ở trạng thái Mới", 400);
    }

    res.json({ message: "Đã hủy yêu cầu sửa chữa", id: deleted._id });
});