import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getOverview = asyncHandler(async (req, res) => {
    const Contract = mongoose.models.Contract;
    if (!Contract) {
        return res.json({ contracts: [], contract: null });
    }

    const query = Contract.find({ tenantId: req.user._id, status: "active" }).sort({ createdAt: -1 });
    if (mongoose.models.Room) {
        query.populate(
            mongoose.models.Building
                ? { path: "roomId", populate: { path: "buildingId" } }
                : { path: "roomId" }
        );
    }

    const docs = await query.lean();

    let contracts = docs;
    if (docs.length > 0) {
        const contractIds = docs.map((c) => c._id);
        const unpaidRows = await Invoice.aggregate([
            { $match: { contractId: { $in: contractIds }, status: "issued" } },
            { $group: { _id: "$contractId", count: { $sum: 1 } } },
        ]);
        const unpaidMap = new Map(unpaidRows.map((row) => [String(row._id), row.count]));
        contracts = docs.map((c) => ({
            ...c,
            unpaidInvoicesCount: unpaidMap.get(String(c._id)) || 0,
        }));
    }

    res.json({ contracts, contract: contracts[0] || null });
});
