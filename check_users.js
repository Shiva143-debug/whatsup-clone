const pool = require('./server/config/database');

async function checkUsers() {
  try {
    const result = await pool.query('SELECT id, username, phone_number FROM users WHERE phone_number IS NOT NULL LIMIT 5');
    console.log('Sample users:');
    result.rows.forEach(row => {
      console.log(`- ID: ${row.id}, Username: ${row.username}, Phone: ${row.phone_number}`);
    });
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkUsers();