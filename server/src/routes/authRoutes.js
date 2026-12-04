import { Router } from "express";
import { register, login, getMe, changePassword, deleteMe } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.patch("/change-password", protect, changePassword);
router.delete("/me", protect, deleteMe);

export default router;