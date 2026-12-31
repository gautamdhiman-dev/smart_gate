import pool from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

export const adminLogin = async (req, res) => {
  const { email, password } = req.body; // getting email and password from frontend

  //validating email and password
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }
  //find admin account
  const [rows] = await pool.execute(
    `SELECT admin_id, name, email, password_hash, role
             FROM admin_users
             WHERE email = ?
             LIMIT 1`,
    [email.trim()],
  );
  const admin = rows[0];
  //verifying email and password
  if (!admin) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  const isPasswordValid = await bcrypt.compare(password, admin.password_hash);

  if (!isPasswordValid) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  //jwt generation

  const token = jwt.sign(
    {
      id: admin.admin_id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      userType: "ADMIN",
    },
    env.JWT_SECRET,
    { expiresIn: "8h" },
  );

  // http cookie
  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000,
  });

  //response
  res.status(200).json({
    success: true,
    message: "Login successful",
    user: {
      id: admin.admin_id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  });
};

export const studentLogin = async (req, res) => {
  const { email, password } = req.body; // getting the values(email and password) from frontend

  //validating email and password
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }
  // searching student account
  const [rows] = await pool.execute(
    `SELECT 
      s.student_id,
      s.roll_number,
      s.name,
      s.email,
      s.phone,
      s.password_hash,
      s.is_active,
      s.semester,
      s.barcode_id,
      s.section,
      s.distance_from_college_km,
      s.late_allowance,
      d.department_name,
      d.department_code
   FROM students s
   JOIN departments d
      ON s.department_id = d.department_id
   WHERE s.email = ?
   LIMIT 1`,
    [email.trim()],
  );

  const student = rows[0];
  //check student exists
  if (!student) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  // check student active or not
  if (!student.is_active) {
    return res.status(403).json({
      success: false,
      message: "Your account is inactive",
    });
  }

  //verify password
  const isPasswordValid = await bcrypt.compare(password, student.password_hash);
  if (!isPasswordValid) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  //jwt token generation
  const token = jwt.sign(
    {
      id: student.student_id,
      rollNumber: student.roll_number,
      name: student.name,
      email: student.email,
      phone: student.phone,
      department: student.department_name,
      departmentCode: student.department_code,
      semester: student.semester,
      section: student.section,
      distanceFromCollege: student.distance_from_college_km,
      role: "STUDENT",
      barcode_id: student.barcode_id,
      late_allowance: student.late_allowance,
    },
    env.JWT_SECRET,
    { expiresIn: "8h" },
  );

  //set http cookie
  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000,
  });

  //send  response
  return res.status(200).json({
    success: true,
    message: "Student login successfully",
    user: {
      id: student.student_id,
      rollNumber: student.roll_number,
      name: student.name,
      email: student.email,
      phone: student.phone,
      department: student.department_name,
      departmentCode: student.department_code,
      semester: student.semester,
      section: student.section,
      distanceFromCollege: student.distance_from_college_km,
      barcode_id: student.barcode_id,
      role: "STUDENT",
      late_allowance: student.late_allowance,
    },
  });
};

export const teacherLogin = async (req, res) => {
  const { email, password } = req.body; //getting values from frontend

  //validating credentials
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  //searching teacher
  const [rows] = await pool.execute(
    `SELECT teacher_id, name, email, password_hash, is_active
    from teacher_users
    WHERE email = ?
    LIMIT 1`,
    [email.trim()],
  );
  const teacher = rows[0];

  //check status
  if (!teacher.is_active) {
    return res.status(403).json({
      success: false,
      message: "Your account is inactive",
    });
  }

  //verify password
  const isPasswordValid = bcrypt.compare(password, teacher.password_hash);
  if (!isPasswordValid) {
    return res.status(403).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  //jwt token creation
  const token = jwt.sign(
    {
      id: teacher.teacher_id,
      name: teacher.name,
      email: teacher.email,
      role: "TEACHER",
    },
    env.JWT_SECRET,
    { expiresIn: "8h" },
  );

  // set cookie
  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000,
  });

  // response
  return res.status(200).json({
    success: true,
    message: "Teacher login successful",
    user: {
      id: teacher.teacher_id,
      name: teacher.name,
      email: teacher.email,
      role: "TEACHER",
    },
  });
};

export const checkMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

export const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};
