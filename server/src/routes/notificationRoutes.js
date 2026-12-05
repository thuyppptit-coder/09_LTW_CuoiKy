import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/nonRenewalController.js";

const router = express.Router();

router.get("/", protect, authorize("tenant", "owner"), getMyNotifications);
router.patch("/read-all", protect, authorize("tenant", "owner"), markAllNotificationsRead);
router.patch("/:id/read", protect, authorize("tenant", "owner"), markNotificationRead);

export default router;
