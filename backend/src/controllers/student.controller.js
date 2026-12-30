import * as XLSX from "xlsx";
import pool from "../config/db.js";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";

const requiredFields = [
  "roll_number",
  "name",
  "email",
  "phone",
  "department_code",
  "semester",
  "section",
  "distance_from_college_km",
];

export const uploadStudents = async (req, res) => {
  // file uploaded or not
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please upload an Excel file",
    });
  }

  //read excel file
  const workbook = XLSX.read(req.file.buffer, {
    type: "buffer",
  });

  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    return res.status(400).json({
      success: false,
      message: "Excel file is empty",
    });
  }

  const worksheet = workbook.Sheets[firstSheet];

  //converting excel into json
  const rows = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    raw: false,
    defval: "",
  });

  if (rows.length < 2) {
    return res.status(400).json({
      success: false,
      message: "Excel file has no student records",
    });
  }

  // validate excel headers
  const headers = rows[0].map((header) => {
    return String(header).trim().toLowerCase();
  });

  const missingCols = requiredFields.filter((col) => {
    return !headers.includes(col);
  });

  if (missingCols.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid Excel format",
      missingCols,
    });
  }

  //fetching departments and courses
  const [departments] = await pool.execute(
    `SELECT d.department_code, d.department_id,
    c.course_id, c.course_code
    FROM departments d
    LEFT JOIN courses c
    ON d.department_id = c.department_id`,
  );

  const departmentMap = new Map();
  for (const row of departments) {
    if (!departmentMap.has(row.department_code)) {
      departmentMap.set(row.department_code, {
        department_id: row.department_id,
        courses: new Set(),
      });
    }

    if (row.course_code !== null) {
      departmentMap.get(row.department_code).courses.add(row.course_code);
    }
  }

  // validate individual record
  const validStudents = [];
  const invalidStudents = [];

  const seenRollNumbers = new Set();
  const seenEmails = new Set();

  rows.slice(1).forEach((row, index) => {
    const student = {};
    //mapping excel col to student field
    headers.forEach((header, colIndex) => {
      student[header] = String(row[colIndex] ?? "").trim();
    });
    //skip empty rows
    if (!Object.values(student).some((value) => value !== "")) {
      return;
    }

    const errors = [];

    // filed validation
    for (const col of requiredFields) {
      if (!student[col]) {
        errors.push(`${col} is required`);
      }
    }

    //department and course validation
    const department = departmentMap.get(student.department_code);

    if (!department) {
      errors.push("Invalid department code");
    } else if (department.courses.size > 0) {
      if (!student.course_code) {
        errors.push("Course code is required for this department");
      } else if (!department.courses.has(student.course_code)) {
        errors.push("Invalid course code for the selected department");
      }
    } else if (student.course_code) {
      errors.push("This department does not have any courses");
    }

    //email validation
    if (student.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
      errors.push("Invalid email format");
    }

    //semester validation
    const semester = Number(student.semester);
    if (student.semester && (!Number.isInteger(semester) || semester < 1)) {
      errors.push("Invalid Semester");
    }

    //distance validation
    const distance = Number(student.distance_from_college_km);
    if (
      student.distance_from_college_km &&
      (!Number.isFinite(distance) || distance < 0)
    ) {
      errors.push("Invalid distance");
    }

    //duplicate validation
    const rollNumber = student.roll_number;
    const email = student.email.toLowerCase();

    if (rollNumber && seenRollNumbers.has(rollNumber)) {
      errors.push("Duplicate roll number in Excel");
    }
    if (email && seenEmails.has(email)) {
      errors.push("Duplicate email in Excel");
    }

    if (rollNumber) seenRollNumbers.add(rollNumber);
    if (email) seenEmails.add(email);

    // add valid or invalid records
    const record = {
      row_number: index + 2,
      ...student,
      semester,
      distance_from_college_km: distance,
    };

    if (errors.length > 0) {
      invalidStudents.push({
        ...record,
        errors,
      });
    } else {
      validStudents.push(record);
    }
  });

  //return preview
  return res.status(200).json({
    success: true,
    message: "Excel file processed successfully",
    summary: {
      total_rows: validStudents.length + invalidStudents.length,
      valid_count: validStudents.length,
      invalid_count: invalidStudents.length,
    },
    validStudents,
    invalidStudents,
  });
};

