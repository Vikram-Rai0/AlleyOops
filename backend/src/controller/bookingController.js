import pool from '../config/database.js';

// Utility: validate pagination safely
const getPagination = (page, limit) => {
  const safePage = Math.max(parseInt(page) || 1, 1);
  const safeLimit = Math.min(Math.max(parseInt(limit) || 10, 1), 50); // max 50
  const offset = (safePage - 1) * safeLimit;
  return { safePage, safeLimit, offset };
};

// ─────────────────────────────────────────
// PUBLIC: Create Booking (SECURE)
// ─────────────────────────────────────────
export const createBooking = async (req, res, next) => {
  try {
    let { name, phone, email, sport_type, requested_date, requested_time, duration, notes } = req.body;

    // Basic validation
    if (!name || !phone || !email || !sport_type || !requested_date || !requested_time || !duration) {
      return res.status(400).json({ message: 'All required fields must be provided.' });
    }

    // Sanitize
    name = name.trim();
    email = email.trim().toLowerCase();
    phone = phone.trim();

    // Strict validation
    if (!/^[a-zA-Z\s]{2,50}$/.test(name)) {
      return res.status(400).json({ message: 'Invalid name format.' });
    }

    if (!/^\d{7,15}$/.test(phone)) {
      return res.status(400).json({ message: 'Invalid phone number.' });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Invalid email.' });
    }

    if (!['basketball', 'pickleball'].includes(sport_type)) {
      return res.status(400).json({ message: 'Invalid sport type.' });
    }

    if (isNaN(duration) || duration <= 0 || duration > 5) {
      return res.status(400).json({ message: 'Invalid duration.' });
    }

    // Insert booking (prepared = safe)
    const [result] = await pool.execute(
      `INSERT INTO bookings 
      (name, phone, email, sport_type, requested_date, requested_time, duration, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [name, phone, email, sport_type, requested_date, requested_time, duration, notes?.trim() || null]
    );

    res.status(201).json({
      success: true,
      bookingId: result.insertId,
    });

  } catch (error) {
    next(error);
  }
};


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

