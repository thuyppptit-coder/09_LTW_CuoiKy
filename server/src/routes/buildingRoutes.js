import { Router } from "express";
import {
  getBuildings,
  getPublicBuildings,
  getPublicBuildingById,
  createBuilding,
  updateBuilding,
  deleteBuilding,
} from "../controllers/buildingController.js";
// Thay bằng tên hàm thực tế từ middleware của A (ví dụ protect, authorize)
import { optionalAuth, protect, authorize } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();

router.get("/public", optionalAuth, getPublicBuildings);
router.get("/public/:id", optionalAuth, getPublicBuildingById);
router.use(protect, authorize("owner"));
router.get("/", getBuildings);
router.post("/", upload.array("images", 3), createBuilding);
router.put("/:id", upload.array("images", 3), updateBuilding);
router.delete("/:id", deleteBuilding);

export default router;