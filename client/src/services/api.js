import { API_URL } from "../utils/apiUrl";

// Gọi API, tự gắn token, ném lỗi kèm message từ server
// auth = false: gọi như khách, không gửi token
const api = async (path, { method = "GET", body, isFormData = false, signal, auth = true } = {}) => {
    if (!API_URL) throw new Error("Thiếu biến môi trường VITE_API_URL khi build client");
    const token = auth ? localStorage.getItem("token") : null;

    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body && !isFormData) headers["Content-Type"] = "application/json";

    const res = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
        signal,
    });

    const data = await res.json().catch((err) => {
        if (err.name === "AbortError") throw err;
        return null;
    });
    if (!res.ok) {
        // Token hết hạn/không hợp lệ giữa phiên: xóa token và đưa về trang đăng nhập.
        // Bỏ qua /auth/login (sai mật khẩu cũng là 401) và /auth/me (AuthContext tự xử lý).
        if (
            res.status === 401 &&
            token &&
            !path.startsWith("/auth/login") &&
            !path.startsWith("/auth/me") &&
            window.location.pathname !== "/login"
        ) {
            localStorage.removeItem("token");
            window.location.replace("/login");
        }
        const error = new Error(data?.message || "Có lỗi xảy ra");
        error.status = res.status;
        throw error;
    }
    // Mã 200 nhưng không phải JSON (vd: nhận nhầm index.html) thì báo lỗi, không im lặng
    if (data === null && res.status !== 204) {
        throw new Error("Phản hồi từ máy chủ không hợp lệ, hãy kiểm tra VITE_API_URL");
    }
    return data ?? {};
};

export default api;