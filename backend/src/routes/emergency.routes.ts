/**
 * Emergency Routes — The Core of OmniGuard
 * 
 * POST /emergency/trigger      — Initiate full emergency flow
 * POST /emergency/:id/cancel   — Cancel active emergency
 * GET  /emergency/:id/live     — Get live tracking room URL
 * GET  /emergency/:id/evidence — Token-authenticated evidence for dashboard
 * GET  /emergency/history/:userId — List user's emergency history
 * 
 * The trigger endpoint orchestrates the entire emergency chain:
 * GPS → Audio → SMS → Push → Call → Socket → Log
 */

import { Router, Request, Response } from 'express';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.middleware';
import { getFirestore } from '../config/firebase';
import { v4 as uuidv4 } from 'uuid';
import { sendEmergencySMS, initiateEmergencyCall, generateEmergencyTwiML } from '../services/twilioService';
import { sendEmergencyPushToContacts } from '../services/fcmService';
import { analyzeAudio } from '../services/whisperService';
import { generateDashboardToken, generateSocketRoomId, generateTimestampedHash } from '../services/encryptionService';
import jwt from 'jsonwebtoken';

const router = Router();

/**
 * POST /emergency/trigger
 * 
 * The main emergency trigger endpoint. Receives emergency data from the mobile app
 * and executes the full emergency flow concurrently:
 * 
 * 1. Create emergency document in Firestore
 * 2. Send SMS to all contacts (Twilio)
 * 3. Send push notifications (FCM)
 * 4. Auto-call priority 1 contact (Twilio Voice)
 * 5. Create Socket.io room for live tracking
 * 6. Queue AI analysis (async, non-blocking)
 */
