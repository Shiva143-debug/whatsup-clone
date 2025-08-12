const axios = require('axios');

const API_BASE_URL = 'http://localhost:5001/api';

async function testSimpleMessage() {
  console.log('🔄 Testing simple message sending...');
  
  try {
    // Create two users
    const user1 = {
      username: 'sender_test',
      phoneNumber: '+1111111111',
      password: 'password123'
    };
    
    const user2 = {
      username: 'receiver_test',
      phoneNumber: '+2222222222',
      password: 'password123'
    };

    console.log('Creating users...');
    const reg1 = await axios.post(`${API_BASE_URL}/auth/register`, user1);
    const reg2 = await axios.post(`${API_BASE_URL}/auth/register`, user2);
    
    console.log('Users created successfully');
    console.log(`User 1 ID: ${reg1.data.user.id}`);
    console.log(`User 2 ID: ${reg2.data.user.id}`);

    // Try to send message
    console.log('Attempting to send message...');
    const messageData = {
      receiverId: reg2.data.user.id,
      messageText: 'Hello test message'
    };
    
    console.log('Message data:', messageData);
    console.log('Token:', reg1.data.token.substring(0, 20) + '...');

    const messageResponse = await axios.post(`${API_BASE_URL}/messages`, messageData, {
      headers: { Authorization: `Bearer ${reg1.data.token}` }
    });
    
    console.log('✅ Message sent successfully!');
    console.log('Message:', messageResponse.data.message);

  } catch (error) {
    console.error('❌ Error details:');
    console.error('Status:', error.response?.status);
    console.error('Data:', error.response?.data);
    console.error('Full error:', error.message);
  }
}

testSimpleMessage();