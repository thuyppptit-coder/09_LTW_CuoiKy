import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { isValidEmail, isValidPhone, normalizePhone } from "../utils/validators.js";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: [true, "Tên là bắt buộc"], trim: true },
        email: {
            type: String,
            required: [true, "Email là bắt buộc"],
            unique: true,
            lowercase: true,
            trim: true,
            validate: { validator: isValidEmail, message: "Email không đúng định dạng" },
        },
        password: {
            type: String,
            required: [true, "Mật khẩu là bắt buộc"],
            minlength: [6, "Mật khẩu tối thiểu 6 ký tự"],
            select: false, // mặc định không trả password khi truy vấn
        },
        phone: {
            type: String,
            trim: true,
            set: normalizePhone, // bỏ khoảng trắng trước khi kiểm tra
            // Không bắt buộc, nhưng đã nhập thì phải đúng
            validate: {
                validator: (value) => !value || isValidPhone(value),
                message: "Số điện thoại phải gồm 10 số, bắt đầu bằng 0 và không lặp cùng một số",
            },
        },
        role: { type: String, enum: ["owner", "tenant"], default: "tenant" },
        deletedAt: { type: Date, default: null }, // tài khoản đã xóa mềm (còn lịch sử thuê)
    },
    { timestamps: true }
);

// Tự mã hóa mật khẩu trước khi lưu (chỉ khi password bị đổi)
userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    this.password = await bcrypt.hash(this.password, 10);
});

// So sánh mật khẩu nhập vào với bản đã mã hóa
userSchema.methods.comparePassword = function (plain) {
    return bcrypt.compare(plain, this.password);
};

export default mongoose.model("User", userSchema);