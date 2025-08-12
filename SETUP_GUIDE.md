# 🚀 WhatsApp Clone Setup Guide

## 📋 **Prerequisites**
- Node.js (v14 or higher)
- PostgreSQL database
- Twilio account (for real phone calling)

## 🛠 **Installation Steps**

### **1. Clone Repository**
```bash
git clone <your-repo-url>
cd whatsupclone
```

### **2. Install Dependencies**

#### **Frontend:**
```bash
npm install
```

#### **Backend:**
```bash
cd server
npm install
```

### **3. Database Setup**
1. Create PostgreSQL database named `whatsapp_clone`
2. Run the database schema (create tables for users, messages, contacts)

### **4. Environment Configuration**

#### **Copy Environment Template:**
```bash
cd server
cp .env.example .env
```

#### **Edit `.env` file with your credentials:**
```env
# Server Configuration
PORT=5001
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
NODE_ENV=development

# Database Configuration
DB_NAME=whatsapp_clone
DB_HOST=your_database_host
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_PORT=5432

# Twilio Configuration (for real phone calling)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### **5. Twilio Setup (Optional - for real phone calling)**
1. Sign up at: https://www.twilio.com/
2. Get Account SID and Auth Token from dashboard
3. Buy a phone number ($1/month)
4. Add credentials to `.env` file

### **6. Start the Application**

#### **Start Backend Server:**
```bash
cd server
npm start
```

#### **Start Frontend (in new terminal):**
```bash
npm start
```

### **7. Access the Application**
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5001

## ✨ **Features**

### **✅ Implemented Features:**
- 🔐 **User Authentication** (Register/Login)
- 💬 **Real-time Messaging** (Socket.IO)
- 👥 **Contact Management** (Add/Remove contacts)
- 🎥 **Video/Audio Calls** (WebRTC)
- 📞 **Real Phone Calling** (Twilio integration)
- 🔍 **Message Search** (WhatsApp-like search)
- 📁 **File Sharing** (Images, documents)
- 😊 **Emoji Support**
- 📱 **Mobile Responsive**

### **🎯 Call Features:**
- **App-to-App Calls**: Video/audio calls between app users
- **Real Phone Calls**: Call actual mobile phone numbers worldwide
- **Professional UI**: WhatsApp-like calling interface

### **🔍 Search Features:**
- **Real-time Search**: Search messages as you type
- **Text Highlighting**: Yellow highlighting on matches
- **Navigation**: Up/down arrows to navigate results
- **Keyboard Shortcuts**: Ctrl+F to open, Escape to close

## 🔧 **Troubleshooting**

### **Common Issues:**

#### **Database Connection Failed:**
- Check PostgreSQL is running
- Verify database credentials in `.env`
- Ensure database `whatsapp_clone` exists

#### **Twilio Calls Not Working:**
- Verify Twilio credentials in `.env`
- Check account balance
- For trial accounts: verify phone numbers first

#### **WebRTC Calls Not Connecting:**
- Allow camera/microphone permissions
- Try same browser, different tabs first
- Check firewall settings

#### **Port Already in Use:**
- Kill existing processes: `pkill node`
- Or change ports in `.env` and `package.json`

## 🚀 **Deployment**

### **Environment Variables for Production:**
- Set `NODE_ENV=production`
- Use strong `JWT_SECRET`
- Configure production database
- Set up HTTPS for WebRTC

### **Security Notes:**
- Never commit `.env` files to git
- Use environment variables in production
- Enable HTTPS for production deployment
- Regularly rotate JWT secrets

## 📞 **Testing Phone Calls**

### **Twilio Trial Account:**
1. Can only call verified numbers
2. Verify numbers at: https://console.twilio.com/
3. Add friends' numbers for testing

### **WebRTC Calls:**
1. Open two browser tabs
2. Login as different users
3. Add each other as contacts
4. Try video/audio calls

## 🎉 **You're Ready!**

Your WhatsApp clone is now set up with:
- ✅ Real-time messaging
- ✅ Video/audio calling
- ✅ Real phone number calling
- ✅ Message search
- ✅ File sharing
- ✅ Professional UI

Enjoy your fully-featured WhatsApp clone! 🚀