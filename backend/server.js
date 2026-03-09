import express from 'express'
import cors from 'cors';
import dotend from 'dotenv';
import pool from './config/database.js';

const app = express();
const PORT = process.env.PORT || 5000;

//Allow REQUEST FROM OUR FRONTEND url ONLY

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
}));

// parse incoming JSON  request bodies 
app.use(express.json());

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
})