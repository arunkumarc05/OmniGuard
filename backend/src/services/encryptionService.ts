/**
 * AES-256 Encryption Service
 * 
 * Provides encryption/decryption for evidence files (audio/video)
 * and SHA-256 hash generation for tamper-evident timestamps.
 * 
 * - Uses AES-256-GCM for authenticated encryption
 * - Key derivation from user UID + server secret via PBKDF2
 * - SHA-256 hashing for evidence integrity verification
 */

import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const SALT_LENGTH = 32;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32; // 256 bits
const PBKDF2_ITERATIONS = 100000;

/**
 * Derive an encryption key from user UID and server secret using PBKDF2.
 * This ensures each user's evidence is encrypted with a unique key.
 */
function deriveKey(userId: string, salt: Buffer): Buffer {
  const secret = process.env.ENCRYPTION_SECRET || 'default-dev-secret-change-in-production';
  const combined = `${userId}:${secret}`;

  return crypto.pbkdf2Sync(combined, salt, PBKDF2_ITERATIONS, KEY_LENGTH, 'sha512');
}

/**
 * Encrypt data using AES-256-GCM.
 * Returns a Buffer containing: salt (32) + iv (16) + authTag (16) + ciphertext
 */
export function encrypt(data: Buffer, userId: string): Buffer {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const key = deriveKey(userId, salt);
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Pack: salt + iv + authTag + ciphertext
  return Buffer.concat([salt, iv, authTag, encrypted]);
}

/**
 * Decrypt data encrypted with the encrypt() function.
 * Expects the packed format: salt (32) + iv (16) + authTag (16) + ciphertext
 */
export function decrypt(encryptedData: Buffer, userId: string): Buffer {
  const salt = encryptedData.subarray(0, SALT_LENGTH);
  const iv = encryptedData.subarray(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
  const authTag = encryptedData.subarray(SALT_LENGTH + IV_LENGTH, SALT_LENGTH + IV_LENGTH + TAG_LENGTH);
  const ciphertext = encryptedData.subarray(SALT_LENGTH + IV_LENGTH + TAG_LENGTH);

  const key = deriveKey(userId, salt);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Generate SHA-256 hash of data for tamper-evidence.
 * Store this hash alongside evidence files to verify integrity later.
 */
export function generateHash(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Generate a tamper-evident timestamp hash.
 * Combines the data hash with a timestamp to create a verifiable record.
 */
export function generateTimestampedHash(data: Buffer | string): {
  hash: string;
  timestamp: string;
  combined: string;
} {
  const timestamp = new Date().toISOString();
  const dataHash = generateHash(data);
  const combined = generateHash(`${dataHash}:${timestamp}`);

  return { hash: dataHash, timestamp, combined };
}

/**
 * Generate a secure random token for dashboard access links.
 * These tokens authenticate contact access to the emergency dashboard.
 */
export function generateDashboardToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}

/**
 * Generate a unique Socket.io room ID for an emergency event.
 */
export function generateSocketRoomId(): string {
  return `emergency:${crypto.randomBytes(16).toString('hex')}`;
}
