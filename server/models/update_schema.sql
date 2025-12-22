-- Add phone number column and make email optional
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20) UNIQUE;
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;

-- Update existing users with sample phone numbers
UPDATE users SET phone_number = '+1234567890' WHERE username = 'john_doe' AND phone_number IS NULL;
UPDATE users SET phone_number = '+1234567891' WHERE username = 'jane_smith' AND phone_number IS NULL;
UPDATE users SET phone_number = '+1234567892' WHERE username = 'bob_wilson' AND phone_number IS NULL;

-- Create contacts table for user connections
CREATE TABLE IF NOT EXISTS contacts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    contact_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    contact_name VARCHAR(100),
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, contact_user_id)
);

-- Create conversations table if it doesn't exist
CREATE TABLE IF NOT EXISTS conversations (
    id SERIAL PRIMARY KEY,
    user1_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    user2_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    last_message_id INTEGER REFERENCES messages(id) ON DELETE SET NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user1_id, user2_id),
    CHECK (user1_id < user2_id)
);

-- Add file_data column to messages table for file attachments
ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_data JSONB;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_users_phone_number ON users(phone_number);
CREATE INDEX IF NOT EXISTS idx_conversations_users ON conversations(user1_id, user2_id);
CREATE INDEX IF NOT EXISTS idx_messages_file_data ON messages USING GIN (file_data);

-- Add chat wallpaper column for users
ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_wallpaper_url VARCHAR(255);