const mongoose = require("mongoose");
const Task = require("../models/Task");
const Project = require("../models/Project");
const User = require("../models/User");

const VALID_PRIORITIES = ["Low", "Medium", "High"];
const VALID_STATUSES = ["To Do", "In Progress", "Completed"];

// A. CREATE TASK (Manager Only)
exports.createTask = async (req, res) => {

    try {

        const {
            title,
            description,
            projectId,
            assignedTo,
            priority,
            deadline
        } = req.body || {};

        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({
                message: "Task title is required"
            });
        }

        if (description !== undefined && typeof description !== "string") {
            return res.status(400).json({
                message: "Invalid task description"
            });
        }

        if (typeof projectId !== "string" || !mongoose.Types.ObjectId.isValid(projectId.trim())) {
            return res.status(400).json({
                message: "Valid project ID is required"
            });
        }

        if (typeof assignedTo !== "string" || !mongoose.Types.ObjectId.isValid(assignedTo.trim())) {
            return res.status(400).json({
                message: "Please select a valid team member"
            });
        }

        let taskPriority = "Medium";
        if (priority !== undefined) {
            if (typeof priority !== "string" || !VALID_PRIORITIES.includes(priority.trim())) {
                return res.status(400).json({
                    message: "Priority must be Low, Medium, or High"
                });
            }
            taskPriority = priority.trim();
        }

        if (!deadline) {
            return res.status(400).json({
                message: "Task deadline is required"
            });
        }

        const parsedDeadline = new Date(deadline);
        if (Number.isNaN(parsedDeadline.getTime())) {
            return res.status(400).json({
                message: "Please provide a valid deadline date"
            });
        }

        const project = await Project.findById(projectId.trim());
        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (project.manager.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Access denied. You do not own this project."
            });
        }

        const memberUser = await User.findById(assignedTo.trim());
        if (!memberUser) {
            return res.status(404).json({
                message: "Assigned user not found"
            });
        }

        if (memberUser.role !== "member") {
            return res.status(400).json({
                message: "Tasks can only be assigned to Team Members"
            });
        }

        const isAcceptedMember = Array.isArray(project.members) &&
            project.members.some((memberId) => memberId.toString() === memberUser._id.toString());

        if (!isAcceptedMember) {
            return res.status(400).json({
                message: "Selected user must accept the project invitation before receiving tasks"
            });
        }

        const task = await Task.create({
            title: title.trim(),
            description: typeof description === "string" ? description.trim() : "",
            project: project._id,
            assignedTo: memberUser._id,
            assignedBy: req.user.id,
            priority: taskPriority,
            status: "To Do",
            deadline: parsedDeadline
        });

        await task.populate([
            { path: "project", select: "name" },
            { path: "assignedTo", select: "name email" }
        ]);

        res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (error) {

        const status = error.name === "ValidationError" || error.name === "CastError"
            ? 400
            : 500;

        res.status(status).json({
            message: status === 400
                ? "Invalid task details"
                : "Failed to create task"
        });

    }

};

// B. GET MANAGER TASKS (Manager Only)
exports.getManagerTasks = async (req, res) => {

    try {

        const tasks = await Task.find({ assignedBy: req.user.id })
            .populate("project", "name")
            .populate("assignedTo", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            tasks
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch manager tasks"
        });

    }

};

// C. GET MEMBER TASKS (Logged-in Member Only)
exports.getMemberTasks = async (req, res) => {

    try {

        const tasks = await Task.find({ assignedTo: req.user.id })
            .populate("project", "name")
            .populate("assignedBy", "name")
            .sort({ createdAt: -1 });

        res.status(200).json({
            tasks
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch assigned tasks"
        });

    }

};

// D. UPDATE TASK STATUS (Assigned Member Only)
exports.updateTaskStatus = async (req, res) => {

    try {

        const taskId = req.params.id;
        const { status } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(taskId)) {
            return res.status(400).json({
                message: "Valid task ID is required"
            });
        }

        if (typeof status !== "string" || !VALID_STATUSES.includes(status.trim())) {
            return res.status(400).json({
                message: "Status must be To Do, In Progress, or Completed"
            });
        }

        const existingTask = await Task.findById(taskId);
        if (!existingTask) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        if (existingTask.assignedTo.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Access denied. You can only update your own assigned tasks."
            });
        }

        const updatedTask = await Task.findOneAndUpdate(
            { _id: existingTask._id, assignedTo: req.user.id },
            { $set: { status: status.trim() } },
            { returnDocument: "after" }
        )
            .populate("project", "name")
            .populate("assignedBy", "name");

        res.status(200).json({
            message: "Task status updated successfully",
            task: updatedTask
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to update task status"
        });

    }

};
