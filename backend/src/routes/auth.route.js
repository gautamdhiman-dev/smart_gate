import express from "express";
import controllers from "../controllers/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.post('/admin/login', asyncHandler(controllers.adminLogin));

export default router;