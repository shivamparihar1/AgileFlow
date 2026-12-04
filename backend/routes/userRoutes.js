const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    logoutUser,
    getProfile,
    updateUser,
    updatePassword
} = require("../controllers/userController");

const protect = require("../middleware/authMiddleware");


// Public Routes
router.post("/register", registerUser);

router.post("/login", loginUser);


// Protected Routes
router.post("/logout", protect, logoutUser);

router.get("/profile", protect, getProfile);

router.put("/update", protect, updateUser);

router.put("/update-password", protect, updatePassword);


module.exports = router;