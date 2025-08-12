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

const app = express();
const server = http.createServer(app);

// CORS configuration
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-frontend-domain.com'] 
    : ['http://localhost:3000'],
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
      `, [socket.userId, receiverId, messageText.trim(), messageType, fileDataToStore ? JSON.stringify(fileDataToStore) : null]);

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
        INSERT INTO conversations (user1_id, user2_id, last_message_id, updated_at)
        VALUES 
          (LEAST($1, $2), GREATEST($1, $2), $3, CURRENT_TIMESTAMP)
        ON CONFLICT (user1_id, user2_id)
        DO UPDATE SET 
          last_message_id = $3,
          updated_at = CURRENT_TIMESTAMP
      `, [socket.userId, receiverId, message.id]);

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