import express from "express";
import User from "../models/User.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

// GET /api/users?role=tenant
router.get("/", protect, authorize("owner"), async (req, res, next) => {
  try {
    const filter = { deletedAt: null }; // ẩn tài khoản đã xóa
    if (req.query.role) {
      if (!["owner", "tenant"].includes(req.query.role)) {
        return res.status(400).json({ message: "Vai trò lọc không hợp lệ" });
      }
      filter.role = req.query.role;
    }
    const users = await User.find(filter).select("-password");
    res.status(200).json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

export default router;