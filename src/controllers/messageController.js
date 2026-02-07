const asyncHandler = require('express-async-handler');
const Message = require('../models/Message');
const User = require('../models/User');

// @desc    Send anonymous message to user
// @route   POST /api/messages/send/:username
// @access  Public/Private
const sendMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const { username } = req.params;

  // Find recipient
  const recipient = await User.findOne({ username: username.toLowerCase() });

  if (!recipient) {
    res.status(404);
    throw new Error('User not found');
  }

  // Check if user allows messages
  if (!recipient.allowMessages) {
    res.status(403);
    throw new Error('This user is not accepting messages');
  }

  // Check if user allows anonymous messages
  const isAnonymous = !req.user;
  if (isAnonymous && !recipient.allowAnonymous) {
    res.status(403);
    throw new Error('This user only accepts messages from registered users');
  }

  // Create message
  const message = await Message.create({
    recipient: recipient._id,
    sender: req.user ? req.user._id : null,
    content,
    isAnonymous,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  // Update recipient's message count and unread count
  recipient.messageCount.received += 1;
  recipient.unreadCount += 1;
  await recipient.save();

  // Update sender's sent count if not anonymous
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'messageCount.sent': 1 },
    });
  }

  res.status(201).json({
    success: true,
    message: 'Message sent successfully',
    data: {
      _id: message._id,
      content: message.content,
      isAnonymous: message.isAnonymous,
      createdAt: message.createdAt,
    },
  });
});

// @desc    Get user's received messages
// @route   GET /api/messages
// @access  Private
const getMessages = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const filter = req.query.filter || 'all'; // all, unread, read

  // Build query
  const query = {
    recipient: req.user._id,
    isDeleted: false,
  };

  if (filter === 'unread') {
    query.isRead = false;
  } else if (filter === 'read') {
    query.isRead = true;
  }

  const messages = await Message.find(query)
    .populate('sender', 'username displayName avatar')
    .populate('replies', 'content createdAt')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Message.countDocuments(query);

  // Get unread count
  const unreadCount = await Message.countDocuments({
    recipient: req.user._id,
    isRead: false,
    isDeleted: false,
  });

  res.json({
    success: true,
    count: messages.length,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
    data: messages,
  });
});

// @desc    Get single message
// @route   GET /api/messages/:id
// @access  Private
const getMessage = asyncHandler(async (req, res) => {
  const message = await Message.findOne({
    _id: req.params.id,
    recipient: req.user._id,
  }).populate('sender', 'username displayName avatar');

  if (!message) {
    res.status(404);
    throw new Error('Message not found');
  }

  // Mark as read if not already
  if (!message.isRead) {
    await message.markAsRead();
    
    // Decrement user's unread count
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { unreadCount: -1 },
    });
  }

  res.json({
    success: true,
    data: message,
  });
});

// @desc    Reply to a message
// @route   POST /api/messages/:id/reply
// @access  Private
const replyToMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;

  const originalMessage = await Message.findOne({
    _id: req.params.id,
    recipient: req.user._id,
  });

  if (!originalMessage) {
    res.status(404);
    throw new Error('Message not found');
  }

  // Create reply message
  const reply = await Message.create({
    recipient: originalMessage.sender || originalMessage.recipient,
    sender: req.user._id,
    content,
    isAnonymous: false,
    replyTo: originalMessage._id,
  });

  // Update original message
  originalMessage.isReplied = true;
  originalMessage.replies.push(reply._id);
  await originalMessage.save();

  res.status(201).json({
    success: true,
    message: 'Reply sent successfully',
    data: reply,
  });
});

// @desc    Delete message (soft delete)
// @route   DELETE /api/messages/:id
// @access  Private
const deleteMessage = asyncHandler(async (req, res) => {
  const message = await Message.findOne({
    _id: req.params.id,
    recipient: req.user._id,
  });

  if (!message) {
    res.status(404);
    throw new Error('Message not found');
  }

  await message.softDelete();

  // Decrement unread count if message was unread
  if (!message.isRead) {
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { unreadCount: -1 },
    });
  }

  res.json({
    success: true,
    message: 'Message deleted successfully',
  });
});

// @desc    Mark message as read
// @route   PUT /api/messages/:id/read
// @access  Private
const markAsRead = asyncHandler(async (req, res) => {
  const message = await Message.findOne({
    _id: req.params.id,
    recipient: req.user._id,
  });

  if (!message) {
    res.status(404);
    throw new Error('Message not found');
  }

  if (!message.isRead) {
    await message.markAsRead();
    
    // Decrement user's unread count
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { unreadCount: -1 },
    });
  }

  res.json({
    success: true,
    message: 'Message marked as read',
  });
});

// @desc    Mark all messages as read
// @route   PUT /api/messages/read-all
// @access  Private
const markAllAsRead = asyncHandler(async (req, res) => {
  await Message.updateMany(
    { recipient: req.user._id, isRead: false },
    { isRead: true }
  );

  // Reset unread count
  await User.findByIdAndUpdate(req.user._id, { unreadCount: 0 });

  res.json({
    success: true,
    message: 'All messages marked as read',
  });
});

// @desc    Add reaction to message
// @route   POST /api/messages/:id/react
// @access  Private
const addReaction = asyncHandler(async (req, res) => {
  const { emoji } = req.body;

  const message = await Message.findOne({
    _id: req.params.id,
    recipient: req.user._id,
  });

  if (!message) {
    res.status(404);
    throw new Error('Message not found');
  }

  await message.addReaction(emoji, req.user._id);

  res.json({
    success: true,
    message: 'Reaction added',
    data: message.reactions,
  });
});

// @desc    Get public profile
// @route   GET /api/messages/profile/:username
// @access  Public
const getPublicProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;

  const user = await User.findOne({ 
    username: username.toLowerCase(),
    isActive: true,
  }).select('-email -password -isActive');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Check if profile is public
  if (!user.isPublic) {
    res.status(403);
    throw new Error('This profile is private');
  }

  res.json({
    success: true,
    data: {
      _id: user._id,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      bio: user.bio,
      allowAnonymous: user.allowAnonymous,
      allowMessages: user.allowMessages,
      socialLinks: user.socialLinks,
      messageCount: user.messageCount,
      lastActive: user.lastActive,
      createdAt: user.createdAt,
    },
  });
});

// @desc    Get message statistics
// @route   GET /api/messages/stats
// @access  Private
const getStats = asyncHandler(async (req, res) => {
  const totalReceived = await Message.countDocuments({
    recipient: req.user._id,
    isDeleted: false,
  });

  const totalUnread = await Message.countDocuments({
    recipient: req.user._id,
    isRead: false,
    isDeleted: false,
  });

  const totalSent = await Message.countDocuments({
    sender: req.user._id,
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const receivedToday = await Message.countDocuments({
    recipient: req.user._id,
    createdAt: { $gte: todayStart },
  });

  res.json({
    success: true,
    data: {
      received: totalReceived,
      unread: totalUnread,
      sent: totalSent,
      receivedToday,
    },
  });
});

module.exports = {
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
};
