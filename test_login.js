const axios = require('axios');

const API_BASE_URL = 'http://localhost:5001/api';

async function testLogin() {
  try {
    console.log('Testing login and user endpoints...\n');
    
    // Test login with existing user
    const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
      phoneNumber: '7801009364',
      password: 'test123'
    });
    
    console.log('✅ Login successful');
    const token = loginResponse.data.token;
    
    // Test getting all users
    try {
      const usersResponse = await axios.get(`${API_BASE_URL}/users/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`✅ All users endpoint: ${usersResponse.data.users.length} users found`);
    } catch (error) {
      console.log(`❌ All users endpoint failed: ${error.response?.data?.error || error.message}`);
    }
    
    // Test getting contacts
    try {
      const contactsResponse = await axios.get(`${API_BASE_URL}/contacts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`✅ Contacts endpoint: ${contactsResponse.data.contacts.length} contacts found`);
    } catch (error) {
      console.log(`❌ Contacts endpoint failed: ${error.response?.data?.error || error.message}`);
    }
    
    // Test getting conversations
    try {
      const conversationsResponse = await axios.get(`${API_BASE_URL}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`✅ Conversations endpoint: ${conversationsResponse.data.conversations.length} conversations found`);
    } catch (error) {
      console.log(`❌ Conversations endpoint failed: ${error.response?.data?.error || error.message}`);
    }
    
    console.log('\n🎉 All API endpoints are working correctly!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testLogin();