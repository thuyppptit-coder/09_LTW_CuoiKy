import mongoose from "mongoose";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { currentMonthVn } from "../utils/vnTime.js";
import { assertOwnsRoom } from "../utils/ownership.js";

const VISIBLE_STATUSES = ["issued", "paid"];
const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export const getMyInvoices = asyncHandler(async (req, res) => {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

    const { Invoice } = mongoose.models;
    if (!Invoice) {
        const summary = { unpaidCount: 0, unpaidTotal: 0, paidCount: 0, totalCount: 0 };
        return res.json({ invoices: [], page, totalPages: 0, total: 0, months: [], selectedMonth: "", summary });
    }

    // BR-09: Chỉ lấy hóa đơn của chính người thuê hiện tại, ẩn draft.
    // Không lọc theo hợp đồng "active": hóa đơn tháng cuối của hợp đồng đã kết thúc/hết hạn vẫn phải xem được.
    const baseFilter = {
        tenantId: req.user._id,
        status: { $in: VISIBLE_STATUSES },
    };

    const rawMonths = await Invoice.distinct("month", baseFilter);
    const months = rawMonths.sort((a, b) => b.localeCompare(a));

    const filter = { ...baseFilter };
    const requestedMonth = req.query.month;
    let selectedMonth = "all";

    if (requestedMonth === "all") {
        selectedMonth = "all";
    } else if (MONTH_REGEX.test(requestedMonth || "")) {
        filter.month = requestedMonth;
        selectedMonth = requestedMonth;
    } else if (months.length > 0) {
        // Mặc định hiển thị tháng hiện tại nếu có, nếu chưa có thì lấy tháng mới nhất
        const currentMonth = currentMonthVn();
        selectedMonth = months.includes(currentMonth) ? currentMonth : months[0];
        filter.month = selectedMonth;
    } else {
        selectedMonth = "";
    }

    if (VISIBLE_STATUSES.includes(req.query.status)) filter.status = req.query.status;

    const query = Invoice.find(filter)
        .sort({ month: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);
    if (mongoose.models.Room) query.populate("roomId", "name");

    const [invoices, total, statusRows] = await Promise.all([
        query,
        Invoice.countDocuments(filter),
        // Thống kê trên TOÀN BỘ hóa đơn của người thuê, không phụ thuộc phân trang và bộ lọc
        Invoice.aggregate([
            { $match: baseFilter },
            { $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$total" } } },
        ]),
    ]);

    const byStatus = Object.fromEntries(statusRows.map((row) => [row._id, row]));
    const summary = {
        unpaidCount: byStatus.issued?.count ?? 0,
        unpaidTotal: byStatus.issued?.total ?? 0,
        paidCount: byStatus.paid?.count ?? 0,
        totalCount: statusRows.reduce((sum, row) => sum + row.count, 0),
    };

    res.json({
        invoices,
        page,
        totalPages: Math.ceil(total / limit),
        total,
        months,
        selectedMonth,
        summary,
    });
});

export const getInvoiceById = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new AppError("ID không hợp lệ", 400);
    }

    const { Invoice } = mongoose.models;
    if (!Invoice) {
        throw new AppError("Không tìm thấy hóa đơn", 404);
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw new AppError("Không tìm thấy hóa đơn", 404);

    if (req.user.role === "tenant") {
        // Hóa đơn phòng khác -> 403 (kiểm tra ở API, không chỉ ẩn trên giao diện)
        if (invoice.tenantId?.toString() !== req.user._id.toString()) {
            throw new AppError("Bạn không có quyền xem hóa đơn này", 403);
        }
        if (!VISIBLE_STATUSES.includes(invoice.status)) {
            throw new AppError("Không tìm thấy hóa đơn", 404);
        }
    } else {
        // Chủ trọ chỉ xem hóa đơn của phòng thuộc dãy trọ của mình
        await assertOwnsRoom(invoice.roomId, req.user._id);
    }

    if (mongoose.models.Room) {
        await invoice.populate(
            mongoose.models.Building
                ? { path: "roomId", populate: { path: "buildingId", select: "name address" } }
                : { path: "roomId" }
        );
    }

    res.json({ invoice });
});