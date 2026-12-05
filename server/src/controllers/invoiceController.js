import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import Room from "../models/Room.js";
import Building from "../models/Building.js";
import Contract from "../models/Contract.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { calcInvoice } from "../utils/calcInvoice.js";
import { getEffectiveRent } from "../utils/getEffectiveRent.js";
import { notify } from "../services/notificationService.js";
import { findBillableContract } from "../utils/billing.js";
import { getOwnerRoomIds, assertOwnsRoom } from "../utils/ownership.js";
import { DEFAULT_DUE_DAYS } from "../utils/invoiceDue.js";

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY_MS = 24 * 60 * 60 * 1000;
// Giờ Việt Nam = UTC+7 (cùng cách contractController tính "hôm nay")
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const toNumber = (value) =>
    value === undefined || value === null || value === "" ? NaN : Number(value);

// Đọc hạn thanh toán từ client. Trống thì trả undefined, sai định dạng thì báo 400.
const parseDueDate = (value) => {
    if (value === undefined || value === null || value === "") return undefined;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        throw new AppError("Hạn thanh toán không hợp lệ", 400);
    }
    return date;
};

// Ngày hôm nay theo giờ Việt Nam, lưu ở 0 giờ UTC (khớp chuỗi YYYY-MM-DD)
const startOfToday = () => {
    const d = new Date(Date.now() + VN_OFFSET_MS);
    d.setUTCHours(0, 0, 0, 0);
    return d;
};

// Tháng hiện tại theo giờ Việt Nam, dạng YYYY-MM
const currentMonthVn = () => new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 7);

// Nhập bù hoặc sửa tháng cũ: chỉ số mới không được vượt chỉ số cũ của hóa đơn tháng sau
const checkNextInvoice = async (roomId, month, electricNew, waterNew) => {
    const next = await Invoice.findOne({ roomId, month: { $gt: month } }).sort({ month: 1 });
    if (next && (electricNew > next.electricOld || waterNew > next.waterOld)) {
        throw new AppError(
            `Chỉ số mới lớn hơn chỉ số cũ của hóa đơn tháng ${next.month}`,
            400
        );
    }
};

export const createInvoice = asyncHandler(async (req, res) => {
    const { roomId, month } = req.body;

    if (!mongoose.isValidObjectId(roomId)) {
        throw new AppError("roomId không hợp lệ", 400);
    }
    if (typeof month !== "string" || !MONTH_REGEX.test(month)) {
        throw new AppError("Tháng phải có dạng YYYY-MM", 400);
    }
    // Không lập hóa đơn trước cho tháng chưa tới (so sánh chuỗi YYYY-MM đúng thứ tự thời gian)
    if (month > currentMonthVn()) {
        throw new AppError(
            `Chưa tới tháng ${month}, chỉ lập được hóa đơn cho tháng hiện tại hoặc các tháng trước`,
            400
        );
    }
    const dueDate = parseDueDate(req.body.dueDate);
    if (dueDate && dueDate < startOfToday()) {
        throw new AppError("Hạn thanh toán không được trước hôm nay", 400);
    }

    const room = await Room.findById(roomId);
    if (!room) throw new AppError("Không tìm thấy phòng", 404);

    const building = await Building.findById(room.buildingId);
    if (!building) throw new AppError("Không tìm thấy dãy trọ của phòng", 404);
    if (String(building.ownerId) !== String(req.user._id)) {
        throw new AppError("Bạn không có quyền lập hóa đơn cho phòng này", 403);
    }

    // Lấy hợp đồng có thời gian giao với tháng cần lập, kể cả hợp đồng đã kết thúc hoặc hết hạn
    // (để lập được hóa đơn tháng cuối). Ưu tiên hợp đồng active.
    const contract = await findBillableContract(roomId, month);
    if (!contract) {
        throw new AppError(`Phòng không có hợp đồng nào trong tháng ${month}`, 400);
    }

    if (await Invoice.exists({ roomId, month })) {
        throw new AppError("Phòng này đã có hóa đơn cho tháng " + month, 409);
    }

    const previous = await Invoice.findOne({ roomId, month: { $lt: month } }).sort({ month: -1 });
    const electricOld = previous ? previous.electricNew : toNumber(req.body.electricOld);
    const waterOld = previous ? previous.waterNew : toNumber(req.body.waterOld);
    const electricNew = toNumber(req.body.electricNew);
    const waterNew = toNumber(req.body.waterNew);

    if ([electricOld, waterOld, electricNew, waterNew].some((v) => !Number.isFinite(v) || v < 0)) {
        throw new AppError("Chỉ số điện nước phải là số không âm", 400);
    }
    await checkNextInvoice(roomId, month, electricNew, waterNew);

    const roomFee = getEffectiveRent(contract, month) ?? room.price;
    const { electricPrice, waterPrice, serviceFee } = building;

    if (![electricPrice, waterPrice, serviceFee].every(Number.isFinite)) {
        throw new AppError("Dãy trọ thiếu đơn giá điện, nước hoặc phí dịch vụ", 400);
    }

    const { electricFee, waterFee, total } = calcInvoice({
        roomFee,
        serviceFee,
        electricPrice,
        waterPrice,
        electricOld,
        electricNew,
        waterOld,
        waterNew,
    });

    const invoice = await Invoice.create({
        roomId,
        contractId: contract._id,
        tenantId: contract.tenantId,
        month,
        electricOld,
        electricNew,
        waterOld,
        waterNew,
        electricPrice,
        waterPrice,
        roomFee,
        electricFee,
        waterFee,
        serviceFee,
        total,
        dueDate,
    });

    res.status(201).json({ invoice });
});

