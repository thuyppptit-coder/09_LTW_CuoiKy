import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  createNonRenewalRequest,
  withdrawNonRenewalRequest,
  getMyNonRenewalRequests,
  acknowledgeNonRenewalRequest,
} from "../controllers/nonRenewalController.js";

const router = express.Router();

// Tenant APIs
router.post("/", protect, authorize("tenant"), createNonRenewalRequest);
router.get("/mine", protect, authorize("tenant"), getMyNonRenewalRequests);
router.patch("/:id/withdraw", protect, authorize("tenant"), withdrawNonRenewalRequest);

// Owner minimal API (chỉ xác nhận đã nhận, không UI)
router.patch("/:id/acknowledge", protect, authorize("owner"), acknowledgeNonRenewalRequest);

export default router;
