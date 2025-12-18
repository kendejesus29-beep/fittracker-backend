const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        // 1. Check if header exists and starts with Bearer
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ message: "No token provided, authorization denied" });
        }

        const token = authHeader.split(" ")[1];

        // 2. Verify token
        // Ensure JWT_SECRET is loaded from .env
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded || !decoded.id) {
            return res.status(401).json({ message: "Token verification failed" });
        }

        // 3. Attach data to req object
        // req.userId is used by your routes to find the user in DB
        req.userId = decoded.id; 
        
        // Optional: Attach full user object for more complex permission checks
        req.user = { 
            id: decoded.id, 
            email: decoded.email || null, 
            role: decoded.role || "user" 
        };

        next();
    } catch (err) {
        // 4. Enhanced Error Logging
        if (err.name === "TokenExpiredError") {
            console.error("❌ AUTH ERROR: Token Expired");
            return res.status(401).json({ message: "Your session has expired. Please login again." });
        }
        
        if (err.name === "JsonWebTokenError") {
            console.error("❌ AUTH ERROR: Invalid Token");
            return res.status(401).json({ message: "Invalid token. Access denied." });
        }

        console.error("❌ AUTH ERROR:", err.message);
        return res.status(500).json({ message: "Internal server error during authentication" });
    }
};