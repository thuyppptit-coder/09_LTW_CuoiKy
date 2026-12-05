import mongoose from "mongoose";
import cron from "node-cron";
import Building from "../models/Building.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import NonRenewalRequest from "../models/NonRenewalRequest.js";
import Room from "../models/Room.js";
import {
  addDaysToDate,
  addMonthsToDate,
  formatVnDate,
  formatVnd,
  getNonRenewalPolicy,
  getRemainingDaysVn,
  getUnpaidInvoicesSummary,
  getVnDayIndex,
} from "../controllers/nonRenewalController.js";
import { notify } from "../services/notificationService.js";
import { getEffectiveDueDate } from "../utils/invoiceDue.js";

const EXPIRING_MILESTONES = [60, 30, 7];

const executeWithOptionalTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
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

      await notify({
        recipientId: reqDoc.tenantId,
        type: "nonrenewal_acknowledged",
        data: { roomName, endDate: contract.endDate, autoAcknowledged: true },
        link: "/tenant",
        dedupeKey: `nonrenewal_acknowledged:${reqDoc._id}`,
        contractId: reqDoc.contractId,
        requestId: reqDoc._id,
        session,
      });

      await notify({
        recipientId: reqDoc.ownerId,
        type: "non_renewal_auto_acknowledged",
        data: {
          roomName,
          autoAckDays,
          unpaidInvoicesCount: reqDoc.unpaidInvoicesCountAtRequest || 0,
          unpaidInvoicesTotal: reqDoc.unpaidInvoicesTotalAtRequest || 0,
        },
        dedupeKey: `owner_non_renewal_auto_ack:${reqDoc._id}`,
        contractId: reqDoc.contractId,
        requestId: reqDoc._id,
        session,
      });

      return true;
    });

    if (done) autoAcknowledgedCount += 1;
  }

  return autoAcknowledgedCount;
};

