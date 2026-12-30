import cron from "node-cron";
import pool from "../config/db.js";

export const markAbsentStudents = async (gateSetting) => {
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
      `INSERT IGNORE INTO attendance_absence_jobs_by_group
      (attendance_date, gate_setting_id)
      VALUES(?, ?)`,
      [today, gateSetting.gate_setting_id],
    );

    if (jobResult.affectedRows === 0) {
      await connection.rollback();
      console.log(
        `Absence marking already completed for setting ${gateSetting.gate_setting_id} on ${today}.`,
      );
      return;
    }

    const [result] = await connection.execute(
      `INSERT INTO attendance
        (student_id, attendance_date, entry_time, status)
        SELECT s.student_id, ?, NULL, 'ABSENT'
        FROM students s 
        WHERE s.is_active = 1
        AND department_id =? 
        AND ((? IS NULL AND s.course_id IS NULL)
        OR s.course_id = ?)
        AND NOT EXISTS (
        SELECT 1 
        FROM attendance a
        WHERE a.student_id = s.student_id
        AND a.attendance_date = ?
        )`,
      [
        today,
        gateSetting.department_id,
        gateSetting.course_id,
        gateSetting.course_id,
        today,
      ],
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
    connection?.release();
  }
};

export const checkAbsenceJob = async () => {
  const currentTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(new Date());

  try {
    const [gateSettings] = await pool.execute(
      `SELECT  gate_setting_id,
        department_id,
        course_id,
        absence_marking_time
        FROM gate_settings`,
    );
    for (const setting of gateSettings) {
      if (currentTime >= setting.absence_marking_time) {
        try {
          await markAbsentStudents(setting);
        } catch (error) {
          console.error(
            `Absence marking failed for setting ${setting.gate_setting_id}:`,
            error.message,
          );
        }
      }
    }
  } catch (error) {
    console.error("Absence scheduler failed:", error.message);
  }
};

cron.schedule(
  "* * * * *",
  async () => {
    try {
      await checkAbsenceJob();
    } catch (error) {
      console.error("Scheduled absence marking failed:", error.message);
    }
  },
  {
    timezone: "Asia/Kolkata",
  },
);