export const insertStudents = async (req, res) => {
  const { students } = req.body;

  // check students array exist
  if (!Array.isArray(students) || students.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid students array",
    });
  }

  // mapping department_code to department_id

  const [departments] = await pool.query(
    `SELECT d.department_id, d.department_code,
    c.course_id, c.course_code,
    gs.distance_threshold_km, gs.allowance_within_threshold, gs.allowance_beyond_threshold  
    FROM departments d
    LEFT JOIN courses c
    on d.department_id = c.department_id
    LEFT JOIN gate_settings gs
    ON d.department_id = gs.department_id
    AND ((c.course_id IS NULL AND gs.course_id IS NULL)
    OR c.course_id = gs.course_id)`,
  );

  const departmentMap = new Map();

  for (const row of departments) {
    if (!departmentMap.has(row.department_code)) {
      departmentMap.set(row.department_code, {
        department_id: row.department_id,
        courses: new Map(),
        settings: new Map(),
      });
    }

    const department = departmentMap.get(row.department_code);
    const courseKey = row.course_code ?? null;

    department.settings.set(courseKey, {
      distance_threshold_km: Number(row.distance_threshold_km),
      allowance_within_threshold: row.allowance_within_threshold,
      allowance_beyond_threshold: row.allowance_beyond_threshold,
    });

    if (row.course_id !== null) {
      departmentMap
        .get(row.department_code)
        .courses.set(row.course_code, row.course_id);
    }
  }

  // hashing password
  const password_hash = await bcrypt.hash("12345678", 10);

  const studentValues = students.map((student) => {
    const department = departmentMap.get(student.department_code);

    const course_id = student.course_code
      ? department.courses.get(student.course_code)
      : null;

    const settings = department.settings.get(student.course_code ?? null);
    if (!settings) {
      throw new Error(
        `Gate settings not found for ${student.department_code} - ${student.course_code ?? "No Course"}`,
      );
    }

    const distance = Number(student.distance_from_college_km);

    const late_allowance =
      distance <= settings.distance_threshold_km
        ? settings.allowance_within_threshold
        : settings.allowance_beyond_threshold;

    return [
      student.roll_number,
      student.name,
      student.email,
      password_hash,
      student.phone || null,
      department.department_id,
      course_id,
      student.semester,
      student.section,
      uuidv4(),
      student.distance_from_college_km,
      late_allowance,
    ];
  });

  // bulk insert query
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.query(
      `INSERT INTO students (
        roll_number,
        name,
        email,
        password_hash,
        phone,
        department_id,
        course_id,
        semester,
        section,
        barcode_id,
        distance_from_college_km,
        late_allowance
    ) VALUES ?`,
      [studentValues],
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Students inserted successfully",
      insertedCount: result.affectedRows,
    });
  } catch (error) {
    await connection.rollback();
    return res.status(400).json({
      success: false,
      message: "Students data insertion failed",
    });
    throw error;
  } finally {
    connection.release();
  }
};

export const getStudents = async (req, res) => {
  const { department, course } = req.query;

  if (!department) {
    return res.status(400).json({
      success: false,
      message: "Department is required",
    });
  }

  const [students] = await pool.execute(
    `SELECT
        s.student_id,
        s.roll_number,
        s.name,
        s.semester,
        s.section,
        d.department_name,
        d.department_code,
        c.course_code,
        c.course_name
     FROM students s
     JOIN departments d
       ON s.department_id = d.department_id
       LEFT JOIN courses c
        ON s.course_id = c.course_id
     WHERE d.department_code = ?
     AND (? IS NULL OR c.course_code = ?)
     ORDER BY s.roll_number ASC`,
    [department, course || null, course || null],
  );

  return res.status(200).json({
    success: true,
    count: students.length,
    students,
  });
};

