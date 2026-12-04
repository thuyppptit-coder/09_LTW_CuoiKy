import { Router } from "express";
import {
  getContracts,
  createContract,
  endContract,
} from "../controllers/contractController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.get("/", authorize("owner", "tenant"), getContracts);
router.post("/", authorize("owner"), createContract);
router.patch("/:id/end", authorize("owner", "tenant"), endContract);

export default router;