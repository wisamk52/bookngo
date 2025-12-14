const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class ChatMessage {
  static async create({ conversationId, senderId, body, messageType = 'text' }) {
    const messageId = uuidv4();
    const query = `
      INSERT INTO chat_messages (
        message_id,
        conversation_id,
        sender_id,
        body,
        message_type
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const result = await pool.query(query, [
      messageId,
      conversationId,
      senderId,
      body,
      messageType,
    ]);

    return result.rows[0];
  }

  static async listByConversation(conversationId, { limit = 50, before } = {}) {
    let query = `
      SELECT *
      FROM chat_messages
      WHERE conversation_id = $1
    `;
    const values = [conversationId];

    if (before) {
      query += ' AND created_at < $2';
      values.push(before);
    }

    query += ' ORDER BY created_at ASC LIMIT $' + (values.length + 1);
    values.push(limit);

    const result = await pool.query(query, values);
    return result.rows;
  }
}

module.exports = ChatMessage;
