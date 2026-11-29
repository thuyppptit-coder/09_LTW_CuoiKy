import { Router } from "express";
import {
    getSummary,
    getOverdue,
    getRevenue,
    getLatestReadings,
} from "../controllers/statsController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.use(protect, authorize("owner"));
router.get("/summary", getSummary);
router.get("/overdue", getOverdue);
router.get("/revenue", getRevenue);
router.get("/latest-readings", getLatestReadings);

export default router;