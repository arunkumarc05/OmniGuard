process.env.TWILIO_SANDBOX = 'true';

import { sendEmergencySMS, initiateEmergencyCall, generateEmergencyTwiML } from '../services/twilioService';

describe('Twilio Service (Sandbox Mode)', () => {
  test('sendEmergencySMS in sandbox mode should return success: true with sandbox SID', async () => {
    const payload = {
      to: '+15551234567',
      userName: 'Alice Smith',
      latitude: 37.7749,
      longitude: -122.4194,
      address: '123 Main St, San Francisco, CA',
      emergencyId: 'emg_test_123',
      dashboardUrl: 'http://localhost:5173/emergency/emg_test_123'
    };

    const response = await sendEmergencySMS(payload);
    expect(response.success).toBe(true);
    expect(response.sid).toMatch(/^SANDBOX_/);
  });

  test('initiateEmergencyCall in sandbox mode should return success: true with sandbox call SID', async () => {
    const payload = {
      to: '+15551234567',
      userName: 'Alice Smith',
      twimlUrl: 'http://localhost:3001/api/twilio/twiml?emergencyId=emg_test_123'
    };

    const response = await initiateEmergencyCall(payload);
    expect(response.success).toBe(true);
    expect(response.sid).toMatch(/^SANDBOX_CALL_/);
  });

  test('generateEmergencyTwiML should return valid TwiML XML with user name and coordinates', () => {
    const twiml = generateEmergencyTwiML('Alice Smith', 37.7749, -122.4194);
    expect(twiml).toContain('<Response>');
    expect(twiml).toContain('Alice Smith has triggered an SOS');
    expect(twiml).toContain('37.7749');
    expect(twiml).toContain('</Response>');
  });
});
