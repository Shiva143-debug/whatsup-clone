const axios = require('axios');

const API_BASE_URL = 'http://localhost:5001/api';

async function createTestUsers() {
  console.log('🔄 Creating test users with phone numbers...');
  
  const testUsers = [
    {
      username: 'alice_phone',
      phoneNumber: '+1234567001',
      email: 'alice@example.com',
      password: 'password123'
    },
    {
      username: 'bob_phone',
      phoneNumber: '+1234567002',
      email: 'bob@example.com',
      password: 'password123'
    },
    {
      username: 'charlie_phone',
      phoneNumber: '+1234567003',
      email: '', // Test optional email
      password: 'password123'
    },
    {
      username: 'diana_phone',
      phoneNumber: '+1234567004',
      email: 'diana@example.com',
      password: 'password123'
    }
  ];

  try {
    for (const user of testUsers) {
      try {
        const response = await axios.post(`${API_BASE_URL}/auth/register`, user);
        console.log(`✅ Created user: ${user.username} (${user.phoneNumber})`);
      } catch (error) {
        if (error.response?.data?.error?.includes('already exists')) {
          console.log(`⚠️  User ${user.username} already exists`);
        } else {
          console.error(`❌ Failed to create ${user.username}:`, error.response?.data?.error || error.message);
        }
      }
    }

    console.log('\n🎉 Test users setup complete!');
    console.log('\n📱 You can now login with these phone numbers:');
    testUsers.forEach(user => {
      console.log(`   📞 ${user.phoneNumber} (${user.username}) - password: password123`);
    });

    console.log('\n🌐 Demo Instructions:');
    console.log('1. Go to http://localhost:3000');
    console.log('2. Login with any phone number above');
    console.log('3. Add other users as contacts using their phone numbers');
    console.log('4. Start chatting with emojis and file attachments!');
    
    console.log('\n💡 Example workflow:');
    console.log('   • Login as Alice (+1234567001)');
    console.log('   • Add Bob as contact (+1234567002)');
    console.log('   • Add Charlie as contact (+1234567003)');
    console.log('   • Start chatting with emojis! 😊🎉');

  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    console.log('\n💡 Make sure the backend server is running on port 5001');
  }
}

// Run the setup
createTestUsers();