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
    `SELECT student_id, roll_number, name, is_active, late_allowance, department_id, course_id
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

  const [gateSettings] = await pool.execute(
    `SELECT late_entry_time 
    FROM gate_settings
    WHERE department_id = ?
    AND ((? IS NULL AND course_id IS NULL)
    OR course_id = ?)
    LIMIT 1`,
    [student.department_id, student.course_id, student.course_id],
  );

  if (gateSettings.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Gate settings not found for student's department and course",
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

  const lateTime = gateSettings[0].late_entry_time;

  // counting monthly late counts
  const yearMonth = attendanceDate.slice(0, 7);
  const monthStart = `${yearMonth}-01`;
  const [year, month] = yearMonth.split("-").map(Number);
  const nextMonthStart = new Date(Date.UTC(year, month, 1))
    .toISOString()
    .slice(0, 10);

  const [lateCount] = await pool.execute(
    `SELECT COUNT(*) AS monthly_late_count
    FROM  attendance 
    WHERE student_id = ?
    AND attendance_date >= ?
    AND attendance_date < ?
    AND entry_time > ?`,
    [student.student_id, monthStart, nextMonthStart, lateTime],
  );

  const monthlyLateCount = Number(lateCount[0].monthly_late_count);

  let status,
    isAllowed = true;

  if (entryTime <= lateTime) {
    status = "PRESENT";
  } else if (monthlyLateCount < student.late_allowance) {
    status = "LATE";
  } else {
    status = "NOT_ALLOWED";
    isAllowed = false;
  }

  try {
    const [result] = await pool.execute(
      `INSERT INTO attendance
    (student_id, attendance_date, entry_time, status)
    VALUES(?, ?, ?, ?)`,
      [student.student_id, attendanceDate, entryTime, status],
    );

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: "Entry not allowed. Monthly grace allowance exhausted.",
        attendance: {
          roll_number: student.roll_number,
          name: student.name,
          attendance_date: attendanceDate,
          entry_time: entryTime,
          status,
        },
      });
    }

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

export const getTodayAttendanceSummary = async (req, res) => {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const [summary] = await pool.execute(
    `SELECT COUNT(*) AS total_scans,
    SUM(status = "PRESENT") AS present_count,
    SUM(status = "LATE") AS late_count,
    SUM(status = "NOT_ALLOWED") AS not_allowed_count,
    SUM(status = "ABSENT") AS absent_count
    FROM attendance
    WHERE attendance_date = ?`,
    [today],
  );

  return res.status(200).json({
    success: true,
    date: today,
    summary: {
      total_scans:
        summary[0].present_count +
        summary[0].late_count +
        summary[0].not_allowed_count,
      present_count: summary[0].present_count + summary[0].late_count,
      not_allowed_count: summary[0].not_allowed_count,
      absent_count: summary[0].absent_count,
    },
  });
};

export const getDepartmentAttendanceSummary = async (req, res) => {
  const today = Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const [departments] = await pool.execute(
    `SELECT
       d.department_code,
       COUNT(a.attendance_id) AS total_scans,
       SUM(a.status = 'PRESENT') AS present_count,
       SUM(a.status = 'LATE') AS late_count,
       SUM(a.status = 'NOT_ALLOWED') AS not_allowed_count,
       SUM(a.status = 'ABSENT') AS absent_count
     FROM departments d
     LEFT JOIN students s
       ON s.department_id = d.department_id
       AND s.is_active = 1
     LEFT JOIN attendance a
       ON a.student_id = s.student_id
       AND a.attendance_date = ?
     GROUP BY d.department_id, d.department_code
     ORDER BY d.department_code`,
    [today],
  );
  return res.status(200).json({
    success: true,
    date: today,
    departments,
  });
};

export const getMonthlyAttendanceSummary = async (req, res) => {
  const { month } = req.query;
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid date in YYYY-MM format",
    });
  }

  const [year, monthNumber] = month.split("-").map(Number);
  const startDate = `${month}-01`;
  const nextMonthDate = new Date(Date.UTC(year, monthNumber, 1))
    .toISOString()
    .slice(0, 10);

  const today = Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const currentMonth = today.slice(0, 7);

  let total_days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  if (month > currentMonth) {
    total_days = 0;
  } else if (month === currentMonth) {
    total_days = Number(today.slice(8, 10));
  }

  const [result] = await pool.execute(
    `SELECT DATE_FORMAT(attendance_date, '%Y-%m-%d') AS date,
    SUM(status = 'PRESENT') AS present,
       SUM(status = 'LATE') AS late,
       SUM(status = 'NOT_ALLOWED') AS not_allowed,
       SUM(status = 'ABSENT') AS absent
       FROM attendance
       WHERE attendance_date >= ?
       AND attendance_date < ?
       GROUP BY attendance_date
       ORDER BY attendance_date`,
    [startDate, nextMonthDate],
  );

  const attendanceMap = new Map(result.map((row) => [row.date, row]));

  const chart = [];

  for (let day = 1; day <= total_days; day++) {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    const record = attendanceMap.get(date);
    chart.push({
      date,
      present: Number(record?.present + record?.late || 0),
      late: Number(record?.late || 0),
      absent: Number(record?.absent || 0),
      not_allowed: Number(record?.not_allowed || 0),
    });
  }

  return res.status(200).json({
    success: true,
    chart,
  });
};
