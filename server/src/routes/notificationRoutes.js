import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  simulateNotificationDev,
} from "../controllers/notificationController.js";

const router = express.Router();

router.get("/", protect, authorize("tenant", "owner"), getNotifications);
router.get("/unread-count", protect, authorize("tenant", "owner"), getUnreadCount);
router.patch("/read-all", protect, authorize("tenant", "owner"), markAllNotificationsRead);
router.patch("/:id/read", protect, authorize("tenant", "owner"), markNotificationRead);
router.delete("/:id", protect, authorize("tenant", "owner"), deleteNotification);

// Dev-only simulator (tắt ở production)
if (process.env.NODE_ENV !== "production") {
  router.post("/dev/simulate", protect, authorize("tenant", "owner"), simulateNotificationDev);
}

export default router;
