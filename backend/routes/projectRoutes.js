const express = require("express");

const router = express.Router();

const {
    createProject,
    getManagerProjects
} = require("../controllers/projectController");

const protect = require("../middleware/authMiddleware");
const { requireManager } = require("../middleware/roleMiddleware");

// Protected Manager Routes
router.post("/", protect, requireManager, createProject);

router.get("/", protect, requireManager, getManagerProjects);

module.exports = router;
