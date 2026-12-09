const { findUserById } = require("../models/userStore");

async function requireSession(req, res, next) {
    try {
        const userId = req.session?.userId;

        if (!userId) {
            return res.status(401).json({
                error: "Player session required."
            });
        }

        const user = await findUserById(userId);

        if (!user) {
            return res.status(401).json({
                error: "Invalid player session."
            });
        }

        req.user = {
            id: user.id,
            username: user.username,
            isGuest: user.isGuest
        };

        next();

    } catch (error) {
        next(error);
    }
}

module.exports = requireSession;