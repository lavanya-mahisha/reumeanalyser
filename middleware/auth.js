// Simple middleware - no database authentication needed
exports.protect = async (req, res, next) => {
    // For demo purposes, just pass through
    next();
};

// Optional auth - allows both authenticated and guest users
exports.optionalAuth = async (req, res, next) => {
    // For demo purposes, just pass through
    req.user = null;
    next();
};
