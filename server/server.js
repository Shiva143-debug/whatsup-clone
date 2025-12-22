const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const pool = require('./config/database');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const messageRoutes = require('./routes/messages');
const contactRoutes = require('./routes/contacts');
const voiceRoutes = require('./routes/voice');
const settingsRoutes = require('./routes/settings');

const app = express();
const server = http.createServer(app);

// CORS configuration
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-frontend-domain.com'] 
    : ['http://localhost:3002','http://localhost:3001','http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// Socket.IO setup with CORS
const io = socketIo(server, {
  cors: corsOptions
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files for uploaded avatars
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/settings', settingsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'WhatsApp Clone Server is running' });
});

// Socket.IO authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Verify user exists
    const userResult = await pool.query('SELECT id, username, phone_number, email FROM users WHERE id = $1', [decoded.userId]);
    
    if (userResult.rows.length === 0) {
      return next(new Error('User not found'));
    }

    socket.userId = decoded.userId;
    socket.username = decoded.username;
    socket.phoneNumber = decoded.phoneNumber;
    next();
  } catch (error) {
    console.error('Socket authentication error:', error);
    next(new Error('Authentication error'));
  }
});

// Store active connections
const activeUsers = new Map();

// Socket.IO connection handling
io.on('connection', async (socket) => {
  console.log(`User ${socket.username} connected with socket ID: ${socket.id}`);
  
  // Store user connection
  activeUsers.set(socket.userId, {
    socketId: socket.id,
    username: socket.username
  });

  // Update user online status
  try {
    await pool.query('UPDATE users SET is_online = true WHERE id = $1', [socket.userId]);
  } catch (error) {
    console.error('Error updating user online status:', error);
  }

  // Broadcast user online status to all clients
  socket.broadcast.emit('user_online', {
    userId: socket.userId,
    username: socket.username,
    isOnline: true
  });

  // Join user to their personal room
  socket.join(`user_${socket.userId}`);

  // Handle sending messages
  socket.on('send_message', async (data) => {
    try {
      const { receiverId, messageText, fileData } = data;
      
      // Validate input
      if (!receiverId || !messageText || messageText.trim().length === 0) {
        socket.emit('error', { message: 'Invalid message data' });
        return;
      }

      // Check if receiver exists
      const receiverCheck = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
      if (receiverCheck.rows.length === 0) {
        socket.emit('error', { message: 'Receiver not found' });
        return;
      }

      // Determine message type and prepare file data
      let messageType = 'text';
      let fileDataToStore = null;

      if (fileData) {
        messageType = fileData.fileType || 'file';
        fileDataToStore = {
          fileName: fileData.fileName,
          fileSize: fileData.fileSize,
          mimeType: fileData.mimeType,
          base64Data: fileData.base64Data
        };
      }

      // Insert message into database
      const result = await pool.query(`
        INSERT INTO messages (sender_id, receiver_id, message_text, message_type, file_data)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, sender_id, receiver_id, message_text, message_type, file_data, is_read, created_at
      `, [parseInt(socket.userId), parseInt(receiverId), messageText.trim(), messageType, fileDataToStore ? JSON.stringify(fileDataToStore) : null]);

      const message = result.rows[0];

      // Parse file_data if it exists
      if (message.file_data) {
        message.file_data = JSON.parse(message.file_data);
      }

      // Get sender info
      const senderInfo = await pool.query(
        'SELECT username, avatar_url FROM users WHERE id = $1',
        [socket.userId]
      );

      const messageWithSender = {
        ...message,
        sender_username: senderInfo.rows[0].username,
        sender_avatar: senderInfo.rows[0].avatar_url
      };

      // Update conversation
      await pool.query(`
        INSERT INTO conversations (user1_id, user2_id, last_message_id, last_message_preview, last_message_type, updated_at)
        VALUES 
          (LEAST($1, $2), GREATEST($1, $2), $3, $4, $5, CURRENT_TIMESTAMP)
        ON CONFLICT (user1_id, user2_id)
        DO UPDATE SET 
          last_message_id = $3,
          last_message_preview = $4,
          last_message_type = $5,
          updated_at = CURRENT_TIMESTAMP
      `, [parseInt(socket.userId), parseInt(receiverId), message.id, messageText.trim().substring(0, 100), messageType]);

      // Send message to sender
      socket.emit('message_sent', messageWithSender);

      // Send message to receiver if they're online
      socket.to(`user_${receiverId}`).emit('new_message', messageWithSender);

      console.log(`${messageType} message sent from ${socket.username} to user ${receiverId}`);
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Handle typing indicators
  socket.on('typing_start', (data) => {
    const { receiverId } = data;
    socket.to(`user_${receiverId}`).emit('user_typing', {
      userId: socket.userId,
      username: socket.username,
      isTyping: true
    });
  });

  socket.on('typing_stop', (data) => {
    const { receiverId } = data;
    socket.to(`user_${receiverId}`).emit('user_typing', {
      userId: socket.userId,
      username: socket.username,
      isTyping: false
    });
  });

  // Handle message read status
  socket.on('mark_messages_read', async (data) => {
    try {
      const { senderId } = data;
      
      await pool.query(
        'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false',
        [senderId, socket.userId]
      );

      // Notify sender that messages were read
      socket.to(`user_${senderId}`).emit('messages_read', {
        readBy: socket.userId
      });
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  });

  // Handle message editing
  socket.on('edit_message', async (data) => {
    try {
      const { messageId, newText } = data;
      
      // Validate input
      if (!messageId || !newText || newText.trim().length === 0) {
        socket.emit('error', { message: 'Invalid edit data' });
        return;
      }

      // Check if message belongs to user
      const messageCheck = await pool.query(
        'SELECT id, sender_id, receiver_id FROM messages WHERE id = $1 AND sender_id = $2 AND is_deleted = false',
        [messageId, socket.userId]
      );

      if (messageCheck.rows.length === 0) {
        socket.emit('error', { message: 'Message not found or unauthorized' });
        return;
      }

      const message = messageCheck.rows[0];

      // Update message
      const result = await pool.query(`
        UPDATE messages 
        SET message_text = $1, is_edited = true, edited_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2 AND sender_id = $3
        RETURNING id, sender_id, receiver_id, message_text, message_type, is_edited, edited_at, created_at
      `, [newText.trim(), messageId, socket.userId]);

      const updatedMessage = result.rows[0];

      // Get sender info
      const senderInfo = await pool.query(
        'SELECT username, avatar_url FROM users WHERE id = $1',
        [socket.userId]
      );

      const messageWithSender = {
        ...updatedMessage,
        sender_username: senderInfo.rows[0].username,
        sender_avatar: senderInfo.rows[0].avatar_url
      };

      // Send updated message to both users
      socket.emit('message_edited', messageWithSender);
      socket.to(`user_${message.receiver_id}`).emit('message_edited', messageWithSender);

      console.log(`Message ${messageId} edited by ${socket.username}`);
    } catch (error) {
      console.error('Error editing message:', error);
      socket.emit('error', { message: 'Failed to edit message' });
    }
  });

  // Handle message deletion
  socket.on('delete_message', async (data) => {
    try {
      const { messageId } = data;
      
      // Validate input
      if (!messageId) {
        socket.emit('error', { message: 'Invalid message ID' });
        return;
      }

      // Check if message belongs to user
      const messageCheck = await pool.query(
        'SELECT id, sender_id, receiver_id FROM messages WHERE id = $1 AND sender_id = $2 AND is_deleted = false',
        [messageId, socket.userId]
      );

      if (messageCheck.rows.length === 0) {
        socket.emit('error', { message: 'Message not found or unauthorized' });
        return;
      }

      const message = messageCheck.rows[0];

      // Soft delete message
      await pool.query(`
        UPDATE messages 
        SET is_deleted = true, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND sender_id = $2
      `, [messageId, socket.userId]);

      // Send deletion notification to both users
      socket.emit('message_deleted', { messageId: parseInt(messageId) });
      socket.to(`user_${message.receiver_id}`).emit('message_deleted', { messageId: parseInt(messageId) });

      console.log(`Message ${messageId} deleted by ${socket.username}`);
    } catch (error) {
      console.error('Error deleting message:', error);
      socket.emit('error', { message: 'Failed to delete message' });
    }
  });

  // Handle reply to message
  socket.on('reply_message', async (data) => {
    try {
      const { receiverId, messageText, replyToMessageId, fileData } = data;
      
      // Validate input
      if (!receiverId || !messageText || messageText.trim().length === 0 || !replyToMessageId) {
        socket.emit('error', { message: 'Invalid reply data' });
        return;
      }

      // Check if receiver exists
      const receiverCheck = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
      if (receiverCheck.rows.length === 0) {
        socket.emit('error', { message: 'Receiver not found' });
        return;
      }

      // Get original message for reply context
      const originalMessage = await pool.query(`
        SELECT m.message_text, m.message_type, u.username as sender_username
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        WHERE m.id = $1 AND m.is_deleted = false
      `, [replyToMessageId]);

      if (originalMessage.rows.length === 0) {
        socket.emit('error', { message: 'Original message not found' });
        return;
      }

      const originalMsg = originalMessage.rows[0];

      // Determine message type and prepare file data
      let messageType = 'text';
      let fileDataToStore = null;

      if (fileData) {
        messageType = fileData.fileType || 'file';
        fileDataToStore = {
          fileName: fileData.fileName,
          fileSize: fileData.fileSize,
          mimeType: fileData.mimeType,
          base64Data: fileData.base64Data
        };
      }

      // Insert reply message
      const result = await pool.query(`
        INSERT INTO messages (
          sender_id, receiver_id, message_text, message_type, file_data,
          reply_to_message_id, reply_to_text, reply_to_sender_name
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, sender_id, receiver_id, message_text, message_type, file_data, 
                  reply_to_message_id, reply_to_text, reply_to_sender_name, 
                  is_read, created_at
      `, [
        parseInt(socket.userId), parseInt(receiverId), messageText.trim(), messageType, 
        fileDataToStore ? JSON.stringify(fileDataToStore) : null,
        parseInt(replyToMessageId), originalMsg.message_text, originalMsg.sender_username
      ]);

      const message = result.rows[0];

      // Parse file_data if it exists
      if (message.file_data) {
        message.file_data = JSON.parse(message.file_data);
      }

      // Get sender info
      const senderInfo = await pool.query(
        'SELECT username, avatar_url FROM users WHERE id = $1',
        [socket.userId]
      );

      const messageWithSender = {
        ...message,
        sender_username: senderInfo.rows[0].username,
        sender_avatar: senderInfo.rows[0].avatar_url
      };

      // Update conversation
      await pool.query(`
        INSERT INTO conversations (user1_id, user2_id, last_message_id, last_message_preview, last_message_type, updated_at)
        VALUES 
          (LEAST($1, $2), GREATEST($1, $2), $3, $4, $5, CURRENT_TIMESTAMP)
        ON CONFLICT (user1_id, user2_id)
        DO UPDATE SET 
          last_message_id = $3,
          last_message_preview = $4,
          last_message_type = $5,
          updated_at = CURRENT_TIMESTAMP
      `, [parseInt(socket.userId), parseInt(receiverId), message.id, messageText.trim().substring(0, 100), messageType]);

      // Send message to sender
      socket.emit('message_sent', messageWithSender);

      // Send message to receiver if they're online
      socket.to(`user_${receiverId}`).emit('new_message', messageWithSender);

      console.log(`Reply message sent from ${socket.username} to user ${receiverId}`);
    } catch (error) {
      console.error('Error sending reply:', error);
      socket.emit('error', { message: 'Failed to send reply' });
    }
  });

  // Handle forward message
  socket.on('forward_message', async (data) => {
    try {
      const { receiverIds, messageId } = data;
      
      // Validate input
      if (!receiverIds || !Array.isArray(receiverIds) || receiverIds.length === 0 || !messageId) {
        socket.emit('error', { message: 'Invalid forward data' });
        return;
      }

      // Get original message
      const originalMessage = await pool.query(`
        SELECT m.*, u.username as original_sender_username
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        WHERE m.id = $1 AND m.is_deleted = false
      `, [messageId]);

      if (originalMessage.rows.length === 0) {
        socket.emit('error', { message: 'Original message not found' });
        return;
      }

      const originalMsg = originalMessage.rows[0];
      const forwardedMessages = [];

      // Forward to each receiver
      for (const receiverId of receiverIds) {
        // Check if receiver exists
        const receiverCheck = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
        if (receiverCheck.rows.length === 0) {
          continue; // Skip invalid receivers
        }

        // Insert forwarded message
        const result = await pool.query(`
          INSERT INTO messages (
            sender_id, receiver_id, message_text, message_type, file_data,
            is_forwarded, forwarded_from_user_id, original_message_id
          )
          VALUES ($1, $2, $3, $4, $5, true, $6, $7)
          RETURNING id, sender_id, receiver_id, message_text, message_type, file_data,
                    is_forwarded, forwarded_from_user_id, original_message_id,
                    is_read, created_at
        `, [
          parseInt(socket.userId), parseInt(receiverId), originalMsg.message_text, originalMsg.message_type,
          originalMsg.file_data, parseInt(originalMsg.sender_id), parseInt(messageId)
        ]);

        const forwardedMessage = result.rows[0];

        // Parse file_data if it exists
        if (forwardedMessage.file_data) {
          forwardedMessage.file_data = JSON.parse(forwardedMessage.file_data);
        }

        // Get sender info
        const senderInfo = await pool.query(
          'SELECT username, avatar_url FROM users WHERE id = $1',
          [socket.userId]
        );

        const messageWithSender = {
          ...forwardedMessage,
          sender_username: senderInfo.rows[0].username,
          sender_avatar: senderInfo.rows[0].avatar_url,
          forwarded_from_username: originalMsg.original_sender_username
        };

        forwardedMessages.push(messageWithSender);

        // Update conversation
        await pool.query(`
          INSERT INTO conversations (user1_id, user2_id, last_message_id, last_message_preview, last_message_type, updated_at)
          VALUES 
            (LEAST($1, $2), GREATEST($1, $2), $3, $4, $5, CURRENT_TIMESTAMP)
          ON CONFLICT (user1_id, user2_id)
          DO UPDATE SET 
            last_message_id = $3,
            last_message_preview = $4,
            last_message_type = $5,
            updated_at = CURRENT_TIMESTAMP
        `, [parseInt(socket.userId), parseInt(receiverId), forwardedMessage.id, originalMsg.message_text.substring(0, 100), originalMsg.message_type]);

        // Send message to receiver if they're online
        socket.to(`user_${receiverId}`).emit('new_message', messageWithSender);
      }

      // Send confirmation to sender
      socket.emit('messages_forwarded', { messages: forwardedMessages });

      console.log(`Message ${messageId} forwarded by ${socket.username} to ${receiverIds.length} users`);
    } catch (error) {
      console.error('Error forwarding message:', error);
      socket.emit('error', { message: 'Failed to forward message' });
    }
  });

  // Handle call events
  socket.on('callUser', ({ userToCall, signalData, from, name, callType }) => {
    console.log(`📞 Call initiated: ${name} (${from}) calling user ${userToCall} - ${callType} call`);
    
    // Send call signal to the target user
    socket.to(`user_${userToCall}`).emit('callUser', {
      signal: signalData,
      from: from,
      name: name,
      callType: callType
    });
    
    console.log(`📞 Call signal sent to user ${userToCall}`);
  });

  socket.on('answerCall', ({ signal, to }) => {
    console.log(`📞 Call answered by ${socket.userId} to ${to}`);
    
    socket.to(`user_${to}`).emit('callAccepted', signal);
    console.log(`📞 Call accepted signal sent to user ${to}`);
  });

  socket.on('endCall', ({ to }) => {
    console.log(`📞 Call ended by ${socket.userId} with ${to}`);
    
    socket.to(`user_${to}`).emit('callEnded');
    console.log(`📞 Call ended signal sent to user ${to}`);
  });

  // Handle disconnection
  socket.on('disconnect', async () => {
    console.log(`User ${socket.username} disconnected`);
    
    // Remove from active users
    activeUsers.delete(socket.userId);

    // Update user offline status
    try {
      await pool.query(
        'UPDATE users SET is_online = false, last_seen = CURRENT_TIMESTAMP WHERE id = $1',
        [socket.userId]
      );
    } catch (error) {
      console.error('Error updating user offline status:', error);
    }

    // Broadcast user offline status
    socket.broadcast.emit('user_offline', {
      userId: socket.userId,
      username: socket.username,
      isOnline: false
    });
  });

  // Handle connection errors
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 5001;

server.listen(PORT, () => {
  console.log(`🚀 WhatsApp Clone Server running on port ${PORT}`);
  console.log(`📡 Socket.IO server ready for connections`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});