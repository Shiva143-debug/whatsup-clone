# WhatsApp Clone - Troubleshooting Guide

## Quick Start

1. **Update Database Password**: Edit `server/.env` and set the correct `DB_PASSWORD`
2. **Run Setup**: `cd server && npm run setup`
3. **Start Backend**: `cd server && npm run dev`
4. **Start Frontend**: `npm start` (from root directory)

## Common Issues & Solutions

### 1. Database Connection Errors

**Error**: `Database connection error` or `ECONNREFUSED`

**Solutions**:
- Verify PostgreSQL is running
- Check database credentials in `server/.env`:
  ```env
  DB_HOST=148.72.246.179
  DB_USER=oss_admin
  DB_PASSWORD=your_actual_password
  DB_NAME=whatsapp_clone
  DB_PORT=5432
  ```
- Test connection: `cd server && npm run setup`

### 2. Frontend API Connection Issues

**Error**: `Network Error` or `CORS` errors

**Solutions**:
- Ensure backend is running on port 5001
- Check browser console for specific errors
- Verify API URLs in frontend code:
  - AuthContext: `http://localhost:5001/api/auth/*`
  - SocketContext: `http://localhost:5001`
  - API service: `http://localhost:5001/api`

### 3. Authentication Issues

**Error**: `Invalid credentials` or `Token expired`

**Solutions**:
- Clear browser localStorage: `localStorage.clear()`
- Check JWT_SECRET in `server/.env`
- Verify user exists: Check database or create new account

### 4. Socket.IO Connection Issues

**Error**: `Socket connection failed` or `Authentication error`

**Solutions**:
- Ensure user is logged in (valid JWT token)
- Check browser network tab for WebSocket connections
- Verify backend Socket.IO server is running
- Check for firewall blocking WebSocket connections

### 5. Registration/Login Not Working

**Error**: `User already exists` or `Registration failed`

**Solutions**:
- Use unique email addresses for registration
- Check password requirements (minimum 6 characters)
- Verify database tables exist: `npm run setup`
- Check server logs for detailed error messages

## Step-by-Step Debugging

### Backend Issues

1. **Test Database Connection**:
   ```bash
   cd server
   npm run setup
   ```

2. **Test API Endpoints**:
   ```bash
   cd server
   npm test
   ```

3. **Check Server Logs**:
   ```bash
   cd server
   npm run dev
   # Watch console output for errors
   ```

### Frontend Issues

1. **Check Browser Console**:
   - Open Developer Tools (F12)
   - Look for JavaScript errors
   - Check Network tab for failed requests

2. **Verify API Calls**:
   - Network tab should show requests to `localhost:5001`
   - Check response status codes and error messages

3. **Clear Browser Data**:
   ```javascript
   // In browser console
   localStorage.clear();
   sessionStorage.clear();
   // Then refresh page
   ```

## Manual Testing

### Test Registration
```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'
```

### Test Login
```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Test Health Check
```bash
curl http://localhost:5001/api/health
```

## Environment Verification

### Required Ports
- Backend: 5001 (configurable in `server/.env`)
- Frontend: 3000 (React default)
- Database: 5432 (PostgreSQL default)

### Required Services
- PostgreSQL database server
- Node.js (v14+)
- npm or yarn

## Database Issues

### Reset Database
```bash
cd server
# Drop and recreate database (if needed)
npm run setup
```

### Check Database Content
```sql
-- Connect to PostgreSQL and run:
\c whatsapp_clone
SELECT * FROM users;
SELECT * FROM messages;
SELECT * FROM conversations;
```

## Performance Issues

### Slow Loading
- Check database query performance
- Verify network connection
- Monitor browser memory usage

### Memory Leaks
- Check for unclosed Socket.IO connections
- Monitor React component unmounting
- Clear browser cache

## Production Deployment Issues

### Environment Variables
- Set `NODE_ENV=production`
- Update CORS origins in `server.js`
- Use secure JWT secrets
- Configure proper database credentials

### HTTPS Issues
- Update Socket.IO configuration for HTTPS
- Ensure SSL certificates are valid
- Update frontend API URLs to HTTPS

## Getting Help

1. **Check Server Logs**: Look for detailed error messages
2. **Browser Console**: Check for JavaScript errors
3. **Network Tab**: Verify API requests and responses
4. **Database Logs**: Check PostgreSQL logs for connection issues

## Contact Information

If you continue to experience issues:
1. Check the error logs carefully
2. Verify all environment variables
3. Test each component individually
4. Use the provided test scripts

Remember to never commit sensitive information like database passwords to version control!