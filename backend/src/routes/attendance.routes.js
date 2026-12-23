import express from "express";
import controllers from "../controllers/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.post("/scan", asyncHandler(controllers.markAttendance));
router.get(
  "/summary/today",
  asyncHandler(controllers.getTodayAttendanceSummary),
);
router.get(
  "/summary/departments",
  asyncHandler(controllers.getDepartmentAttendanceSummary),
);
router.get("/summary/date", asyncHandler(controllers.getMonthlyAttendanceSummary));

export default router;
