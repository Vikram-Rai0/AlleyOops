import pool from "../config/database.js";

// Allowed sports
const ALLOWED_SPORTS = ["basketball", "pickleball"];

export const getCourts = async (req, res, next) => {
    try {
        let { sport_type, limit = 10, page = 1 } = req.query;

        // Convert pagination values
        limit = parseInt(limit) || 20;
        page = parseInt(page) || 1;

        // after validation
        limit = Math.min(parseInt(limit) || 20, 50);
        page = Math.max(parseInt(page) || 1, 1);
        const offset = (page - 1) * limit;

        let query = `
  SELECT id, court_name, sport_type, hourly_rate, status
  FROM courts
  WHERE status = 'active'
`;

        const params = [];

        if (sport_type) {
            if (!ALLOWED_SPORTS.includes(sport_type)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid sport type filter",
                });
            }
            query += " AND sport_type = ?";
            params.push(sport_type);
        }

        // interpolate LIMIT and OFFSET directly
        query += ` ORDER BY court_name ASC LIMIT ${limit} OFFSET ${offset}`;

        const [courts] = await pool.execute(query, params);

        return res.status(200).json({
            success: true,
            count: courts.length,
            data: courts,
            pagination: {
                page,
                limit,
            },
        });

    } catch (error) {
        next(error);
        console.log("Query:", query);
        console.log("Params:", params);

    }
};

export const getSlots = async (req, res, next) => {
    try {
        const { court_id, date, limit = 20 } = req.query;

        limit = parseInt(limit);
        if (limit > 50) limit = 50;

        let query = `SELECT ts.id, ts.date, ts.start_time, ts.end_time, ts.status, c.court_name, c.sport_type, c.hourly_rate 
        FROM time_slots ts
        JOIN courts c ON ts.court_id = c.id
        WHERE ts.status = 'available'`;

        const params = []

        if (court_id) {
            if (isNaN(court_id)) {
                return res.status(400).json({ success: false, message: "Invalid court_id" });
            }
            query += " AND ts.court_id = ?"
            params.push(Number(court_id));
        }

        if (date) {
            query += " AND ts.date = ?";
            params.push(date);
        }
        query += " ORDER BY ts.date, ts.start_time LIMIT ?";
        params.push(limit);
        const [slots] = await pool.execute(query, params);
        res.status(200).json({ success: true, data: slots });
    } catch (error) {
        next(error)
    }
}


export const createCourt = async (req, res, next) => {
    try {
        const { sport_type, court_name, hourly_rate } = req.body;

        if (!sport_type || !court_name || !hourly_rate) {
            return res.status(400).json({ message: "All fields required" });
        }

        if (!ALLOWED_SPORTS.includes(sport_type)) {
            return res.status(400).json({ success: false, message: "Invalid sport type" });
        }

        if (hourly_rate <= 0) {
            return res.status(400).json({ success: false, message: "Invalid hourly rate" });
        }

        const [result] = await pool.execute(
            `INSERT INTO courts (sport_type,court_name,hourly_rate)VALUES(?,?,?)`,
            [sport_type, court_name.trim(), hourly_rate]
        );


        res.status(201).json({
            success: true,
            message: "Court create successfully",
            courtId: result.insertId,
        });

    } catch (error) {
        next(error)
    }
}

export const updateCourt = async (req, res, next) => {
    try {

        const { id } = req.params;

        if (!id || isNaN(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid court ID",
            });
        }


        let { court_name, hourly_rate, status } = req.body;


        const allowedFields = ["court_name", "hourly_rate", "status"];
        const requestFields = Object.keys(req.body);

        const isValidFields = requestFields.every(field =>
            allowedFields.includes(field)
        );

        if (!isValidFields) {
            return res.status(400).json({
                success: false,
                message: "Invalid fields in request",
            });
        }


        if (court_name !== undefined) {
            court_name = court_name.trim();
            if (court_name.length < 2) {
                return res.status(400).json({
                    success: false,
                    message: "Court name too short",
                });
            }
        }

        if (hourly_rate !== undefined) {
            if (isNaN(hourly_rate) || hourly_rate < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid hourly rate",
                });
            }
        }

        const allowedStatus = ["active", "inactive"];

        if (status !== undefined && !allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status",
            });
        }


        const [existing] = await pool.execute(
            "SELECT id FROM courts WHERE id = ?",
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Court not found",
            });
        }


        const [result] = await pool.execute(
            `UPDATE courts 
       SET court_name = COALESCE(?, court_name),
           hourly_rate = COALESCE(?, hourly_rate),
           status = COALESCE(?, status)
       WHERE id = ?`,
            [
                court_name ?? null,
                hourly_rate ?? null,
                status ?? null,
                id,
            ]
        );


        return res.status(200).json({
            success: true,
            message: "Court updated successfully",
        });

    } catch (error) {

        next(error);
    }
};

