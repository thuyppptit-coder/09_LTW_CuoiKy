import { Router } from "express";
import { createContact, getContacts } from "../controllers/contactController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.post("/", createContact);
router.get("/", protect, authorize("owner"), getContacts);

export default router;