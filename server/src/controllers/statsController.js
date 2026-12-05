import Invoice from "../models/Invoice.js";
import Room from "../models/Room.js";
import Building from "../models/Building.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { findBillableRooms } from "../utils/billing.js";
import { getOwnerRoomIds } from "../utils/ownership.js";
import { currentYearVn } from "../utils/vnTime.js";
import { expirePastContracts } from "./contractController.js";

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DUE_DAYS = 7; // khớp invoiceController: hóa đơn cũ không có hạn thì coi hạn = ngày phát hành + 7 ngày

// 0 giờ UTC của ngày hôm nay theo giờ Việt Nam (cùng kiểu lưu với dueDate: ngày ở 0 giờ UTC)
const getTodayVnUtc = () => {
    const vnNow = new Date(Date.now() + VN_OFFSET_MS);
    return new Date(Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate()));
};

export const getSummary = asyncHandler(async (req, res) => {
    // Cập nhật hợp đồng quá hạn và trạng thái phòng trước khi đếm
    await expirePastContracts();

    const rooms = { available: 0, occupied: 0, maintenance: 0 };
    const roomIds = await getOwnerRoomIds(req.user._id);

    const counts = await Room.aggregate([
        { $match: { _id: { $in: roomIds } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    counts.forEach(({ _id, count }) => {
        if (_id in rooms) rooms[_id] = count;
    });

    const overdueRooms = (await Invoice.distinct("roomId", { status: "issued", roomId: { $in: roomIds } })).length;

    res.json({ rooms, overdueRooms });
});

// Phòng đang nợ = còn hóa đơn đã phát hành mà chưa thu.
// Trong đó hóa đơn "quá hạn" là hóa đơn có hạn thanh toán trước hôm nay.
export const getOverdue = asyncHandler(async (req, res) => {
    const today = getTodayVnUtc();
    const roomIds = await getOwnerRoomIds(req.user._id);

    const overdue = await Invoice.aggregate([
        { $match: { status: "issued", roomId: { $in: roomIds } } },
        {
            // Hạn thực tế: dueDate nếu có, không thì ngày phát hành + 7 ngày
            $addFields: {
                effectiveDue: {
                    $ifNull: ["$dueDate", { $add: ["$issuedAt", DEFAULT_DUE_DAYS * DAY_MS] }],
                },
            },
        },
        { $sort: { month: 1 } },
        {
            $group: {
                _id: "$roomId",
                totalDebt: { $sum: "$total" },
                invoiceCount: { $sum: 1 },
                months: { $push: "$month" },
                overdueCount: {
                    $sum: { $cond: [{ $lt: ["$effectiveDue", today] }, 1, 0] },
                },
                overdueAmount: {
                    $sum: { $cond: [{ $lt: ["$effectiveDue", today] }, "$total", 0] },
                },
                earliestDue: { $min: "$effectiveDue" },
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
                overdueCount: 1,
                overdueAmount: 1,
                earliestDue: 1,
            },
        },
        // Phòng quá hạn lên trước (nợ quá hạn nhiều nhất trước), sau đó đến tổng nợ
        { $sort: { overdueAmount: -1, totalDebt: -1 } },
    ]);

    res.json({ overdue });
});

export const getRevenue = asyncHandler(async (req, res) => {
    const year = String(req.query.year || currentYearVn());
    if (!/^\d{4}$/.test(year)) {
        throw new AppError("year phải gồm 4 chữ số", 400);
    }

    const roomIds = await getOwnerRoomIds(req.user._id);

    const rows = await Invoice.aggregate([
        { $match: { status: "paid", roomId: { $in: roomIds }, month: { $regex: `^${year}-` } } },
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
    const roomIds = await getOwnerRoomIds(req.user._id);
    const match = { roomId: { $in: roomIds } };
    if (hasMonth) match.month = { $lt: req.query.month };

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
            ? Invoice.find({ month: req.query.month, roomId: { $in: roomIds } })
                  .select("roomId status electricOld waterOld electricNew waterNew total")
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
                electricOld: inv.electricOld,
                waterOld: inv.waterOld,
                electricNew: inv.electricNew,
                waterNew: inv.waterNew,
                total: inv.total,
            },
        ])
    );

    res.json({ readings, existingInvoices });
});

// GET /api/stats/billable-rooms?month=2026-12 (owner)
// Các phòng của chủ trọ có hợp đồng giao với tháng đó (kể cả hợp đồng đã kết thúc hoặc hết hạn),
// để nhập được chỉ số tháng cuối khi phòng đã về trạng thái Trống.
export const getBillableRooms = asyncHandler(async (req, res) => {
    const month = req.query.month;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || "")) {
        throw new AppError("Tháng phải có dạng YYYY-MM", 400);
    }
    const buildingIds = await Building.find({ ownerId: req.user._id }).distinct("_id");
    const roomIds = await Room.find({ buildingId: { $in: buildingIds } }).distinct("_id");
    const data = await findBillableRooms(roomIds, month);
    res.json({ data });
});