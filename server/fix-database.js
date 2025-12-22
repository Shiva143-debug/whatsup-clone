const pool = require('./config/database');
const fs = require('fs');
const path = require('path');

async function fixDatabase() {
  try {
    console.log('Fixing database schema...');

    // Add missing columns to conversations table
    await pool.query(`
      ALTER TABLE conversations ADD COLUMN IF NOT EXISTS last_message_preview TEXT;
    `);
    console.log('✓ Added last_message_preview column');

    await pool.query(`
      ALTER TABLE conversations ADD COLUMN IF NOT EXISTS last_message_type VARCHAR(20) DEFAULT 'text';
    `);
    console.log('✓ Added last_message_type column');

    // Add missing columns to messages table
    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE;
    `);
    console.log('✓ Added is_edited column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP;
    `);
    console.log('✓ Added edited_at column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;
    `);
    console.log('✓ Added is_deleted column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
    `);
    console.log('✓ Added deleted_at column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_message_id INTEGER REFERENCES messages(id);
    `);
    console.log('✓ Added reply_to_message_id column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_text TEXT;
    `);
    console.log('✓ Added reply_to_text column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_sender_name VARCHAR(100);
    `);
    console.log('✓ Added reply_to_sender_name column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_forwarded BOOLEAN DEFAULT FALSE;
    `);
    console.log('✓ Added is_forwarded column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS forwarded_from_user_id INTEGER REFERENCES users(id);
    `);
    console.log('✓ Added forwarded_from_user_id column');

    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS original_message_id INTEGER REFERENCES messages(id);
    `);
    console.log('✓ Added original_message_id column');

    // Ensure chat_wallpaper_url column exists
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_wallpaper_url VARCHAR(255);
    `);
    console.log('✓ Ensured chat_wallpaper_url column');

    console.log('Database schema fixed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error fixing database:', error);
    process.exit(1);
  }
}

fixDatabase();