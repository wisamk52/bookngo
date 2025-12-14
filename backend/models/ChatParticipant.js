const pool = require('../config/database');

class ChatParticipant {
  static async addParticipant({ conversationId, userId, role }) {
    const query = `
      INSERT INTO chat_participants (conversation_id, user_id, participant_role)
      VALUES ($1, $2, $3)
      ON CONFLICT (conversation_id, user_id)
      DO NOTHING
    `;
    await pool.query(query, [conversationId, userId, role]);
  }

  static async listParticipants(conversationId) {
    const query = `
      SELECT user_id, participant_role
      FROM chat_participants
      WHERE conversation_id = $1
    `;
    const result = await pool.query(query, [conversationId]);
    return result.rows;
  }

  static async findConversationByUsers(userIds) {
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return null;
    }

    const placeholders = userIds.map((_, idx) => `$${idx + 1}`).join(', ');

    const query = `
      SELECT conversation_id
      FROM chat_participants
      WHERE user_id IN (${placeholders})
      GROUP BY conversation_id
      HAVING COUNT(DISTINCT user_id) = $${userIds.length + 1}
    `;

    const result = await pool.query(query, [...userIds, userIds.length]);
    return result.rows[0]?.conversation_id || null;
  }

  static async listConversationsForUser(userId) {
    const query = `
      SELECT
        cp.conversation_id,
        jsonb_build_object(
          'user_id', other_user.user_id,
          'email', other_user.email,
          'role', other_user.role,
          'name', COALESCE(
            NULLIF(business_owner.business_name, ''),
            NULLIF(TRIM(customer.customer_full_name), ''),
            other_user.email
          )
        ) AS other_participant,
        last_message.message_id,
        last_message.body,
        last_message.created_at,
        last_message.sender_id,
        COALESCE(unread_counts.unread_count, 0) AS unread_count
      FROM chat_participants cp
      JOIN chat_participants cp_other ON cp.conversation_id = cp_other.conversation_id AND cp_other.user_id <> cp.user_id
      JOIN users other_user ON cp_other.user_id = other_user.user_id
      LEFT JOIN business_owners business_owner ON other_user.user_id = business_owner.user_id
      LEFT JOIN (
        SELECT
          user_id,
          CONCAT_WS(' ', NULLIF(first_name, ''), NULLIF(last_name, '')) AS customer_full_name
        FROM customers
      ) customer ON other_user.user_id = customer.user_id
      LEFT JOIN LATERAL (
        SELECT cm.*
        FROM chat_messages cm
        WHERE cm.conversation_id = cp.conversation_id
        ORDER BY cm.created_at DESC
        LIMIT 1
      ) AS last_message ON TRUE
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS unread_count
        FROM chat_messages cm
        LEFT JOIN chat_message_receipts cmr
          ON cm.message_id = cmr.message_id AND cmr.user_id = $1
        WHERE cm.conversation_id = cp.conversation_id
          AND cm.sender_id <> $1
          AND cmr.read_at IS NULL
      ) AS unread_counts ON TRUE
      WHERE cp.user_id = $1
      ORDER BY last_message.created_at DESC NULLS LAST
    `;

    const result = await pool.query(query, [userId]);
    return result.rows;
  }

  static async listUserIdsByConversation(conversationId) {
    const query = `
      SELECT user_id
      FROM chat_participants
      WHERE conversation_id = $1
    `;
    const result = await pool.query(query, [conversationId]);
    return result.rows.map((row) => row.user_id);
  }
}

module.exports = ChatParticipant;
