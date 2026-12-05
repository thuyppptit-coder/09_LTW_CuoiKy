import path from "node:path";
import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import dotenv from "dotenv";
import AppError from "../utils/AppError.js";

dotenv.config();

const hasCloudinaryConfig = () =>
    Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
            process.env.CLOUDINARY_API_KEY &&
            process.env.CLOUDINARY_API_SECRET
    );

if (hasCloudinaryConfig()) {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });
}

// Chỉ cho 3 định dạng ảnh
const ALLOWED = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
};

const fileFilter = (req, file, cb) => {
    if (!ALLOWED[file.mimetype]) {
        return cb(new AppError("Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP", 400));
    }
    cb(null, true);
};

// Dùng memoryStorage để tương thích ổn định với multer v2 + cloudinary v2 (tránh lỗi multer-storage-cloudinary v4)
const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: { fileSize: 2 * 1024 * 1024, files: 3 }, // 2MB mỗi ảnh, tối đa 3 ảnh
});

const uploadBufferToCloudinary = (file) =>
    new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "quan-ly-nha-tro",
                resource_type: "image",
            },
            (err, result) => {
                if (err || !result?.secure_url) {
                    return reject(new AppError("Không thể tải ảnh lên Cloudinary, vui lòng thử lại", 500));
                }
                resolve(result.secure_url);
            }
        );
        stream.end(file.buffer);
    });

const saveBufferLocally = async (file) => {
    const ext = ALLOWED[file.mimetype] || "jpg";
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const uploadsDir = path.resolve("uploads");
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, filename), file.buffer);
    return `/uploads/${filename}`;
};

export const uploadRepairImages = async (files = []) => {
    if (!files || files.length === 0) return [];
    if (hasCloudinaryConfig()) {
        return Promise.all(files.map((file) => uploadBufferToCloudinary(file)));
    }
    // Ổ đĩa hosting là tạm thời: ở production không lưu cục bộ để tránh mất ảnh âm thầm
    if (process.env.NODE_ENV === "production") {
        throw new AppError("Chưa cấu hình Cloudinary nên không thể tải ảnh lên", 503);
    }
    return Promise.all(files.map((file) => saveBufferLocally(file)));
};

export default upload;