router.post('/trigger', authMiddleware, async (req: Request, res: Response) => {
  const startTime = Date.now();

  try {
    const userId = req.user!.uid;
    const {
      triggerMethod, // 'voice' | 'shake' | 'manual' | 'volume' | 'watch'
      triggerPhrase,
      latitude,
      longitude,
      address,
      audioUrl,
    } = req.body;

    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({ error: 'Location (latitude, longitude) is required.' });
      return;
    }

    const db = getFirestore();

    // Fetch user profile
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    const userData = userDoc.data()!;
    const userName = userData.name || 'Unknown User';
    const isTestMode = userData.settings?.testMode === true;

    // Generate unique IDs for this emergency event
    const emergencyId = uuidv4();
    const socketRoomId = generateSocketRoomId();
    const dashboardToken = generateDashboardToken();

    // Create JWT for dashboard access (expires in 24 hours)
    const dashboardJwt = jwt.sign(
      { emergencyId, type: 'dashboard' },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: '24h' }
    );

    const dashboardUrl = `${process.env.DASHBOARD_URL || 'http://localhost:5173'}/emergency/${dashboardJwt}`;

    // Generate tamper-evident hash
    const evidenceHash = generateTimestampedHash(
      JSON.stringify({ emergencyId, userId, latitude, longitude, timestamp: new Date().toISOString() })
    );

    // ─── Step 1: Create Emergency Document ──────────────────────────────

    const emergencyData = {
      id: emergencyId,
      userId,
      triggerMethod: triggerMethod || 'manual',
      triggerPhrase: triggerPhrase || '',
      location: {
        lat: latitude,
        lng: longitude,
        address: address || '',
      },
      startTime: new Date().toISOString(),
      endTime: null,
      status: 'active',
      riskLevel: 'medium', // Default, updated after AI analysis
      contactsNotified: [] as string[],
      audioUrl: audioUrl || '',
      videoUrl: '',
      socketRoomId,
      dashboardToken,
      dashboardUrl,
      evidenceHash: evidenceHash.combined,
      isTestMode,
    };

    await db.collection('emergencies').doc(emergencyId).set(emergencyData);

    // Save initial location update
    await db.collection('emergencies').doc(emergencyId)
      .collection('locationUpdates').add({
        lat: latitude,
        lng: longitude,
        accuracy: 0,
        timestamp: new Date().toISOString(),
      });

    console.log(`\n🚨 ════════════════════════════════════════════`);
    console.log(`🚨 EMERGENCY TRIGGERED — ID: ${emergencyId}`);
    console.log(`🚨 User: ${userName} (${userId})`);
    console.log(`🚨 Method: ${triggerMethod}, Phrase: "${triggerPhrase || 'N/A'}"`);
    console.log(`🚨 Location: ${latitude}, ${longitude}`);
    console.log(`🚨 Test Mode: ${isTestMode ? 'YES' : 'NO'}`);
    console.log(`🚨 ════════════════════════════════════════════\n`);

    // ─── Steps 2-6: Execute concurrently ────────────────────────────────

    // Fetch contacts
    const contactsSnap = await db.collection('users').doc(userId)
      .collection('contacts')
      .orderBy('priority', 'asc')
      .get();

    const contacts = contactsSnap.docs.map(doc => doc.data());

    if (contacts.length === 0) {
      console.warn('⚠️  No emergency contacts configured!');
    }

    // Execute all notification steps concurrently
    const notificationPromises: Promise<any>[] = [];
    const notifiedContacts: string[] = [];

    // Step 2: Send SMS to all contacts
    for (const contact of contacts) {
      if (contact.notifyViaSMS && contact.phone) {
        notificationPromises.push(
          sendEmergencySMS({
            to: contact.phone,
            userName,
            latitude,
            longitude,
            address,
            emergencyId,
            dashboardUrl,
          }).then(result => {
            if (result.success) notifiedContacts.push(`sms:${contact.name}`);
            return result;
          })
        );
      }
    }

    // Step 3: Send push notifications
    const fcmTokens = contacts
      .filter(c => c.notifyViaPush && c.fcmToken)
      .map(c => c.fcmToken);

    if (fcmTokens.length > 0) {
      notificationPromises.push(
        sendEmergencyPushToContacts({
          contactTokens: fcmTokens,
          userName,
          emergencyId,
          dashboardUrl,
        }).then(result => {
          if (result.successCount > 0) notifiedContacts.push(`push:${result.successCount} sent`);
          return result;
        })
      );
    }

    // Step 4: Auto-call priority 1 contact
    const priority1 = contacts.find(c => c.priority === 1 && c.notifyViaCall && c.phone);
    if (priority1) {
      const serverUrl = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 3001}`;
      const twimlUrl = `${serverUrl}/twilio/voice/webhook?emergencyId=${emergencyId}`;

      notificationPromises.push(
        initiateEmergencyCall({
          to: priority1.phone,
          userName,
          twimlUrl,
        }).then(result => {
          if (result.success) notifiedContacts.push(`call:${priority1.name}`);
          return result;
        })
      );
    }

    // Wait for all notifications to settle (don't fail if some notifications fail)
    const results = await Promise.allSettled(notificationPromises);

    // Update emergency with notification results
    await db.collection('emergencies').doc(emergencyId).update({
      contactsNotified: notifiedContacts,
    });

    // ─── Step 5: Queue AI analysis (non-blocking) ───────────────────────

    if (audioUrl) {
      // Fire-and-forget: analyze audio and update risk level
      analyzeAudio(audioUrl, userData.settings?.language || 'en')
        .then(async (assessment) => {
          await db.collection('emergencies').doc(emergencyId).update({
            riskLevel: assessment.riskLevel,
            aiAnalysis: {
              transcript: assessment.transcript,
              detectedKeywords: assessment.detectedKeywords,
              speechRate: assessment.speechRate,
              confidence: assessment.confidence,
              notes: assessment.analysisNotes,
            },
          });

          // If critical risk, escalate — notify ALL contacts immediately
          if (assessment.riskLevel === 'critical') {
            console.log('🚨🚨🚨 CRITICAL RISK DETECTED — Escalating to all contacts!');
            // Send to remaining contacts who weren't in the initial batch
            for (const contact of contacts) {
              if (!notifiedContacts.includes(`call:${contact.name}`) && contact.phone && contact.notifyViaCall) {
                await initiateEmergencyCall({
                  to: contact.phone,
                  userName,
                  twimlUrl: `${process.env.SERVER_URL || 'http://localhost:3001'}/twilio/voice/webhook?emergencyId=${emergencyId}`,
                });
              }
            }
          }
        })
        .catch(err => console.error('⚠️  AI analysis failed (non-blocking):', err.message));
    }

    const elapsedMs = Date.now() - startTime;
    console.log(`✅ Emergency flow completed in ${elapsedMs}ms`);

    // ─── Respond to mobile app ──────────────────────────────────────────

    res.status(201).json({
      success: true,
      emergency: {
        id: emergencyId,
        socketRoomId,
        dashboardUrl,
        contactsNotified: notifiedContacts,
        elapsedMs,
      },
    });
  } catch (error: any) {
    console.error('❌ Emergency trigger FAILED:', error);
    res.status(500).json({
      error: 'Emergency trigger failed. Please call emergency services directly.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

/**
 * POST /emergency/:id/cancel
 * Cancel an active emergency (mark as false alarm or resolved).
 */
router.post('/:id/cancel', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, safeWord } = req.body; // status: 'resolved' | 'falseAlarm'
    const userId = req.user!.uid;

    const db = getFirestore();
    const emergencyRef = db.collection('emergencies').doc(id);
    const emergencyDoc = await emergencyRef.get();

    if (!emergencyDoc.exists) {
      res.status(404).json({ error: 'Emergency not found.' });
      return;
    }

    const emergency = emergencyDoc.data()!;

    if (emergency.userId !== userId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    if (emergency.status !== 'active') {
      res.status(400).json({ error: 'Emergency is not active.' });
      return;
    }

    // Optional safe word verification
    if (safeWord) {
      const userDoc = await db.collection('users').doc(userId).get();
      const userSafeWord = userDoc.data()?.settings?.safeWord;
      if (userSafeWord && safeWord !== userSafeWord) {
        res.status(400).json({ error: 'Invalid safe word.' });
        return;
      }
    }

    await emergencyRef.update({
      status: status || 'resolved',
      endTime: new Date().toISOString(),
    });

    console.log(`✅ Emergency ${id} — ${status || 'resolved'}`);

    res.json({ success: true, status: status || 'resolved' });
  } catch (error: any) {
    console.error('❌ Cancel emergency failed:', error.message);
    res.status(500).json({ error: 'Failed to cancel emergency.' });
  }
});

/**
 * GET /emergency/:id/live
 * Returns the Socket.io room info for live tracking.
 */
router.get('/:id/live', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const db = getFirestore();
    const emergencyDoc = await db.collection('emergencies').doc(id).get();

    if (!emergencyDoc.exists) {
      res.status(404).json({ error: 'Emergency not found.' });
      return;
    }

    const emergency = emergencyDoc.data()!;

    res.json({
      success: true,
      socketRoomId: emergency.socketRoomId,
      dashboardUrl: emergency.dashboardUrl,
      status: emergency.status,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to get live tracking info.' });
  }
});

/**
 * GET /emergency/:id/evidence
 * Token-authenticated endpoint for the contact dashboard.
 * Returns emergency details and evidence URLs without requiring Firebase auth.
 */
router.get('/:id/evidence', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { token } = req.query;

    if (!token) {
      res.status(401).json({ error: 'Dashboard token required.' });
      return;
    }

    // Verify JWT dashboard token
    try {
      const decoded = jwt.verify(
        token as string,
        process.env.JWT_SECRET || 'dev-secret'
      ) as { emergencyId: string; type: string };

      if (decoded.type !== 'dashboard' || decoded.emergencyId !== id) {
        res.status(403).json({ error: 'Invalid dashboard token.' });
        return;
      }
    } catch {
      res.status(401).json({ error: 'Dashboard link expired or invalid.' });
      return;
    }

    const db = getFirestore();
    const emergencyDoc = await db.collection('emergencies').doc(id).get();

    if (!emergencyDoc.exists) {
      res.status(404).json({ error: 'Emergency not found.' });
      return;
    }

    const emergency = emergencyDoc.data()!;

    // Fetch user's name and photo for display
    const userDoc = await db.collection('users').doc(emergency.userId).get();
    const userData = userDoc.data();

    // Fetch location history
    const locationSnap = await db.collection('emergencies').doc(id)
      .collection('locationUpdates')
      .orderBy('timestamp', 'asc')
      .get();

    const locationHistory = locationSnap.docs.map(doc => doc.data());

    res.json({
      success: true,
      emergency: {
        id: emergency.id,
        userName: userData?.name || 'Unknown',
        userPhoto: userData?.profilePhoto || '',
        triggerMethod: emergency.triggerMethod,
        location: emergency.location,
        startTime: emergency.startTime,
        endTime: emergency.endTime,
        status: emergency.status,
        riskLevel: emergency.riskLevel,
        audioUrl: emergency.audioUrl,
        socketRoomId: emergency.socketRoomId,
      },
      locationHistory,
    });
  } catch (error: any) {
    console.error('❌ Fetch evidence failed:', error.message);
    res.status(500).json({ error: 'Failed to fetch evidence.' });
  }
});

/**
 * GET /emergency/history/:userId
 * List all past emergencies for a user, newest first.
 */
router.get('/history/:userId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    if (req.user?.uid !== userId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const db = getFirestore();
    const snapshot = await db.collection('emergencies')
      .where('userId', '==', userId)
      .orderBy('startTime', 'desc')
      .limit(50)
      .get();

    const emergencies = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    res.json({ success: true, emergencies });
  } catch (error: any) {
    console.error('❌ Fetch history failed:', error.message);
    res.status(500).json({ error: 'Failed to fetch emergency history.' });
  }
});

export default router;