export const getInvoices = asyncHandler(async (req, res) => {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

    // Chỉ hóa đơn của các phòng thuộc dãy trọ của chủ trọ đang đăng nhập
    const filter = { roomId: { $in: await getOwnerRoomIds(req.user._id) } };

    // view: "todo" = chờ phát hành + chờ thu | "month" = tháng hiện tại | còn lại = tất cả
    // (chỉ chế độ "tất cả" mới áp dụng thêm bộ lọc month/status do client gửi)
    const view = req.query.view;
    if (view === "todo") {
        filter.status = { $in: ["draft", "issued"] };
    } else if (view === "month") {
        filter.month = currentMonthVn();
    } else {
        if (typeof req.query.month === "string" && req.query.month) filter.month = req.query.month;
        if (req.query.status === "overdue") {
            // Quá hạn = đã phát hành, chưa thu, hạn thanh toán trước hôm nay (cùng định nghĩa với dashboard).
            // Hạn = dueDate; hóa đơn cũ không có dueDate thì lấy ngày phát hành + 7 ngày.
            const today = startOfToday();
            filter.status = "issued";
            filter.$or = [
                { dueDate: { $lt: today } },
                { dueDate: null, issuedAt: { $lt: new Date(today.getTime() - DEFAULT_DUE_DAYS * DAY_MS) } },
            ];
        } else if (typeof req.query.status === "string" && req.query.status) {
            filter.status = req.query.status;
        }
    }
    // "Cần xử lý": tháng cũ nhất (nợ lâu nhất) lên đầu; các chế độ khác: tháng mới nhất lên đầu
    const sort = view === "todo" ? { month: 1, createdAt: 1 } : { month: -1, createdAt: -1 };

    const [invoices, total] = await Promise.all([
        Invoice.find(filter)
            .sort(sort)
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("roomId")
            .populate("tenantId", "name phone email"),
        Invoice.countDocuments(filter),
    ]);

    res.json({ invoices, page, totalPages: Math.ceil(total / limit), total });
});

export const updateInvoice = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new AppError("id không hợp lệ", 400);
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw new AppError("Không tìm thấy hóa đơn", 404);
    await assertOwnsRoom(invoice.roomId, req.user._id);

    if (invoice.status !== "draft") {
        throw new AppError("Chỉ sửa được hóa đơn đang ở trạng thái nháp", 400);
    }

    const previous = await Invoice.findOne({
        roomId: invoice.roomId,
        month: { $lt: invoice.month },
    }).sort({ month: -1 });

    const electricOld = previous ? previous.electricNew : toNumber(req.body.electricOld ?? invoice.electricOld);
    const waterOld = previous ? previous.waterNew : toNumber(req.body.waterOld ?? invoice.waterOld);
    const electricNew = toNumber(req.body.electricNew ?? invoice.electricNew);
    const waterNew = toNumber(req.body.waterNew ?? invoice.waterNew);

    if ([electricOld, waterOld, electricNew, waterNew].some((v) => !Number.isFinite(v) || v < 0)) {
        throw new AppError("Chỉ số điện nước phải là số không âm", 400);
    }
    await checkNextInvoice(invoice.roomId, invoice.month, electricNew, waterNew);

    const contract = await Contract.findById(invoice.contractId);
    const roomFee = (contract ? getEffectiveRent(contract, invoice.month) : undefined) ?? invoice.roomFee;

    const { electricFee, waterFee, total } = calcInvoice({
        roomFee,
        serviceFee: invoice.serviceFee,
        electricPrice: invoice.electricPrice,
        waterPrice: invoice.waterPrice,
        electricOld,
        electricNew,
        waterOld,
        waterNew,
    });

    Object.assign(invoice, { roomFee, electricOld, electricNew, waterOld, waterNew, electricFee, waterFee, total });

    // Cho đổi hoặc xóa hạn thanh toán khi hóa đơn còn là nháp
    if (req.body?.dueDate === "" || req.body?.dueDate === null) {
        invoice.dueDate = undefined;
    } else {
        const dueDate = parseDueDate(req.body?.dueDate);
        if (dueDate && dueDate < startOfToday()) {
            throw new AppError("Hạn thanh toán không được trước hôm nay", 400);
        }
        if (dueDate) invoice.dueDate = dueDate;
    }

    await invoice.save();

    res.json({ invoice });
});

