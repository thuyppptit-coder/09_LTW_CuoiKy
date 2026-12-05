// Cùng quy tắc với getEffectiveRent ở server, tính tháng theo giờ Việt Nam (UTC+7)
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const currentMonthVn = () =>
    new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 7);

export const getCurrentRent = (contract) =>
    contract?.nextRent != null && contract.nextRentFrom && contract.nextRentFrom <= currentMonthVn()
        ? contract.nextRent
        : contract?.rent;

// Có giá mới đã lên lịch nhưng chưa tới tháng áp dụng
export const hasUpcomingRent = (contract) =>
    contract?.nextRent != null && Boolean(contract.nextRentFrom) && contract.nextRentFrom > currentMonthVn();
