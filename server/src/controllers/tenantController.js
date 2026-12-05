import mongoose from "mongoose";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import NonRenewalRequest from "../models/NonRenewalRequest.js";
import asyncHandler from "../utils/asyncHandler.js";
import { expirePastContracts } from "./contractController.js";
import { getNonRenewalPolicy } from "./nonRenewalController.js";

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
    const ContractModel = mongoose.models.Contract;
    if (!ContractModel) {
        return res.json({ contracts: [], contract: null });
    }

    const query = ContractModel.find({ tenantId: req.user._id, status: "active" }).sort({ createdAt: -1 });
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
        const [unpaidRows, nonRenewalDocs] = await Promise.all([
            Invoice.aggregate([
                { $match: { contractId: { $in: contractIds }, status: "issued" } },
                {
                    $group: {
                        _id: "$contractId",
                        count: { $sum: 1 },
                        total: { $sum: "$total" },
                    },
                },
            ]),
            NonRenewalRequest.find({ contractId: { $in: contractIds }, tenantId: req.user._id })
                .sort({ createdAt: -1 })
                .lean(),
        ]);

        const unpaidMap = new Map(
            unpaidRows.map((row) => [
                String(row._id),
                { count: row.count || 0, total: row.total || 0 },
            ])
        );
        const latestRequestMap = new Map();
        for (const reqDoc of nonRenewalDocs) {
            const key = String(reqDoc.contractId);
            if (!latestRequestMap.has(key)) {
                latestRequestMap.set(key, reqDoc);
            }
        }

        contracts = docs.map((c) => {
            const unpaid = unpaidMap.get(String(c._id)) || { count: 0, total: 0 };
            return {
                ...c,
                unpaidInvoicesCount: unpaid.count,
                unpaidInvoicesTotal: unpaid.total,
                nonRenewalRequest: latestRequestMap.get(String(c._id)) || null,
            };
        });
    }

    res.json({
        contracts,
        contract: contracts[0] || null,
        nonRenewalPolicy: getNonRenewalPolicy(),
    });
});
