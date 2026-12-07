import mysql from "mysql2/promise";
import env from "./env.js";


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

export default pool;