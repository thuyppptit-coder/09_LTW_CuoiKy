// Định nghĩa chung về hạn thanh toán:
// hạn = dueDate, nếu không có thì ngày phát hành + 7 ngày; quá hạn khi hạn < hôm nay (giờ Việt Nam)
export const DEFAULT_DUE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

// Trả về ngày hạn ở 0 giờ UTC (cùng kiểu lưu với dueDate), hoặc null nếu chưa phát hành
export const getEffectiveDueDate = ({ dueDate, issuedAt }) => {
    if (dueDate) return new Date(dueDate);
    if (!issuedAt) return null;
    const fallback = new Date(new Date(issuedAt).getTime() + DEFAULT_DUE_DAYS * DAY_MS);
    fallback.setUTCHours(0, 0, 0, 0);
    return fallback;
};
