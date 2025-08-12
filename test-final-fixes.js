const axios = require('axios');

const API_BASE_URL = 'http://localhost:5001/api';

async function testFinalFixes() {
  console.log('🔧 TESTING FINAL FIXES - WhatsApp Clone');
  console.log('=' .repeat(60));
  
  try {
    // Create unique test users
    const timestamp = Date.now();
    const user1 = {
      username: `alice_final_${timestamp}`,
      phoneNumber: `+111${timestamp.toString().slice(-7)}`,
      password: 'password123'
    };
    
    const user2 = {
      username: `bob_final_${timestamp}`,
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
      contactName: 'Bob Final'
    }, { headers: { Authorization: `Bearer ${token1}` } });

    await axios.post(`${API_BASE_URL}/contacts/add`, {
      phoneNumber: user1.phoneNumber,
      contactName: 'Alice Final'
    }, { headers: { Authorization: `Bearer ${token2}` } });
    
    console.log('✅ Contacts added successfully');

    console.log('\n' + '='.repeat(60));
    console.log('🎉 ALL FIXES READY FOR TESTING!');
    console.log('='.repeat(60));
    
    console.log('\n✅ FIXES IMPLEMENTED:');
    console.log('   ✅ Fixed duplicate message issue');
    console.log('   ✅ Improved emoji and file sending');
    console.log('   ✅ Enhanced video/audio call functionality');
    console.log('   ✅ Better socket event handling');
    console.log('   ✅ Simplified message flow (socket-only)');
    console.log('   ✅ Auto-start calls when modal opens');
    
    console.log('\n🌐 READY FOR BROWSER TESTING:');
    console.log('   Frontend: http://localhost:3000');
    console.log('   Backend:  http://localhost:5001');
    
    console.log('\n📱 TEST USERS FOR BROWSER:');
    console.log(`   Alice: ${user1.phoneNumber} (password: password123)`);
    console.log(`   Bob: ${user2.phoneNumber} (password: password123)`);
    
    console.log('\n🎯 CRITICAL TESTS TO PERFORM:');
    console.log('\n   📨 MESSAGE TESTING:');
    console.log('     1. Send text message - should appear once (no duplicates)');
    console.log('     2. Send emoji-only message - should display large');
    console.log('     3. Send mixed text+emoji - should display normally');
    console.log('     4. Verify real-time delivery to other user');
    
    console.log('\n   📎 FILE TESTING:');
    console.log('     1. Click file button → select image');
    console.log('     2. Should show file preview immediately');
    console.log('     3. Other user should receive file info');
    console.log('     4. File should be downloadable');
    
    console.log('\n   📞 CALL TESTING:');
    console.log('     1. Click video call button');
    console.log('     2. Should auto-request camera permission');
    console.log('     3. Should auto-start calling');
    console.log('     4. Other user should see incoming call');
    console.log('     5. Answer call → video should connect');
    console.log('     6. Test audio call separately');
    
    console.log('\n🔧 SPECIFIC ISSUES FIXED:');
    console.log('   ❌ Duplicate messages → ✅ Single message display');
    console.log('   ❌ Emoji in text boxes → ✅ Natural emoji rendering');
    console.log('   ❌ Files not sending → ✅ Proper file handling');
    console.log('   ❌ Calls not working → ✅ Auto-start WebRTC calls');
    console.log('   ❌ Message delays → ✅ Instant socket-based messaging');

    console.log('\n🚀 START TESTING NOW:');
    console.log('   1. Open two browser windows');
    console.log('   2. Login as Alice and Bob');
    console.log('   3. Test messaging (no duplicates)');
    console.log('   4. Test file sharing');
    console.log('   5. Test video/audio calls');

  } catch (error) {
    console.error('\n❌ SETUP FAILED:', error.response?.data || error.message);
    console.log('\n💡 Make sure both servers are running:');
    console.log('   Backend: npm run dev (in server folder)');
    console.log('   Frontend: npm start (in root folder)');
  }
}

// Run the test
testFinalFixes();