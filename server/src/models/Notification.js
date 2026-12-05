import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "non_renewal_requested",
        "non_renewal_withdrawn",
        "non_renewal_acknowledged",
        "non_renewal_auto_acknowledged",
        "contract_auto_renewed",
        "contract_expired",
        "contract_expired_with_debt",
      ],
      required: true,
    },
    contractId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contract",
      required: true,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NonRenewalRequest",
      default: null,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    metadata: {
      unpaidInvoicesCount: { type: Number, min: 0, default: 0 },
      unpaidInvoicesTotal: { type: Number, min: 0, default: 0 },
      roomName: { type: String, default: "" },
      tenantName: { type: String, default: "" },
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