export const deleteInvoice = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new AppError("id không hợp lệ", 400);
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw new AppError("Không tìm thấy hóa đơn", 404);
    await assertOwnsRoom(invoice.roomId, req.user._id);

    if (invoice.status !== "draft") {
        throw new AppError("Chỉ xóa được hóa đơn đang ở trạng thái nháp", 400);
    }
    if (await Invoice.exists({ roomId: invoice.roomId, month: { $gt: invoice.month } })) {
        throw new AppError("Phòng đã có hóa đơn tháng sau, không thể xóa hóa đơn này", 409);
    }

    const deleted = await Invoice.findOneAndDelete({ _id: invoice._id, status: "draft" });
    if (!deleted) throw new AppError("Hóa đơn đã đổi trạng thái, không thể xóa", 400);

    res.json({ message: "Đã xóa hóa đơn nháp" });
});

export const issueInvoice = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new AppError("id không hợp lệ", 400);
    }

    // Dùng req.body?. vì Express 5 để req.body là undefined khi request không có nội dung
    const dueDate = parseDueDate(req.body?.dueDate);
    const today = startOfToday();
    if (dueDate && dueDate < today) {
        throw new AppError("Hạn thanh toán không được trước ngày phát hành", 400);
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw new AppError("Không tìm thấy hóa đơn", 404);
    await assertOwnsRoom(invoice.roomId, req.user._id);

    if (invoice.status !== "draft") {
        throw new AppError("Chỉ phát hành được hóa đơn đang ở trạng thái nháp", 400);
    }

    // Ưu tiên ngày chủ trọ gửi, rồi hạn đã lưu lúc tạo nháp (nếu chưa quá), cuối cùng là +7 ngày
    const savedDueDate = invoice.dueDate && invoice.dueDate >= today ? invoice.dueDate : undefined;
    const defaultDueDate = new Date(today.getTime() + DEFAULT_DUE_DAYS * DAY_MS);

    // Cập nhật nguyên tử theo điều kiện status để chống bấm đúp ghi đè issuedAt
    const updated = await Invoice.findOneAndUpdate(
        { _id: invoice._id, status: "draft" },
        {
            $set: {
                status: "issued",
                issuedAt: new Date(),
                dueDate: dueDate ?? savedDueDate ?? defaultDueDate,
            },
        },
        { new: true }
    );
    if (!updated) throw new AppError("Hóa đơn đã được phát hành hoặc đã đổi trạng thái", 409);
    Object.assign(invoice, {
        status: updated.status,
        issuedAt: updated.issuedAt,
        dueDate: updated.dueDate,
    });

    const room = await Room.findById(invoice.roomId).select("name");
    await notify({
        recipientId: invoice.tenantId,
        type: "invoice_issued",
        data: {
            invoiceId: invoice._id,
            month: invoice.month,
            total: invoice.total,
            dueDate: invoice.dueDate,
            roomName: room?.name || "",
        },
        link: "/tenant/invoices?status=issued",
        dedupeKey: `invoice_issued:${invoice._id}`,
        contractId: invoice.contractId,
    });

    res.json({ invoice });
});

export const payInvoice = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new AppError("id không hợp lệ", 400);
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw new AppError("Không tìm thấy hóa đơn", 404);
    await assertOwnsRoom(invoice.roomId, req.user._id);

    if (invoice.status !== "issued") {
        throw new AppError("Chỉ thu tiền được hóa đơn đã phát hành", 400);
    }

    // Cập nhật nguyên tử theo điều kiện status để chống bấm đúp ghi đè paidAt
    const paid = await Invoice.findOneAndUpdate(
        { _id: invoice._id, status: "issued" },
        { $set: { status: "paid", paidAt: new Date() } },
        { new: true }
    );
    if (!paid) throw new AppError("Hóa đơn đã được thu hoặc đã đổi trạng thái", 409);
    Object.assign(invoice, { status: paid.status, paidAt: paid.paidAt });

    const room = await Room.findById(invoice.roomId).select("name");
    await notify({
        recipientId: invoice.tenantId,
        type: "invoice_paid",
        data: {
            invoiceId: invoice._id,
            month: invoice.month,
            total: invoice.total,
            roomName: room?.name || "",
        },
        link: `/tenant/invoices/${invoice._id}`,
        dedupeKey: `invoice_paid:${invoice._id}`,
        contractId: invoice.contractId,
    });

    res.json({ invoice });
});