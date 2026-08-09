/**
 * Voice Detection Engine (Stage 1 - On-Device Recognition)
 * 
 * Uses expo-speech-recognition for continuous, privacy-first audio transcription.
 * Performs real-time fuzzy string matching against user's custom trigger phrases.
 */

import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

// Simple Levenshtein distance for fuzzy matching
export function getLevenshteinDistance(a: string, b: string): number {
  const tmp: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    tmp[i] = [i];
  }
  for (let j = 0; j <= b.length; j++) {
    tmp[0]![j] = j;
  }
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      tmp[i]![j] = Math.min(
        tmp[i - 1]![j]! + 1,
        tmp[i]![j - 1]! + 1,
        tmp[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return tmp[a.length]![b.length]!;
}

// Compute percentage similarity
export function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  if (s1 === s2) return 1.0;
  
  const maxLength = Math.max(s1.length, s2.length);
  if (maxLength === 0) return 1.0;
  
  const distance = getLevenshteinDistance(s1, s2);
  return 1.0 - distance / maxLength;
}

class VoiceDetectionEngine {
  private isListening: boolean = false;
  private triggerPhrases: string[] = ['help help', 'emergency', 'omniguard help'];
  private sensitivity: 'low' | 'medium' | 'high' = 'medium';
  private locale: string = 'en-US';
  private onTriggerCallback: ((phrase: string) => void) | null = null;
  private shouldRestart: boolean = false;

  /**
   * Request permissions for Speech Recognition
   */
  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting speech recognition permissions:', error);
      return false;
    }
  }

  async requestPermission(): Promise<boolean> {
    return this.requestPermissions();
  }

  /**
   * Set configuration options
   */
  configure(options: {
    triggerPhrases?: string[];
    sensitivity?: 'low' | 'medium' | 'high';
    locale?: string;
  }) {
    if (options.triggerPhrases) this.triggerPhrases = options.triggerPhrases;
    if (options.sensitivity) this.sensitivity = options.sensitivity;
    if (options.locale) this.locale = options.locale;
  }

  /**
   * Start listening for trigger phrases
   */
  async startListening(onTrigger: (phrase: string) => void): Promise<boolean> {
    this.onTriggerCallback = onTrigger;
    this.shouldRestart = true;

    if (this.isListening) {
      console.warn('Voice listening is already running');
      return true;
    }

    const permissionGranted = await this.requestPermissions();
    if (!permissionGranted) {
      console.error('Speech recognition permission denied');
      return false;
    }

    try {
      console.log('🎙️ Starting voice detection engine...');
      (ExpoSpeechRecognitionModule as any).start({
        lang: this.locale,
        continuous: true,
        interimResults: true,
        onStart: () => {
          this.isListening = true;
          console.log('🎙️ Speech recognition service started');
        },
        onEnd: () => {
          this.isListening = false;
          console.log('🎙️ Speech recognition service ended');
          
          // Auto-restart if we should still be listening
          if (this.shouldRestart) {
            console.log('🎙️ Re-starting Speech recognition...');
            this.startListening(this.onTriggerCallback!);
          }
        },
        onError: (event: any) => {
          console.error('🎙️ Speech recognition error:', event?.error, event?.message);
          // Don't crash, let onEnd handle the restart
        },
        onResult: (event: any) => {
          const resultIndex = event.resultIndex || 0;
          if (event.results && event.results[resultIndex]) {
            const transcript = event.results[resultIndex][0]?.transcript || '';
            const isFinal = event.results[resultIndex].isFinal;
            
            console.log(`🎙️ Transcript: "${transcript}" (Final: ${isFinal})`);
            this.evaluateTranscript(transcript);
          }
        },
      });

      return true;
    } catch (error) {
      console.error('🎙️ Failed to start SpeechRecognition:', error);
      this.isListening = false;
      return false;
    }
  }

  /**
   * Stop listening
   */
  stopListening(): void {
    this.shouldRestart = false;
    if (this.isListening) {
      ExpoSpeechRecognitionModule.stop();
      this.isListening = false;
      console.log('🎙️ Voice detection engine stopped.');
    }
  }

  /**
   * Evaluate recognized text against configured emergency phrases
   */
  private evaluateTranscript(text: string): void {
    if (!text) return;

    const words = text.toLowerCase().trim();
    
    // Check match for each phrase
    for (const phrase of this.triggerPhrases) {
      const target = phrase.toLowerCase().trim();
      
      // Calculate matching threshold based on sensitivity
      let threshold = 0.8; // Medium sensitivity: 80% similarity
      if (this.sensitivity === 'low') threshold = 0.95; // Low sensitivity: exact or near-exact match
      if (this.sensitivity === 'high') threshold = 0.65; // High sensitivity: lower similarity threshold

      // Check direct similarity of entire transcript chunk
      const similarity = calculateSimilarity(words, target);
      
      // Also check if transcript contains the phrase (for long continuous transcripts)
      const containsPhrase = words.includes(target);

      if (similarity >= threshold || containsPhrase) {
        console.log(`🚨 Emergency Voice Trigger MATCHED! Trigger: "${phrase}" -> Recognized: "${text}"`);
        this.triggerEmergency(phrase);
        break;
      }
    }
  }

  private triggerEmergency(phrase: string): void {
    // Prevent double triggering
    this.stopListening();
    if (this.onTriggerCallback) {
      this.onTriggerCallback(phrase);
    }
  }

  getListeningStatus(): boolean {
    return this.isListening;
  }
}

export const voiceDetectionEngine = new VoiceDetectionEngine();
