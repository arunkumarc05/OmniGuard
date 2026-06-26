/**
 * Authentication Routes
 * 
 * POST /auth/register — Create new user account (Firebase Auth + Firestore profile)
 * POST /auth/login — Verify credentials and return user data
 */

import { Router, Request, Response } from 'express';
import { getAuth, getFirestore } from '../config/firebase';

const router = Router();

/**
 * POST /auth/register
 * Creates a Firebase Auth user and a corresponding Firestore profile document.
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name, phone } = req.body;

    if (!email || !password || !name) {
      res.status(400).json({ error: 'Missing required fields: email, password, name' });
      return;
    }

    // Create Firebase Auth user
    const auth = getAuth();
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: name,
      phoneNumber: phone || undefined,
    });

    // Create Firestore profile document
    const db = getFirestore();
    await db.collection('users').doc(userRecord.uid).set({
      name,
      email,
      phone: phone || '',
      profilePhoto: '',
      bloodType: '',
      allergies: '',
      medicalInfo: '',
      createdAt: new Date().toISOString(),
      settings: {
        language: 'en',
        theme: 'dark',
        sensitivity: 'medium',
        stealthMode: false,
        testMode: true, // Start in test mode
        evidenceRetentionDays: 90,
      },
      onboardingComplete: false,
    });

    console.log(`✅ User registered: ${email} (${userRecord.uid})`);

    res.status(201).json({
      success: true,
      user: {
        uid: userRecord.uid,
        email: userRecord.email,
        name: userRecord.displayName,
      },
    });
  } catch (error: any) {
    console.error('❌ Registration failed:', error.message);

    if (error.code === 'auth/email-already-exists') {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (error.code === 'auth/invalid-password') {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

/**
 * POST /auth/login
 * Verifies a Firebase ID token and returns user profile data.
 * The client-side Firebase SDK handles the actual authentication;
 * this endpoint validates the token and returns profile data.
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      res.status(400).json({ error: 'Missing idToken' });
      return;
    }

    const auth = getAuth();
    const decodedToken = await auth.verifyIdToken(idToken);

    // Fetch user profile from Firestore
    const db = getFirestore();
    const userDoc = await db.collection('users').doc(decodedToken.uid).get();

    if (!userDoc.exists) {
      res.status(404).json({ error: 'User profile not found. Please register first.' });
      return;
    }

    res.json({
      success: true,
      user: {
        uid: decodedToken.uid,
        ...userDoc.data(),
      },
    });
  } catch (error: any) {
    console.error('❌ Login verification failed:', error.message);
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
});

export default router;
