import express from 'express'
import cors from 'cors';
import pool from './src/config/database.js';
import publicRoutes from "./src/routes/publicRoutes.js"
import adminRoutes from './src/routes/adminRoutes.js';
import dotenv from "dotenv"

// Load enviroment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

//Allow REQUEST FROM OUR FRONTEND url ONLY

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
}));

// parse incoming JSON  request bodies 
app.use(express.json());

// Public routes:
app.use('/api', publicRoutes)
app.use('/api', adminRoutes)

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
})