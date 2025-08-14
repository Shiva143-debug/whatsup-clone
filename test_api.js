// Simple test to check if the API endpoints are working
const axios = require('axios');

const API_BASE_URL = 'http://localhost:5001/api';

// Test function
async function testAPI() {
  try {
    console.log('Testing API endpoints...');
    
    // Test health endpoint
    const healthResponse = await axios.get(`${API_BASE_URL}/health`);
    console.log('✅ Health check:', healthResponse.data);
    
    // Test login (you'll need to use actual credentials)
    console.log('\n📝 To test user endpoints, you need to login first');
    console.log('Try logging in through the frontend and check the browser console for any errors');
    
  } catch (error) {
    console.error('❌ API Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testAPI();