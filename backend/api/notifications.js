const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");

// Example notifications array (replace with your DB model)
let notifications = [
  { id: 1, category: "workout", message: "New workout available", priority: "high", read: false },
  { id: 2, category: "meal", message: "Meal plan updated", priority: "low", read: false },
  { id: 3, category: "workout", message: "Workout reminder", priority: "high", read: true },
];

// GET /api/notifications - fetch all notifications
router.get("/", authMiddleware, (req, res) => {
  const unreadCount = notifications.filter((n) => !n.read).length;
  const urgentCount = notifications.filter((n) => n.priority === "high").length;
  const categories = notifications.reduce((acc, n) => {
    acc[n.category] = (acc[n.category] || 0) + 1;
    return acc;
  }, {});

  res.json({
    unreadCount,
    urgentCount,
    categories,
    notifications,
  });
});

// PUT /api/notifications/mark-all - mark all notifications as read
router.put("/mark-all", authMiddleware, (req, res) => {
  notifications.forEach((n) => (n.read = true));
  res.json({ success: true });
});

module.exports = router;
