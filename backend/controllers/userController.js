const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Generate JWT Token
const generateToken = (userId) => {

    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

};

// Set JWT Cookie
const setTokenCookie = (res, token) => {

    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    });

};

// Safe user response
const userResponse = (user) => ({
    id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role
});


// Supported user roles for registration
const VALID_ROLES = ["manager", "member"];

// Generate a guaranteed-unique username when registration does not collect one
const generateUniqueUsername = async (email) => {
    const rawPrefix = email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "");
    const base = (rawPrefix || "user").slice(0, 20);

    for (let attempt = 0; attempt < 5; attempt += 1) {
        const suffix = crypto.randomBytes(4).toString("hex");
        const candidate = `${base}_${suffix}`;
        const exists = await User.exists({ username: candidate });
        if (!exists) {
            return candidate;
        }
    }

    return `user_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
};

// 1. CREATE USER / REGISTER
exports.registerUser = async (req, res) => {

    try {

        const { name, email, password, role } = req.body || {};

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            typeof role !== "string"
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const trimmedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const trimmedRole = role.trim();

        if (!trimmedName || !normalizedEmail || !password.trim() || !trimmedRole) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (!VALID_ROLES.includes(trimmedRole)) {
            return res.status(400).json({
                message: "Invalid role. Must be manager or member"
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        // Auto-generate a unique username for the User model
        const generatedUsername = await generateUniqueUsername(normalizedEmail);

        // Hash Password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create User
        const user = await User.create({
            name: trimmedName,
            username: generatedUsername,
            email: normalizedEmail,
            password: hashedPassword,
            role: trimmedRole
        });

        res.status(201).json({
            message: "User registered successfully",
            user: userResponse(user)
        });

    } catch (error) {

        const status = error.code === 11000
            ? 409
            : error.name === "ValidationError"
                ? 400
                : 500;

        res.status(status).json({
            message: status === 409
                ? "Email already exists"
                : status === 400
                    ? "Invalid registration details"
                    : "Registration failed"
        });

    }

};


// 2. LOGIN USER
exports.loginUser = async (req, res) => {

    try {

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find user
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare Password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT
        const token = generateToken(user._id);

        // Save token in cookie
        setTokenCookie(res, token);

        res.status(200).json({
            message: "Login successful",
            user: userResponse(user)
        });

    } catch (error) {

        res.status(500).json({
            message: "Login failed"
        });

    }

};


// 3. LOGOUT USER
exports.logoutUser = (req, res) => {

    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    res.status(200).json({
        message: "Logout successful"
    });

};


// 4. GET LOGGED-IN USER
exports.getProfile = async (req, res) => {

    try {

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            user: userResponse(user)
        });

    } catch (error) {

        res.status(500).json({
            message: "Unable to fetch profile"
        });

    }

};


// 5. UPDATE USER DETAILS
exports.updateUser = async (req, res) => {

    try {

        const { name, username, email } = req.body;

        const updateData = {};

        if (name !== undefined) updateData.name = name.trim();
        if (username !== undefined) updateData.username = username.trim();
        if (email !== undefined) updateData.email = email.toLowerCase().trim();

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No update data provided"
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "Profile updated successfully",
            user: userResponse(user)
        });

    } catch (error) {

        const status = error.code === 11000 ? 409 : 400;

        res.status(status).json({
            message: status === 409
                ? "Email or username already exists"
                : "Profile update failed"
        });

    }

};


// 6. UPDATE PASSWORD
exports.updatePassword = async (req, res) => {

    try {

        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Both passwords are required"
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                message: "New password must contain at least 6 characters"
            });
        }

        const user = await User.findById(req.user.id)
            .select("+password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Current password is incorrect"
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);

        await user.save();

        // Clear cookie so user logs in again
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        res.status(200).json({
            message: "Password updated successfully. Please login again."
        });

    } catch (error) {

        res.status(500).json({
            message: "Password update failed"
        });

    }

};