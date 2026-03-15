import pool from "../config/database.js";
export const createBooking = async (req, res) => {
  try {

    const { name, phone, email, sport_type, requested_date, requested_time, duration, status, notes } = req.body;
    if (!name || !phone || !email || !sport_type || !requested_date || !requested_time || !duration || !status) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields.'
      });
    }
    // Only basketball and pickleball can be booked 
    const allowedSports = ["basketball", 'pickelball'];
    if (!allowedSports.includes(sport_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sport type'
      });
    }

    // Validate duration (prevent abuse)
    if (duration <= 0 || duration > 6) {
      return res.status(400).json({
        success: false,
        message: "Invalid duration"
      });
    }
    // Insert the booking in booking table 
    const query =
      `INSERT INTO bookings (name , phone , email ,sport_type , requested_date ,requested_time , duration, notes)  VALUES(?,?,?,?,?,?,?,?) `;
    const values = [
      name.trim(),
      phone.trim(),
      email.trim().toLowerCase(),
      sport_type,
      requested_date,
      requested_time,
      duration,
      notes ? notes.trim() : null
    ];

    const [result] = await pool.execute(query, values);

    return res.status(201).json({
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
    let { status, page = 1, limit = 10 } = req.query;

    // Convert to numbers
    page = parseInt(page);
    limit = parseInt(limit);

    // Prevent abuse (limit max records per request)
    if (limit > 50) limit = 50;
    if (page < 1) page = 1;

    const offset = (page - 1) * limit;

    // Allowed booking statuses
    const allowedStatus = ["pending", "approved", "rejected", "cancelled"];

    let query = `
      SELECT 
        b.id,
        b.name,
        b.phone,
        b.email,
        b.sport_type,
        b.requested_date,
        b.requested_time,
        b.duration,
        b.status,
        b.notes,
        b.created_at,
        c.court_name,
        c.hourly_rate
      FROM bookings b
      LEFT JOIN courts c ON b.court_id = c.id
    `;

    const params = [];

    // Status filter validation
    if (status) {
      if (!allowedStatus.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status filter",
        });
      }

      query += " WHERE b.status = ?";
      params.push(status);
    }

    query += " ORDER BY b.created_at DESC LIMIT ? OFFSET ?";
    params.push(limit, offset);

    // Prepared statement execution
    const [bookings] = await pool.execute(query, params);

    // Count query for pagination
    let countQuery = "SELECT COUNT(*) as total FROM bookings";
    const countParams = [];

    if (status) {
      countQuery += " WHERE status = ?";
      countParams.push(status);
    }

    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    return res.status(200).json({
      success: true,
      data: bookings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    next(error);
  }
};

