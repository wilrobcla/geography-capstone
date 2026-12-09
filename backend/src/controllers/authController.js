const bcrypt = require("bcrypt");
const crypto = require("crypto");

const {
    findUserByEmail,
    findUserByUsername,
    findUserById,
    createUser,
    createGuest,
    upgradeGuest,
    getAllUsers
} = require("../models/userStore");

// Remove sensitive information before sending a user to React
function publicUser(user) {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        isGuest: user.isGuest,
        createdAt: user.createdAt,
        isGuest: user.isGuest
    };
}

async function startGuest(req, res, next) {
    try {
        // Reuse an existing valid session
        if (req.session.userId) {
            const existingUser = await findUserById(
                req.session.userId
            );

            if (existingUser) {
                return res.json({
                    user: publicUser(existingUser)
                });
            }
        }

        // Create a new temporary account
        const user = await createGuest();

        await establishSession(req, user);

        return res.status(201).json({
            message: "Guest session created.",
            user: publicUser(user)
        });

    } catch (error) {
        next(error);
    }
}

function establishSession(req, user) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((error) => {
            if (error) {
                return reject(error);
            }

            req.session.userId = user.id;

            req.session.save((error) => {
                if (error) {
                    return reject(error);
                }

                resolve();
            });
        });
    });
}

// REGISTRATION
async function register(req, res, next) {
    try {
        const { username, email, password } = req.body;

        // Validate input types
        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                error: "All fields are required."
            });
        }

        const cleanUsername = username.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (
            cleanUsername.length < 3 ||
            cleanUsername.length > 20
        ) {
            return res.status(400).json({
                error: "Username must be between 3 and 20 characters."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                error: "Invalid email address."
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                error: "Password must be at least 8 characters and no more than 72 UTF-8 bytes."
            });
        }

        // Check current session
        const currentUser = req.session.userId
            ? await findUserById(req.session.userId)
            : null;

        if (currentUser && !currentUser.isGuest) {
            return res.status(409).json({
                error: "You are already logged into an account."
            });
        }

        // Check for duplicate accounts
        if (await findUserByEmail(cleanEmail)) {
            return res.status(409).json({
                error: "Email is already registered."
            });
        }

        if (await findUserByUsername(cleanUsername)) {
            return res.status(409).json({
                error: "Username is already taken."
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        const accountData = {
            username: cleanUsername,
            email: cleanEmail,
            passwordHash
        };

        let user;

        // Upgrade guest account if one exists
        if (currentUser && currentUser.isGuest) {
            user = await upgradeGuest(
                currentUser.id,
                accountData
            );

            if (!user) {
                return res.status(409).json({
                    error: "Guest account could not be upgraded."
                });
            }

        } else {
            // Otherwise create a new registered account
            user = await createUser(accountData);
        }

        // Establish registered session
        await establishSession(req, user);

        return res.status(201).json({
            message: "Account created successfully.",
            user: publicUser(user)
        });

    } catch (error) {
        // Handle database uniqueness violations
        if (error.code === "23505") {
            return res.status(409).json({
                error: "Username or email is already registered."
            });
        }

        next(error);
    }
}

// LOGIN
async function login(req, res, next) {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Email and password are required."
            });
        }

        const user = await findUserByEmail(
            email.trim().toLowerCase()
        );

        if (
            !user ||
            user.isGuest ||
            !user.passwordHash
        ) {
            return res.status(401).json({
                error: "Invalid email or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                error: "Invalid email or password."
            });
        }

        await establishSession(req, user);

        return res.json({
            message: "Login successful.",
            user: publicUser(user)
        });

    } catch (error) {
        next(error);
    }
}

// CHECK CURRENT USER
async function getCurrentUser(req, res, next) {
    try {
        const user = req.session.userId
            ? await findUserById(req.session.userId)
            : null;

        if (!user) {
            return res.status(401).json({
                error: "No active session."
            });
        }

        return res.json({
            user: publicUser(user)
        });

    } catch (error) {
        next(error);
    }
}

// LOGOUT
function logout(req, res, next) {
    req.session.destroy(err => {
        if (err) {
            return next(err);
        }

        res.clearCookie("connect.sid");

        return res.json({
            message: "Logged out successfully."
        });
    });
}

// DEVELOPMENT ACCOUNT LISTING
async function getAccounts(req, res, next) {
    try {
        if (process.env.NODE_ENV !== "development") {
            return res.status(404).json({
                error: "Not found."
            });
        }

        const users = await getAllUsers();

        return res.json({
            accounts: users.map(publicUser)
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    startGuest,
    register,
    login,
    getCurrentUser,
    logout,
    getAccounts
};