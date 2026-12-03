import mongoose from "mongoose";
import Contract from "../models/Contract.js";
import asyncHandler from "../utils/asyncHandler.js";
import { expirePastContracts } from "./contractController.js";

export const getActiveContracts = asyncHandler(async (req, res) => {
    await expirePastContracts();
    const contracts = await Contract.find({ tenantId: req.user._id, status: "active" })
        .populate({
            path: "roomId",
            populate: { path: "buildingId", select: "name address images" },
        })
        .sort({ startDate: 1 });
    res.json({ data: contracts });
});

export const getOverview = asyncHandler(async (req, res) => {
    await expirePastContracts();
    const Contract = mongoose.models.Contract;
    if (!Contract) {
        return res.json({ contract: null });
    }

    const query = Contract.findOne({ tenantId: req.user._id, status: "active" });
    if (mongoose.models.Room) {
        query.populate(
            mongoose.models.Building
                ? { path: "roomId", populate: { path: "buildingId" } }
                : { path: "roomId" }
        );
    }

    const contract = await query;
    res.json({ contract });
});
