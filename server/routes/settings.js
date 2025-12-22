const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Storage for wallpapers
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/wallpapers');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'wallpaper-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) return cb(null, true);
    cb(new Error('Only image files are allowed'));
  }
});

// Set wallpaper (upload image)
router.post('/wallpaper', authenticateToken, upload.single('wallpaper'), async (req, res) => {
  try {
    const userId = req.user.id;
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Delete previous wallpaper if local
    const current = await pool.query('SELECT chat_wallpaper_url FROM users WHERE id = $1', [userId]);
    if (current.rows[0]?.chat_wallpaper_url && current.rows[0].chat_wallpaper_url.includes('/uploads/wallpapers/')) {
      const oldPath = path.join(__dirname, '..', current.rows[0].chat_wallpaper_url);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const url = `/uploads/wallpapers/${req.file.filename}`;
    const result = await pool.query(
      'UPDATE users SET chat_wallpaper_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, username, phone_number, email, avatar_url, chat_wallpaper_url',
      [url, userId]
    );

    res.json({ message: 'Wallpaper updated', user: result.rows[0] });
  } catch (error) {
    console.error('Set wallpaper error:', error);
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Clear wallpaper
router.delete('/wallpaper', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const current = await pool.query('SELECT chat_wallpaper_url FROM users WHERE id = $1', [userId]);
    const currentUrl = current.rows[0]?.chat_wallpaper_url;

    if (currentUrl && currentUrl.includes('/uploads/wallpapers/')) {
      const oldPath = path.join(__dirname, '..', currentUrl);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const result = await pool.query(
      'UPDATE users SET chat_wallpaper_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, username, phone_number, email, avatar_url, chat_wallpaper_url',
      [userId]
    );

    res.json({ message: 'Wallpaper cleared', user: result.rows[0] });
  } catch (error) {
    console.error('Clear wallpaper error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Clear chat with a specific user (soft delete all messages in conversation)
router.delete('/clear-chat/:otherUserId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const otherUserId = parseInt(req.params.otherUserId);
    if (!otherUserId) return res.status(400).json({ error: 'Invalid user id' });

    // Only mark messages as deleted for current user where they are sender; for receiver side, also hide
    // Soft delete all messages in both directions for this conversation for current user
    await pool.query(
      `UPDATE messages SET is_deleted = true, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))`,
      [userId, otherUserId]
    );

    // Optionally clear last message in conversations table
    await pool.query(
      `UPDATE conversations SET last_message_id = NULL, last_message_preview = NULL, last_message_type = 'text', updated_at = CURRENT_TIMESTAMP
       WHERE (user1_id = LEAST($1,$2) AND user2_id = GREATEST($1,$2))`,
      [userId, otherUserId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Clear chat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;