export const getStudentsbyRollNumber = async (req, res) => {
  const { rollNumber } = req.params;

  if (!rollNumber) {
    return res.status(400).json({
      success: false,
      message: "Roll number is required",
    });
  }

  const [students] = await pool.execute(
    `SELECT
        s.student_id,
        s.roll_number,
        s.name,
        s.email,
        s.phone,
        s.semester,
        s.section,
        s.distance_from_college_km,
        s.is_active,
        s.late_allowance,
        d.department_name,
        d.department_code,
        c.course_name, 
        c.course_code
    FROM students s
    JOIN departments d
    ON s.department_id = d.department_id
    LEFT JOIN courses c
    ON s.course_id = c.course_id
    WHERE s.roll_number = ?
    LIMIT 1`,
    [rollNumber],
  );

  if (students.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  return res.status(200).json({
    success: true,
    student: students[0],
  });
};

export const getStudentAttendance = async (req, res) => {
  const { rollNumber } = req.params;
  const { month } = req.query;
  //validating roll number
  if (!rollNumber) {
    return res.status(400).json({
      success: false,
      message: "Roll number is required",
    });
  }
  //validating month
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return res.status(400).json({
      success: false,
      message: "Valid month is required (YYYY-MM)",
    });
  }
  //find student
  const [student] = await pool.execute(
    `SELECT student_id
    FROM students
    WHERE roll_number = ?
    LIMIT 1`,
    [rollNumber],
  );

  if (student.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  const studentId = student[0].student_id;

  //calculate date range
  const [year, monthNumber] = month.split("-").map(Number);

  const startDate = `${month}-01`;
  const nextMonth = new Date(Date.UTC(year, monthNumber, 1))
    .toISOString()
    .slice(0, 10);

  //fetch attendance
  const [attendance] = await pool.execute(
    `SELECT attendance_date, entry_time, status
    FROM attendance
    WHERE student_id = ?
    AND attendance_date >= ?
    AND attendance_date < ?
    ORDER BY attendance_date ASC`,
    [studentId, startDate, nextMonth],
  );

  if (attendance.length === 0) {
    return res.status(400).json({
      success: false,
      message: `There is no attendance record of ${rollNumber}`,
    });
  }

  const summary = {
    total_days: attendance.length,
    present: attendance.filter((record) => record.status === "PRESENT").length,
    late: attendance.filter((record) => record.status === "LATE").length,
    absent: attendance.filter((record) => record.status === "ABSENT").length,
    not_allowed: attendance.filter((record) => record.status === "NOT_ALLOWED")
      .length,
  };

  return res.status(200).json({
    success: true,
    roll_number: rollNumber,
    month,
    summary,
    attendance,
  });
};

export const updateLateAllowanceCount = async (req, res) => {
  const { rollNumber } = req.params;
  const { lateCount } = req.body;

  if (
    !rollNumber ||
    lateCount === undefined ||
    lateCount === null ||
    !Number.isInteger(Number(lateCount)) ||
    Number(lateCount) < 0
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Please provide a valid roll number and non-negative integer late allowance",
    });
  }

  const [students] = await pool.execute(
    `SELECT student_id
    FROM students
    WHERE roll_number = ?
    LIMIT 1`,
    [rollNumber],
  );

  if (students.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  await pool.execute(
    `UPDATE students
    SET late_allowance = ?
    WHERE roll_number = ?`,
    [lateCount, rollNumber],
  );

  return res.status(200).json({
    success: true,
    message: "Late allowance updated successfully",
  });
};

export const updateStudentStatus = async (req, res) => {
  const { rollNumber } = req.params;

  if (!rollNumber) {
    return res.status(400).json({
      success: false,
      message: "Roll number is required",
    });
  }

  const [result] = await pool.execute(
    `UPDATE students
    SET is_active = NOT is_active
    WHERE roll_number = ?`,
    [rollNumber],
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Status updated successfully",
    roll_number: rollNumber,
  });
};

