const express = require("express");

const router = express.Router();

const {
    createTask,
    getManagerTasks,
    getMemberTasks,
    updateTaskStatus
} = require("../controllers/taskController");

const protect = require("../middleware/authMiddleware");
const { requireManager, requireMember } = require("../middleware/roleMiddleware");

// Manager task endpoints
router.post("/", protect, requireManager, createTask);
router.get("/manager", protect, requireManager, getManagerTasks);

// Team Member task endpoints
router.get("/member", protect, requireMember, getMemberTasks);
router.patch("/:id/status", protect, requireMember, updateTaskStatus);

module.exports = router;
