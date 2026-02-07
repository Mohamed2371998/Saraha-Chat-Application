const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');
const Conversation = require('../models/Conversation');

// Store connected users
const connectedUsers = new Map();

const socketHandler = (io) => {
  // Authentication middleware for socket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);

      if (!user || !user.isActive) {
        return next(new Error('Authentication error: Invalid user'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.username} (${socket.userId})`);
    
    // Store user connection
    connectedUsers.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      lastActive: Date.now(),
    });

    // Update user's online status
    User.findByIdAndUpdate(socket.userId, { lastActive: Date.now() }).exec();

    // Join user's room for private messages
    socket.join(`user:${socket.userId}`);

    // Notify friends about online status
    socket.broadcast.emit('user:online', {
      userId: socket.userId,
      username: socket.user.username,
    });

    // ==================== CHAT EVENTS ====================

    // Join conversation room
    socket.on('conversation:join', async (conversationId) => {
      try {
        // Verify user is participant
        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: socket.userId,
        });

        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
        console.log(`User ${socket.user.username} joined conversation ${conversationId}`);
        
        socket.emit('conversation:joined', { conversationId });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Leave conversation room
    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
      console.log(`User ${socket.user.username} left conversation ${conversationId}`);
    });

    // Send message
    socket.on('message:send', async (data) => {
      try {
        const { conversationId, content, replyTo } = data;

        // Verify user is participant
        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: socket.userId,
        });

        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        // Create message
        const message = await ChatMessage.create({
          conversation: conversationId,
          sender: socket.userId,
          content,
          replyTo: replyTo || null,
        });

        // Populate message
        await message.populate('sender', 'username displayName avatar');
        if (replyTo) {
          await message.populate('replyTo', 'content sender');
        }

        // Update conversation
        conversation.lastMessage = message._id;
        conversation.participants.forEach((participantId) => {
          if (participantId.toString() !== socket.userId) {
            const currentCount = conversation.unreadCount.get(participantId.toString()) || 0;
            conversation.unreadCount.set(participantId.toString(), currentCount + 1);
          }
        });
        await conversation.save();

        // Broadcast to conversation room
        io.to(`conversation:${conversationId}`).emit('message:received', {
          message,
          conversationId,
        });

        // Notify other participants if they're not in the room
        conversation.participants.forEach((participantId) => {
          if (participantId.toString() !== socket.userId) {
            const recipientSocket = connectedUsers.get(participantId.toString());
            if (recipientSocket) {
              io.to(recipientSocket.socketId).emit('notification:new_message', {
                conversationId,
                message: {
                  _id: message._id,
                  content: message.content,
                  sender: message.sender,
                  createdAt: message.createdAt,
                },
              });
            }
          }
        });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Typing indicator
    socket.on('typing:start', (conversationId) => {
      socket.to(`conversation:${conversationId}`).emit('typing:start', {
        conversationId,
        user: {
          _id: socket.userId,
          username: socket.user.username,
        },
      });
    });

    socket.on('typing:stop', (conversationId) => {
      socket.to(`conversation:${conversationId}`).emit('typing:stop', {
        conversationId,
        user: {
          _id: socket.userId,
          username: socket.user.username,
        },
      });
    });

    // Mark messages as read
    socket.on('message:read', async (data) => {
      try {
        const { conversationId } = data;

        await ChatMessage.updateMany(
          {
            conversation: conversationId,
            sender: { $ne: socket.userId },
            'readBy.user': { $ne: socket.userId },
          },
          {
            $push: { readBy: { user: socket.userId, readAt: new Date() } },
            $set: { isRead: true },
          }
        );

        // Reset unread count
        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
          conversation.unreadCount.set(socket.userId, 0);
          await conversation.save();
        }

        // Notify other participants
        socket.to(`conversation:${conversationId}`).emit('message:read', {
          conversationId,
          userId: socket.userId,
        });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // ==================== SARAHAMESSAGE EVENTS ====================

    // New anonymous message notification
    socket.on('saraha:subscribe', () => {
      socket.join(`saraha:${socket.userId}`);
      console.log(`User ${socket.user.username} subscribed to Saraha notifications`);
    });

    // ==================== USER EVENTS ====================

    // Get online users
    socket.on('users:online', () => {
      const onlineUsers = Array.from(connectedUsers.values()).map((u) => ({
        userId: u.user._id,
        username: u.user.username,
        displayName: u.user.displayName,
        avatar: u.user.avatar,
      }));

      socket.emit('users:online', onlineUsers);
    });

    // Update last active
    socket.on('user:active', async () => {
      connectedUsers.get(socket.userId).lastActive = Date.now();
      await User.findByIdAndUpdate(socket.userId, { lastActive: Date.now() });
    });

    // ==================== DISCONNECT ====================

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username} (${socket.userId})`);
      
      connectedUsers.delete(socket.userId);

      // Notify friends about offline status
      socket.broadcast.emit('user:offline', {
        userId: socket.userId,
        username: socket.user.username,
      });
    });
  });
};

// Helper function to emit new saraha message to recipient
const emitNewSarahaMessage = (io, recipientId, message) => {
  const recipientSocket = connectedUsers.get(recipientId.toString());
  
  if (recipientSocket) {
    io.to(recipientSocket.socketId).emit('saraha:new_message', {
      message: {
        _id: message._id,
        content: message.content,
        isAnonymous: message.isAnonymous,
        createdAt: message.createdAt,
      },
    });
  }
};

// Helper function to get online status
const isUserOnline = (userId) => {
  return connectedUsers.has(userId.toString());
};

module.exports = {
  socketHandler,
  emitNewSarahaMessage,
  isUserOnline,
  connectedUsers,
};
