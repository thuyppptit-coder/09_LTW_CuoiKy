import mongoose from "mongoose";

const buildingSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    electricPrice: { type: Number, required: true, min: 0 },
    waterPrice: { type: Number, required: true, min: 0 },
    serviceFee: { type: Number, default: 0, min: 0 },
    description: { type: String, default: "" },
    images: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model("Building", buildingSchema);