// CLIENT_URL nhận nhiều địa chỉ, cách nhau bằng dấu phẩy; dấu * khớp một đoạn tên miền
// (dùng cho link preview Vercel), ví dụ:
// CLIENT_URL=https://nha-tro.vercel.app,https://nha-tro-*-nhom114.vercel.app
const normalize = (url) => url.trim().replace(/\/+$/, "").toLowerCase();

const toMatcher = (pattern) => {
    const source = pattern
        .split("*")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("[a-z0-9-]+");
    return new RegExp(`^${source}$`);
};

export const createCorsOptions = (clientUrl = "http://localhost:5173") => {
    const matchers = clientUrl.split(",").map(normalize).filter(Boolean).map(toMatcher);
    return {
        // Không có origin (curl, Postman) thì cho qua; origin lạ thì không gắn header CORS
        origin: (origin, callback) =>
            callback(null, !origin || matchers.some((matcher) => matcher.test(normalize(origin)))),
    };
};
