const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const ChatConversation = require('../models/ChatConversation');
const ChatParticipant = require('../models/ChatParticipant');
const ChatMessage = require('../models/ChatMessage');
const ChatMessageReceipt = require('../models/ChatMessageReceipt');
const env = require('../config/env');

const getOrCreateConversation = async (userId, otherUserId, userRole, otherRole) => {
  const existingConversationId = await ChatParticipant.findConversationByUsers([userId, otherUserId]);
  if (existingConversationId) {
    return existingConversationId;
  }

  const conversation = await ChatConversation.create();
  await ChatParticipant.addParticipant({ conversationId: conversation.conversation_id, userId, role: userRole });
  await ChatParticipant.addParticipant({ conversationId: conversation.conversation_id, userId: otherUserId, role: otherRole });
  return conversation.conversation_id;
};

module.exports = (server) => {
  const io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN ? env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) : '*',
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.userId;
    const userRole = socket.user.role;
    socket.join(`user:${userId}`);

    socket.on('chat:send_message', async ({ recipientId, body }, callback) => {
      try {
        if (!recipientId || !body) {
          throw new Error('recipientId and body are required');
        }

        const otherRole = userRole === 'business_owner' ? 'customer' : 'business_owner';
        const conversationId = await getOrCreateConversation(userId, recipientId, userRole, otherRole);

        const message = await ChatMessage.create({
          conversationId,
          senderId: userId,
          body,
        });

        await ChatConversation.touch(conversationId);
        await ChatMessageReceipt.markRead({ messageId: message.message_id, userId });

        const enrichedMessage = {
          ...message,
          sender: {
            user_id: userId,
            email: socket.user.email,
            role: socket.user.role,
          },
        };

        io.to(`user:${recipientId}`).emit('chat:new_message', enrichedMessage);
        io.to(`user:${userId}`).emit('chat:new_message', enrichedMessage);

        if (callback) {
          callback({ success: true, data: message });
        }
      } catch (error) {
        console.error('Socket send_message error:', error);
        if (callback) {
          callback({ success: false, message: error.message });
        }
      }
    });

    socket.on('chat:mark_read', async ({ conversationId, messageIds }) => {
      if (!Array.isArray(messageIds) || !conversationId) {
        return;
      }

      await Promise.all(
        messageIds.map((messageId) => ChatMessageReceipt.markRead({ messageId, userId }))
      );

      const participantIds = await ChatParticipant.listUserIdsByConversation(conversationId);

      participantIds.forEach((participantId) => {
        io.to(`user:${participantId}`).emit('chat:read_receipt', {
          conversationId,
          messageIds,
          readerId: userId,
        });
      });
    });

    socket.on('disconnect', () => {
      socket.leave(`user:${userId}`);
    });
  });
};
