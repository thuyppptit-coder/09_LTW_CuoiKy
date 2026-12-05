import Notification from "../models/Notification.js";
import { NOTIFICATION_CONFIG, renderNotificationContent } from "./notificationTemplates.js";

const READ_TTL_DAYS = 90;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const computeReadExpiry = (from = new Date()) =>
  new Date(from.getTime() + READ_TTL_DAYS * MS_PER_DAY);

/**
 * NƠI DUY NHẤT tạo thông báo trong toàn hệ thống.
 * - Tự tra category & severity từ NOTIFICATION_CONFIG theo type.
 * - Nếu dedupeKey đã tồn tại (E11000) -> bỏ qua êm, trả null.
 * - Lỗi khi tạo thông báo KHÔNG làm hỏng nghiệp vụ chính (bắt lỗi, ghi log).
 */
export const notify = async ({
  recipientId,
  type,
  data = {},
  link,
  dedupeKey,
  severityOverride,
  contractId = null,
  requestId = null,
  session = null,
}) => {
  try {
    if (!recipientId || !type) return null;

    const cfg = NOTIFICATION_CONFIG[type];
    if (!cfg) {
      console.error(`[NotificationService] Unknown notification type: "${type}"`);
      return null;
    }

    const severity =
      severityOverride ||
      (type === "contract_expiring" && Number(data?.daysLeft) <= 7 ? "urgent" : cfg.severity);

    const payload = {
      recipientId,
      type,
      category: cfg.category,
      severity,
      data: data || {},
      link: link !== undefined ? link : cfg.defaultLink || "",
      contractId,
      requestId,
      isRead: false,
      readAt: null,
      expiresAt: null,
    };

    if (dedupeKey) {
      payload.dedupeKey = String(dedupeKey);
    }

    if (session) {
      const [created] = await Notification.create([payload], { session });
      return created;
    }

    return await Notification.create(payload);
  } catch (err) {
    // Bỏ qua êm khi trùng dedupeKey (idempotent)
    if (err?.code === 11000) {
      return null;
    }
    console.error("[NotificationService] Failed to create notification:", err?.message || err);
    return null;
  }
};

export const notifyMany = async (recipientIds = [], payload = {}) => {
  const uniqueIds = [...new Set(recipientIds.filter(Boolean).map(String))];
  const results = [];
  for (const recipientId of uniqueIds) {
    const dedupeKey = payload.dedupeKey ? `${payload.dedupeKey}:${recipientId}` : undefined;
    const doc = await notify({ ...payload, recipientId, dedupeKey });
    if (doc) results.push(doc);
  }
  return results;
};

export const formatNotificationForClient = (doc) => {
  const plain = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { title, body } = renderNotificationContent(plain);
  return {
    _id: plain._id,
    recipientId: plain.recipientId,
    type: plain.type,
    category: plain.category,
    severity: plain.severity,
    title,
    body,
    // Giữ field message cho tương thích ngược
    message: body || plain.message || title,
    data: plain.data || {},
    link: plain.link || NOTIFICATION_CONFIG[plain.type]?.defaultLink || "",
    isRead: Boolean(plain.isRead),
    readAt: plain.readAt || null,
    createdAt: plain.createdAt,
  };
};
