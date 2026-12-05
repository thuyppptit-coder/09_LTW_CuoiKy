// Khi chạy dev mà quên tạo client/.env thì vẫn gọi được server local
const API_URL =
    import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:5000/api" : "");

// Gọi API, tự gắn token, ném lỗi kèm message từ server
const api = async (path, { method = "GET", body, isFormData = false, signal } = {}) => {
    const token = localStorage.getItem("token");

    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body && !isFormData) headers["Content-Type"] = "application/json";

    const res = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
        signal,
    });

    const data = await res.json().catch(() => ({}));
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
        const error = new Error(data.message || "Có lỗi xảy ra");
        error.status = res.status;
        throw error;
    }
    return data;
};

export default api;