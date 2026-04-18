import express from 'express'
import cors from 'cors';
import pool from './src/config/database.js';
import cookieParser from "cookie-parser";
import publicRoutes from "./src/routes/publicRoutes.js"
import adminRoutes from './src/routes/adminRoutes.js';
import dotenv from "dotenv"

// Load enviroment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(cookieParser());
//Allow REQUEST FROM OUR FRONTEND url ONLY

app.use(
  cors({
    origin: "http://localhost:5173", // your frontend
    credentials: true, // 🔥 MUST
  })
);

// parse incoming JSON  request bodies 
app.use(express.json());

// Public routes:
app.use('/api', publicRoutes)
app.use('/api/admin', adminRoutes)

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
})