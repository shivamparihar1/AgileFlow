const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        trim: true,
        default: ""
    },

    deadline: {
        type: Date,
        required: true
    },

    manager: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    members: {
        type: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        default: []
    },

    status: {
        type: String,
        enum: ["Planning", "In Progress", "Completed"],
        default: "Planning"
    }

}, { timestamps: true });

const Project = mongoose.model("Project", projectSchema);

module.exports = Project;
