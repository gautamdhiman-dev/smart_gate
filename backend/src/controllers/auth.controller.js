import pool from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

export const adminLogin = async (req, res) => {
  const { email, password } = req.body;
  console.log(req.body) // getting role, email and password from frontend
  //validating email and password
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }
  //find admin account
  const [rows] = await pool.execute(
    `SELECT admin_id, name, email, password_hash, role, is_active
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
      userId: admin.admin_id,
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
