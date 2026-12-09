const requireSession = require("./requireSession");

function requireAuth(req, res, next) {
    requireSession(req, res, (error) => {
        if (error) {
            return next(error);
        }

        if (req.user.isGuest) {
            return res.status(403).json({
                error: "Registered account required."
            });
        }

        next();
    });
}

module.exports = requireAuth;