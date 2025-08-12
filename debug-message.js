const axios = require('axios');

const API_BASE_URL = 'http://localhost:5001/api';

async function debugMessage() {
  try {
    // Create a simple user
    const user = {
      username: `testuser_${Date.now()}`,
      phoneNumber: `+555${Date.now().toString().slice(-7)}`,
      password: 'password123'
    };

    console.log('Creating user:', user);
    const regResponse = await axios.post(`${API_BASE_URL}/auth/register`, user);
    console.log('User created:', regResponse.data.user);

    const token = regResponse.data.token;
    const userId = regResponse.data.user.id;

    // Try to send a message to self (should work for testing)
    console.log('Attempting to send message...');
    const messageData = {
      receiverId: userId,
      messageText: 'Test message'
    };

    console.log('Message data:', messageData);
    console.log('Using token:', token.substring(0, 20) + '...');

    const response = await axios.post(`${API_BASE_URL}/messages`, messageData, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Message sent successfully!');
    console.log('Response:', response.data);

  } catch (error) {
    console.error('❌ Error occurred:');
    console.error('Status:', error.response?.status);
    console.error('Status Text:', error.response?.statusText);
    console.error('Data:', error.response?.data);
    console.error('Headers:', error.response?.headers);
    
    if (error.response?.data?.errors) {
      console.error('Validation Errors:', error.response.data.errors);
    }
  }
}

debugMessage();