// Việc 2 & 3: Xử lý hợp đồng đã qua ngày endDate theo giờ Asia/Ho_Chi_Minh
export const processPastEndDateContracts = async (now) => {
  const { renewalPeriodMonths } = getNonRenewalPolicy();
  const todayVnDay = getVnDayIndex(now);

  const activeContracts = await Contract.find({ status: "active" }).select(
    "_id roomId tenantId startDate endDate endedAt renewalCount"
  );

  let expiredCount = 0;
  let debtMarkedCount = 0;
  let roomsReleasedCount = 0;
  let autoRenewedCount = 0;

  for (const candidate of activeContracts) {
    if (!candidate.endDate) continue;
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

      const ackReqQuery = NonRenewalRequest.findOne({
        contractId: contract._id,
        contractEndDate: contract.endDate,
        status: "acknowledged",
      });
      if (session) ackReqQuery.session(session);
      const ackRequest = await ackReqQuery;

      // Phòng đã có hợp đồng kế tiếp nằm trong khoảng gia hạn thì không được gia hạn đè lên
      const newEndDate = addMonthsToDate(contract.endDate, renewalPeriodMonths);
      const nextQuery = Contract.exists({
        roomId: contract.roomId,
        _id: { $ne: contract._id },
        status: "active",
        startDate: { $gt: contract.startDate, $lte: newEndDate },
      });
      if (session) nextQuery.session(session);
      const nextContract = await nextQuery;

      if (ackRequest || nextContract) {
        const unpaidSummary = await getUnpaidInvoicesSummary(contract._id, session);
        const hasDebt = unpaidSummary.count > 0;
        const reason = ackRequest
          ? "Hết hạn theo yêu cầu không gia hạn"
          : "Hết hạn do phòng đã có hợp đồng kế tiếp";

        const updateRes = await Contract.updateOne(
          { _id: contract._id, status: "active", endDate: contract.endDate },
          {
            $set: {
              status: "expired",
              endedAt: contract.endedAt || contract.endDate,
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
                  ? `${reason}; còn nợ ${unpaidSummary.count} hóa đơn (${formatVnd(unpaidSummary.total)}).`
                  : `${reason}.`,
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
        // Giữ phòng "Đang thuê" nếu còn hợp đồng khác chưa hết hạn (kể cả sắp bắt đầu)
        const hasAnotherActive = otherActives.some(
          (c) => c.endDate && getVnDayIndex(c.endDate) >= todayVnDay
        );

        if (!hasAnotherActive) {
          const roomRes = await Room.updateOne(
            { _id: contract.roomId, status: "occupied" },
            { $set: { status: "available" } },
            session ? { session } : {}
          );
          roomReleased = roomRes.modifiedCount === 1;
        }

        await notify({
          recipientId: contract.tenantId,
          type: "contract_expired",
          data: {
            roomName,
            unpaidInvoicesCount: unpaidSummary.count,
            unpaidInvoicesTotal: unpaidSummary.total,
          },
          link: "/tenant",
          dedupeKey: `contract_expired:${contract._id}:${contract.endDate.toISOString().slice(0, 10)}`,
          contractId: contract._id,
          requestId: ackRequest?._id,
          session,
        });

        if (hasDebt && room?.buildingId) {
          const buildingQuery = Building.findById(room.buildingId).select("ownerId");
          if (session) buildingQuery.session(session);
          const building = await buildingQuery;
          if (building?.ownerId) {
            await notify({
              recipientId: building.ownerId,
              type: "contract_expired_with_debt",
              data: {
                roomName,
                unpaidInvoicesCount: unpaidSummary.count,
                unpaidInvoicesTotal: unpaidSummary.total,
              },
              dedupeKey: `owner_contract_expired_debt:${contract._id}`,
              contractId: contract._id,
              requestId: ackRequest?._id,
              session,
            });
          }
        }

        return { kind: "expired", hasDebt, roomReleased };
      }

      // VIỆC 3: Tự gia hạn hợp đồng
      const previousEndDate = contract.endDate;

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

      await notify({
        recipientId: contract.tenantId,
        type: "contract_renewed",
        data: {
          roomName,
          renewalPeriodMonths,
          newEndDate,
        },
        link: "/tenant",
        dedupeKey: `contract_renewed:${contract._id}:${newEndDate.toISOString().slice(0, 10)}`,
        contractId: contract._id,
        session,
      });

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

// Việc 4: Nhắc hóa đơn sắp đến hạn (còn 3 ngày) & quá hạn (tối đa mỗi 3 ngày 1 lần)
const runInvoiceNotificationReminders = async (now) => {
  const issuedInvoices = await Invoice.find({ status: "issued" }).select(
    "_id tenantId contractId roomId month total dueDate issuedAt"
  );

  let invoiceDueSoonCount = 0;
  let invoiceOverdueCount = 0;

  for (const inv of issuedInvoices) {
    const dueDate = getEffectiveDueDate(inv);
    if (!dueDate) continue;
    const daysLeft = getRemainingDaysVn(dueDate, now);
    if (daysLeft === 3) {
      const created = await notify({
        recipientId: inv.tenantId,
        type: "invoice_due_soon",
        data: {
          invoiceId: inv._id,
          month: inv.month,
          total: inv.total,
          dueDate,
          daysLeft: 3,
        },
        link: "/tenant/invoices?status=issued",
        dedupeKey: `invoice_due_soon:${inv._id}:3d`,
        contractId: inv.contractId,
      });
      if (created) invoiceDueSoonCount += 1;
    } else if (daysLeft < 0) {
      const overdueDays = Math.abs(daysLeft);
      // Nhắc lại tối đa mỗi 3 ngày 1 lần (ngày 1-3 -> bucket 0, ngày 4-6 -> bucket 1, ...)
      const bucket = Math.floor((overdueDays - 1) / 3);
      const created = await notify({
        recipientId: inv.tenantId,
        type: "invoice_overdue",
        data: {
          invoiceId: inv._id,
          month: inv.month,
          total: inv.total,
          dueDate,
          overdueDays,
        },
        link: "/tenant/invoices?status=issued",
        dedupeKey: `invoice_overdue:${inv._id}:b${bucket}`,
        contractId: inv.contractId,
      });
      if (created) invoiceOverdueCount += 1;
    }
  }

  return { invoiceDueSoonCount, invoiceOverdueCount };
};

// Việc 5: Nhắc hợp đồng sắp hết hạn tại mốc 60, 30, 7 ngày (idempotent theo hợp đồng + mốc)
const runContractExpiringReminders = async (now) => {
  const { noticeDaysMin, noticeDaysMax } = getNonRenewalPolicy();
  const activeContracts = await Contract.find({
    status: "active",
    endDate: { $ne: null },
  })
    .populate("roomId", "name")
    .select("_id tenantId roomId endDate");

  let contractExpiringCount = 0;

  for (const contract of activeContracts) {
    const daysLeft = getRemainingDaysVn(contract.endDate, now);
    if (!EXPIRING_MILESTONES.includes(daysLeft)) continue;

    const endKey = contract.endDate.toISOString().slice(0, 10);
    const windowStart = formatVnDate(addDaysToDate(contract.endDate, -noticeDaysMax));
    const windowEnd = formatVnDate(addDaysToDate(contract.endDate, -noticeDaysMin));

    const created = await notify({
      recipientId: contract.tenantId,
      type: "contract_expiring",
      data: {
        contractId: contract._id,
        roomName: contract.roomId?.name || "",
        endDate: contract.endDate,
        daysLeft,
        noticeWindow: `từ ${windowStart} đến ${windowEnd}`,
      },
      link: "/tenant",
      dedupeKey: `contract_expiring:${contract._id}:${endKey}:${daysLeft}d`,
      contractId: contract._id,
    });
    if (created) contractExpiringCount += 1;
  }

  return { contractExpiringCount };
};

// Phòng còn hợp đồng chưa hết hạn (kể cả sắp bắt đầu) mà đang Trống thì chuyển sang Đang thuê
export const syncHeldRooms = async (now = new Date()) => {
  // 0 giờ UTC của ngày hôm nay theo giờ Việt Nam (cùng kiểu lưu với endDate)
  const today = new Date(getVnDayIndex(now) * 24 * 60 * 60 * 1000);
  const roomIds = await Contract.distinct("roomId", { status: "active", endDate: { $gte: today } });
  await Room.updateMany({ _id: { $in: roomIds }, status: "available" }, { status: "occupied" });
};

export const runNonRenewalDailyJob = async (now = new Date()) => {
  const autoAcknowledgedCount = await autoAcknowledgePendingRequests(now);
  const contractStats = await processPastEndDateContracts(now);
  await syncHeldRooms(now);
  const invoiceStats = await runInvoiceNotificationReminders(now);
  const expiringStats = await runContractExpiringReminders(now);
  const summary = {
    autoAcknowledgedCount,
    ...contractStats,
    ...invoiceStats,
    ...expiringStats,
  };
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