# WhatsApp Clone - Full Stack Web Application

A complete full-stack responsive WhatsApp clone built with React, Node.js, Express.js, PostgreSQL, and Socket.IO for real-time messaging.

## 🚀 Features

### Authentication
- User registration and login with hashed passwords
- JWT-based authentication
- Secure logout functionality
- Persistent login sessions

### Real-time Messaging
- Instant messaging using Socket.IO
- Message delivery status (sent/read)
- Typing indicators
- Online/offline status
- Message history persistence

### User Interface
- Modern WhatsApp-inspired design
- Responsive layout (mobile, tablet, desktop)
- User sidebar with search functionality
- Chat window with message bubbles
- Message timestamps and read receipts
- Typing indicators and online status

### Responsive Design
- Bootstrap 5 for responsive components
- Custom CSS with WhatsApp green theme
- Mobile-first approach
- Adaptive chat layout

## 🛠️ Tech Stack

### Frontend
- **React 19** - UI library
- **Bootstrap 5** - CSS framework
- **Socket.IO Client** - Real-time communication
- **Axios** - HTTP client
- **Moment.js** - Date/time formatting
- **FontAwesome** - Icons

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Socket.IO** - Real-time communication
- **PostgreSQL** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **CORS** - Cross-origin resource sharing

## 📁 Project Structure

```
whatsupclone/
├── client/ (React frontend)
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   │   ├── Login.js
│   │   │   │   └── Register.js
│   │   │   └── Chat/
│   │   │       ├── ChatLayout.js
│   │   │       ├── ChatWindow.js
│   │   │       ├── MessageBubble.js
│   │   │       └── Sidebar.js
│   │   ├── context/
│   │   │   ├── AuthContext.js
│   │   │   └── SocketContext.js
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.js
│   │   ├── App.css
│   │   └── index.js
│   └── package.json
├── server/ (Node.js backend)
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   └── schema.sql
│   ├── routes/
│   │   ├── auth.js
│   │   ├── messages.js
│   │   └── users.js
│   ├── .env
│   ├── package.json
│   └── server.js
└── README.md
```

## 🚦 Getting Started

### Prerequisites

Make sure you have the following installed:
- **Node.js** (v16 or higher)
- **PostgreSQL** (v12 or higher)
- **npm** or **yarn**

### 1. Clone the Repository

```bash
git clone <repository-url>
cd whatsupclone
```

### 2. Database Setup

1. **Install PostgreSQL** if not already installed
2. **Create a database**:
   ```sql
   CREATE DATABASE whatsapp_clone;
   ```
3. **Run the schema**:
   ```bash
   psql -U postgres -d whatsapp_clone -f server/models/schema.sql
   ```

### 3. Backend Setup

1. **Navigate to server directory**:
   ```bash
   cd server
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   Edit `server/.env` file with your database credentials:
   ```env
   PORT=5001
   JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=whatsapp_clone
   DB_USER=postgres
   DB_PASSWORD=your_password
   NODE_ENV=development
   ```

4. **Start the server**:
   ```bash
   npm run dev
   # or
   npm start
   ```

   The server will run on `http://localhost:5000`

### 4. Frontend Setup

1. **Navigate to client directory** (open new terminal):
   ```bash
   cd whatsupclone
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the React app**:
   ```bash
   npm start
   ```

   The app will run on `http://localhost:3000`

## 🧪 Sample Data

The application comes with 3 sample users:

| Username | Email | Password |
|----------|-------|----------|
| john_doe | john@example.com | password |
| jane_smith | jane@example.com | password |
| bob_wilson | bob@example.com | password |

You can login with any of these accounts or create new ones.

## 🎯 Usage

1. **Registration/Login**: Create a new account or login with existing credentials
2. **User Selection**: Click on any user in the sidebar to start a conversation
3. **Messaging**: Type messages in the input field and press Enter or click send
4. **Real-time Features**: See typing indicators, online status, and receive messages instantly
5. **Responsive**: Use on mobile, tablet, or desktop - the layout adapts automatically

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID

### Messages
- `GET /api/messages/:userId` - Get messages with specific user
- `POST /api/messages` - Send new message
- `GET /api/messages` - Get conversations

## 🔌 Socket.IO Events

### Client to Server
- `send_message` - Send a new message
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

## 🎨 Customization

### Styling
- Modify `src/App.css` for custom styles
- Colors can be changed in CSS variables
- Bootstrap classes can be overridden

### Features
- Add file/image sharing
- Implement group chats
- Add voice messages
- Implement message reactions

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Error**:
   - Check PostgreSQL is running
   - Verify database credentials in `.env`
   - Ensure database exists

2. **Socket Connection Failed**:
   - Check if backend server is running
   - Verify CORS settings
   - Check firewall settings

3. **Authentication Issues**:
   - Clear browser localStorage
   - Check JWT secret in `.env`
   - Verify token expiration

### Development Tips

- Use browser dev tools for debugging
- Check server logs for backend issues
- Monitor network tab for API calls
- Use React Developer Tools

## 📱 Mobile Support

The application is fully responsive and works on:
- **Mobile phones** (iOS/Android)
- **Tablets** (iPad/Android tablets)
- **Desktop browsers** (Chrome, Firefox, Safari, Edge)

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- CORS protection
- SQL injection prevention
- XSS protection

## 🚀 Deployment

### Backend Deployment
1. Set environment variables for production
2. Use PM2 for process management
3. Configure reverse proxy (Nginx)
4. Set up SSL certificate

### Frontend Deployment
1. Build the React app: `npm run build`
2. Deploy to static hosting (Netlify, Vercel)
3. Update API URLs for production

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support or questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review the API documentation

---

**Happy Chatting! 💬**