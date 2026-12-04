const express = require("express");

const router = express.Router();

const {
    sendInvitation,
    getManagerInvitations,
    previewInvitation,
    respondToInvitation
} = require("../controllers/invitationController");

const protect = require("../middleware/authMiddleware");
const { requireManager, requireMember } = require("../middleware/roleMiddleware");

// Manager sends and views project invitations
router.post("/", protect, requireManager, sendInvitation);
router.get("/", protect, requireManager, getManagerInvitations);

// Invited Team Member previews invitation details
router.get("/preview", protect, requireMember, previewInvitation);

// Invited Team Member accepts or rejects an invitation
router.post("/respond", protect, requireMember, respondToInvitation);

module.exports = router;
