const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Register
router.post('/register', [
  body('username').isLength({ min: 3 }).trim().escape(),
  body('phoneNumber').matches(/^\+?[\d\s\-\(\)]+$/).withMessage('Valid phone number is required'),
  body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, phoneNumber, email, password } = req.body;
    console.log('Registration attempt:', { username, phoneNumber, email });

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE phone_number = $1 OR username = $2',
      [phoneNumber, username]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User with this phone number or username already exists' });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user with default empty profile image
    const result = await pool.query(
      'INSERT INTO users (username, phone_number, email, password_hash, avatar_url) VALUES ($1, $2, $3, $4, $5) RETURNING id, username, phone_number, email, avatar_url, chat_wallpaper_url',
      [username, phoneNumber, email || null, passwordHash, null]
    );

    const user = result.rows[0];
    console.log('Created user:', user);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, username: user.username, phoneNumber: user.phone_number },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        id: user.id,
        username: user.username,
        phone_number: user.phone_number,
        email: user.email,
        avatar_url: user.avatar_url,
        chat_wallpaper_url: user.chat_wallpaper_url
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
router.post('/login', [
  body('phoneNumber').matches(/^\+?[\d\s\-\(\)]+$/).withMessage('Valid phone number is required'),
  body('password').exists()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { phoneNumber, password } = req.body;
    console.log('Login attempt:', { phoneNumber });

    // Find user
    const result = await pool.query(
      'SELECT id, username, phone_number, email, password_hash, avatar_url, chat_wallpaper_url FROM users WHERE phone_number = $1',
      [phoneNumber]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    console.log('Found user:', result.rows);
    const user = result.rows[0];

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    console.log('Password valid:', isValidPassword);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update user online status
    await pool.query('UPDATE users SET is_online = true WHERE id = $1', [user.id]);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, username: user.username, phoneNumber: user.phone_number },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        phone_number: user.phone_number,
        email: user.email,
        avatar_url: user.avatar_url,
        chat_wallpaper_url: user.chat_wallpaper_url || null
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // Update user offline status
    await pool.query('UPDATE users SET is_online = false, last_seen = CURRENT_TIMESTAMP WHERE id = $1', [req.user.id]);
    
    res.json({ message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, phone_number, email, avatar_url, is_online, chat_wallpaper_url FROM users WHERE id = $1',
      [req.user.id]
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

module.exports = router;