export const updateStudentDetails = async (req, res) => {
  const { rollNumber } = req.params;
  const { updates } = req.body;

  const allowedFields = [
    "name",
    "email",
    "phone",
    "department_code",
    "course_code",
    "semester",
    "section",
    "distance_from_college_km",
  ];

  const fields = Object.keys(updates);

  if (fields.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Please provide at least one field to update",
    });
  }

  const invalidFields = fields.filter(
    (field) => !allowedFields.includes(field),
  );

  if (invalidFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid fields provided",
      invalidFields,
    });
  }

  const errors = [];

  if ("name" in updates) {
    if (typeof updates.name !== "string" || !updates.name.trim()) {
      errors.push("Name must be a non-empty string");
    }
  }
  if ("email" in updates) {
    if (
      typeof updates.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)
    ) {
      errors.push("Please provide a valid email");
    }
  }
  if ("phone" in updates) {
    if (
      updates.phone !== null &&
      (typeof updates.phone !== "string" ||
        !/^\+?[0-9]{7,15}$/.test(updates.phone))
    ) {
      errors.push("Please provide a valid phone number");
    }
  }
  if ("semester" in updates) {
    if (!Number.isInteger(updates.semester) || updates.semester < 1) {
      errors.push("Semester must be a positive integer");
    }
  }
  if ("section" in updates) {
    if (typeof updates.section !== "string" || !updates.section.trim()) {
      errors.push("Section cannot be empty");
    }
  }
  if ("distance_from_college_km" in updates) {
    const distance = updates.distance_from_college_km;

    if (
      distance !== null &&
      (typeof distance !== "number" ||
        !Number.isFinite(distance) ||
        distance < 0)
    ) {
      errors.push("Distance must be a non-negative number or null");
    }
  }
  if ("department_code" in updates) {
    if (
      typeof updates.department_code !== "string" ||
      !updates.department_code.trim()
    ) {
      errors.push("Department code must be a non-empty string");
    }
  }
  if ("course_code" in updates) {
    if (
      typeof updates.course_code !== "string" ||
      !updates.course_code.trim()
    ) {
      errors.push("Course code must be a non-empty string");
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      errors,
    });
  }

  if (updates.email !== undefined) {
    const [existingEmail] = await pool.execute(
      `SELECT student_id
      FROM students
      WHERE email = ?
      AND roll_number != ?
      LIMIT 1`,
      [updates.email, rollNumber],
    );

    if (existingEmail.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already belongs to another student",
      });
    }
  }

  const [existingStudents] = await pool.execute(
    `SELECT s.department_id,
    s.course_id,
    d.department_code,
    c.course_code
    FROM students s
    JOIN departments d
    ON d.department_id = s.department_id
    LEFT JOIN courses c
    ON c.course_id = s.course_id
    WHERE roll_number = ?
    LIMIT 1`,
    [rollNumber],
  );

  if (existingStudents.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  const existingStudent = existingStudents[0];

  const targetDepartmentCode =
    updates.department_code ?? existingStudent.department_code;

  const [departments] = await pool.execute(
    `SELECT d.department_id, d.department_code,
    c.course_id, c.course_code
    FROM departments d
    LEFT JOIN courses c
    ON d.department_id = c.department_id
    WHERE d.department_code = ?`,
    [targetDepartmentCode],
  );

  if (departments.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid department code",
    });
  }

  const targetDepartmentId = departments[0].department_id;

  const availableCourses = departments
    .filter((row) => row.course_id !== null)
    .map((row) => ({
      course_id: row.course_id,
      course_code: row.course_code,
    }));

  let targetCourseId = null;

  if (availableCourses.length > 0) {
    const targetCourseCode = updates.course_code ?? existingStudent.course_code;

    if (!targetCourseCode) {
      return res.status(400).json({
        success: false,
        message: "Course code is required for this department",
      });
    }

    const selectedCourse = availableCourses.find(
      (course) => course.course_code === targetCourseCode,
    );

    if (!selectedCourse) {
      return res.status(400).json({
        success: false,
        message: "Invalid course code for the selected department",
      });
    }

    targetCourseId = selectedCourse.course_id;
  } else if (updates.course_code !== undefined) {
    return res.status(400).json({
      success: false,
      message: "This department does not have any courses",
    });
  }

  const updateData = { ...updates };
  delete updateData.course_code;
  delete updateData.department_code;

  updateData.department_id = targetDepartmentId;
  updateData.course_id = targetCourseId;

  const columns = Object.keys(updateData);
  const values = Object.values(updateData);

  const setClause = columns.map((column) => `${column} = ?`).join(", ");

  await pool.execute(
    `UPDATE students 
    SET ${setClause}
    WHERE roll_number = ?`,
    [...values, rollNumber],
  );

  return res.status(200).json({
    success: true,
    message: "Student updated successfully",
  });
};

export const getStudentTodayAttendanceStatus = async (req, res) => {
  const { rollNumber } = req.params;

  if (!rollNumber) {
    return res.status(400).json({
      success: false,
      message: "Roll number is required",
    });
  }

  const [students] = await pool.execute(
    `SELECT student_id
    FROM students
    WHERE roll_number = ?
    LIMIT 1`,
    [rollNumber],
  );

  if (students.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const [attendance] = await pool.execute(
    `SELECT status
    FROM attendance
    WHERE attendance_date = ?  
    AND student_id = ?
    LIMIT 1`,
    [today, students[0].student_id],
  );

  if (attendance.length === 0) {
    return res.status(200).json({
      success: true,
      status: "",
    });
  }

  return res.status(200).json({
    success: true,
    status: attendance[0].status,
  });
};
