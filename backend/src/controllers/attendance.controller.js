import pool from "../config/db.js";

export const markAttendance = async (req, res) => {
  const { barcode_id } = req.body;

  if (!barcode_id) {
    return res.status(400).json({
      success: false,
      message: "Barcode ID is required",
    });
  }

  const [students] = await pool.execute(
    `SELECT student_id, roll_number, name, is_active
    FROM students 
    WHERE barcode_id = ? 
    LIMIT 1`,
    [barcode_id],
  );

  if (students.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  const student = students[0];

  if (!student.is_active) {
    return res.status(403).json({
      success: false,
      message: "Student account is inactive",
    });
  }

  const now = new Date();
  const attendanceDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const entryTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(now);

  const lateTime = "09:10:00";
  const status = entryTime > lateTime ? "LATE" : "PRESENT";

  try {
    const [result] = await pool.execute(
      `INSERT INTO attendance
    (student_id, attendance_date, entry_time, status)
    VALUES(?, ?, ?, ?)`,
      [student.student_id, attendanceDate, entryTime, status],
    );
    return res.status(201).json({
      success: true,
      message: "Attendance marked successfully",
      attendance: {
        roll_number: student.roll_number,
        name: student.name,
        attendance_date: attendanceDate,
        entry_time: entryTime,
        status,
      },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Attendance already marked for today",
      });
    }
    throw error;
  }
};
