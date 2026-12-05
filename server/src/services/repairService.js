import RepairRequest from "../models/RepairRequest.js";
import Room from "../models/Room.js";
import AppError from "../utils/AppError.js";
import { notify } from "./notificationService.js";

// Chỉ cho đi tới trạng thái kế tiếp theo quy tắc hiện tại: Mới -> Đang xử lý -> Xong
const NEXT_STATUS = { new: "in_progress", in_progress: "done" };

const STATUS_TO_NOTIFICATION = {
  received: "repair_received",
  in_progress: "repair_in_progress",
  done: "repair_completed",
  rejected: "repair_rejected",
};

/**
 * Service trung tâm đổi trạng thái sửa chữa (phía Chủ trọ PHẢI gọi hàm này thay vì sửa model trực tiếp
 * để đảm bảo tự động gửi thông báo tới Người thuê).
 */
export const changeRepairStatus = async (repairId, nextStatus, { reason = "" } = {}) => {
  const repair = await RepairRequest.findById(repairId);
  if (!repair) throw new AppError("Không tìm thấy yêu cầu sửa chữa", 404);

  if (NEXT_STATUS[repair.status] !== nextStatus) {
    throw new AppError("Chỉ được chuyển theo thứ tự Mới → Đang xử lý → Xong", 400);
  }

  repair.status = nextStatus;
  await repair.save();

  const notifType = STATUS_TO_NOTIFICATION[nextStatus];
  if (notifType && repair.tenantId) {
    const room = repair.roomId ? await Room.findById(repair.roomId).select("name") : null;
    await notify({
      recipientId: repair.tenantId,
      type: notifType,
      data: {
        repairId: repair._id,
        title: repair.title,
        roomName: room?.name || "",
        reason,
      },
      link: "/tenant/repairs",
      dedupeKey: `${notifType}:${repair._id}:${nextStatus}`,
      contractId: repair.contractId || null,
    });
  }

  return repair;
};

/**
 * Service mẫu cho phía Chủ trọ khi phản hồi / hẹn lịch sửa chữa.
 */
export const notifyRepairComment = async (repair, { comment = "", scheduledDate = null } = {}) => {
  if (!repair?.tenantId) return null;
  const room = repair.roomId ? await Room.findById(repair.roomId).select("name") : null;
  return notify({
    recipientId: repair.tenantId,
    type: "repair_comment",
    data: {
      repairId: repair._id,
      title: repair.title,
      roomName: room?.name || "",
      comment,
      scheduledDate,
    },
    link: "/tenant/repairs",
  });
};
