// Giờ Việt Nam = UTC+7. Dùng chung để mọi nơi tính "tháng/năm hiện tại" giống nhau,
// không phụ thuộc múi giờ của máy chủ (Render chạy UTC).
export const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

// Tháng hiện tại theo giờ Việt Nam, dạng YYYY-MM
export const currentMonthVn = () =>
    new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 7);

// Năm hiện tại theo giờ Việt Nam, dạng YYYY
export const currentYearVn = () => currentMonthVn().slice(0, 4);
