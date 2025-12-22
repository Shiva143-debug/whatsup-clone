const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { encryptMessage, decryptMessage } = require('../utils/encryption');

const router = express.Router();

// Get messages between current user and another user
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const result = await pool.query(`
      SELECT
        m.id,
        m.sender_id,
        m.receiver_id,
        m.message_text,
        m.message_type,
        m.file_data,
        m.is_read,
        m.is_edited,
        m.edited_at,
        m.is_deleted,
        m.deleted_at,
        m.reply_to_message_id,
        m.reply_to_text,
        m.reply_to_sender_name,
        m.is_forwarded,
        m.forwarded_from_user_id,
        m.original_message_id,
        m.created_at,
        u.username as sender_username,
        u.avatar_url as sender_avatar,
        reply_msg.message_text as reply_original_text,
        reply_msg.message_type as reply_original_type,
        reply_sender.username as reply_original_sender,
        forward_user.username as forwarded_from_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      LEFT JOIN messages reply_msg ON m.reply_to_message_id = reply_msg.id
      LEFT JOIN users reply_sender ON reply_msg.sender_id = reply_sender.id
      LEFT JOIN users forward_user ON m.forwarded_from_user_id = forward_user.id
      WHERE
        ((m.sender_id = $1 AND m.receiver_id = $2) OR
         (m.sender_id = $2 AND m.receiver_id = $1))
        AND m.is_deleted = false
      ORDER BY m.created_at ASC
    `, [currentUserId, userId]);

    // Mark messages as read
    await pool.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false',
      [userId, currentUserId]
    );

    // Decrypt messages for the response
    const decryptedMessages = result.rows.map(message => ({
      ...message,
      message_text: decryptMessage(message.message_text, message.sender_id, message.receiver_id),
      reply_to_text: message.reply_to_text ? decryptMessage(message.reply_to_text, message.sender_id, message.receiver_id) : null,
      reply_original_text: message.reply_original_text ? decryptMessage(message.reply_original_text, message.sender_id, message.receiver_id) : null
    }));

    res.json({ messages: decryptedMessages });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send a message
