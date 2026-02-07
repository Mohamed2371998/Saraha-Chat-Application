const asyncHandler = require('express-async-handler');
const Conversation = require('../models/Conversation');
const ChatMessage = require('../models/ChatMessage');
const User = require('../models/User');

// @desc    Get user's conversations
// @route   GET /api/chat/conversations
// @access  Private
const getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({
    participants: req.user._id,
    isActive: true,
  })
    .populate('participants', 'username displayName avatar isActive lastActive')
    .populate('lastMessage')
    .sort({ updatedAt: -1 });

  // Format conversations with unread count
  const formattedConversations = conversations.map((conv) => {
    const otherParticipant = conv.participants.find(
      (p) => p._id.toString() !== req.user._id.toString()
    );

    return {
      _id: conv._id,
      isGroup: conv.isGroup,
      groupName: conv.groupName,
      groupAvatar: conv.groupAvatar,
      participant: otherParticipant,
      lastMessage: conv.lastMessage,
      unreadCount: conv.unreadCount?.get(req.user._id.toString()) || 0,
      updatedAt: conv.updatedAt,
    };
  });

  res.json({
    success: true,
    count: conversations.length,
    data: formattedConversations,
  });
});

// @desc    Get or create conversation with user
// @route   POST /api/chat/conversations
// @access  Private
const createConversation = asyncHandler(async (req, res) => {
  const { userId } = req.body;

  // Check if user exists
  const otherUser = await User.findById(userId);
  if (!otherUser) {
    res.status(404);
    throw new Error('User not found');
  }

  // Check if conversation already exists
  let conversation = await Conversation.findOne({
    isGroup: false,
    participants: { $all: [req.user._id, userId] },
  }).populate('participants', 'username displayName avatar');

  if (!conversation) {
    // Create new conversation
    conversation = await Conversation.create({
      participants: [req.user._id, userId],
      isGroup: false,
    });

    await conversation.populate('participants', 'username displayName avatar');
  }

  res.status(201).json({
    success: true,
    data: conversation,
  });
});

// @desc    Get conversation messages
// @route   GET /api/chat/conversations/:id/messages
// @access  Private
const getMessages = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const skip = (page - 1) * limit;

  // Check if user is participant
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.user._id,
  });

  if (!conversation) {
    res.status(404);
    throw new Error('Conversation not found');
  }

  const messages = await ChatMessage.find({
    conversation: req.params.id,
    isDeleted: false,
  })
    .populate('sender', 'username displayName avatar')
    .populate('replyTo', 'content sender')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await ChatMessage.countDocuments({
    conversation: req.params.id,
    isDeleted: false,
  });

  // Mark messages as read
  await ChatMessage.updateMany(
    {
      conversation: req.params.id,
      sender: { $ne: req.user._id },
      'readBy.user': { $ne: req.user._id },
    },
    {
      $push: { readBy: { user: req.user._id, readAt: new Date() } },
      $set: { isRead: true },
    }
  );

  // Reset unread count for this user
  conversation.unreadCount.set(req.user._id.toString(), 0);
  await conversation.save();

  res.json({
    success: true,
    count: messages.length,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
    data: messages.reverse(), // Return in chronological order
  });
});

// @desc    Send message in conversation
// @route   POST /api/chat/conversations/:id/messages
// @access  Private
const sendMessage = asyncHandler(async (req, res) => {
  const { content, replyTo } = req.body;

  // Check if user is participant
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.user._id,
  });

  if (!conversation) {
    res.status(404);
    throw new Error('Conversation not found');
  }

  // Create message
  const message = await ChatMessage.create({
    conversation: req.params.id,
    sender: req.user._id,
    content,
    replyTo: replyTo || null,
  });

  // Update conversation
  conversation.lastMessage = message._id;
  
  // Increment unread count for other participants
  conversation.participants.forEach((participantId) => {
    if (participantId.toString() !== req.user._id.toString()) {
      const currentCount = conversation.unreadCount.get(participantId.toString()) || 0;
      conversation.unreadCount.set(participantId.toString(), currentCount + 1);
    }
  });
  
  await conversation.save();

  // Populate and return
  await message.populate('sender', 'username displayName avatar');
  if (replyTo) {
    await message.populate('replyTo', 'content sender');
  }

  res.status(201).json({
    success: true,
    data: message,
  });
});

// @desc    Edit message
// @route   PUT /api/chat/messages/:id
// @access  Private
const editMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;

  const message = await ChatMessage.findOne({
    _id: req.params.id,
    sender: req.user._id,
    isDeleted: false,
  });

  if (!message) {
    res.status(404);
    throw new Error('Message not found');
  }

  // Can only edit within 15 minutes
  const fifteenMinutes = 15 * 60 * 1000;
  if (Date.now() - message.createdAt > fifteenMinutes) {
    res.status(400);
    throw new Error('Message can only be edited within 15 minutes');
  }

  message.content = content;
  message.isEdited = true;
  message.editedAt = Date.now();
  await message.save();

  await message.populate('sender', 'username displayName avatar');

  res.json({
    success: true,
    data: message,
  });
});

// @desc    Delete message (soft delete)
// @route   DELETE /api/chat/messages/:id
// @access  Private
const deleteMessage = asyncHandler(async (req, res) => {
  const message = await ChatMessage.findOne({
    _id: req.params.id,
    sender: req.user._id,
  });

  if (!message) {
    res.status(404);
    throw new Error('Message not found');
  }

  message.isDeleted = true;
  message.deletedAt = Date.now();
  message.content = 'This message has been deleted';
  await message.save();

  res.json({
    success: true,
    message: 'Message deleted',
  });
});

// @desc    Add reaction to message
// @route   POST /api/chat/messages/:id/react
// @access  Private
const addReaction = asyncHandler(async (req, res) => {
  const { emoji } = req.body;

  const message = await ChatMessage.findById(req.params.id);

  if (!message) {
    res.status(404);
    throw new Error('Message not found');
  }

  // Check if user is in conversation
  const conversation = await Conversation.findOne({
    _id: message.conversation,
    participants: req.user._id,
  });

  if (!conversation) {
    res.status(403);
    throw new Error('Not authorized');
  }

  // Check if user already reacted with this emoji
  const existingReaction = message.reactions.find((r) => r.emoji === emoji);

  if (existingReaction) {
    const userIndex = existingReaction.users.indexOf(req.user._id);
    if (userIndex > -1) {
      // Remove reaction
      existingReaction.users.splice(userIndex, 1);
      if (existingReaction.users.length === 0) {
        message.reactions = message.reactions.filter((r) => r.emoji !== emoji);
      }
    } else {
      // Add reaction
      existingReaction.users.push(req.user._id);
    }
  } else {
    // Add new reaction
    message.reactions.push({
      emoji,
      users: [req.user._id],
    });
  }

  await message.save();

  res.json({
    success: true,
    data: message.reactions,
  });
});

// @desc    Search users
// @route   GET /api/chat/users/search
// @access  Private
const searchUsers = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q || q.length < 2) {
    res.status(400);
    throw new Error('Search query must be at least 2 characters');
  }

  const users = await User.find({
    $and: [
      {
        $or: [
          { username: { $regex: q, $options: 'i' } },
          { displayName: { $regex: q, $options: 'i' } },
        ],
      },
      { _id: { $ne: req.user._id } },
      { isActive: true },
    ],
  })
    .select('username displayName avatar')
    .limit(10);

  res.json({
    success: true,
    count: users.length,
    data: users,
  });
});

module.exports = {
  getConversations,
  createConversation,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  addReaction,
  searchUsers,
};
