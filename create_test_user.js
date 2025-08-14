const bcrypt = require('bcryptjs');
const pool = require('./server/config/database');

async function createTestUser() {
  try {
    const username = 'testuser';
    const phoneNumber = '+1234567999';
    const password = 'test123';
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Check if user exists
    const existing = await pool.query('SELECT id FROM users WHERE phone_number = $1', [phoneNumber]);
    
    if (existing.rows.length > 0) {
      console.log('Test user already exists');
      return;
    }
    
    // Create test user
    const result = await pool.query(
      'INSERT INTO users (username, phone_number, password_hash) VALUES ($1, $2, $3) RETURNING id, username, phone_number',
      [username, phoneNumber, passwordHash]
    );
    
    console.log('✅ Test user created:', result.rows[0]);
    console.log('Login credentials:');
    console.log('- Phone:', phoneNumber);
    console.log('- Password:', password);
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating test user:', error);
    process.exit(1);
  }
}

createTestUser();