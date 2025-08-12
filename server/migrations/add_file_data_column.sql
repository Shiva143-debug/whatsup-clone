-- Add file_data column to messages table
ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_data JSONB DEFAULT NULL;

-- Add index for file_data queries
CREATE INDEX IF NOT EXISTS idx_messages_file_data ON messages USING GIN (file_data);