import { Router } from "express";
import {
  getContracts,
  createContract,
  endContract,
  allowTenantEnd,
  getContractSettlement,
  updateContractRent,
} from "../controllers/contractController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.get("/", authorize("owner", "tenant"), getContracts);
router.post("/", authorize("owner"), createContract);
router.get("/:id/settlement", authorize("owner"), getContractSettlement);
router.patch("/:id/rent", authorize("owner"), updateContractRent);
router.patch("/:id/allow-end", authorize("owner"), allowTenantEnd);
router.patch("/:id/end", authorize("owner", "tenant"), endContract);

export default router;