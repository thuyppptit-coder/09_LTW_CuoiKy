import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getOwnerNotifications,
  markNotificationRead,
} from "../controllers/nonRenewalController.js";

const router = express.Router();

router.get("/", protect, authorize("owner"), getOwnerNotifications);
router.patch("/:id/read", protect, authorize("owner"), markNotificationRead);

export default router;
