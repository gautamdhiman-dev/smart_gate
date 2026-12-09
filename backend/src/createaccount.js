import pool from "./config/db.js";
import bcrypt from "bcrypt";

async function createAdmin() {
  try {
    const name = "Firdosh";
    const email = "firdosh1216@gmail.com";
    const password = "password";

    const [existingAdmin] = await pool.execute(
      "SELECT admin_id FROM admin_users WHERE email = ?",
      [email],
    );

    if (existingAdmin.length > 0) {
      console.log("Admin account already exists.");
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute(
      `INSERT INTO admin_users
            (name, email, password_hash, role)
            VALUES (?, ?, ?, ?)`,
      [name, email, passwordHash, "HOD"],
    );

    console.log("Admin created successfully!");
    console.log("Admin ID:", result.insertId);
    console.log("Email:", email);
  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

async function createStudent() {
  try {
    const name = "Rahul Sharma";
    const rollNumber = "2026001";
    const email = "rahul.test@example.com";
    const password = "Test@12345";
    const departmentCode = "BCA";
    const semester = 1;
    const section = "A";
    const barcodeId = "550e8400-e29b-41d4-a716-446655440000";
    const phone = "9876543210";
    const distanceFromCollege = 8.5;

    // Check whether student already exists
    const [existingStudent] = await pool.execute(
      `SELECT student_id FROM students
             WHERE roll_number = ? OR email = ?`,
      [rollNumber, email],
    );

    if (existingStudent.length > 0) {
      console.log("Student account already exists.");
      return;
    }

    // Find department ID
    const [departments] = await pool.execute(
      `SELECT department_id FROM departments
             WHERE department_code = ?`,
      [departmentCode],
    );

    if (departments.length === 0) {
      throw new Error("Department not found.");
    }

    const departmentId = departments[0].department_id;

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Insert student
    const [result] = await pool.execute(
      `INSERT INTO students
            (roll_number, name, email, phone,  password_hash,
             department_id, semester, section, barcode_id, distance_from_college_km)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rollNumber,
        name,
        email,
        phone,
        passwordHash,
        departmentId,
        semester,
        section,
        barcodeId,
        distanceFromCollege,
      ],
    );

    console.log("Student created successfully!");
    console.log("Student ID:", result.insertId);
    console.log("Roll Number:", rollNumber);
    console.log("Barcode ID:", barcodeId);
  } catch (error) {
    console.error("Student creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

async function createTeacher() {
  try {
    const name = "Amit Kumar";
    const email = "amit.teacher@example.com";
    const password = "Teacher@123";

    // Check if teacher already exists
    const [existingTeacher] = await pool.execute(
      `SELECT teacher_id FROM teacher_users
             WHERE email = ?`,
      [email],
    );

    if (existingTeacher.length > 0) {
      console.log("Teacher account already exists.");
      return;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Insert teacher
    const [result] = await pool.execute(
      `INSERT INTO teacher_users
             (name, email, password_hash)
             VALUES (?, ?, ?)`,
      [name, email, passwordHash],
    );

    console.log("Teacher created successfully!");
    console.log("Teacher ID:", result.insertId);
    console.log("Email:", email);
  } catch (error) {
    console.error("Teacher creation failed:", error.message);
    process.exitCode = 1;
  }
}
createTeacher();
