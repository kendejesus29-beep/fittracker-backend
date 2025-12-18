const express = require("express");
const router = express.Router();


// GET /api/notifications
router.get("/", (req, res) => {
  res.json({
    unreadCount: notifications.filter((n) => !n.read).length,
    urgentCount: notifications.filter((n) => n.priority === "high").length,
    categories: notifications.reduce((acc, n) => {
      acc[n.category] = (acc[n.category] || 0) + 1;
      return acc;
    }, {}),
    notifications,
  });
});

// PUT /api/notifications/mark-all
router.put("/mark-all", (req, res) => {
  notifications.forEach((n) => (n.read = true));
  res.json({ success: true });
});

module.exports = router;
