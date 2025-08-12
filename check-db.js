const pool = require('./server/config/database');

async function checkDatabase() {
  try {
    console.log('🔍 Checking database structure...');
    
    // Check messages table
    const messagesResult = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'messages' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 Messages table structure:');
    messagesResult.rows.forEach(row => {
      console.log(`  ${row.column_name}: ${row.data_type}`);
    });
    
    // Check if messages table exists
    if (messagesResult.rows.length === 0) {
      console.log('❌ Messages table does not exist!');
      console.log('Creating messages table...');
      
      await pool.query(`
        CREATE TABLE IF NOT EXISTS messages (
          id SERIAL PRIMARY KEY,
          sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          receiver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          message_text TEXT NOT NULL,
          message_type VARCHAR(20) DEFAULT 'text',
          is_read BOOLEAN DEFAULT false,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      console.log('✅ Messages table created!');
    }
    
    // Test a simple insert
    console.log('\n🧪 Testing message insert...');
    const testResult = await pool.query(`
      SELECT id FROM users LIMIT 2
    `);
    
    if (testResult.rows.length >= 2) {
      const user1Id = testResult.rows[0].id;
      const user2Id = testResult.rows[1].id;
      
      const insertResult = await pool.query(`
        INSERT INTO messages (sender_id, receiver_id, message_text, message_type)
        VALUES ($1, $2, $3, 'text')
        RETURNING id, sender_id, receiver_id, message_text, created_at
      `, [user1Id, user2Id, 'Test message']);
      
      console.log('✅ Message insert successful!');
      console.log('Inserted message:', insertResult.rows[0]);
      
      // Clean up test message
      await pool.query('DELETE FROM messages WHERE id = $1', [insertResult.rows[0].id]);
      console.log('✅ Test message cleaned up');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database check failed:', error);
    process.exit(1);
  }
}

checkDatabase();