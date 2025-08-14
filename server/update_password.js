const bcrypt = require('bcryptjs');
const pool = require('./config/database');

async function updatePassword() {
  try {
    const passwordHash = await bcrypt.hash('test123', 10);
    
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE username = $2',
      [passwordHash, 'shiva']
    );
    
    console.log('✅ Updated shiva password to: test123');
    console.log('Login credentials:');
    console.log('- Phone: 7801009364');
    console.log('- Password: test123');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

updatePassword();