const crypto = require('crypto-js');

// Generate a consistent encryption key for a conversation between two users
function generateConversationKey(userId1, userId2) {
  // Sort the IDs to ensure consistent key generation regardless of order
  const sortedIds = [userId1, userId2].sort((a, b) => a - b);
  const keyString = `${sortedIds[0]}-${sortedIds[1]}-secret-key`;

  // Use SHA-256 to generate a 256-bit key
  return crypto.SHA256(keyString).toString();
}

// Encrypt a message
function encryptMessage(message, userId1, userId2) {
  if (!message || typeof message !== 'string') {
    return message;
  }

  const key = generateConversationKey(userId1, userId2);
  const encrypted = crypto.AES.encrypt(message, key).toString();
  return encrypted;
}

// Decrypt a message
function decryptMessage(encryptedMessage, userId1, userId2) {
  if (!encryptedMessage || typeof encryptedMessage !== 'string') {
    return encryptedMessage;
  }

  try {
    const key = generateConversationKey(userId1, userId2);
    const decrypted = crypto.AES.decrypt(encryptedMessage, key);
    const decryptedText = decrypted.toString(crypto.enc.Utf8);

    // If decryption fails, return the original (might be already decrypted)
    return decryptedText || encryptedMessage;
  } catch (error) {
    console.warn('Decryption failed:', error.message);
    return encryptedMessage;
  }
}

module.exports = {
  encryptMessage,
  decryptMessage,
  generateConversationKey
};