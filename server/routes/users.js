const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/avatars');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'avatar-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Get all users (for development - in production this should be contacts only)
router.get('/all', authenticateToken, async (req, res) => {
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
        u.last_seen
      FROM users u
      WHERE u.id != $1
      ORDER BY u.username
    `, [currentUserId]);

    res.json({ users: result.rows });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's contacts (only contacts can be seen in chat)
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
        c.contact_name
      FROM contacts c
      JOIN users u ON c.contact_user_id = u.id
      WHERE c.user_id = $1
      ORDER BY u.username
    `, [currentUserId]);

    res.json({ users: result.rows });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'SELECT id, username, phone_number, email, avatar_url, is_online, last_seen FROM users WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user profile image
router.post('/update-avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
  try {
    const userId = req.user.id;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Get current user to check if they have an existing avatar
    const currentUser = await pool.query(
      'SELECT avatar_url FROM users WHERE id = $1',
      [userId]
    );

    // Delete old avatar file if it exists and is not a default/external URL
    if (currentUser.rows[0]?.avatar_url && 
        currentUser.rows[0].avatar_url.includes('/uploads/avatars/')) {
      const oldFilePath = path.join(__dirname, '..', currentUser.rows[0].avatar_url);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    // Create the avatar URL
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;

    // Update user's avatar URL in database
    const result = await pool.query(
      'UPDATE users SET avatar_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, username, phone_number, email, avatar_url',
      [avatarUrl, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      message: 'Profile image updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Update avatar error:', error);
    
    // Clean up uploaded file if there was an error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove user profile image (set to default)
router.delete('/remove-avatar', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get current user to check if they have an existing avatar
    const currentUser = await pool.query(
      'SELECT avatar_url FROM users WHERE id = $1',
      [userId]
    );

    // Delete old avatar file if it exists and is not a default/external URL
    if (currentUser.rows[0]?.avatar_url && 
        currentUser.rows[0].avatar_url.includes('/uploads/avatars/')) {
      const oldFilePath = path.join(__dirname, '..', currentUser.rows[0].avatar_url);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    // Update user's avatar URL to null (default)
    const result = await pool.query(
      'UPDATE users SET avatar_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, username, phone_number, email, avatar_url',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      message: 'Profile image removed successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Remove avatar error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user profile details (username, email)
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { username, email } = req.body;

    // Basic validations
    if (!username || username.trim().length < 3) {
      return res.status(400).json({ error: 'Invalid data', errors: [{ msg: 'Username must be at least 3 characters', param: 'username' }] });
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid data', errors: [{ msg: 'Email is invalid', param: 'email' }] });
    }

    // Check uniqueness for username if changed
    const current = await pool.query('SELECT username FROM users WHERE id = $1', [userId]);
    if (current.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (username !== current.rows[0].username) {
      const exists = await pool.query('SELECT id FROM users WHERE username = $1 AND id <> $2', [username, userId]);
      if (exists.rows.length > 0) {
        return res.status(400).json({ error: 'Username already taken', errors: [{ msg: 'This username is already taken', param: 'username' }] });
      }
    }

    const result = await pool.query(
      'UPDATE users SET username = $1, email = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING id, username, phone_number, email, avatar_url, is_online, last_seen, chat_wallpaper_url',
      [username.trim(), email || null, userId]
    );

    res.json({ message: 'Profile updated', user: result.rows[0] });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;