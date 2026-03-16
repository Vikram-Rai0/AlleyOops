import pool from "../config/database.js";

// Allowed sports
const ALLOWED_SPORTS = ["basketball", "pickleball"];

export const getCourts = async (req, res, next) => {
    try {
        let { sport_type, limit = 10, page = 1 } = req.query;

        // Convert pagination values
        limit = parseInt(limit);
        page = parseInt(page);

        // Prevent abuse
        if (limit > 50) limit = 50;
        if (page < 1) page = 1;

        const offset = (page - 1) * limit;

        let query = `
      SELECT id, court_name, sport_type, hourly_rate, status
      FROM courts
      WHERE status = 'active'
    `;

        const params = [];

        // Validate sport type filter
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

        query += " ORDER BY court_name ASC LIMIT ? OFFSET ?";
        params.push(limit, offset);

        // Prepared statement (prevents SQL injection)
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
    }
};