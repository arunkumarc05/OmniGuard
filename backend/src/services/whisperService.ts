/**
 * OpenAI Whisper AI Service
 * 
 * Analyzes emergency audio recordings for signs of distress:
 * - Panic keywords detection
 * - Speech rate analysis (words per minute)
 * - Distress indicators (crying, screaming patterns)
 * 
 * Returns a risk assessment that can escalate emergency priority.
 * This runs asynchronously and NEVER blocks the main emergency trigger flow.
 */

import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import os from 'os';
import https from 'https';
import http from 'http';

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Panic/distress keywords across supported languages
const DISTRESS_KEYWORDS: Record<string, string[]> = {
  en: ['help', 'stop', 'please', 'no', 'hurt', 'scared', 'emergency', 'danger',
    'attack', 'follow', 'run', 'pain', 'die', 'kill', 'blood', 'weapon',
    'gun', 'knife', 'police', 'ambulance', 'fire', 'accident', 'kidnap',
    'assault', 'rape', 'robbery', 'threatening', 'afraid'],
  hi: ['बचाओ', 'मदद', 'रुको', 'नहीं', 'दर्द', 'डर', 'पुलिस', 'एम्बुलेंस',
    'खतरा', 'हमला', 'चोट', 'मार', 'आग'],
  ta: ['உதவி', 'நிறுத்து', 'இல்லை', 'வலி', 'பயம்', 'காவல்', 'ஆபத்து',
    'தாக்குதல்'],
  es: ['ayuda', 'socorro', 'para', 'no', 'dolor', 'miedo', 'emergencia',
    'peligro', 'policía', 'ambulancia', 'ataque', 'fuego'],
};

export interface RiskAssessment {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  confidence: number; // 0.0 - 1.0
  transcript: string;
  detectedKeywords: string[];
  speechRate: number; // words per minute (elevated rate suggests panic)
  analysisNotes: string[];
}

/**
 * Download a file from a URL to a temporary local path.
 */
async function downloadToTemp(url: string, filename: string): Promise<string> {
  const tempPath = path.join(os.tmpdir(), filename);
  const file = fs.createWriteStream(tempPath);

  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    client.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve(tempPath);
      });
    }).on('error', (err) => {
      fs.unlink(tempPath, () => { }); // Clean up on error
      reject(err);
    });
  });
}

/**
 * Transcribe audio using OpenAI Whisper API and analyze for distress signals.
 * 
 * @param audioUrl - URL of the audio file (Firebase Storage download URL)
 * @param language - Language hint for Whisper (e.g., 'en', 'hi', 'ta', 'es')
 * @returns Risk assessment with transcript, keywords, and risk level
 */
export async function analyzeAudio(
  audioUrl: string,
  language: string = 'en'
): Promise<RiskAssessment> {
  // Default assessment for when AI analysis is unavailable
  const defaultAssessment: RiskAssessment = {
    riskLevel: 'medium',
    confidence: 0.0,
    transcript: '',
    detectedKeywords: [],
    speechRate: 0,
    analysisNotes: ['AI analysis unavailable — defaulting to medium risk'],
  };

  if (!openai) {
    console.warn('⚠️  OpenAI client not initialized. Returning default risk assessment.');
    return defaultAssessment;
  }

  try {
    // Step 1: Download audio to temp file
    const tempFilename = `omniguard_analysis_${Date.now()}.m4a`;
    const tempPath = await downloadToTemp(audioUrl, tempFilename);

    // Step 2: Transcribe with Whisper
    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(tempPath),
      model: 'whisper-1',
      language: language.split('-')[0], // Convert 'en-US' to 'en'
      response_format: 'verbose_json',
      timestamp_granularities: ['word'],
    });

    // Clean up temp file
    fs.unlink(tempPath, () => { });

    const transcript = transcription.text || '';
    const words = transcript.toLowerCase().split(/\s+/).filter(Boolean);

    // Step 3: Keyword detection across all languages
    const detectedKeywords: string[] = [];
    for (const [_lang, keywords] of Object.entries(DISTRESS_KEYWORDS)) {
      for (const keyword of keywords) {
        if (transcript.toLowerCase().includes(keyword.toLowerCase())) {
          detectedKeywords.push(keyword);
        }
      }
    }

    // Step 4: Speech rate analysis
    // Normal conversational speech: 120-150 WPM
    // Panicked/distressed speech: 180+ WPM
    const durationSeconds = (transcription as any).duration || 30;
    const speechRate = (words.length / durationSeconds) * 60;

    // Step 5: Calculate risk level
    const analysisNotes: string[] = [];
    let riskScore = 0;

    // Keyword scoring (each keyword adds risk)
    if (detectedKeywords.length >= 5) {
      riskScore += 40;
      analysisNotes.push(`Critical: ${detectedKeywords.length} distress keywords detected`);
    } else if (detectedKeywords.length >= 3) {
      riskScore += 25;
      analysisNotes.push(`High: ${detectedKeywords.length} distress keywords detected`);
    } else if (detectedKeywords.length >= 1) {
      riskScore += 10;
      analysisNotes.push(`${detectedKeywords.length} distress keyword(s) detected`);
    }

    // Speech rate scoring
    if (speechRate > 200) {
      riskScore += 30;
      analysisNotes.push(`Very rapid speech: ${Math.round(speechRate)} WPM (panic indicator)`);
    } else if (speechRate > 170) {
      riskScore += 15;
      analysisNotes.push(`Elevated speech rate: ${Math.round(speechRate)} WPM`);
    }

    // Volume/intensity indicators (detected in transcript patterns)
    const hasRepeatedCries = /(.{2,})\1{2,}/i.test(transcript);
    if (hasRepeatedCries) {
      riskScore += 20;
      analysisNotes.push('Repeated vocalization pattern detected (possible crying/screaming)');
    }

    // Determine final risk level
    let riskLevel: RiskAssessment['riskLevel'];
    if (riskScore >= 60) {
      riskLevel = 'critical';
    } else if (riskScore >= 35) {
      riskLevel = 'high';
    } else if (riskScore >= 15) {
      riskLevel = 'medium';
    } else {
      riskLevel = 'low';
    }

    const confidence = Math.min(riskScore / 100, 1.0);

    console.log(`🧠 AI Risk Analysis: ${riskLevel} (score: ${riskScore}, confidence: ${confidence.toFixed(2)})`);
    console.log(`   Keywords: ${detectedKeywords.join(', ') || 'none'}`);
    console.log(`   Speech rate: ${Math.round(speechRate)} WPM`);

    return {
      riskLevel,
      confidence,
      transcript,
      detectedKeywords: [...new Set(detectedKeywords)], // Dedupe
      speechRate: Math.round(speechRate),
      analysisNotes,
    };
  } catch (error: any) {
    console.error('❌ AI analysis failed:', error.message);
    return {
      ...defaultAssessment,
      analysisNotes: [`AI analysis failed: ${error.message}`],
    };
  }
}
