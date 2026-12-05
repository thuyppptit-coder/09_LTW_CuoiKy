// Quy tắc kiểm tra email và số điện thoại dùng chung ở server (khớp với form phía client)

// Email: có dạng a@b.c, không chứa khoảng trắng, tối đa 254 ký tự (giới hạn của chuẩn RFC 5321)
export const isValidEmail = (value) =>
    typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// Bỏ mọi khoảng trắng trong số điện thoại ("090 123 4567" -> "0901234567"); giá trị không phải chuỗi giữ nguyên
export const normalizePhone = (value) =>
    typeof value === "string" ? value.replace(/\s+/g, "") : value;

// 10 số, bắt đầu bằng 0, không được là 0 theo sau bởi 9 chữ số giống nhau (vd 0111111111)
export const isValidPhone = (value) =>
    typeof value === "string" && /^0\d{9}$/.test(value) && !/^0(\d)\1{8}$/.test(value);
