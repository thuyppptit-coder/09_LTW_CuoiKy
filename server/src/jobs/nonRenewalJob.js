import mongoose from "mongoose";
import cron from "node-cron";
import Building from "../models/Building.js";
import Contract from "../models/Contract.js";
import NonRenewalRequest from "../models/NonRenewalRequest.js";
import Notification from "../models/Notification.js";
import Room from "../models/Room.js";
import {
  formatVnd,
  getNonRenewalPolicy,
  getRemainingDaysUntil,
  getUnpaidInvoicesSummary,
  getUtcStartOfDay,
} from "../controllers/nonRenewalController.js";

const executeWithOptionalTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    // Fallback an toàn nếu chạy trên MongoDB standalone (không bật replica set)
    if (err?.code === 20 || /Transaction numbers are only allowed/i.test(err?.message || "")) {
      return await work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

const runAutoApproveStep = async (now, session) => {
  const { autoApproveDays } = getNonRenewalPolicy();
  const pendingQuery = NonRenewalRequest.find({ status: "pending" });
  if (session) pendingQuery.session(session);
  const pendingRequests = await pendingQuery;

  let autoApprovedCount = 0;

  for (const reqDoc of pendingRequests) {
    const contractQuery = Contract.findById(reqDoc.contractId).select("status endDate roomId");
    if (session) contractQuery.session(session);
    const contract = await contractQuery;

    if (!contract || contract.status !== "active" || !contract.endDate) continue;

    const remainingDays = getRemainingDaysUntil(contract.endDate, now);
    if (remainingDays > autoApproveDays) continue;

    // Atomic + idempotent update: chỉ đổi nếu vẫn đang pending
    const updateRes = await NonRenewalRequest.updateOne(
      { _id: reqDoc._id, status: "pending" },
      {
        $set: {
          status: "approved",
          autoApproved: true,
          decidedAt: now,
          decisionNote: `Tự động duyệt do chủ trọ chưa phản hồi trước ngày hết hạn ${autoApproveDays} ngày.`,
        },
        $push: {
          auditLogs: {
            action: "auto_approved",
            fromStatus: "pending",
            toStatus: "approved",
            actorId: null,
            actorRole: "system",
            note: `Tự động duyệt khi còn ${Math.max(remainingDays, 0)} ngày trước hạn.`,
            at: now,
          },
        },
      },
      session ? { session } : {}
    );

    if (updateRes.modifiedCount === 1) {
      autoApprovedCount += 1;
      const roomQuery = Room.findById(reqDoc.roomId).select("name");
      if (session) roomQuery.session(session);
      const room = await roomQuery;

      await Notification.create(
        [
          {
            recipientId: reqDoc.ownerId,
            type: "non_renewal_auto_approved",
            contractId: reqDoc.contractId,
            requestId: reqDoc._id,
            message: `Yêu cầu không gia hạn phòng ${room?.name || ""} đã được hệ thống tự động duyệt do quá hạn phản hồi.`,
            metadata: {
              unpaidInvoicesCount: reqDoc.unpaidInvoicesCountAtRequest || 0,
              unpaidInvoicesTotal: reqDoc.unpaidInvoicesTotalAtRequest || 0,
              roomName: room?.name || "",
              tenantName: "",
            },
          },
        ],
        session ? { session } : {}
      );
    }
  }

  return autoApprovedCount;
};

const runExpireContractsStep = async (now, session) => {
  const startOfToday = getUtcStartOfDay(now);
  const expiredQuery = Contract.find({
    status: "active",
    endDate: { $lt: startOfToday },
  }).select("_id roomId tenantId endDate endedAt");
  if (session) expiredQuery.session(session);
  const expiredContracts = await expiredQuery;

  let expiredCount = 0;
  let debtMarkedCount = 0;
  let roomsReleasedCount = 0;

  for (const contract of expiredContracts) {
    const unpaidSummary = await getUnpaidInvoicesSummary(contract._id, session);
    const hasDebt = unpaidSummary.count > 0;

    // Atomic + idempotent update: chỉ chuyển nếu vẫn đang active
    const updateRes = await Contract.updateOne(
      { _id: contract._id, status: "active" },
      {
        $set: {
          status: "expired",
          endedAt: contract.endedAt || now,
          hasUnpaidDebt: hasDebt,
          unpaidDebtCount: unpaidSummary.count,
          unpaidDebtTotal: unpaidSummary.total,
          debtMarkedAt: hasDebt ? now : null,
        },
      },
      session ? { session } : {}
    );

    if (updateRes.modifiedCount !== 1) continue;
    expiredCount += 1;
    if (hasDebt) debtMarkedCount += 1;

    // Chỉ chuyển phòng sang available nếu không còn hợp đồng active nào khác của phòng
    const anotherActiveQuery = Contract.exists({
      roomId: contract.roomId,
      status: "active",
      startDate: { $lte: now },
      endDate: { $gte: startOfToday },
    });
    if (session) anotherActiveQuery.session(session);
    const hasAnotherActive = await anotherActiveQuery;

    if (!hasAnotherActive) {
      const roomRes = await Room.updateOne(
        { _id: contract.roomId, status: "occupied" },
        { $set: { status: "available" } },
        session ? { session } : {}
      );
      if (roomRes.modifiedCount === 1) {
        roomsReleasedCount += 1;
      }
    }

    if (hasDebt) {
      const roomQuery = Room.findById(contract.roomId).select("name buildingId");
      if (session) roomQuery.session(session);
      const room = await roomQuery;

      const buildingQuery = room
        ? Building.findById(room.buildingId).select("ownerId")
        : null;
      if (buildingQuery && session) buildingQuery.session(session);
      const building = buildingQuery ? await buildingQuery : null;

      if (building?.ownerId) {
        await Notification.create(
          [
            {
              recipientId: building.ownerId,
              type: "contract_expired_with_debt",
              contractId: contract._id,
              requestId: null,
              message: `Hợp đồng phòng ${room?.name || ""} đã hết hạn và được đánh dấu CÒN NỢ (${unpaidSummary.count} hóa đơn chưa thanh toán, tổng ${formatVnd(unpaidSummary.total)}) để đối soát lúc trả phòng.`,
              metadata: {
                unpaidInvoicesCount: unpaidSummary.count,
                unpaidInvoicesTotal: unpaidSummary.total,
                roomName: room?.name || "",
                tenantName: "",
              },
            },
          ],
          session ? { session } : {}
        );
      }
    }
  }

  return { expiredCount, debtMarkedCount, roomsReleasedCount };
};

export const runNonRenewalDailyJob = async () => {
  const now = new Date();
  return executeWithOptionalTransaction(async (session) => {
    const autoApprovedCount = await runAutoApproveStep(now, session);
    const expireStats = await runExpireContractsStep(now, session);
    return { autoApprovedCount, ...expireStats };
  });
};

export const startNonRenewalCronJob = () => {
  const schedule = process.env.NON_RENEWAL_CRON || "5 0 * * *";
  const task = cron.schedule(schedule, async () => {
    try {
      const stats = await runNonRenewalDailyJob();
      console.log("[NonRenewalCron] Done:", stats);
    } catch (error) {
      console.error("[NonRenewalCron] Error:", error);
    }
  });
  return task;
};
