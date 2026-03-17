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

