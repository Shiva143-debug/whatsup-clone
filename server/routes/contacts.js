const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Add contact by phone number
router.post('/add', [
  authenticateToken,
  body('phoneNumber').matches(/^\+?[\d\s\-\(\)]+$/).withMessage('Valid phone number is required'),
  body('contactName').optional().isLength({ min: 1 }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { phoneNumber, contactName } = req.body;
    const currentUserId = req.user.id;

    // Find user by phone number
    const userResult = await pool.query(
      'SELECT id, username, phone_number, email, avatar_url, is_online, last_seen FROM users WHERE phone_number = $1',
      [phoneNumber]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User with this phone number not found' });
    }

    const contactUser = userResult.rows[0];

    // Check if user is trying to add themselves
    if (contactUser.id === currentUserId) {
      return res.status(400).json({ error: 'Cannot add yourself as a contact' });
    }

    // Check if contact already exists
    const existingContact = await pool.query(
      'SELECT id FROM contacts WHERE user_id = $1 AND contact_user_id = $2',
      [currentUserId, contactUser.id]
    );

    if (existingContact.rows.length > 0) {
      return res.status(400).json({ error: 'Contact already exists' });
    }

    // Add contact
    await pool.query(
      'INSERT INTO contacts (user_id, contact_user_id, contact_name) VALUES ($1, $2, $3)',
      [currentUserId, contactUser.id, contactName || contactUser.username]
    );

    res.status(201).json({
      message: 'Contact added successfully',
      contact: {
        id: contactUser.id,
        username: contactUser.username,
        phone_number: contactUser.phone_number,
        email: contactUser.email,
        avatar_url: contactUser.avatar_url,
        is_online: contactUser.is_online,
        last_seen: contactUser.last_seen,
        contact_name: contactName || contactUser.username
      }
    });
  } catch (error) {
    console.error('Add contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's contacts
router.get('/', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const result = await pool.query(`
      SELECT 
        u.id,
        u.username,
        u.phone_number,
        u.email,
        u.avatar_url,
        u.is_online,
        u.last_seen,
        c.contact_name,
        c.added_at
      FROM contacts c
      JOIN users u ON c.contact_user_id = u.id
      WHERE c.user_id = $1
      ORDER BY c.added_at DESC
    `, [currentUserId]);

    res.json({ contacts: result.rows });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove contact
router.delete('/:contactId', authenticateToken, async (req, res) => {
  try {
    const { contactId } = req.params;
    const currentUserId = req.user.id;

    const result = await pool.query(
      'DELETE FROM contacts WHERE user_id = $1 AND contact_user_id = $2 RETURNING *',
      [currentUserId, contactId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({ message: 'Contact removed successfully' });
  } catch (error) {
    console.error('Remove contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search users by phone number
router.get('/search/:phoneNumber', authenticateToken, async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    const currentUserId = req.user.id;

    const result = await pool.query(
      'SELECT id, username, phone_number, avatar_url FROM users WHERE phone_number = $1 AND id != $2',
      [phoneNumber, currentUserId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Search user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;