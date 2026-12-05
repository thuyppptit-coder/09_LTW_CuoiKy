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
    hasUnpaidDebt: { type: Boolean, default: false },
    unpaidDebtCount: { type: Number, min: 0, default: 0 },
    unpaidDebtTotal: { type: Number, min: 0, default: 0 },
    debtMarkedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
contractSchema.index({ roomId: 1, startDate: 1, endDate: 1, status: 1 });

export default mongoose.model("Contract", contractSchema);