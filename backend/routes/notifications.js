const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const Notification = require("../models/Notification");

/* ===============================
   GET USER NOTIFICATIONS
================================ */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id || req.userId;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const notifications = await Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .lean(); // faster read-only query

    const unread = notifications.filter(n => !n.read);
    const urgent = unread.filter(n => n.priority === "high");

    res.json({
      unreadCount: unread.length,
      urgentCount: urgent.length,
      categories: {
        water: notifications.filter(n => n.category === "water").length,
        workout: notifications.filter(n => n.category === "workout").length,
        nutrition: notifications.filter(n => n.category === "nutrition").length,
        achievement: notifications.filter(n => n.category === "achievement").length,
      },
      notifications: notifications.map(n => ({
        id: n._id,
        category: n.category,
        title: n.title,
        message: n.message,
        priority: n.priority,
        read: n.read,
        time: n.createdAt.toLocaleString(),
        action: n.action || null,
      })),
    });
  } catch (err) {
    console.error("Notifications error:", err);
    res.status(500).json({ message: "Failed to fetch notifications" });
  }
});

/* ===============================
   MARK ALL AS READ
================================ */
router.put("/mark-all", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id || req.userId;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const result = await Notification.updateMany(
      { user: userId, read: false },
      { $set: { read: true } }
    );

    res.json({ success: true, modifiedCount: result.modifiedCount });
  } catch (err) {
    console.error("Mark all notifications error:", err);
    res.status(500).json({ message: "Failed to mark notifications as read" });
  }
});

/* ===============================
   MARK SINGLE NOTIFICATION AS READ
================================ */
router.put("/mark/:id", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id || req.userId;
    const { id } = req.params;

    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: userId },
      { $set: { read: true } },
      { new: true }
    );

    if (!notification) return res.status(404).json({ message: "Notification not found" });

    res.json({ success: true, notification });
  } catch (err) {
    console.error("Mark single notification error:", err);
    res.status(500).json({ message: "Failed to mark notification as read" });
  }
});

module.exports = router;
