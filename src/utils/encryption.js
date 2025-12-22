import CryptoJS from 'crypto-js';

// Generate a consistent encryption key for a conversation between two users
export function generateConversationKey(userId1, userId2) {
  // Sort the IDs to ensure consistent key generation regardless of order
  const sortedIds = [userId1, userId2].sort((a, b) => a - b);
  const keyString = `${sortedIds[0]}-${sortedIds[1]}-secret-key`;

  // Use SHA-256 to generate a 256-bit key
  return CryptoJS.SHA256(keyString).toString();
}

// Encrypt a message
export function encryptMessage(message, userId1, userId2) {
  if (!message || typeof message !== 'string') {
    return message;
  }

  const key = generateConversationKey(userId1, userId2);
  const encrypted = CryptoJS.AES.encrypt(message, key).toString();
  return encrypted;
}

// Decrypt a message
export function decryptMessage(encryptedMessage, userId1, userId2) {
  if (!encryptedMessage || typeof encryptedMessage !== 'string') {
    return encryptedMessage;
  }

  try {
    const key = generateConversationKey(userId1, userId2);
    const decrypted = CryptoJS.AES.decrypt(encryptedMessage, key);
    const decryptedText = decrypted.toString(CryptoJS.enc.Utf8);

    // If decryption fails, return the original (might be already decrypted)
    return decryptedText || encryptedMessage;
  } catch (error) {
    console.warn('Decryption failed:', error.message);
    return encryptedMessage;
  }
}