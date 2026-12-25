import express from "express";
import controllers from "../controllers/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", authMiddleware, asyncHandler(controllers.getDepartments));

export default router;
