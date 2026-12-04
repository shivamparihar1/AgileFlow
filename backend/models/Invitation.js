const mongoose = require("mongoose");

const invitationSchema = new mongoose.Schema({

    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project",
        required: true
    },

    manager: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    invitedUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    invitedEmail: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },

    tokenHash: {
        type: String,
        required: true,
        unique: true
    },

    status: {
        type: String,
        enum: ["Pending", "Accepted", "Rejected"],
        default: "Pending"
    },

    expiresAt: {
        type: Date,
        required: true
    },

    respondedAt: {
        type: Date,
        default: null
    }

}, { timestamps: true });

const Invitation = mongoose.model("Invitation", invitationSchema);

module.exports = Invitation;
