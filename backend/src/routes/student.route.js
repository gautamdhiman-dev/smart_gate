import express from "express";
import { upload } from "../middlewares/uploadMiddleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import controllers from "../controllers/index.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { authorizeAdmin } from "../middlewares/authorizeAdmin.js";

const router = express.Router();

router.post(
  "/bulk-upload",
  authMiddleware,
  authorizeAdmin,
  upload.single("file"),
  asyncHandler(controllers.uploadStudents),
);

router.post(
  "/bulk-insert",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.insertStudents),
);

router.get(
  "/",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.getStudents),
);

router.get(
  "/:rollNumber",
  authMiddleware,
  asyncHandler(controllers.getStudentsbyRollNumber),
);

router.get(
  "/:rollNumber/attendance",
  authMiddleware,
  asyncHandler(controllers.getStudentAttendance),
);

router.patch(
  "/:rollNumber/late-allowance",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.updateLateAllowanceCount),
);

router.patch(
  "/:rollNumber/toggle-status",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.updateStudentStatus),
);

router.patch(
  "/:rollNumber",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.updateStudentDetails),
);

router.get(
  "/:rollNumber/today-status",
  authMiddleware,
  asyncHandler(controllers.getStudentTodayAttendanceStatus),
);

export default router;
