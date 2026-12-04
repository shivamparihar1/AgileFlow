const crypto = require("crypto");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const User = require("../models/User");
const Invitation = require("../models/Invitation");

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hashToken = (rawToken) =>
    crypto.createHash("sha256").update(rawToken).digest("hex");

// A. CREATE INVITATION & RETURN LINK (Manager Only)
exports.sendInvitation = async (req, res) => {

    try {

        const { projectId, email } = req.body || {};

        if (typeof projectId !== "string" || !mongoose.Types.ObjectId.isValid(projectId.trim())) {
            return res.status(400).json({
                message: "Valid project ID is required"
            });
        }

        if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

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

        const invitedUser = await User.findOne({ email: normalizedEmail });
        if (!invitedUser) {
            return res.status(404).json({
                message: "No registered user found with this email"
            });
        }

        if (invitedUser._id.toString() === req.user.id) {
            return res.status(400).json({
                message: "You cannot invite yourself to your own project"
            });
        }

        if (invitedUser.role !== "member") {
            return res.status(400).json({
                message: "Only registered Team Member accounts can be invited"
            });
        }

        const isAlreadyMember = Array.isArray(project.members) &&
            project.members.some((memberId) => memberId.toString() === invitedUser._id.toString());

        if (isAlreadyMember) {
            return res.status(409).json({
                message: "This user is already a member of the project"
            });
        }

        const now = new Date();
        const existingPending = await Invitation.findOne({
            project: project._id,
            invitedUser: invitedUser._id,
            status: "Pending"
        });

        if (existingPending) {
            if (existingPending.expiresAt > now) {
                return res.status(409).json({
                    message: "A pending invitation already exists for this member"
                });
            }
            // Replace stale expired pending record
            await Invitation.findByIdAndDelete(existingPending._id);
        }

        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = hashToken(rawToken);
        const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

        const invitation = await Invitation.create({
            project: project._id,
            manager: req.user.id,
            invitedUser: invitedUser._id,
            invitedEmail: normalizedEmail,
            tokenHash,
            status: "Pending",
            expiresAt
        });

        const frontendUrl = (
            process.env.FRONTEND_URL || "http://127.0.0.1:5500/frontend"
        ).replace(/\/+$/, "");
        const invitationLink = `${frontendUrl}/pages/invitation.html?token=${encodeURIComponent(rawToken)}`;

        res.status(201).json({
            message: "Invitation link generated successfully",
            invitationLink,
            invitation: {
                id: invitation._id,
                project: invitation.project,
                invitedEmail: invitation.invitedEmail,
                status: invitation.status,
                expiresAt: invitation.expiresAt,
                createdAt: invitation.createdAt
            }
        });

    } catch (error) {

        const status = error.name === "ValidationError" || error.name === "CastError"
            ? 400
            : 500;

        res.status(status).json({
            message: status === 400
                ? "Invalid invitation request"
                : "Failed to create invitation"
        });

    }

};

// D. GET MANAGER'S INVITATIONS (Manager Only)
exports.getManagerInvitations = async (req, res) => {

    try {

        const invitations = await Invitation.find({ manager: req.user.id })
            .sort({ createdAt: -1 })
            .select("project invitedEmail status createdAt respondedAt");

        res.status(200).json({
            invitations
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch invitations"
        });

    }

};

// B. PREVIEW INVITATION (Intended Member Only)
exports.previewInvitation = async (req, res) => {

    try {

        const rawToken = typeof req.query.token === "string" ? req.query.token.trim() : "";

        if (!rawToken) {
            return res.status(400).json({
                message: "Invitation token is required"
            });
        }

        const invitation = await Invitation.findOne({ tokenHash: hashToken(rawToken) })
            .populate("project", "name")
            .populate("manager", "name");

        if (!invitation) {
            return res.status(404).json({
                message: "Invitation not found"
            });
        }

        if (invitation.invitedUser.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Access denied. This invitation belongs to another account."
            });
        }

        if (invitation.status !== "Pending") {
            return res.status(409).json({
                message: `This invitation has already been ${invitation.status.toLowerCase()}`
            });
        }

        if (invitation.expiresAt <= new Date()) {
            return res.status(410).json({
                message: "This invitation has expired"
            });
        }

        res.status(200).json({
            invitation: {
                projectName: invitation.project ? invitation.project.name : "",
                managerName: invitation.manager ? invitation.manager.name : "",
                invitedEmail: invitation.invitedEmail,
                expiresAt: invitation.expiresAt
            }
        });

    } catch (error) {

        res.status(500).json({
            message: "Unable to load invitation details"
        });

    }

};

// C. ACCEPT OR REJECT INVITATION (Intended Member Only)
exports.respondToInvitation = async (req, res) => {

    try {

        const { token, action } = req.body || {};

        if (typeof token !== "string" || !token.trim()) {
            return res.status(400).json({
                message: "Invitation token is required"
            });
        }

        if (action !== "accept" && action !== "reject") {
            return res.status(400).json({
                message: "Action must be 'accept' or 'reject'"
            });
        }

        const tokenHash = hashToken(token.trim());
        const existing = await Invitation.findOne({ tokenHash });

        if (!existing) {
            return res.status(404).json({
                message: "Invitation not found"
            });
        }

        if (existing.invitedUser.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Access denied. This invitation belongs to another account."
            });
        }

        if (existing.status !== "Pending") {
            return res.status(409).json({
                message: `This invitation has already been ${existing.status.toLowerCase()}`
            });
        }

        const now = new Date();
        if (existing.expiresAt <= now) {
            return res.status(410).json({
                message: "This invitation has expired"
            });
        }

        const nextStatus = action === "accept" ? "Accepted" : "Rejected";

        // Atomic conditional update prevents concurrent accept/reject race conditions
        const updatedInvitation = await Invitation.findOneAndUpdate(
            {
                _id: existing._id,
                invitedUser: req.user.id,
                status: "Pending",
                expiresAt: { $gt: now }
            },
            {
                $set: {
                    status: nextStatus,
                    respondedAt: now
                }
            },
            { returnDocument: "after" }
        );

        if (!updatedInvitation) {
            return res.status(409).json({
                message: "This invitation has already been responded to or has expired"
            });
        }

        if (action === "accept") {
            await Project.findByIdAndUpdate(
                updatedInvitation.project,
                { $addToSet: { members: req.user.id } }
            );
        }

        res.status(200).json({
            message: action === "accept"
                ? "Invitation accepted successfully"
                : "Invitation rejected successfully",
            invitation: {
                id: updatedInvitation._id,
                project: updatedInvitation.project,
                status: updatedInvitation.status,
                respondedAt: updatedInvitation.respondedAt
            }
        });

    } catch (error) {

        res.status(500).json({
            message: "Unable to process invitation response"
        });

    }

};
