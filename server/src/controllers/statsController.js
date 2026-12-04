import Invoice from "../models/Invoice.js";
import Room from "../models/Room.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getSummary = asyncHandler(async (req, res) => {
    const rooms = { available: 0, occupied: 0, maintenance: 0 };

    const counts = await Room.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    counts.forEach(({ _id, count }) => {
        if (_id in rooms) rooms[_id] = count;
    });

    const overdueRooms = (await Invoice.distinct("roomId", { status: "issued" })).length;

    res.json({ rooms, overdueRooms });
});

export const getOverdue = asyncHandler(async (req, res) => {
    const overdue = await Invoice.aggregate([
        { $match: { status: "issued" } },
        { $sort: { month: 1 } },
        {
            $group: {
                _id: "$roomId",
                totalDebt: { $sum: "$total" },
                invoiceCount: { $sum: 1 },
                months: { $push: "$month" },
            },
        },
        {
            $lookup: {
                from: "rooms",
                localField: "_id",
                foreignField: "_id",
                as: "room",
            },
        },
        { $unwind: { path: "$room", preserveNullAndEmptyArrays: true } },
        {
            $project: {
                _id: 0,
                roomId: "$_id",
                roomName: "$room.name",
                totalDebt: 1,
                invoiceCount: 1,
                months: 1,
            },
        },
        { $sort: { totalDebt: -1 } },
    ]);

    res.json({ overdue });
});

export const getRevenue = asyncHandler(async (req, res) => {
    const year = String(req.query.year || new Date().getFullYear());
    if (!/^\d{4}$/.test(year)) {
        throw new AppError("year phải gồm 4 chữ số", 400);
    }

    const rows = await Invoice.aggregate([
        { $match: { status: "paid", month: { $regex: `^${year}-` } } },
        {
            $group: {
                _id: "$month",
                revenue: { $sum: "$total" },
                invoiceCount: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    const byMonth = Object.fromEntries(rows.map((r) => [r._id, r]));
    const months = Array.from({ length: 12 }, (_, i) => {
        const month = `${year}-${String(i + 1).padStart(2, "0")}`;
        return {
            month,
            revenue: byMonth[month]?.revenue || 0,
            invoiceCount: byMonth[month]?.invoiceCount || 0,
        };
    });

    res.json({
        year: Number(year),
        totalRevenue: months.reduce((sum, m) => sum + m.revenue, 0),
        months,
    });
});

// GET /api/stats/latest-readings?month=2026-12 (owner)
// Chỉ số điện/nước mới nhất của các tháng TRƯỚC `month`, theo từng phòng,
// kèm danh sách phòng đã có hóa đơn ngay trong `month` để UI tránh nhập trùng.
export const getLatestReadings = asyncHandler(async (req, res) => {
    const hasMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month || "");
    const match = hasMonth ? { month: { $lt: req.query.month } } : {};

    const [rows, monthInvoices] = await Promise.all([
        Invoice.aggregate([
            { $match: match },
            { $sort: { month: -1 } },
            {
                $group: {
                    _id: "$roomId",
                    electricOld: { $first: "$electricNew" },
                    waterOld: { $first: "$waterNew" },
                },
            },
        ]),
        hasMonth
            ? Invoice.find({ month: req.query.month })
                  .select("roomId status electricNew waterNew total")
                  .lean()
            : [],
    ]);

    const readings = Object.fromEntries(
        rows.map((r) => [String(r._id), { electricOld: r.electricOld, waterOld: r.waterOld }])
    );
    const existingInvoices = Object.fromEntries(
        monthInvoices.map((inv) => [
            String(inv.roomId),
            {
                _id: inv._id,
                status: inv.status,
                electricNew: inv.electricNew,
                waterNew: inv.waterNew,
                total: inv.total,
            },
        ])
    );

    res.json({ readings, existingInvoices });
});