import mongoose from "mongoose";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

const VISIBLE_STATUSES = ["issued", "paid"];
const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const getCurrentMonth = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
};

export const getMyInvoices = asyncHandler(async (req, res) => {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

    const { Invoice, Contract } = mongoose.models;
    if (!Invoice || !Contract) {
        return res.json({ invoices: [], page, totalPages: 0, total: 0, months: [], selectedMonth: "" });
    }

    const contracts = await Contract.find({ tenantId: req.user._id, status: "active" }).select("_id");
    const contractIds = contracts.map((c) => c._id);
    if (contractIds.length === 0) {
        return res.json({ invoices: [], page, totalPages: 0, total: 0, months: [], selectedMonth: "" });
    }

    // BR-09: Chỉ lấy hóa đơn thuộc hợp đồng của chính người thuê hiện tại, ẩn draft
    const baseFilter = {
        contractId: { $in: contractIds },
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
        const currentMonth = getCurrentMonth();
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

    const [invoices, total] = await Promise.all([
        query,
        Invoice.countDocuments(filter),
    ]);

    res.json({
        invoices,
        page,
        totalPages: Math.ceil(total / limit),
        total,
        months,
        selectedMonth,
    });
});

export const getInvoiceById = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new AppError("ID không hợp lệ", 400);
    }

    const { Invoice, Contract } = mongoose.models;
    if (!Invoice || !Contract) {
        throw new AppError("Không tìm thấy hóa đơn", 404);
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw new AppError("Không tìm thấy hóa đơn", 404);

    if (req.user.role === "tenant") {
        const isOwnerTenant = invoice.tenantId?.toString() === req.user._id.toString();
        const hasMyContract = await Contract.exists({
            _id: invoice.contractId,
            tenantId: req.user._id,
            status: "active",
        });
        if (!isOwnerTenant || !hasMyContract) {
            throw new AppError("Bạn không có quyền xem hóa đơn này", 403);
        }
        if (!VISIBLE_STATUSES.includes(invoice.status)) {
            throw new AppError("Không tìm thấy hóa đơn", 404);
        }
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
