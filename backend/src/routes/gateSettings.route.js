import express from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { authorizeAdmin } from "../middlewares/authorizeAdmin.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import controllers from "../controllers/index.js";

const router = express.Router();

router.get(
  "/",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.getGateSettings),
);

router.patch(
  "/",
  authMiddleware,
  authorizeAdmin,
  asyncHandler(controllers.updateGateSettings),
);

export default router;
