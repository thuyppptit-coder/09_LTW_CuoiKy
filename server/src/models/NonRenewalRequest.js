import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["created", "acknowledged", "auto_acknowledged", "withdrawn"],
      required: true,
    },
    fromStatus: {
      type: String,
      enum: ["pending", "acknowledged", "withdrawn", null],
      default: null,
    },
    toStatus: {
      type: String,
      enum: ["pending", "acknowledged", "withdrawn"],
      required: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actorRole: {
      type: String,
      enum: ["tenant", "owner", "system"],
      required: true,
    },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const nonRenewalRequestSchema = new mongoose.Schema(
  {
    contractId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contract",
      required: true,
      index: true,
    },
    contractEndDate: {
      type: Date,
      required: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, "Lý do không được vượt quá 500 ký tự"],
      default: "",
    },
    expectedMoveOutDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ["pending", "acknowledged", "withdrawn"],
      default: "pending",
      index: true,
    },
    requestedAt: { type: Date, default: Date.now },
    acknowledgedAt: { type: Date, default: null },
    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    acknowledgementNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    autoAcknowledged: { type: Boolean, default: false },
    withdrawnAt: { type: Date, default: null },
    unpaidInvoicesCountAtRequest: { type: Number, min: 0, default: 0 },
    unpaidInvoicesTotalAtRequest: { type: Number, min: 0, default: 0 },
    auditLogs: { type: [auditLogSchema], default: [] },
  },
  { timestamps: true }
);

// Mỗi hợp đồng tối đa 1 yêu cầu pending hoặc acknowledged trong cùng kỳ endDate
nonRenewalRequestSchema.index(
  { contractId: 1, contractEndDate: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["pending", "acknowledged"] } },
  }
);
nonRenewalRequestSchema.index({ tenantId: 1, createdAt: -1 });

export default mongoose.model("NonRenewalRequest", nonRenewalRequestSchema);
