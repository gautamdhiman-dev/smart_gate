import express from "express";
import controllers from "../controllers/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { authorizeAdmin } from "../middlewares/authorizeAdmin.js";

const router = express.Router();

router.get("/", authMiddleware, asyncHandler(controllers.getDepartments));

router.post(
  "/",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.createDepartment),
);

router.post(
  "/:department_id/courses",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.createCourse),
);

router.delete(
  "/courses/:courseId",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.deleteCourse),
);

router.delete(
  "/:departmentId",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.deleteDepartment),
);

export default router;