router.post('/', [
  authenticateToken,
  body('receiverId').isInt(),
  body('messageText').isLength({ min: 1 }).trim()
], async (req, res) => {
  try {
    console.log('=== MESSAGE SEND DEBUG ===');
    console.log('Request body:', req.body);
    console.log('User from token:', req.user);
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiverId, messageText } = req.body;
    const senderId = req.user.id;
    
    console.log('Sender ID:', senderId);
    console.log('Receiver ID:', receiverId);
    console.log('Message text:', messageText);

    // Check if receiver exists
    const receiverCheck = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
    if (receiverCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Receiver not found' });
    }

    // Encrypt the message before storing
    const encryptedMessageText = encryptMessage(messageText, senderId, receiverId);

    // Insert message
    const result = await pool.query(`
      INSERT INTO messages (sender_id, receiver_id, message_text, message_type)
      VALUES ($1, $2, $3, 'text')
      RETURNING id, sender_id, receiver_id, message_text, message_type, is_read, created_at
    `, [senderId, receiverId, encryptedMessageText]);

    const message = result.rows[0];

    // Get sender info
    const senderInfo = await pool.query(
      'SELECT username, avatar_url FROM users WHERE id = $1',
      [senderId]
    );

    // Decrypt the message for the response
    const messageWithSender = {
      ...message,
      message_text: decryptMessage(message.message_text, senderId, receiverId),
      sender_username: senderInfo.rows[0].username,
      sender_avatar: senderInfo.rows[0].avatar_url
    };

    // Update conversation
    try {
      await pool.query(`
        INSERT INTO conversations (user1_id, user2_id, last_message_id, last_message_preview, last_message_type, updated_at)
        VALUES
          (LEAST($1, $2), GREATEST($1, $2), $3, $4, $5, CURRENT_TIMESTAMP)
        ON CONFLICT (user1_id, user2_id)
        DO UPDATE SET
          last_message_id = $3,
          last_message_preview = $4,
          last_message_type = $5,
          updated_at = CURRENT_TIMESTAMP
      `, [parseInt(senderId), parseInt(receiverId), message.id, encryptedMessageText.substring(0, 100), 'text']);

      console.log('Message sent and conversation updated successfully');
    } catch (convError) {
      console.error('Error updating conversation:', convError);
      // Don't fail the message send if conversation update fails
    }

    res.status(201).json({ message: messageWithSender });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get conversations for current user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const result = await pool.query(`
      SELECT 
        CASE 
          WHEN c.user1_id = $1 THEN c.user2_id
          ELSE c.user1_id
        END as other_user_id,
        u.username,
        u.avatar_url,
        u.is_online,
        u.last_seen,
        u.phone_number,
        -- Pick from conversations.last_message_* if present, else from latest message fallback
        COALESCE(c.last_message_preview, m_latest.message_text) as last_message,
        COALESCE(c.last_message_type, m_latest.message_type) as last_message_type,
        m_latest.created_at as last_message_time,
        m_latest.sender_id as last_message_sender_id,
        m_latest.is_forwarded,
        m_latest.reply_to_message_id,
        GREATEST(c.updated_at, COALESCE(m_latest.created_at, c.updated_at)) as updated_at
      FROM conversations c
      JOIN users u ON (
        CASE 
          WHEN c.user1_id = $1 THEN c.user2_id
          ELSE c.user1_id
        END = u.id
      )
      LEFT JOIN LATERAL (
        -- Use the conversation's last_message_id if available and not deleted, otherwise find the latest non-deleted message between the two users
        SELECT m.*
        FROM messages m
        WHERE (
          (m.id = c.last_message_id AND m.is_deleted = false)
          OR (
            c.last_message_id IS NULL AND m.is_deleted = false AND
            (
              (m.sender_id = c.user1_id AND m.receiver_id = c.user2_id)
              OR
              (m.sender_id = c.user2_id AND m.receiver_id = c.user1_id)
            )
          )
        )
        ORDER BY m.created_at DESC
        LIMIT 1
      ) m_latest ON TRUE
      WHERE c.user1_id = $1 OR c.user2_id = $1
      ORDER BY updated_at DESC
    `, [currentUserId]);

    // Decrypt last messages for the response
    const decryptedConversations = result.rows.map(conv => ({
      ...conv,
      last_message: conv.last_message ? decryptMessage(conv.last_message, conv.other_user_id, currentUserId) : null
    }));

    res.json({ conversations: decryptedConversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Edit a message
router.put('/:messageId', [
  authenticateToken,
  body('messageText').isLength({ min: 1 }).trim()
], async (req, res) => {
  try {
    const { messageId } = req.params;
    const { messageText } = req.body;
    const currentUserId = req.user.id;

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if message exists and belongs to current user
    const messageCheck = await pool.query(
      'SELECT id, sender_id, receiver_id FROM messages WHERE id = $1 AND sender_id = $2 AND is_deleted = false',
      [messageId, currentUserId]
    );

    if (messageCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found or unauthorized' });
    }

    // Get original message to know the receiver for encryption
    const originalMessage = await pool.query(
      'SELECT sender_id, receiver_id FROM messages WHERE id = $1',
      [messageId]
    );

    if (originalMessage.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }

    const { sender_id, receiver_id } = originalMessage.rows[0];

    // Encrypt the edited message
    const encryptedMessageText = encryptMessage(messageText.trim(), sender_id, receiver_id);

    // Update message
    const result = await pool.query(`
      UPDATE messages
      SET message_text = $1, is_edited = true, edited_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND sender_id = $3
      RETURNING id, sender_id, receiver_id, message_text, message_type, is_edited, edited_at, created_at
    `, [encryptedMessageText, messageId, currentUserId]);

    const updatedMessage = result.rows[0];

    // Get sender info
    const senderInfo = await pool.query(
      'SELECT username, avatar_url FROM users WHERE id = $1',
      [currentUserId]
    );

    // Decrypt the message for the response
    const messageWithSender = {
      ...updatedMessage,
      message_text: decryptMessage(updatedMessage.message_text, sender_id, receiver_id),
      sender_username: senderInfo.rows[0].username,
      sender_avatar: senderInfo.rows[0].avatar_url
    };

    res.json({ message: messageWithSender });
  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a message
router.delete('/:messageId', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const currentUserId = req.user.id;

    // Check if message exists and belongs to current user
    const messageCheck = await pool.query(
      'SELECT id, sender_id, receiver_id FROM messages WHERE id = $1 AND sender_id = $2 AND is_deleted = false',
      [messageId, currentUserId]
    );

    if (messageCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found or unauthorized' });
    }

    // Soft delete message
    await pool.query(`
      UPDATE messages 
      SET is_deleted = true, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND sender_id = $2
    `, [messageId, currentUserId]);

    res.json({ success: true, messageId: parseInt(messageId) });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reply to a message
router.post('/reply', [
  authenticateToken,
  body('receiverId').isInt(),
  body('messageText').isLength({ min: 1 }).trim(),
  body('replyToMessageId').isInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiverId, messageText, replyToMessageId, fileData } = req.body;
    const senderId = req.user.id;

    // Check if receiver exists
    const receiverCheck = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
    if (receiverCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Receiver not found' });
    }

    // Get original message for reply context
    const originalMessage = await pool.query(`
      SELECT m.message_text, m.message_type, u.username as sender_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.id = $1 AND m.is_deleted = false
    `, [replyToMessageId]);

    if (originalMessage.rows.length === 0) {
      return res.status(404).json({ error: 'Original message not found' });
    }

    const originalMsg = originalMessage.rows[0];

    // Encrypt the reply message and original message text
    const encryptedMessageText = encryptMessage(messageText.trim(), senderId, receiverId);
    const encryptedReplyToText = encryptMessage(originalMsg.message_text, senderId, receiverId);

    // Determine message type and prepare file data
    let messageType = 'text';
    let fileDataToStore = null;

    if (fileData) {
      messageType = fileData.fileType || 'file';
      fileDataToStore = {
        fileName: fileData.fileName,
        fileSize: fileData.fileSize,
        mimeType: fileData.mimeType,
        base64Data: fileData.base64Data
      };
    }

    // Insert reply message
    const result = await pool.query(`
      INSERT INTO messages (
        sender_id, receiver_id, message_text, message_type, file_data,
        reply_to_message_id, reply_to_text, reply_to_sender_name
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, sender_id, receiver_id, message_text, message_type, file_data,
                reply_to_message_id, reply_to_text, reply_to_sender_name,
                is_read, created_at
    `, [
      parseInt(senderId), parseInt(receiverId), encryptedMessageText, messageType,
      fileDataToStore ? JSON.stringify(fileDataToStore) : null,
      parseInt(replyToMessageId), encryptedReplyToText, originalMsg.sender_username
    ]);

    const message = result.rows[0];

    // Parse file_data if it exists
    if (message.file_data) {
      message.file_data = JSON.parse(message.file_data);
    }

    // Get sender info
    const senderInfo = await pool.query(
      'SELECT username, avatar_url FROM users WHERE id = $1',
      [senderId]
    );

    // Decrypt the message and reply text for the response
    const messageWithSender = {
      ...message,
      message_text: decryptMessage(message.message_text, senderId, receiverId),
      reply_to_text: message.reply_to_text ? decryptMessage(message.reply_to_text, senderId, receiverId) : null,
      sender_username: senderInfo.rows[0].username,
      sender_avatar: senderInfo.rows[0].avatar_url
    };

    // Update conversation
    await pool.query(`
      INSERT INTO conversations (user1_id, user2_id, last_message_id, last_message_preview, last_message_type, updated_at)
      VALUES 
        (LEAST($1, $2), GREATEST($1, $2), $3, $4, $5, CURRENT_TIMESTAMP)
      ON CONFLICT (user1_id, user2_id)
      DO UPDATE SET 
        last_message_id = $3,
        last_message_preview = $4,
        last_message_type = $5,
        updated_at = CURRENT_TIMESTAMP
    `, [parseInt(senderId), parseInt(receiverId), message.id, messageText.trim().substring(0, 100), messageType]);

    res.status(201).json({ message: messageWithSender });
  } catch (error) {
    console.error('Reply message error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      code: error.code
    });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Forward message to multiple users
router.post('/forward', [
  authenticateToken,
  body('receiverIds').isArray({ min: 1 }),
  body('messageId').isInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiverIds, messageId } = req.body;
    const senderId = req.user.id;

    // Get original message
    const originalMessage = await pool.query(`
      SELECT m.*, u.username as original_sender_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.id = $1 AND m.is_deleted = false
    `, [messageId]);

    if (originalMessage.rows.length === 0) {
      return res.status(404).json({ error: 'Original message not found' });
    }

    const originalMsg = originalMessage.rows[0];
    const forwardedMessages = [];

    // Forward to each receiver
    for (const receiverId of receiverIds) {
      // Check if receiver exists
      const receiverCheck = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
      if (receiverCheck.rows.length === 0) {
        continue; // Skip invalid receivers
      }

      // Insert forwarded message
      const result = await pool.query(`
        INSERT INTO messages (
          sender_id, receiver_id, message_text, message_type, file_data,
          is_forwarded, forwarded_from_user_id, original_message_id
        )
        VALUES ($1, $2, $3, $4, $5, true, $6, $7)
        RETURNING id, sender_id, receiver_id, message_text, message_type, file_data,
                  is_forwarded, forwarded_from_user_id, original_message_id,
                  is_read, created_at
      `, [
        senderId, receiverId, originalMsg.message_text, originalMsg.message_type,
        originalMsg.file_data, originalMsg.sender_id, messageId
      ]);

      const forwardedMessage = result.rows[0];

      // Parse file_data if it exists
      if (forwardedMessage.file_data) {
        forwardedMessage.file_data = JSON.parse(forwardedMessage.file_data);
      }

      // Get sender info
      const senderInfo = await pool.query(
        'SELECT username, avatar_url FROM users WHERE id = $1',
        [senderId]
      );

      const messageWithSender = {
        ...forwardedMessage,
        sender_username: senderInfo.rows[0].username,
        sender_avatar: senderInfo.rows[0].avatar_url,
        forwarded_from_username: originalMsg.original_sender_username
      };

      forwardedMessages.push(messageWithSender);

      // Update conversation
      await pool.query(`
        INSERT INTO conversations (user1_id, user2_id, last_message_id, last_message_preview, last_message_type, updated_at)
        VALUES 
          (LEAST($1, $2), GREATEST($1, $2), $3, $4, $5, CURRENT_TIMESTAMP)
        ON CONFLICT (user1_id, user2_id)
        DO UPDATE SET 
          last_message_id = $3,
          last_message_preview = $4,
          last_message_type = $5,
          updated_at = CURRENT_TIMESTAMP
      `, [parseInt(senderId), parseInt(receiverId), forwardedMessage.id, originalMsg.message_text.substring(0, 100), originalMsg.message_type]);
    }

    res.status(201).json({ messages: forwardedMessages });
  } catch (error) {
    console.error('Forward message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;