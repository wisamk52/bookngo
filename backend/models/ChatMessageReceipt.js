const pool = require('../config/database');

class ChatMessageReceipt {
  static async markRead({ messageId, userId }) {
    const query = `
      INSERT INTO chat_message_receipts (message_id, user_id, read_at)
      VALUES ($1, $2, CURRENT_TIMESTAMP)
      ON CONFLICT (message_id, user_id)
      DO UPDATE SET read_at = EXCLUDED.read_at
    `;
    await pool.query(query, [messageId, userId]);
    return true;
  }

  static async listUnreadCounts(userId) {
    const query = `
      SELECT cm.conversation_id, COUNT(*) AS unread_count
      FROM chat_message_receipts cmr
      JOIN chat_messages cm ON cm.message_id = cmr.message_id
      WHERE cmr.user_id = $1 AND cmr.read_at IS NULL
      GROUP BY cm.conversation_id
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
  }
}

module.exports = ChatMessageReceipt;