export const createSlots = async (req, res, next) => {
    try {
        let { court_id, date, start_time, end_time, status } = req.body;

        // Basic validation
        if (!court_id || !date || !start_time || !end_time || !status) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Normalize first
        court_id = Number(court_id);
        date = date.trim();
        start_time = start_time.trim();
        end_time = end_time.trim();
        status = status.trim().toLowerCase();

        //  Type validation
        if (isNaN(court_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid court ID"
            });
        }

        // ENUM validation (after normalize)
        const allowedStatus = ["available", "booked", "blocked"];
        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value"
            });
        }

        // Time logic validation
        if (start_time >= end_time) {
            return res.status(400).json({
                success: false,
                message: "Start time must be before end time"
            });
        }

        // Prevent overlapping slots
        const [existing] = await pool.execute(
            `SELECT id FROM time_slots 
             WHERE court_id = ? 
             AND date = ?
             AND (start_time < ? AND end_time > ?)`,
            [court_id, date, end_time, start_time]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Time slot overlaps with existing slot"
            });
        }

        // Insert slot
        const [result] = await pool.execute(
            `INSERT INTO time_slots (court_id, date, start_time, end_time, status)
             VALUES (?, ?, ?, ?, ?)`,
            [court_id, date, start_time, end_time, status]
        );

        return res.status(201).json({
            success: true,
            message: "Slot created successfully",
            slotId: result.insertId
        });

    } catch (error) {
        next(error);
    }
};

export const deleteSlot = async (req, res, next) => {
    try {
        let { id } = req.params;

        //  Validate
        if (!id || isNaN(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid slot ID",
            });
        }

        id = Number(id);

        //  Check if slot exists
        const [rows] = await pool.execute(
            `SELECT status FROM time_slots WHERE id = ?`,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Slot not found",
            });
        }

        // Business rule check
        if (rows[0].status !== "available") {
            return res.status(400).json({
                success: false,
                message: "Only available slots can be deleted",
            });
        }

        // Delete
        await pool.execute(
            `DELETE FROM time_slots WHERE id = ?`,
            [id]
        );

        return res.status(200).json({
            success: true,
            message: "Slot deleted successfully",
        });

    } catch (error) {
        next(error);
    }
};

export const getAllSlots = async (req, res, next) => {
    try {
        let { page = 1, limit = 10, date, status, sport_type } = req.query;

        // ✅ Pagination validation
        page = Number(page) || 1;
        limit = Number(limit) || 10;

        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const offset = (page - 1) * limit;

        // ✅ ENUM validation
        const allowedStatus = ["available", "booked", "blocked"];
        if (status && !allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status filter"
            });
        }

        // ✅ Base query
        let query = `
            SELECT ts.*, c.court_name, c.sport_type, c.hourly_rate
            FROM time_slots ts
            JOIN courts c ON ts.court_id = c.id
            WHERE 1=1
        `;

        const values = [];

        // ✅ Filters
        if (date) {
            query += ` AND ts.date = ?`;
            values.push(date);
        }

        if (status) {
            query += ` AND ts.status = ?`;
            values.push(status);
        }

        if (sport_type) {
            query += ` AND c.sport_type = ?`;
            values.push(sport_type);
        }

        // ✅ Sorting + Pagination
        query += ` ORDER BY ts.date DESC, ts.start_time ASC LIMIT ? OFFSET ?`;
        values.push(limit, offset);

        const [slots] = await pool.execute(query, values);

        // ✅ Total count (without limit/offset)
        const countValues = values.slice(0, values.length - 2);

        let countQuery = `
            SELECT COUNT(*) as total
            FROM time_slots ts
            JOIN courts c ON ts.court_id = c.id
            WHERE 1=1
        `;

        if (date) countQuery += ` AND ts.date = ?`;
        if (status) countQuery += ` AND ts.status = ?`;
        if (sport_type) countQuery += ` AND c.sport_type = ?`;

        const [countResult] = await pool.execute(countQuery, countValues);

        return res.status(200).json({
            success: true,
            page,
            limit,
            total: countResult[0].total,
            slots
        });

    } catch (error) {
        next(error);
    }
};