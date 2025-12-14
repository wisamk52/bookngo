const pool = require('../config/database');

class ChatConversation {
  static async create() {
    const query = `
      INSERT INTO chat_conversations DEFAULT VALUES
      RETURNING conversation_id, created_at
    `;
    const result = await pool.query(query);
    return result.rows[0];
  }

  static async touch(conversationId) {
    const query = `
      UPDATE chat_conversations
      SET updated_at = CURRENT_TIMESTAMP
      WHERE conversation_id = $1
    `;
    await pool.query(query, [conversationId]);
  }

  static async findById(conversationId) {
    const query = `
      SELECT * FROM chat_conversations WHERE conversation_id = $1
    `;
    const result = await pool.query(query, [conversationId]);
    return result.rows[0] || null;
  }
}

module.exports = ChatConversation;
