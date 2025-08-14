const pool = require('./config/database');

async function testUsersQuery() {
  try {
    const currentUserId = 6;
    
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
      LIMIT 5
    `, [currentUserId]);
    
    console.log('✅ Query successful:', result.rows.length, 'users found');
    console.log('Sample user:', result.rows[0]);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Query failed:', error);
    process.exit(1);
  }
}

testUsersQuery();