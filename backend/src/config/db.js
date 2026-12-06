import mysql from "mysql2/promise";
import env from "./env.js";

console.log({
    host: env.TIDB_HOST,
    port: env.TIDB_PORT,
    user: env.TIDB_USER,
    database: env.TIDB_DATABASE,
    ssl: env.TIDB_ENABLE_SSL
});

const pool = mysql.createPool({
    host: env.TIDB_HOST,
    port: env.TIDB_PORT,
    user: env.TIDB_USER,
    password: env.TIDB_PASSWORD,
    database: env.TIDB_DATABASE,

    ssl: {
        minVersion: "TLSv1.2",
        rejectUnauthorized: true
    },

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

try {
    const connection = await pool.getConnection();
    console.log("Database connected successfully!");
    connection.release();
} catch (error) {
    console.error("Database connection failed:");
    console.error(error);
}

export default pool;