/**
 * Twilio Service
 * 
 * Handles SMS and Voice call operations via the Twilio API.
 * Supports sandbox mode for development (logs instead of sending).
 * 
 * SMS Format: "🚨 EMERGENCY — [User Name] needs help! Location: [Maps link] | Time: [timestamp]"
 * Voice: Auto-dials contacts with emergency TwiML message
 */

import Twilio from 'twilio';

const isSandbox = process.env.TWILIO_SANDBOX === 'true';

// Initialize Twilio client (only when not in sandbox mode)
let twilioClient: Twilio.Twilio | null = null;

if (!isSandbox && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  twilioClient = Twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  console.log('✅ Twilio client initialized (LIVE mode)');
} else {
  console.log('📦 Twilio running in SANDBOX mode — messages will be logged, not sent');
}

interface SMSPayload {
  to: string;
  userName: string;
  latitude: number;
  longitude: number;
  address?: string;
  emergencyId: string;
  dashboardUrl?: string;
}

interface CallPayload {
  to: string;
  userName: string;
  twimlUrl: string;
}

/**
 * Send an emergency SMS to a contact with location details and tracking link.
 */
export async function sendEmergencySMS(payload: SMSPayload): Promise<{ success: boolean; sid?: string; error?: string }> {
  const { to, userName, latitude, longitude, address, emergencyId, dashboardUrl } = payload;

  const mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;
  const timestamp = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const body = [
    `🚨 EMERGENCY — ${userName} needs help!`,
    ``,
    `📍 Location: ${address || 'Unknown'}`,
    `🗺️ Map: ${mapsLink}`,
    `🕐 Time: ${timestamp}`,
    ``,
    dashboardUrl ? `📡 Live Tracking: ${dashboardUrl}` : '',
    ``,
    `This is an automated SOS from OmniGuard.`,
    `Emergency ID: ${emergencyId}`,
  ].filter(Boolean).join('\n');

  if (isSandbox) {
    console.log(`📱 [SANDBOX SMS] To: ${to}`);
    console.log(`   Body: ${body}`);
    return { success: true, sid: `SANDBOX_${Date.now()}` };
  }

  if (!twilioClient) {
    return { success: false, error: 'Twilio client not initialized' };
  }

  try {
    const message = await twilioClient.messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
    });

    console.log(`✅ SMS sent to ${to} — SID: ${message.sid}`);
    return { success: true, sid: message.sid };
  } catch (error: any) {
    console.error(`❌ Failed to send SMS to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Initiate an emergency voice call to a contact.
 * The call plays a TwiML message with the emergency details.
 */
export async function initiateEmergencyCall(payload: CallPayload): Promise<{ success: boolean; sid?: string; error?: string }> {
  const { to, userName, twimlUrl } = payload;

  if (isSandbox) {
    console.log(`📞 [SANDBOX CALL] To: ${to}, User: ${userName}`);
    console.log(`   TwiML URL: ${twimlUrl}`);
    return { success: true, sid: `SANDBOX_CALL_${Date.now()}` };
  }

  if (!twilioClient) {
    return { success: false, error: 'Twilio client not initialized' };
  }

  try {
    const call = await twilioClient.calls.create({
      url: twimlUrl,
      from: process.env.TWILIO_PHONE_NUMBER!,
      to,
      timeout: 30, // Ring for 30 seconds max
    });

    console.log(`✅ Call initiated to ${to} — SID: ${call.sid}`);
    return { success: true, sid: call.sid };
  } catch (error: any) {
    console.error(`❌ Failed to call ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Generate TwiML XML for an emergency voice call.
 * Reads an emergency message and optionally connects to a conference.
 */
export function generateEmergencyTwiML(userName: string, latitude: number, longitude: number): string {
  const mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna" language="en-US">
    This is an automated emergency alert from OmniGuard.
    ${userName} has triggered an SOS and needs immediate help.
    Their location has been shared via text message.
    Please check your messages for the GPS coordinates.
    Repeating: ${userName} needs help. This is not a drill.
  </Say>
  <Pause length="2"/>
  <Say voice="Polly.Joanna" language="en-US">
    The GPS coordinates are: latitude ${latitude.toFixed(4)}, longitude ${longitude.toFixed(4)}.
    A Google Maps link has been sent to your phone.
  </Say>
</Response>`;
}
