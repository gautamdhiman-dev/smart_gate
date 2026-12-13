import express from "express";
import controllers from "../controllers/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/admin/login", asyncHandler(controllers.adminLogin));
router.post("/student/login", asyncHandler(controllers.studentLogin));
router.post("/teacher/login", asyncHandler(controllers.teacherLogin));
router.get("/me", authMiddleware, asyncHandler(controllers.checkMe));
router.post("/logout", asyncHandler(controllers.logout));

export default router;
