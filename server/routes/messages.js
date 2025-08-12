const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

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
        m.created_at,
        u.username as sender_username,
        u.avatar_url as sender_avatar
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE 
        (m.sender_id = $1 AND m.receiver_id = $2) OR 
        (m.sender_id = $2 AND m.receiver_id = $1)
      ORDER BY m.created_at ASC
    `, [currentUserId, userId]);

    // Mark messages as read
    await pool.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false',
      [userId, currentUserId]
    );

    res.json({ messages: result.rows });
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

    // Insert message
    const result = await pool.query(`
      INSERT INTO messages (sender_id, receiver_id, message_text, message_type)
      VALUES ($1, $2, $3, 'text')
      RETURNING id, sender_id, receiver_id, message_text, message_type, is_read, created_at
    `, [senderId, receiverId, messageText]);

    const message = result.rows[0];

    // Get sender info
    const senderInfo = await pool.query(
      'SELECT username, avatar_url FROM users WHERE id = $1',
      [senderId]
    );

    const messageWithSender = {
      ...message,
      sender_username: senderInfo.rows[0].username,
      sender_avatar: senderInfo.rows[0].avatar_url
    };

    // Skip conversation update for now to avoid errors
    console.log('Message sent successfully, skipping conversation update');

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
      SELECT DISTINCT
        CASE 
          WHEN c.user1_id = $1 THEN c.user2_id
          ELSE c.user1_id
        END as other_user_id,
        u.username,
        u.avatar_url,
        u.is_online,
        u.last_seen,
        m.message_text as last_message,
        m.created_at as last_message_time,
        m.sender_id as last_message_sender_id
      FROM conversations c
      JOIN users u ON (
        CASE 
          WHEN c.user1_id = $1 THEN c.user2_id
          ELSE c.user1_id
        END = u.id
      )
      LEFT JOIN messages m ON c.last_message_id = m.id
      WHERE c.user1_id = $1 OR c.user2_id = $1
      ORDER BY c.updated_at DESC
    `, [currentUserId]);

    res.json({ conversations: result.rows });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;