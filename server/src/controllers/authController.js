import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import RepairRequest from "../models/RepairRequest.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { isValidEmail, isValidPhone, normalizePhone } from "../utils/validators.js";

// Payload chỉ chứa id và role, không có email hay mật khẩu
const signToken = (user) =>
    jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    });

const toUserResponse = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
});

// POST /api/auth/register  (công khai)
export const register = asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body;

    // Chỉ nhận chuỗi: chặn payload dạng object (NoSQL Injection) và báo lỗi rõ ràng thay vì lỗi ép kiểu
    if (typeof name !== "string" || !name.trim()) {
        throw new AppError("Vui lòng nhập họ tên", 400);
    }
    if (typeof email !== "string" || !email.trim()) {
        throw new AppError("Vui lòng nhập email", 400);
    }
    if (!isValidEmail(email.trim())) {
        throw new AppError("Email không đúng định dạng", 400);
    }
    if (typeof password !== "string" || password.length < 6) {
        throw new AppError("Mật khẩu tối thiểu 6 ký tự", 400);
    }

    // SĐT không bắt buộc, nhưng đã nhập thì phải đúng định dạng
    let normalizedPhone;
    if (phone !== undefined && phone !== null && phone !== "") {
        normalizedPhone = normalizePhone(phone);
        if (!isValidPhone(normalizedPhone)) {
            throw new AppError("Số điện thoại phải gồm 10 số, bắt đầu bằng 0 và không lặp cùng một số", 400);
        }
    }

    // Không nhận role từ client, tránh tự đăng ký làm chủ trọ.
    // Tài khoản chủ trọ tạo bằng seed.
    const user = await User.create({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: normalizedPhone,
        role: "tenant",
    });

    res.status(201).json({ token: signToken(user), user: toUserResponse(user) });
});

// POST /api/auth/login  (công khai)
export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    // Bắt buộc là chuỗi để chặn NoSQL Injection kiểu { "$gt": "" }
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
        throw new AppError("Vui lòng nhập email và mật khẩu", 400);
    }

    const user = await User.findOne({ email }).select("+password");
    // Cùng một thông báo cho cả "sai email" và "sai mật khẩu" để không lộ email nào tồn tại
    if (!user || !(await user.comparePassword(password))) {
        throw new AppError("Email hoặc mật khẩu không đúng", 401);
    }

    res.json({ token: signToken(user), user: toUserResponse(user) });
});

// GET /api/auth/me  (cần đăng nhập)
export const getMe = asyncHandler(async (req, res) => {
    res.json({ user: toUserResponse(req.user) });
});

// PATCH /api/auth/change-password  (cần đăng nhập)
export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== "string" || typeof newPassword !== "string" || !currentPassword || !newPassword) {
        throw new AppError("Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới", 400);
    }
    if (newPassword.length < 6) {
        throw new AppError("Mật khẩu mới tối thiểu 6 ký tự", 400);
    }
    if (newPassword === currentPassword) {
        throw new AppError("Mật khẩu mới phải khác mật khẩu hiện tại", 400);
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await user.comparePassword(currentPassword))) {
        throw new AppError("Mật khẩu hiện tại không đúng", 400);
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: "Đổi mật khẩu thành công" });
});

// DELETE /api/auth/me  (cần đăng nhập)
export const deleteMe = asyncHandler(async (req, res) => {
    const { password } = req.body;
    if (typeof password !== "string" || !password) {
        throw new AppError("Vui lòng nhập mật khẩu để xác nhận xóa tài khoản", 400);
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) throw new AppError("Tài khoản không còn tồn tại", 404);

    if (!(await user.comparePassword(password))) {
        throw new AppError("Mật khẩu xác nhận không đúng", 400);
    }

    if (user.role === "owner") {
        throw new AppError("Không thể tự xóa tài khoản chủ trọ", 403);
    }

    if (await Contract.exists({ tenantId: user._id, status: "active" })) {
        throw new AppError("Không thể xóa tài khoản khi vẫn còn hợp đồng thuê đang hiệu lực", 409);
    }
    if (await Invoice.exists({ tenantId: user._id, status: { $in: ["draft", "issued"] } })) {
        throw new AppError("Không thể xóa tài khoản khi vẫn còn hóa đơn chưa thanh toán", 409);
    }

    const hasHistory =
        (await Contract.exists({ tenantId: user._id })) ||
        (await Invoice.exists({ tenantId: user._id })) ||
        (await RepairRequest.exists({ tenantId: user._id }));

    if (hasHistory) {
        // Xóa mềm: giữ tên và SĐT cho lịch sử của chủ trọ, khóa đăng nhập và giải phóng email
        user.deletedAt = new Date();
        user.email = `deleted_${user._id}@deleted.invalid`;
        user.password = randomUUID();
        await user.save();
    } else {
        await user.deleteOne();
    }
    res.json({ message: "Đã xóa tài khoản thành công" });
});