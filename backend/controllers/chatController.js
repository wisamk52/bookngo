const ChatConversation = require('../models/ChatConversation');
const ChatParticipant = require('../models/ChatParticipant');
const ChatMessage = require('../models/ChatMessage');
const ChatMessageReceipt = require('../models/ChatMessageReceipt');
const { toInteger } = require('../utils/parsers');
const { AppError } = require('../utils/errors');

const ensureParticipants = async (conversationId, userId, otherUserId, userRole, otherRole) => {
  await ChatParticipant.addParticipant({ conversationId, userId, role: userRole });
  await ChatParticipant.addParticipant({ conversationId, userId: otherUserId, role: otherRole });
};

const getOrCreateConversation = async (userId, otherUserId, userRole, otherRole) => {
  const existingConversationId = await ChatParticipant.findConversationByUsers([userId, otherUserId]);
  if (existingConversationId) {
    return existingConversationId;
  }
  const conversation = await ChatConversation.create();
  await ensureParticipants(conversation.conversation_id, userId, otherUserId, userRole, otherRole);
  return conversation.conversation_id;
};

const listConversations = async (req, res) => {
  const userId = req.user.user_id;
  const conversations = await ChatParticipant.listConversationsForUser(userId);

  const normalised = conversations.map((conversation) => {
    const participant =
      typeof conversation.other_participant === 'string'
        ? JSON.parse(conversation.other_participant)
        : conversation.other_participant;

    return {
      conversation_id: conversation.conversation_id,
      other_participant: participant,
      last_message: conversation.message_id
        ? {
            message_id: conversation.message_id,
            body: conversation.body,
            created_at: conversation.created_at,
            sender_id: conversation.sender_id,
          }
        : null,
      unread_count: Number(conversation.unread_count || 0),
    };
  });

  res.json({
    success: true,
    data: normalised,
  });
};

const sendMessage = async (req, res) => {
  const { recipient_id, body } = req.body;
  if (!body || !recipient_id) {
    throw new AppError('Recipient and message body are required', 400);
  }

  const senderId = req.user.user_id;
  const senderRole = req.user.role;
  const recipientRole = senderRole === 'business_owner' ? 'customer' : 'business_owner';

  const conversationId = await getOrCreateConversation(senderId, recipient_id, senderRole, recipientRole);

  const message = await ChatMessage.create({
    conversationId,
    senderId,
    body,
  });

  const enrichedMessage = {
    ...message,
    sender: {
      user_id: senderId,
      email: req.user.email,
      role: req.user.role,
    },
  };

  await ChatConversation.touch(conversationId);

  await ChatMessageReceipt.markRead({ messageId: message.message_id, userId: senderId });
  if (req.io) {
    req.io.to(`user:${recipient_id}`).emit('chat:new_message', enrichedMessage);
    req.io.to(`user:${senderId}`).emit('chat:new_message', enrichedMessage);
  }

  res.status(201).json({ success: true, data: enrichedMessage });
};

const getConversationMessages = async (req, res) => {
  const { otherUserId } = req.params;
  const { before, limit = 50 } = req.query;

  const userId = req.user.user_id;
  const userRole = req.user.role;
  const otherRole = userRole === 'business_owner' ? 'customer' : 'business_owner';

  const conversationId = await getOrCreateConversation(userId, otherUserId, userRole, otherRole);

  const messages = await ChatMessage.listByConversation(conversationId, {
    limit: toInteger(limit, 50),
    before,
  });

  res.json({ success: true, data: { conversation_id: conversationId, messages } });
};

const markMessagesRead = async (req, res) => {
  const { conversationId } = req.params;
  const { messageIds } = req.body;

  if (!Array.isArray(messageIds) || messageIds.length === 0) {
    throw new AppError('messageIds array is required', 400);
  }

  const userId = req.user.user_id;

  const participantIds = await ChatParticipant.listUserIdsByConversation(conversationId);
  if (participantIds.length === 0) {
    throw new AppError('Conversation not found', 404);
  }
  if (!participantIds.includes(userId)) {
    throw new AppError('You are not part of this conversation', 403);
  }

  await Promise.all(
    messageIds.map((messageId) => ChatMessageReceipt.markRead({ messageId, userId }))
  );

  if (req.io) {
    req.io.to(`user:${userId}`).emit('chat:read_receipt', {
      conversationId,
      messageIds,
      readerId: userId,
    });

    participantIds
      .filter((id) => id !== userId)
      .forEach((participantId) => {
        req.io.to(`user:${participantId}`).emit('chat:read_receipt', {
          conversationId,
          messageIds,
          readerId: userId,
        });
      });
  }

  res.json({ success: true, message: 'Messages marked as read' });
};

module.exports = {
  listConversations,
  sendMessage,
  getConversationMessages,
  markMessagesRead,
};
