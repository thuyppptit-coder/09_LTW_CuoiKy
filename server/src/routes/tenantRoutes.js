import { Router } from "express";
import { getActiveContracts, getOverview } from "../controllers/tenantController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/contracts/active", protect, authorize("tenant"), getActiveContracts);
router.get("/overview", protect, authorize("tenant"), getOverview);

export default router;