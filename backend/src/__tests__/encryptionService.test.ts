import { encrypt, decrypt, generateHash, generateTimestampedHash, generateDashboardToken, generateSocketRoomId } from '../services/encryptionService';

describe('Encryption Service', () => {
  const userId = 'user-test-12345';
  const sampleData = Buffer.from('Emergency Audio Stream Content Payload');

  test('encrypt and decrypt should produce original plaintext', () => {
    const encrypted = encrypt(sampleData, userId);
    expect(encrypted).not.toEqual(sampleData);

    const decrypted = decrypt(encrypted, userId);
    expect(decrypted.toString()).toBe(sampleData.toString());
  });

  test('decryption with wrong userId should fail', () => {
    const encrypted = encrypt(sampleData, userId);
    expect(() => decrypt(encrypted, 'wrong-user-id')).toThrow();
  });

  test('generateHash should produce consistent SHA-256 hex string', () => {
    const hash1 = generateHash(sampleData);
    const hash2 = generateHash(sampleData);
    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64);
  });

  test('generateTimestampedHash should produce hash, timestamp, and combined integrity signature', () => {
    const result = generateTimestampedHash(sampleData);
    expect(result.hash).toHaveLength(64);
    expect(result.timestamp).toBeDefined();
    expect(result.combined).toHaveLength(64);
  });

  test('generateDashboardToken should return a random base64url string', () => {
    const token1 = generateDashboardToken();
    const token2 = generateDashboardToken();
    expect(token1).not.toBe(token2);
    expect(token1.length).toBeGreaterThan(30);
  });

  test('generateSocketRoomId should return prefixed room ID', () => {
    const roomId = generateSocketRoomId();
    expect(roomId).toMatch(/^emergency:[a-f0-9]{32}$/);
  });
});
