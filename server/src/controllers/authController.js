import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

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

    // Không nhận role từ client, tránh tự đăng ký làm chủ trọ.
    // Tài khoản chủ trọ tạo bằng seed.
    const user = await User.create({ name, email, password, phone, role: "tenant" });

    res.status(201).json({ token: signToken(user), user: toUserResponse(user) });
});

// POST /api/auth/login  (công khai)
export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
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
    if (!currentPassword || !newPassword) {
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
    const { password } = req.body || {};
    if (!password) {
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

    const Contract = mongoose.models.Contract;
    if (Contract && (await Contract.exists({ tenantId: user._id, status: "active" }))) {
        throw new AppError("Không thể xóa tài khoản khi vẫn còn hợp đồng thuê đang hiệu lực", 409);
    }

    await user.deleteOne();
    res.json({ message: "Đã xóa tài khoản thành công" });
});