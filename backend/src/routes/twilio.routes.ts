/**
 * Twilio Webhook Routes
 * 
 * POST /twilio/sms           — Direct SMS send endpoint
 * POST /twilio/call          — Direct call initiation endpoint
 * POST /twilio/voice/webhook — TwiML webhook for active calls
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { sendEmergencySMS, initiateEmergencyCall, generateEmergencyTwiML } from '../services/twilioService';
import { getFirestore } from '../config/firebase';

const router = Router();

/**
 * POST /twilio/sms
 * Send an emergency SMS. Called internally by the trigger flow or directly.
 */
router.post('/sms', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { to, userName, latitude, longitude, address, emergencyId, dashboardUrl } = req.body;

    if (!to || !userName || latitude === undefined || longitude === undefined) {
      res.status(400).json({ error: 'Missing required fields.' });
      return;
    }

    const result = await sendEmergencySMS({
      to, userName, latitude, longitude, address, emergencyId, dashboardUrl,
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: 'SMS send failed.', details: error.message });
  }
});

/**
 * POST /twilio/call
 * Initiate an emergency voice call.
 */
router.post('/call', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { to, userName, twimlUrl } = req.body;

    if (!to || !userName) {
      res.status(400).json({ error: 'Missing required fields.' });
      return;
    }

    const result = await initiateEmergencyCall({ to, userName, twimlUrl });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: 'Call initiation failed.', details: error.message });
  }
});

/**
 * POST /twilio/voice/webhook
 * Twilio calls this URL when a call is answered.
 * Returns TwiML with the emergency message.
 */
router.post('/voice/webhook', async (req: Request, res: Response) => {
  try {
    const { emergencyId } = req.query;

    let userName = 'Someone';
    let latitude = 0;
    let longitude = 0;

    if (emergencyId) {
      const db = getFirestore();
      const emergencyDoc = await db.collection('emergencies').doc(emergencyId as string).get();

      if (emergencyDoc.exists) {
        const data = emergencyDoc.data()!;
        latitude = data.location?.lat || 0;
        longitude = data.location?.lng || 0;

        // Fetch user name
        const userDoc = await db.collection('users').doc(data.userId).get();
        userName = userDoc.data()?.name || 'Someone';
      }
    }

    const twiml = generateEmergencyTwiML(userName, latitude, longitude);

    res.type('text/xml');
    res.send(twiml);
  } catch (error: any) {
    // Fallback TwiML in case of error
    res.type('text/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>This is an emergency alert from OmniGuard. Someone needs help. Please check your text messages for details.</Say>
</Response>`);
  }
});

export default router;
