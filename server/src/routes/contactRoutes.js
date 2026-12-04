import { Router } from "express";
import {
  createContact,
  getContacts,
  updateContactStatus,
  deleteContact,
} from "../controllers/contactController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.post("/", createContact);
router.get("/", protect, authorize("owner"), getContacts);
router.patch("/:id/status", protect, authorize("owner"), updateContactStatus);
router.delete("/:id", protect, authorize("owner"), deleteContact);

export default router;