/**
 * User Profile Routes
 * 
 * GET  /user/:id/profile — Fetch user profile
 * PUT  /user/:id/settings — Update user settings
 * PUT  /user/:id/profile — Update profile info
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getFirestore } from '../config/firebase';

const router = Router();

// All user routes require authentication
router.use(authMiddleware);

/**
 * GET /user/:id/profile
 * Fetch user profile including settings, contacts count, etc.
 */
router.get('/:id/profile', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Users can only access their own profile
    if (req.user?.uid !== id) {
      res.status(403).json({ error: 'Forbidden: You can only access your own profile.' });
      return;
    }

    const db = getFirestore();
    const userDoc = await db.collection('users').doc(id).get();

    if (!userDoc.exists) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    // Also fetch contact count
    const contactsSnap = await db.collection('users').doc(id).collection('contacts').get();
    const triggerPhrasesSnap = await db.collection('users').doc(id).collection('triggerPhrases').get();

    res.json({
      success: true,
      profile: {
        uid: id,
        ...userDoc.data(),
        contactsCount: contactsSnap.size,
        triggerPhrasesCount: triggerPhrasesSnap.size,
      },
    });
  } catch (error: any) {
    console.error('❌ Fetch profile failed:', error.message);
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
});

/**
 * PUT /user/:id/profile
 * Update user profile fields (name, photo, medical info, etc.)
 */
router.put('/:id/profile', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (req.user?.uid !== id) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const allowedFields = ['name', 'phone', 'profilePhoto', 'bloodType', 'allergies', 'medicalInfo'];
    const updates: Record<string, any> = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No valid fields to update.' });
      return;
    }

    updates.updatedAt = new Date().toISOString();

    const db = getFirestore();
    await db.collection('users').doc(id).update(updates);

    res.json({ success: true, updated: Object.keys(updates) });
  } catch (error: any) {
    console.error('❌ Update profile failed:', error.message);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

/**
 * PUT /user/:id/settings
 * Update user settings (language, theme, sensitivity, stealth, test mode, etc.)
 */
router.put('/:id/settings', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (req.user?.uid !== id) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const allowedSettings = [
      'language', 'theme', 'sensitivity', 'stealthMode',
      'testMode', 'evidenceRetentionDays', 'safeWord',
    ];
    const settings: Record<string, any> = {};

    for (const key of allowedSettings) {
      if (req.body[key] !== undefined) {
        settings[`settings.${key}`] = req.body[key];
      }
    }

    if (Object.keys(settings).length === 0) {
      res.status(400).json({ error: 'No valid settings to update.' });
      return;
    }

    const db = getFirestore();
    await db.collection('users').doc(id).update(settings);

    res.json({ success: true, updated: Object.keys(settings) });
  } catch (error: any) {
    console.error('❌ Update settings failed:', error.message);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

export default router;
