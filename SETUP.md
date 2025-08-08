# WhatsApp Clone - Complete Setup Guide

This is a full-featured WhatsApp clone with real-time messaging, user authentication, and a modern React frontend.

## Features

- 🔐 User Registration & Authentication
- 💬 Real-time messaging with Socket.IO
- 👥 User list and online status
- ✅ Message read receipts
- ⌨️ Typing indicators
- 📱 Responsive design (mobile-friendly)
- 🎨 WhatsApp-like UI/UX

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL database
- npm or yarn

## Backend Setup

### 1. Environment Configuration

Update the `.env` file in the `server` directory with your database credentials:

```env
PORT=5001
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

NODE_ENV=development

DB_NAME=whatsapp_clone
DB_HOST=your-database-host
DB_USER=your-database-user
DB_PASSWORD=your-database-password
DB_PORT=5432
```

### 2. Install Dependencies

```bash
cd server
npm install
```

### 3. Database Setup

Run the database setup script to create tables and sample data:

```bash
npm run setup
```

### 4. Start the Backend Server

```bash
# Development mode with auto-restart
npm run dev

# Or production mode
npm start
```

The server will run on `http://localhost:5001`

## Frontend Setup

### 1. Install Dependencies

```bash
# From the root directory
npm install
```

### 2. Start the Frontend

```bash
npm start
```

The frontend will run on `http://localhost:3000`

## Database Schema

The application uses PostgreSQL with the following tables:

- **users**: User accounts with authentication
- **messages**: Chat messages between users
- **conversations**: Conversation metadata and last messages

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user info

### Users
- `GET /api/users` - Get all users (except current user)
- `GET /api/users/:id` - Get specific user

### Messages
- `GET /api/messages/:userId` - Get messages with specific user
- `POST /api/messages` - Send a message
- `GET /api/messages` - Get conversations

## Socket.IO Events

### Client to Server
- `send_message` - Send a message
- `typing_start` - Start typing indicator
- `typing_stop` - Stop typing indicator
- `mark_messages_read` - Mark messages as read

### Server to Client
- `new_message` - Receive new message
- `message_sent` - Confirm message sent
- `user_online` - User came online
- `user_offline` - User went offline
- `user_typing` - User typing status
- `messages_read` - Messages marked as read

## Usage

1. **Register**: Create a new account with username, email, and password
2. **Login**: Sign in with your credentials
3. **Chat**: Select a user from the sidebar to start chatting
4. **Real-time**: Messages appear instantly with typing indicators
5. **Status**: See who's online and when they were last seen

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Check your PostgreSQL server is running
   - Verify database credentials in `.env`
   - Ensure database exists or run `npm run setup`

2. **CORS Errors**
   - Frontend and backend must run on different ports
   - Frontend: `http://localhost:3000`
   - Backend: `http://localhost:5001`

3. **Socket Connection Issues**
   - Check that both servers are running
   - Verify JWT token is valid
   - Check browser console for errors

4. **Authentication Issues**
   - Clear localStorage and try again
   - Check JWT_SECRET in `.env`
   - Verify user exists in database

### Development Tips

- Use browser dev tools to monitor network requests
- Check server logs for detailed error messages
- Use PostgreSQL client to verify database state
- Test with multiple browser tabs for real-time features

## Production Deployment

1. Set `NODE_ENV=production` in server `.env`
2. Update CORS origins in `server.js`
3. Use environment variables for sensitive data
4. Set up proper database backups
5. Use HTTPS in production
6. Consider using PM2 for process management

## Sample Users

The setup script creates sample users for testing:
- john@example.com / password
- jane@example.com / password  
- bob@example.com / password

## Tech Stack

**Frontend:**
- React 19
- Bootstrap 5
- Socket.IO Client
- Axios
- Moment.js

**Backend:**
- Node.js
- Express.js
- Socket.IO
- PostgreSQL
- JWT Authentication
- bcryptjs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this project for learning or commercial purposes.