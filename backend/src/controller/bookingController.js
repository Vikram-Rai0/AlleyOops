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


// ADMIN: Get all bookings (with filters)
export const getAllBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit; // For pagination

    let query = `
      SELECT b.*, c.court_name, c.hourly_rate
      FROM bookings b
      LEFT JOIN courts c ON b.court_id = c.id
    `;
    const params = [];

    // Filter by status if provided
    if (status) {
      query += ' WHERE b.status = ?';
      params.push(status);
    }

    query += ' ORDER BY b.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [bookings] = await pool.query(query, params);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM bookings';
    const countParams = [];
    if (status) {
      countQuery += ' WHERE status = ?';
      countParams.push(status);
    }
    const [countResult] = await pool.query(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      bookings,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

