import app from "./app.js";
import env from "./config/env.js";
import { checkAbsenceJob } from "./jobs/attendance.cron.js";
import pool from "./config/db.js";

const startServer = async () => {
  try {
    const connection = await pool.getConnection();
    console.log("TiDB connected successfully!");
    connection.release();
    await checkAbsenceJob()
    app.listen(env.PORT, () => {
      console.log("Server is running...");
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
};

startServer();
