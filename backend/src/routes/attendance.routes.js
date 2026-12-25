import express from "express";
import controllers from "../controllers/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/scan", authMiddleware, asyncHandler(controllers.markAttendance));
router.get(
  "/summary/today",
  authMiddleware,
  asyncHandler(controllers.getTodayAttendanceSummary),
);
router.get(
  "/summary/departments",
  authMiddleware,
  asyncHandler(controllers.getDepartmentAttendanceSummary),
);
router.get(
  "/summary/date",
  authMiddleware,
  asyncHandler(controllers.getMonthlyAttendanceSummary),
);

export default router;
