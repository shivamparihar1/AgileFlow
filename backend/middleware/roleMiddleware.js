const User = require("../models/User");

const requireRole = (expectedRole, forbiddenMessage) => async (req, res, next) => {

    try {

        if (!req.user || !req.user.id) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(401).json({
                message: "User not found"
            });
        }

        if (user.role !== expectedRole) {
            return res.status(403).json({
                message: forbiddenMessage
            });
        }

        req.currentUser = user;
        next();

    } catch (error) {

        return res.status(500).json({
            message: "Unable to verify user role"
        });

    }

};

const requireManager = requireRole(
    "manager",
    "Access denied. Project Managers only."
);

const requireMember = requireRole(
    "member",
    "Access denied. Team Members only."
);

module.exports = {
    requireManager,
    requireMember
};
