const express = require('express');
const Notification = require('../models/Notification');
const protect = require('../middleware/auth');

const router = express.Router();

// GET NOTIFICATIONS
router.get('/', protect, async (req, res) => {
  try {
    const notifications = await Notification.find({
      recipient: req.user._id
    })
      .populate('sender', 'name username avatar')
      .populate('post', 'text')
      .sort({ createdAt: -1 })
      .limit(100);

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false
    });

    res.json({ notifications, unreadCount });
  } catch (error) {
    res.status(500).json({
      message: 'Could not load notifications.'
    });
  }
});

// MARK ALL AS READ
router.put('/read-all', protect, async (req, res) => {
  try {
    await Notification.updateMany(
      {
        recipient: req.user._id,
        isRead: false
      },
      { $set: { isRead: true } }
    );

    res.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    res.status(500).json({
      message: 'Could not update notifications.'
    });
  }
});

// DELETE NOTIFICATION
router.delete('/:id', protect, async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      recipient: req.user._id
    });

    if (!notification) {
      return res.status(404).json({
        message: 'Notification not found.'
      });
    }

    res.json({ message: 'Notification deleted.' });
  } catch (error) {
    res.status(500).json({
      message: 'Could not delete notification.'
    });
  }
});

module.exports = router;