require("dotenv").config();

const express = require("express");
const session = require("express-session");
const path = require("path");
const cors = require("cors");
require("dotenv").config();

const quizRoutes = require("./routes/quiz");
const userProgressRouter = require("./routes/userProgress");
const authRoutes = require("./routes/authRoutes");
const playerRoutes = require("./routes/playerRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));
app.use(express.json());

// Request logger
app.use((req, res, next) => {
    console.log("[INCOMING REQUEST]", req.method, req.url);
    next();
});

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret-change-in-prod",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

// Routes
app.use("/api/quiz", quizRoutes);
app.use("/api/user", userProgressRouter);
app.use("/api/auth", authRoutes);
app.use("/api/player", playerRoutes);

// Temporary demo endpoints: local development only
if (process.env.NODE_ENV === "development") {
    app.use('/api/quiz', quizRoutes);
app.use('/api/user', userProgressRouter);
}

// Test route
app.get("/", (req, res) => {
    res.json({
        message: "Geography Game API is running!"
    });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: "An internal server error occurred.",
  });
});

// Start server once
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

