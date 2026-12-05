import mongoose from "mongoose";

const contractSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    rent: { type: Number, required: true, min: 0 },
    deposit: { type: Number, required: true, min: 0, default: 0 },
    nextRent: { type: Number, min: 0 },
    nextRentFrom: {
      type: String,
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, "Tháng áp dụng giá mới phải có dạng YYYY-MM"],
    },
    depositDeduction: { type: Number, min: 0, default: 0 },
    depositNote: { type: String, trim: true, default: "" },
    depositRefund: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ["active", "ended", "expired"],
      default: "active",
    },
    // Chủ trọ bật thì người thuê mới được tự kết thúc hợp đồng
    tenantEndAllowed: { type: Boolean, default: false },
    hasOutstandingDebt: { type: Boolean, default: false },
    unpaidDebtCount: { type: Number, min: 0, default: 0 },
    unpaidDebtTotal: { type: Number, min: 0, default: 0 },
    debtMarkedAt: { type: Date, default: null },
    renewalCount: { type: Number, min: 0, default: 0 },
    auditLogs: {
      type: [
        new mongoose.Schema(
          {
            action: {
              type: String,
              enum: ["auto_renewed", "expired", "ended"],
              required: true,
            },
            fromStatus: { type: String, default: null },
            toStatus: { type: String, required: true },
            actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
            actorRole: { type: String, enum: ["tenant", "owner", "system"], default: "system" },
            note: { type: String, trim: true, default: "" },
            at: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { timestamps: true }
);
contractSchema.index({ roomId: 1, startDate: 1, endDate: 1, status: 1 });

export default mongoose.model("Contract", contractSchema);