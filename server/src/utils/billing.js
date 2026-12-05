import Contract from "../models/Contract.js";
import Room from "../models/Room.js";

// [đầu tháng, đầu tháng sau) theo UTC
export const getMonthRange = (month) => {
    const [year, mon] = month.split("-").map(Number);
    return {
        start: new Date(Date.UTC(year, mon - 1, 1)),
        end: new Date(Date.UTC(year, mon, 1)),
    };
};

// Hợp đồng kết thúc sớm thì lấy endedAt, không thì endDate
const effectiveEnd = (contract) => contract.endedAt ?? contract.endDate;

// Hợp đồng giao với tháng cần lập hóa đơn, kể cả ended/expired.
// Ưu tiên active, rồi đến hợp đồng bắt đầu muộn nhất.
export const findBillableContract = async (roomId, month) => {
    const { start, end } = getMonthRange(month);
    const contracts = await Contract.find({ roomId, startDate: { $lt: end } }).sort({ startDate: -1 });
    const overlapping = contracts.filter((c) => effectiveEnd(c) >= start);
    return overlapping.find((c) => c.status === "active") ?? overlapping[0] ?? null;
};

// Các phòng (trong roomIds) có hợp đồng giao với tháng
export const findBillableRooms = async (roomIds, month) => {
    const { start, end } = getMonthRange(month);
    const contracts = await Contract.find({
        roomId: { $in: roomIds },
        startDate: { $lt: end },
    }).select("roomId endDate endedAt");
    const billableIds = [
        ...new Set(contracts.filter((c) => effectiveEnd(c) >= start).map((c) => String(c.roomId))),
    ];
    return Room.find({ _id: { $in: billableIds } }).sort({ name: 1 }).lean();
};