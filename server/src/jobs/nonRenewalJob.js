import mongoose from "mongoose";
import cron from "node-cron";
import Building from "../models/Building.js";
import Contract from "../models/Contract.js";
import NonRenewalRequest from "../models/NonRenewalRequest.js";
import Notification from "../models/Notification.js";
import Room from "../models/Room.js";
import {
  addMonthsToDate,
  formatVnDate,
  formatVnd,
  getNonRenewalPolicy,
  getRemainingDaysVn,
  getUnpaidInvoicesSummary,
  getVnDayIndex,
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
    // Fallback an toàn nếu chạy trên MongoDB standalone không bật replica set
    if (err?.code === 20 || /Transaction numbers are only allowed/i.test(err?.message || "")) {
      return await work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

// Việc 1: Tự động xác nhận các yêu cầu pending đã tới ngưỡng AUTO_ACK_DAYS
const autoAcknowledgePendingRequests = async (now) => {
  const { autoAckDays } = getNonRenewalPolicy();
  const pendingRequests = await NonRenewalRequest.find({ status: "pending" }).select("_id contractId");
  let autoAcknowledgedCount = 0;

  for (const item of pendingRequests) {
    const done = await executeWithOptionalTransaction(async (session) => {
      const reqQuery = NonRenewalRequest.findById(item._id);
      if (session) reqQuery.session(session);
      const reqDoc = await reqQuery;
      if (!reqDoc || reqDoc.status !== "pending") return false;

      const contractQuery = Contract.findById(reqDoc.contractId).select("status endDate roomId");
      if (session) contractQuery.session(session);
      const contract = await contractQuery;
      if (!contract || contract.status !== "active" || !contract.endDate) return false;

      const remainingDays = getRemainingDaysVn(contract.endDate, now);
      if (remainingDays > autoAckDays) return false;

      const updateRes = await NonRenewalRequest.updateOne(
        { _id: reqDoc._id, status: "pending" },
        {
          $set: {
            status: "acknowledged",
            autoAcknowledged: true,
            acknowledgedAt: now,
            acknowledgementNote: `Hệ thống tự động xác nhận trước ngày hết hạn ${autoAckDays} ngày.`,
          },
          $push: {
            auditLogs: {
              action: "auto_acknowledged",
              fromStatus: "pending",
              toStatus: "acknowledged",
              actorId: null,
              actorRole: "system",
              note: `Tự động xác nhận khi còn ${Math.max(remainingDays, 0)} ngày trước hạn.`,
              at: now,
            },
          },
        },
        session ? { session } : {}
      );

      if (updateRes.modifiedCount !== 1) return false;

      const roomQuery = Room.findById(reqDoc.roomId).select("name");
      if (session) roomQuery.session(session);
      const room = await roomQuery;
      const roomName = room?.name || "";

      // Tạo thông báo cho cả NGƯỜI THUÊ và CHỦ TRỌ
      await Notification.create(
        [
          {
            recipientId: reqDoc.tenantId,
            type: "non_renewal_auto_acknowledged",
            contractId: reqDoc.contractId,
            requestId: reqDoc._id,
            message: `Yêu cầu không gia hạn phòng ${roomName} đã được hệ thống tự động xác nhận. Hợp đồng vẫn hiệu lực đến hết ngày ${formatVnDate(contract.endDate)}.`,
            metadata: { roomName, unpaidInvoicesCount: 0, unpaidInvoicesTotal: 0, tenantName: "" },
          },
          {
            recipientId: reqDoc.ownerId,
            type: "non_renewal_auto_acknowledged",
            contractId: reqDoc.contractId,
            requestId: reqDoc._id,
            message: `Yêu cầu không gia hạn phòng ${roomName} đã được hệ thống tự động xác nhận do tới ngưỡng trước hạn ${autoAckDays} ngày.`,
            metadata: {
              roomName,
              unpaidInvoicesCount: reqDoc.unpaidInvoicesCountAtRequest || 0,
              unpaidInvoicesTotal: reqDoc.unpaidInvoicesTotalAtRequest || 0,
              tenantName: "",
            },
          },
        ],
        session ? { session } : {}
      );

      return true;
    });

    if (done) autoAcknowledgedCount += 1;
  }

  return autoAcknowledgedCount;
};

// Việc 2 & 3: Xử lý hợp đồng đã qua ngày endDate theo giờ Asia/Ho_Chi_Minh (mỗi hợp đồng 1 transaction)
const processPastEndDateContracts = async (now) => {
  const { renewalPeriodMonths } = getNonRenewalPolicy();
  const todayVnDay = getVnDayIndex(now);

  // Lọc ứng viên đang active (kiểm tra chính xác ranh giới nửa đêm Asia/Ho_Chi_Minh trong vòng lặp)
  const activeContracts = await Contract.find({ status: "active" }).select(
    "_id roomId tenantId startDate endDate endedAt renewalCount"
  );

  let expiredCount = 0;
  let debtMarkedCount = 0;
  let roomsReleasedCount = 0;
  let autoRenewedCount = 0;

  for (const candidate of activeContracts) {
    if (!candidate.endDate) continue;
    // Hợp đồng hiệu lực đến HẾT ngày endDate (chỉ xử lý khi todayVnDay > endDateVnDay)
    if (todayVnDay <= getVnDayIndex(candidate.endDate)) continue;

    const outcome = await executeWithOptionalTransaction(async (session) => {
      const contractQuery = Contract.findById(candidate._id);
      if (session) contractQuery.session(session);
      const contract = await contractQuery;
      if (!contract || contract.status !== "active" || todayVnDay <= getVnDayIndex(contract.endDate)) {
        return null;
      }

      const roomQuery = Room.findById(contract.roomId).select("name buildingId");
      if (session) roomQuery.session(session);
      const room = await roomQuery;
      const roomName = room?.name || "";

      // Kiểm tra xem kỳ hiện tại có yêu cầu không gia hạn đã được xác nhận không
      const ackReqQuery = NonRenewalRequest.findOne({
        contractId: contract._id,
        contractEndDate: contract.endDate,
        status: "acknowledged",
      });
      if (session) ackReqQuery.session(session);
      const ackRequest = await ackReqQuery;

      if (ackRequest) {
        // VIỆC 2: Có yêu cầu acknowledged → chuyển expired, phòng về available, tính hasOutstandingDebt
        const unpaidSummary = await getUnpaidInvoicesSummary(contract._id, session);
        const hasDebt = unpaidSummary.count > 0;

        const updateRes = await Contract.updateOne(
          { _id: contract._id, status: "active", endDate: contract.endDate },
          {
            $set: {
              status: "expired",
              endedAt: contract.endedAt || now,
              hasOutstandingDebt: hasDebt,
              unpaidDebtCount: unpaidSummary.count,
              unpaidDebtTotal: unpaidSummary.total,
              debtMarkedAt: hasDebt ? now : null,
            },
            $push: {
              auditLogs: {
                action: "expired",
                fromStatus: "active",
                toStatus: "expired",
                actorId: null,
                actorRole: "system",
                note: hasDebt
                  ? `Hết hạn theo yêu cầu không gia hạn; còn nợ ${unpaidSummary.count} hóa đơn (${formatVnd(unpaidSummary.total)}).`
                  : "Hết hạn theo yêu cầu không gia hạn.",
                at: now,
              },
            },
          },
          session ? { session } : {}
        );

        if (updateRes.modifiedCount !== 1) return null;

        let roomReleased = false;
        const otherActiveQuery = Contract.find({
          roomId: contract.roomId,
          _id: { $ne: contract._id },
          status: "active",
        }).select("endDate");
        if (session) otherActiveQuery.session(session);
        const otherActives = await otherActiveQuery;
        const hasAnotherActive = otherActives.some((c) => c.endDate && getVnDayIndex(c.endDate) >= todayVnDay);

        if (!hasAnotherActive) {
          const roomRes = await Room.updateOne(
            { _id: contract.roomId, status: "occupied" },
            { $set: { status: "available" } },
            session ? { session } : {}
          );
          roomReleased = roomRes.modifiedCount === 1;
        }

        const notificationsToCreate = [
          {
            recipientId: contract.tenantId,
            type: "contract_expired",
            contractId: contract._id,
            requestId: ackRequest._id,
            message: hasDebt
              ? `Hợp đồng phòng ${roomName} đã hết hạn. Bạn còn ${unpaidSummary.count} hóa đơn chưa thanh toán (tổng ${formatVnd(unpaidSummary.total)}), vui lòng đối soát khi trả phòng.`
              : `Hợp đồng phòng ${roomName} đã hết hạn theo yêu cầu không gia hạn của bạn.`,
            metadata: {
              roomName,
              unpaidInvoicesCount: unpaidSummary.count,
              unpaidInvoicesTotal: unpaidSummary.total,
              tenantName: "",
            },
          },
        ];

        if (hasDebt && room?.buildingId) {
          const buildingQuery = Building.findById(room.buildingId).select("ownerId");
          if (session) buildingQuery.session(session);
          const building = await buildingQuery;
          if (building?.ownerId) {
            notificationsToCreate.push({
              recipientId: building.ownerId,
              type: "contract_expired_with_debt",
              contractId: contract._id,
              requestId: ackRequest._id,
              message: `Hợp đồng phòng ${roomName} đã hết hạn và còn nợ ${unpaidSummary.count} hóa đơn (tổng ${formatVnd(unpaidSummary.total)}) cần đối soát lúc trả phòng.`,
              metadata: {
                roomName,
                unpaidInvoicesCount: unpaidSummary.count,
                unpaidInvoicesTotal: unpaidSummary.total,
                tenantName: "",
              },
            });
          }
        }

        await Notification.create(notificationsToCreate, session ? { session } : {});
        return { kind: "expired", hasDebt, roomReleased };
      }

      // VIỆC 3: Không có yêu cầu hợp lệ → TỰ GIA HẠN thêm RENEWAL_PERIOD_MONTHS tháng (idempotent theo endDate cũ)
      const previousEndDate = contract.endDate;
      const newEndDate = addMonthsToDate(previousEndDate, renewalPeriodMonths);

      const renewRes = await Contract.updateOne(
        { _id: contract._id, status: "active", endDate: previousEndDate },
        {
          $set: { endDate: newEndDate },
          $inc: { renewalCount: 1 },
          $push: {
            auditLogs: {
              action: "auto_renewed",
              fromStatus: "active",
              toStatus: "active",
              actorId: null,
              actorRole: "system",
              note: `Tự động gia hạn thêm ${renewalPeriodMonths} tháng (từ ${formatVnDate(previousEndDate)} đến ${formatVnDate(newEndDate)}).`,
              at: now,
            },
          },
        },
        session ? { session } : {}
      );

      if (renewRes.modifiedCount !== 1) return null;

      await Notification.create(
        [
          {
            recipientId: contract.tenantId,
            type: "contract_auto_renewed",
            contractId: contract._id,
            requestId: null,
            message: `Hợp đồng phòng ${roomName} đã được tự động gia hạn thêm ${renewalPeriodMonths} tháng đến ngày ${formatVnDate(newEndDate)} với giá thuê và tiền cọc không đổi.`,
            metadata: { roomName, unpaidInvoicesCount: 0, unpaidInvoicesTotal: 0, tenantName: "" },
          },
        ],
        session ? { session } : {}
      );

      return { kind: "auto_renewed" };
    });

    if (outcome?.kind === "expired") {
      expiredCount += 1;
      if (outcome.hasDebt) debtMarkedCount += 1;
      if (outcome.roomReleased) roomsReleasedCount += 1;
    } else if (outcome?.kind === "auto_renewed") {
      autoRenewedCount += 1;
    }
  }

  return { expiredCount, debtMarkedCount, roomsReleasedCount, autoRenewedCount };
};

export const runNonRenewalDailyJob = async (now = new Date()) => {
  const autoAcknowledgedCount = await autoAcknowledgePendingRequests(now);
  const contractStats = await processPastEndDateContracts(now);
  const summary = { autoAcknowledgedCount, ...contractStats };
  console.log("[NonRenewalCron] Summary:", summary);
  return summary;
};

export const startNonRenewalCronJob = () => {
  const schedule = process.env.NON_RENEWAL_CRON || "5 0 * * *";
  return cron.schedule(
    schedule,
    async () => {
      try {
        await runNonRenewalDailyJob(new Date());
      } catch (error) {
        console.error("[NonRenewalCron] Error:", error);
      }
    },
    { timezone: "Asia/Ho_Chi_Minh" }
  );
};
