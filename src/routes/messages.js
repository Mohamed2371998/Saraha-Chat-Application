const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getMessages,
  getMessage,
  replyToMessage,
  deleteMessage,
  markAsRead,
  markAllAsRead,
  addReaction,
  getPublicProfile,
  getStats,
} = require('../controllers/messageController');
const { protect, optionalAuth } = require('../middleware/auth');
const {
  sendMessageValidator,
  replyValidator,
} = require('../middleware/validators');

// Public routes
router.get('/profile/:username', getPublicProfile);

// Protected routes
router.get('/stats', protect, getStats);
router.get('/', protect, getMessages);
router.get('/:id', protect, getMessage);
router.post('/send/:username', optionalAuth, sendMessageValidator, sendMessage);
router.post('/:id/reply', protect, replyValidator, replyToMessage);
router.delete('/:id', protect, deleteMessage);
router.put('/:id/read', protect, markAsRead);
router.put('/read-all', protect, markAllAsRead);
router.post('/:id/react', protect, addReaction);

module.exports = router;
