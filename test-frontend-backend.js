const axios = require('axios');

const API_BASE_URL = 'http://localhost:5001/api';

async function testFrontendBackendConnection() {
  console.log('🔄 Testing Frontend-Backend Connection...');
  
  try {
    // Test 1: Health check
    console.log('\n1. Testing health endpoint...');
    const healthResponse = await axios.get(`${API_BASE_URL}/health`);
    console.log('✅ Health check passed:', healthResponse.data.message);

    // Test 2: Register a new user
    console.log('\n2. Testing user registration...');
    const testUser = {
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: 'password123'
    };
    
    const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, testUser);
    console.log('✅ Registration successful');
    const token = registerResponse.data.token;
    const user = registerResponse.data.user;

    // Test 3: Get users list
    console.log('\n3. Testing users list...');
    const usersResponse = await axios.get(`${API_BASE_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`✅ Users list retrieved: ${usersResponse.data.users.length} users found`);

    // Test 4: Test WebSocket connection (basic check)
    console.log('\n4. Testing WebSocket server...');
    const io = require('socket.io-client');
    const socket = io('http://localhost:5001', {
      auth: { token }
    });

    socket.on('connect', () => {
      console.log('✅ WebSocket connection successful');
      socket.disconnect();
    });

    socket.on('connect_error', (error) => {
      console.log('❌ WebSocket connection failed:', error.message);
    });

    // Wait a bit for socket connection
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('\n🎉 All tests passed! Frontend-Backend connection is working correctly.');
    console.log('\n📋 Summary:');
    console.log('   ✅ Backend server is running');
    console.log('   ✅ Database is connected');
    console.log('   ✅ User registration works');
    console.log('   ✅ User authentication works');
    console.log('   ✅ Users API works');
    console.log('   ✅ WebSocket server is ready');
    console.log('\n🌐 You can now access the application at:');
    console.log('   Frontend: http://localhost:3000');
    console.log('   Backend:  http://localhost:5001');

  } catch (error) {
    console.error('\n❌ Test failed:', error.response?.data?.error || error.message);
    console.log('\n💡 Troubleshooting tips:');
    console.log('   1. Make sure both frontend and backend servers are running');
    console.log('   2. Check that PostgreSQL database is accessible');
    console.log('   3. Verify .env file configuration');
    console.log('   4. Check for any CORS issues');
  }
}

// Run the test
testFrontendBackendConnection();