import pool from "../config/database.js";
export const createBooking = async (req, res) => {
    try {

        const { name, phone, email, sport_type, requested_date, requested_time, duration, status, notes } = req.body;
        if (!name || !phone || !email || !sport_type || !requested_date || !requested_time || !duration || !status) {
            return res.status(400).json({ message: 'Please fill in all required fields.' });
        }
        // Only basketball and pickleball can be booked 
        if (!['basketball', 'pickleball'].includes(sport_type)) {
            return res.status(400).json({ message: 'Invalid sport type' });
        }
        // Insert the booking in booking table 
        const [result] = await pool.query(
            `INSERT INTO bookings (name , phone , email ,sport_type , requested_date ,requested_time , duration, notes)  VALUES(?,?,?,?,?,?,?,?) `,
            [name, phone, email, sport_type, requested_date, requested_time, duration, notes || null]
        );

        res.status(201).json({
            success: true,
            message: 'Booking request submitted! We will contact you to comfirm.',
            bookingId: result.insertId,
        });
    } catch (error) {
        next(error);
    }
}

// Admin : Get all bookings (with filters)
