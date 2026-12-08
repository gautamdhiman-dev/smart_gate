import pool from "./config/db.js";
import bcrypt from "bcrypt";

async function createAdmin ()  {
    try {
        const name = "Firdosh";
        const email = "firdosh1216@gmail.com";
        const password = "password";
        
        const [existingAdmin] = await pool.execute(
            "SELECT admin_id FROM admin_users WHERE email = ?",
            [email]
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
            [name, email, passwordHash, "HOD"]
        );

        console.log("Admin created successfully!");
        console.log("Admin ID:", result.insertId);
        console.log("Email:", email);


    } catch(error) {
         console.error("Admin creation failed:", error.message);
        process.exitCode = 1;
    } finally {
        await pool.end()
    }
}

createAdmin();
