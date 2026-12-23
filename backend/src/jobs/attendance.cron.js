import cron from "node-cron";
import pool from "../config/db.js";

export const markAbsentStudents = async () => {
  let connection;
  try {
    connection = await pool.getConnection();

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    await connection.beginTransaction();

    const [jobResult] = await connection.execute(
      `INSERT IGNORE INTO attendance_absence_jobs
      (attendance_date)
      VALUES(?)`,
      [today],
    );

    if (jobResult.affectedRows === 0) {
      await connection.rollback();
      console.log(`Absence marking already completed for ${today}.`);
      return;
    }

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

    await connection.commit();

    console.log(
      `Absent marking completed. ${result.affectedRows} students marked absent for ${today}.`,
    );
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error("Automatic absence marking failed:", error);
    throw error;
  } finally {
    connection.release();
  }
};

export const checkAbsenceJob = async () => {
  const currentTime = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  if (currentTime >= "10:00") {
    console.log("Checking today's absence marking status...");
    try {
      await markAbsentStudents();
    } catch (error) {
      console.error("Startup absence recovery failed:", error.message);
    }
  } else {
    console.log("Absence marking will run at 10:00 AM.");
  }
};

cron.schedule(
  "0 10 * * *",
  async () => {
    try {
      await markAbsentStudents();
    } catch (error) {
      console.error("Scheduled absence marking failed:", error.message);
    }
  },
  {
    timezone: "Asia/Kolkata",
  },
);
