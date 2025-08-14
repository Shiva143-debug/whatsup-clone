-- Add new columns to messages table for edit, delete, reply, and forward functionality

-- Add columns for message editing and deletion
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP DEFAULT NULL,
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP DEFAULT NULL;

-- Add columns for reply functionality
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS reply_to_message_id INTEGER REFERENCES messages(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS reply_to_text TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS reply_to_sender_name VARCHAR(100) DEFAULT NULL;

-- Add columns for forward functionality
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS is_forwarded BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS forwarded_from_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS original_message_id INTEGER REFERENCES messages(id) ON DELETE SET NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_reply_to ON messages(reply_to_message_id);
CREATE INDEX IF NOT EXISTS idx_messages_original ON messages(original_message_id);
CREATE INDEX IF NOT EXISTS idx_messages_deleted ON messages(is_deleted);
CREATE INDEX IF NOT EXISTS idx_messages_edited ON messages(is_edited);

-- Update conversations table to show last message preview
ALTER TABLE conversations 
ADD COLUMN IF NOT EXISTS last_message_preview TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS last_message_type VARCHAR(20) DEFAULT 'text';