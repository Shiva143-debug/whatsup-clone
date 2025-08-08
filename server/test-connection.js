const axios = require('axios');
require('dotenv').config();

const BASE_URL = 'http://localhost:5001';

const testConnection = async () => {
  console.log('🔄 Testing WhatsApp Clone Backend Connection...\n');

  try {
    // Test 1: Health check
    console.log('1. Testing health endpoint...');
    const healthResponse = await axios.get(`${BASE_URL}/api/health`);
    console.log('✅ Health check passed:', healthResponse.data.message);

    // Test 2: Register a test user
    console.log('\n2. Testing user registration...');
    const testUser = {
      username: 'testuser_' + Date.now(),
      email: `test_${Date.now()}@example.com`,
      password: 'testpassword123'
    };

    try {
      const registerResponse = await axios.post(`${BASE_URL}/api/auth/register`, testUser);
      console.log('✅ Registration successful');
      
      const token = registerResponse.data.token;
      const userId = registerResponse.data.user.id;

      // Test 3: Login with the same user
      console.log('\n3. Testing user login...');
      const loginResponse = await axios.post(`${BASE_URL}/api/auth/login`, {
        email: testUser.email,
        password: testUser.password
      });
      console.log('✅ Login successful');

      // Test 4: Get current user info
      console.log('\n4. Testing authenticated endpoint...');
      const meResponse = await axios.get(`${BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✅ Authenticated request successful:', meResponse.data.user.username);

      // Test 5: Get users list
      console.log('\n5. Testing users list...');
      const usersResponse = await axios.get(`${BASE_URL}/api/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✅ Users list retrieved:', usersResponse.data.users.length, 'users found');

      console.log('\n🎉 All backend tests passed! The server is working correctly.');

    } catch (authError) {
      if (authError.response?.status === 400 && authError.response?.data?.error === 'User already exists') {
        console.log('ℹ️  User already exists, testing login instead...');
        
        // Try login with existing user
        const loginResponse = await axios.post(`${BASE_URL}/api/auth/login`, {
          email: 'john@example.com',
          password: 'password'
        });
        console.log('✅ Login with sample user successful');
        
        const token = loginResponse.data.token;
        
        // Test authenticated endpoint
        const meResponse = await axios.get(`${BASE_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Authenticated request successful:', meResponse.data.user.username);
        
        console.log('\n🎉 Backend tests passed with existing user!');
      } else {
        throw authError;
      }
    }

  } catch (error) {
    console.error('\n❌ Backend test failed:');
    
    if (error.code === 'ECONNREFUSED') {
      console.error('   Server is not running. Please start the backend server first:');
      console.error('   cd server && npm run dev');
    } else if (error.response) {
      console.error('   HTTP Error:', error.response.status);
      console.error('   Message:', error.response.data?.error || error.response.data?.message || 'Unknown error');
    } else {
      console.error('   Error:', error.message);
    }
    
    console.error('\n💡 Troubleshooting tips:');
    console.error('   1. Make sure PostgreSQL is running');
    console.error('   2. Check your .env file configuration');
    console.error('   3. Run: npm run setup (to initialize database)');
    console.error('   4. Run: npm run dev (to start the server)');
    
    process.exit(1);
  }
};

// Run test if this file is executed directly
if (require.main === module) {
  testConnection();
}

module.exports = testConnection;