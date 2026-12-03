import { Router } from "express";
import {
  createContact,
  getContacts,
  updateContactStatus,
} from "../controllers/contactController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.post("/", createContact);
router.get("/", protect, authorize("owner"), getContacts);
router.patch("/:id/status", protect, authorize("owner"), updateContactStatus);

export default router;