import express from "express";
import cors from "cors";
import env from "./config/env.js";
import authRoutes from "./routes/auth.route.js";
import studentRoutes from "./routes/student.route.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import departmentRoutes from "./routes/department.route.js";
import gateSettingRoutes from "./routes/gateSettings.route.js";
import { errorMiddleware } from "./middlewares/errorMiddleware.js";

import cookieParser from "cookie-parser";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/gate-settings", gateSettingRoutes);

app.use(errorMiddleware);

export default app;
