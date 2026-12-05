// Nơi duy nhất đọc VITE_API_URL. Chỉ khi chạy dev mới tự dùng server local.
const configured = import.meta.env.VITE_API_URL?.trim();

export const API_URL = (
    configured || (import.meta.env.DEV ? "http://localhost:5000/api" : "")
).replace(/\/+$/, "");

// http://localhost:5000/api -> http://localhost:5000 (dùng cho ảnh /uploads)
export const SERVER_URL = API_URL.replace(/\/api$/, "");
