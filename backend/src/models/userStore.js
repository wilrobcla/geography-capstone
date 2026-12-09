const pool = require("../config/database.js");

// Convert database fields to existing JavaScript format
function mapUser(row) {
    if (!row) return null;

    return {
        id: row.id,
        username: row.username,
        email: row.email,
        passwordHash: row.password_hash,
        createdAt: row.created_at,
        isGuest: row.is_guest
    };
}

// Find a user by email
async function findUserByEmail(email) {
    const { rows } = await pool.query(
        "SELECT * FROM users WHERE LOWER(email) = LOWER($1)",
        [email]
    );

    return mapUser(rows[0]);
}

// Find a user by username
async function findUserByUsername(username) {
    const { rows } = await pool.query(
        "SELECT * FROM users WHERE LOWER(username) = LOWER($1)",
        [username]
    );

    return mapUser(rows[0]);
}

// Find a user by ID
async function findUserById(id) {
    const { rows } = await pool.query(
        "SELECT * FROM users WHERE id = $1",
        [id]
    );

    return mapUser(rows[0]);
}

// Create a registered account directly
async function createUser(user) {
    const { rows } = await pool.query(
        `INSERT INTO users
            (username, email, password_hash, is_guest)
         VALUES ($1, $2, $3, FALSE)
         RETURNING *`,
        [
            user.username,
            user.email,
            user.passwordHash
        ]
    );

    return mapUser(rows[0]);
}

async function createGuest() {
    const { rows } = await pool.query(
        `INSERT INTO users (is_guest)
         VALUES (TRUE)
         RETURNING *`
    );

    return mapUser(rows[0]);
}

//Guest to account
async function upgradeGuest(id, user) {
    const { rows } = await pool.query(
        `UPDATE users
         SET username = $1,
             email = $2,
             password_hash = $3,
             is_guest = FALSE
         WHERE id = $4 AND is_guest = TRUE
         RETURNING *`,
        [
            user.username,
            user.email,
            user.passwordHash,
            id
        ]
    );

    return mapUser(rows[0]);
}

// Development account listing
async function getAllUsers() {
    const { rows } = await pool.query(
        "SELECT * FROM users"
    );

    return rows.map(mapUser);
}

module.exports = {
    findUserByEmail,
    findUserByUsername,
    findUserById,
    createUser,
    createGuest,
    upgradeGuest,
    getAllUsers
};