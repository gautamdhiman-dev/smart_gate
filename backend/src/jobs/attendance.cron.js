import cron from "node-cron";
import pool from "../config/db.js";

const markAbsentStudents = async () => {
  try {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    const [result] = await pool.execute(
      `INSERT INTO attendance
        (student_id, attendance_date, entry_time, status)
        SELECT s.student_id, ?, NULL, 'ABSENT'
        FROM students s 
        WHERE s.is_active = 1
        AND NOT EXISTS (
        SELECT 1 
        FROM attendance a
        WHERE a.student_id = s.student_id
        AND a.attendance_date = ?
        )`,
      [today, today],
    );

    console.log(
      `Absent marking completed. ${result.affectedRows} students marked absent for ${today}.`,
    );
  } catch (error) {
    console.error("Automatic absence marking failed:", error);
  }
};

cron.schedule(
  "0 10 * * *",
  () => {
    markAbsentStudents();
  },
  {
    timezone: "Asia/Kolkata",
  },
);
