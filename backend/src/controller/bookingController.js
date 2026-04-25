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

    //Pagination
    query += ` ORDER BY b.created_at DESC LIMIT ? OFFSET ?`;
    params.push(safeLimit, offset);
    const [bookings] = await pool.execute(query, params);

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

// Admin : Approve Booking (Transcation Safe)

export const approveBooking = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { court_id } = req.body;

    if (!id || isNaN(id)) return res.status(400).json({ message: 'Invalid booking ID.' });
    if (!court_id || isNaN(court_id)) return res.status(400).json({ message: 'Valid court_id required.' });

    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status, slot_id FROM bookings WHERE id = ? FOR UPDATE", [id]
    );

    if (!booking) {
      await conn.rollback();
      return res.status(404).json({ message: 'Booking not found.' });
    }
    if (booking.status !== 'pending') {
      await conn.rollback();
      return res.status(400).json({ message: `Booking already ${booking.status}.` });
    }

    // Declare slot OUTSIDE the if-block
    let slot = null;
    if (booking.slot_id) {
      const [[foundSlot]] = await conn.execute(
        "SELECT id, status FROM time_slots WHERE id = ? FOR UPDATE",
        [booking.slot_id]
      );
      slot = foundSlot;
    }

    // Only check slot if the booking has one assigned
    if (booking.slot_id) {
      if (!slot) {
        await conn.rollback();
        return res.status(404).json({ message: 'Assigned slot not found.' });
      }
      if (slot.status !== 'available') {
        await conn.rollback();
        return res.status(400).json({ message: 'Slot is already booked.' });
      }
      await conn.execute("UPDATE time_slots SET status = 'booked' WHERE id = ?", [booking.slot_id]);
    }

    await conn.execute(
      "UPDATE bookings SET status = 'confirmed', court_id = ? WHERE id = ?",
      [court_id, id]
    );
    await conn.commit();
    return res.json({ success: true, message: 'Booking confirmed.' });

  } catch (error) {
    await conn.rollback();
    next(error);
  } finally {
    conn.release();
  }
};



export const rejectBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      "UPDATE bookings SET status = 'rejected' WHERE id = ? AND status = 'pending'",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({ message: 'Invalid or already processed booking.' })
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const completeBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      
      "UPDATE bookings SET status = 'completed' WHERE id = ? AND status = 'confirmed'"
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Invalid booking state.' });
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}