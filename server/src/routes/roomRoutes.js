import { Router } from "express";
import {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
} from "../controllers/roomController.js";
import { optionalAuth, protect, authorize } from "../middleware/auth.js";

const router = Router();

// Công khai cho khách xem & lọc phòng; tạo/sửa/xóa dành cho owner
router.get("/", optionalAuth, getRooms);
router.get("/:id", optionalAuth, getRoomById);
router.post("/", protect, authorize("owner"), createRoom);
router.put("/:id", protect, authorize("owner"), updateRoom);
router.delete("/:id", protect, authorize("owner"), deleteRoom);

export default router;