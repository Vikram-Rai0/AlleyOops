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
    const { status } = req.query;
    const { safePage, safeLimit, offset } = getPagination(req.query.page, req.query.limit);

    let query = `
      SELECT b.*, c.court_name, c.hourly_rate
      FROM bookings b
      LEFT JOIN courts c ON b.court_id = c.id
    `;

    const params = [];

    // status filter
    if (status) {
      if (!['pending', 'confirmed', 'completed', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status filter.' });
      }

      query += ` WHERE b.status = ?`;
      params.push(status);
    }

    // pagination
    // pagination
    query += ` ORDER BY b.created_at DESC LIMIT ${safeLimit} OFFSET ${offset}`;

    const [bookings] = await pool.execute(query, params);

    // total count
    let countQuery = `SELECT COUNT(*) as total FROM bookings`;
    const countParams = [];

    if (status) {
      countQuery += ` WHERE status = ?`;
      countParams.push(status);
    }

    const [[{ total }]] = await pool.execute(countQuery, countParams);

    res.json({
      success: true,
      bookings,
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit)
      }
    });

  } catch (error) {
    next(error);
  }
};