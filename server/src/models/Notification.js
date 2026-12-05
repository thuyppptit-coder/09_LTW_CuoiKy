import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ["invoice", "repair", "contract", "system"],
      required: true,
      default: "system",
    },
    severity: {
      type: String,
      enum: ["normal", "important", "urgent"],
      required: true,
      default: "normal",
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    link: {
      type: String,
      trim: true,
      default: "",
    },
    dedupeKey: {
      type: String,
      trim: true,
    },
    // Giữ tương thích ngược cho dữ liệu cũ từ tính năng không gia hạn
    contractId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contract",
      default: null,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NonRenewalRequest",
      default: null,
    },
    message: {
      type: String,
      trim: true,
      default: "",
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    // Chỉ đặt expiresAt (+90 ngày) khi đã đọc; thông báo urgent chưa đọc KHÔNG bao giờ bị TTL xóa
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, category: 1, createdAt: -1 });
notificationSchema.index({ dedupeKey: 1 }, { unique: true, sparse: true });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Notification", notificationSchema);
