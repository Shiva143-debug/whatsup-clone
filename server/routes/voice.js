const express = require('express');
const twilio = require('twilio');
const router = express.Router();

// Twilio configuration
const accountSid = process.env.TWILIO_ACCOUNT_SID || 'your_account_sid';
const authToken = process.env.TWILIO_AUTH_TOKEN || 'your_auth_token';
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER || '+1234567890';

const client = twilio(accountSid, authToken);

// Generate access token for Twilio Voice SDK
router.post('/token', (req, res) => {
  try {
    const { AccessToken } = twilio.jwt;
    const { VoiceGrant } = AccessToken;

    // Create access token
    const accessToken = new AccessToken(
      accountSid,
      process.env.TWILIO_API_KEY || 'your_api_key',
      process.env.TWILIO_API_SECRET || 'your_api_secret',
      { identity: req.user?.id || 'anonymous' }
    );

    // Create voice grant
    const voiceGrant = new VoiceGrant({
      outgoingApplicationSid: process.env.TWILIO_APP_SID || 'your_app_sid',
      incomingAllow: true,
    });

    accessToken.addGrant(voiceGrant);

    res.json({
      token: accessToken.toJwt(),
      identity: req.user?.id || 'anonymous'
    });
  } catch (error) {
    console.error('Token generation error:', error);
    res.status(500).json({ error: 'Failed to generate token' });
  }
});

// Make outbound call to real phone number
router.post('/call', async (req, res) => {
  try {
    const { toPhoneNumber, fromUserId } = req.body;
    
    console.log(`Making call from user ${fromUserId} to ${toPhoneNumber}`);
    
    // Create TwiML for the call directly
    const twiml = new twilio.twiml.VoiceResponse();
    twiml.say({
      voice: 'alice',
      language: 'en-US'
    }, `Hello! You have received a call from your WhatsApp clone application. User ${fromUserId} is trying to reach you. This call will end in 10 seconds. Thank you!`);
    
    // Add a pause and then hangup
    twiml.pause({ length: 10 });
    twiml.hangup();
    
    // Make the call with inline TwiML
    const call = await client.calls.create({
      to: toPhoneNumber,           // Real phone number (+1234567890)
      from: twilioPhoneNumber,     // Your Twilio number
      twiml: twiml.toString()      // Use inline TwiML instead of URL
    });
    
    res.json({ 
      success: true, 
      callSid: call.sid,
      status: call.status,
      message: `Calling ${toPhoneNumber}... Call initiated successfully!`
    });
  } catch (error) {
    console.error('Call error:', error);
    res.status(500).json({ 
      error: 'Failed to make call',
      details: error.message 
    });
  }
});

// TwiML response for call handling
router.post('/twiml', (req, res) => {
  const twiml = new twilio.twiml.VoiceResponse();
  
  // Simple voice message
  twiml.say({
    voice: 'alice',
    language: 'en-US'
  }, 'Hello! This is a call from your WhatsApp clone application. Please hold while we connect you.');
  
  // You can add more complex logic here
  // For example, connect to a specific user or play music
  
  res.type('text/xml');
  res.send(twiml.toString());
});

// Call status webhook
router.post('/status', (req, res) => {
  const { CallSid, CallStatus, From, To } = req.body;
  
  console.log(`Call ${CallSid} status: ${CallStatus}`);
  console.log(`From: ${From}, To: ${To}`);
  
  // You can update your database here with call status
  // For example, log call history, update UI, etc.
  
  res.sendStatus(200);
});

module.exports = router;