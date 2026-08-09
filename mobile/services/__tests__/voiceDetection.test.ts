jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    start: jest.fn(),
    stop: jest.fn(),
  },
}));

import { getLevenshteinDistance, calculateSimilarity, voiceDetectionEngine } from '../voiceDetection';

describe('Voice Detection Engine & Fuzzy Matcher', () => {
  describe('Levenshtein Distance', () => {
    test('exact match has distance 0', () => {
      expect(getLevenshteinDistance('emergency', 'emergency')).toBe(0);
    });

    test('single character insertion/deletion distance is 1', () => {
      expect(getLevenshteinDistance('help', 'helps')).toBe(1);
      expect(getLevenshteinDistance('help', 'hel')).toBe(1);
    });

    test('single substitution distance is 1', () => {
      expect(getLevenshteinDistance('cat', 'bat')).toBe(1);
    });
  });

  describe('Similarity Calculation', () => {
    test('identical strings have 1.0 (100%) similarity', () => {
      expect(calculateSimilarity('OmniGuard SOS', 'omniguard sos')).toBe(1.0);
    });

    test('minor typo has high similarity (> 0.8)', () => {
      const sim = calculateSimilarity('help me now', 'halp me now');
      expect(sim).toBeGreaterThan(0.8);
    });

    test('completely different string has low similarity (< 0.4)', () => {
      const sim = calculateSimilarity('hello world', 'emergency sos');
      expect(sim).toBeLessThan(0.4);
    });
  });

  describe('Engine Configuration', () => {
    test('engine instance configures without throwing', () => {
      expect(() => {
        voiceDetectionEngine.configure({
          triggerPhrases: ['code red', 'save me'],
          sensitivity: 'high',
          locale: 'en-US'
        });
      }).not.toThrow();
    });
  });
});
