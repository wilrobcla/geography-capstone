const express = require("express");
const router = express.Router();

const pool = require("../config/database");
const requireSession = require("../middleware/requireSession");

router.get("/progress", requireSession, async (req, res) => {
    try {
        const userId = req.user.id;

        console.log("Fetching progress for user:", userId);

        const userResult = await pool.query(
            `SELECT id, username, is_guest, created_at
             FROM users
             WHERE id = $1`,
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        const masteryResult = await pool.query(
            `SELECT
                r.code AS region_code,
                rm.region_id,
                rm.interval,
                rm.easiness_factor,
                rm.repetitions,
                rm.next_review
             FROM region_mastery rm
             JOIN regions r ON rm.region_id = r.id
             WHERE rm.user_id = $1`,
            [userId]
        );

        return res.json({
            user: userResult.rows[0],
            masteryRecords: masteryResult.rows
        });

    } catch (err) {
        console.error("Error fetching user progress:", err);

        return res.status(500).json({
            error: "Server error while fetching progress"
        });
    }
});

module.exports = router;