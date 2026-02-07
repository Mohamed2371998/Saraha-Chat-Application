const express = require('express');
const router = express.Router();
const {
  getConversations,
  createConversation,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  addReaction,
  searchUsers,
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const {
  sendChatMessageValidator,
} = require('../middleware/validators');

router.use(protect);

// Conversations
router.get('/conversations', getConversations);
router.post('/conversations', createConversation);

// Messages
router.get('/conversations/:id/messages', getMessages);
router.post('/conversations/:id/messages', sendChatMessageValidator, sendMessage);

// Message actions
router.put('/messages/:id', editMessage);
router.delete('/messages/:id', deleteMessage);
router.post('/messages/:id/react', addReaction);

// Search
router.get('/users/search', searchUsers);

module.exports = router;
