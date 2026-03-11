import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

//create a POOL of connections 
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: 10,
});

// Test the connection when this file loads 
const testConnection = async () => {
    try {
        const conn = await pool.getConnection();
        console.log('Database connected successfully');
        conn.release(); //Always release connections back to the pool
    } catch (error) {
        console.error('Database connection failed:', error.message);
        process.exit(1); // stop the server if DB can't connect
    }
}
testConnection();

export default pool;