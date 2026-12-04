import { Router } from "express";
import {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
} from "../controllers/roomController.js";
import { optionalAuth, protect, authorize } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();

// Công khai cho khách xem & lọc phòng; tạo/sửa/xóa dành cho owner
router.get("/", optionalAuth, getRooms);
router.get("/:id", optionalAuth, getRoomById);
router.post("/", protect, authorize("owner"), upload.array("images", 3), createRoom);
router.put("/:id", protect, authorize("owner"), upload.array("images", 3), updateRoom);
router.delete("/:id", protect, authorize("owner"), deleteRoom);

export default router;