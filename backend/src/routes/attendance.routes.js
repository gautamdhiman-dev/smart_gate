import express from "express";
import controllers from "../controllers/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.post("/scan", asyncHandler(controllers.markAttendance));

export default router;
