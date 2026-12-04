const Project = require("../models/Project");

const VALID_STATUSES = ["Planning", "In Progress", "Completed"];

// 1. CREATE PROJECT (Manager Only)
exports.createProject = async (req, res) => {

    try {

        const { name, description, deadline, status } = req.body || {};

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Project name is required"
            });
        }

        if (description !== undefined && typeof description !== "string") {
            return res.status(400).json({
                message: "Invalid project description"
            });
        }

        if (!deadline) {
            return res.status(400).json({
                message: "Project deadline is required"
            });
        }

        const parsedDeadline = new Date(deadline);
        if (Number.isNaN(parsedDeadline.getTime())) {
            return res.status(400).json({
                message: "Please provide a valid deadline date"
            });
        }

        let projectStatus = "Planning";
        if (status !== undefined) {
            if (typeof status !== "string" || !VALID_STATUSES.includes(status.trim())) {
                return res.status(400).json({
                    message: "Invalid project status"
                });
            }
            projectStatus = status.trim();
        }

        const project = await Project.create({
            name: name.trim(),
            description: typeof description === "string" ? description.trim() : "",
            deadline: parsedDeadline,
            manager: req.user.id,
            status: projectStatus
        });

        res.status(201).json({
            message: "Project created successfully",
            project
        });

    } catch (error) {

        const status = error.name === "ValidationError" || error.name === "CastError"
            ? 400
            : 500;

        res.status(status).json({
            message: status === 400
                ? "Invalid project details"
                : "Failed to create project"
        });

    }

};

// 2. GET MANAGER'S PROJECTS
exports.getManagerProjects = async (req, res) => {

    try {

        const projects = await Project.find({ manager: req.user.id })
            .populate("members", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            projects
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch projects"
        });

    }

};
