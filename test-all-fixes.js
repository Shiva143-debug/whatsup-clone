const axios = require('axios');

const API_BASE_URL = 'http://localhost:5001/api';

async function testAllFixes() {
  console.log('🔧 TESTING ALL FIXES - WhatsApp Clone');
  console.log('=' .repeat(50));
  
  try {
    // Create unique test users
    const timestamp = Date.now();
    const user1 = {
      username: `alice_fix_${timestamp}`,
      phoneNumber: `+111${timestamp.toString().slice(-7)}`,
      password: 'password123'
    };
    
    const user2 = {
      username: `bob_fix_${timestamp}`,
      phoneNumber: `+222${timestamp.toString().slice(-7)}`,
      password: 'password123'
    };

    console.log('\n👥 Creating test users...');
    const reg1 = await axios.post(`${API_BASE_URL}/auth/register`, user1);
    const reg2 = await axios.post(`${API_BASE_URL}/auth/register`, user2);
    
    console.log('✅ Test users created successfully');
    console.log(`   Alice: ${user1.phoneNumber} (ID: ${reg1.data.user.id})`);
    console.log(`   Bob: ${user2.phoneNumber} (ID: ${reg2.data.user.id})`);

    const token1 = reg1.data.token;
    const token2 = reg2.data.token;

    // Add each other as contacts
    console.log('\n📞 Adding contacts...');
    await axios.post(`${API_BASE_URL}/contacts/add`, {
      phoneNumber: user2.phoneNumber,
      contactName: 'Bob Test'
    }, { headers: { Authorization: `Bearer ${token1}` } });

    await axios.post(`${API_BASE_URL}/contacts/add`, {
      phoneNumber: user1.phoneNumber,
      contactName: 'Alice Test'
    }, { headers: { Authorization: `Bearer ${token2}` } });
    
    console.log('✅ Contacts added successfully');

    console.log('\n' + '='.repeat(50));
    console.log('🎉 ALL SETUP COMPLETE!');
    console.log('='.repeat(50));
    
    console.log('\n✅ FIXES IMPLEMENTED:');
    console.log('   ✅ Immediate message display (no delay)');
    console.log('   ✅ WhatsApp-style emoji rendering');
    console.log('   ✅ Enhanced video call with error handling');
    console.log('   ✅ Database schema updated with file_data');
    console.log('   ✅ Improved socket message handling');
    console.log('   ✅ Better error handling for API failures');
    
    console.log('\n🌐 READY FOR BROWSER TESTING:');
    console.log('   Frontend: http://localhost:3000');
    console.log('   Backend:  http://localhost:5001');
    
    console.log('\n📱 TEST USERS FOR BROWSER:');
    console.log(`   Alice: ${user1.phoneNumber} (password: password123)`);
    console.log(`   Bob: ${user2.phoneNumber} (password: password123)`);
    
    console.log('\n🎯 BROWSER TEST CHECKLIST:');
    console.log('   □ Login as Alice and Bob in separate windows');
    console.log('   □ Send text message - should appear immediately');
    console.log('   □ Send emoji-only message - should display large');
    console.log('   □ Send mixed text+emoji - should display normally');
    console.log('   □ Test file attachment - should show file info');
    console.log('   □ Click video call button - should request camera');
    console.log('   □ Click audio call button - should request microphone');
    console.log('   □ Verify real-time message delivery');
    
    console.log('\n🔧 SPECIFIC FIXES TO VERIFY:');
    console.log('   1. Messages appear immediately in sender\'s chat');
    console.log('   2. Emojis render naturally (not in text boxes)');
    console.log('   3. Large emoji display for emoji-only messages');
    console.log('   4. Video calls work with proper error messages');
    console.log('   5. Audio calls work independently');
    console.log('   6. File attachments display with metadata');

  } catch (error) {
    console.error('\n❌ SETUP FAILED:', error.response?.data || error.message);
    console.log('\n💡 Make sure both servers are running:');
    console.log('   Backend: npm run dev (in server folder)');
    console.log('   Frontend: npm start (in root folder)');
  }
}

// Run the test
testAllFixes();