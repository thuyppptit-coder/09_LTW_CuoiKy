// VITE_API_URL = http://localhost:5000/api -> lấy phần gốc http://localhost:5000
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

export const imageUrl = (path, width) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) {
        if (width && path.includes("res.cloudinary.com") && path.includes("/image/upload/")) {
            if (/\/image\/upload\/[^/]*w_\d+/.test(path)) {
                return path.replace(/(\/image\/upload\/[^/]*)w_\d+/, `$1w_${width}`);
            }
            return path.replace("/image/upload/", `/image/upload/f_auto,q_auto:good,w_${width}/`);
        }
        return path;
    }
    return `${SERVER_URL}${path}`;
};
