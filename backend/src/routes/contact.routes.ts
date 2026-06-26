/**
 * Contact Management Routes
 * 
 * POST   /contacts/:userId         — Add emergency contact
 * GET    /contacts/:userId         — List all contacts
 * PUT    /contacts/:userId/:contactId — Update contact
 * DELETE /contacts/:userId/:contactId — Remove contact
 * PUT    /contacts/:userId/reorder — Reorder contact priorities
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getFirestore } from '../config/firebase';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

router.use(authMiddleware);

/**
 * POST /contacts/:userId
 * Add a new emergency contact (max 5).
 */
router.post('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    if (req.user?.uid !== userId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const { name, phone, email, relationship, notifyViaSMS, notifyViaPush, notifyViaCall } = req.body;

    if (!name || !phone) {
      res.status(400).json({ error: 'Name and phone are required.' });
      return;
    }

    const db = getFirestore();
    const contactsRef = db.collection('users').doc(userId).collection('contacts');

    // Check max contacts limit
    const existingContacts = await contactsRef.get();
    if (existingContacts.size >= 5) {
      res.status(400).json({ error: 'Maximum 5 emergency contacts allowed.' });
      return;
    }

    const contactId = uuidv4();
    const priority = existingContacts.size + 1; // Auto-assign next priority

    const contactData = {
      id: contactId,
      name,
      phone,
      email: email || '',
      relationship: relationship || 'other',
      priority,
      notifyViaSMS: notifyViaSMS !== false, // Default true
      notifyViaPush: notifyViaPush !== false,
      notifyViaCall: notifyViaCall !== false,
      fcmToken: '',
      createdAt: new Date().toISOString(),
    };

    await contactsRef.doc(contactId).set(contactData);

    console.log(`✅ Contact added for user ${userId}: ${name} (priority ${priority})`);

    res.status(201).json({ success: true, contact: contactData });
  } catch (error: any) {
    console.error('❌ Add contact failed:', error.message);
    res.status(500).json({ error: 'Failed to add contact.' });
  }
});

/**
 * GET /contacts/:userId
 * List all emergency contacts, ordered by priority.
 */
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    if (req.user?.uid !== userId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const db = getFirestore();
    const snapshot = await db
      .collection('users').doc(userId)
      .collection('contacts')
      .orderBy('priority', 'asc')
      .get();

    const contacts = snapshot.docs.map(doc => doc.data());

    res.json({ success: true, contacts });
  } catch (error: any) {
    console.error('❌ List contacts failed:', error.message);
    res.status(500).json({ error: 'Failed to fetch contacts.' });
  }
});

/**
 * PUT /contacts/:userId/:contactId
 * Update an emergency contact's details.
 */
router.put('/:userId/:contactId', async (req: Request, res: Response) => {
  try {
    const { userId, contactId } = req.params;

    if (req.user?.uid !== userId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const allowedFields = ['name', 'phone', 'email', 'relationship', 'priority',
      'notifyViaSMS', 'notifyViaPush', 'notifyViaCall', 'fcmToken'];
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
    await db.collection('users').doc(userId).collection('contacts').doc(contactId).update(updates);

    res.json({ success: true, updated: Object.keys(updates) });
  } catch (error: any) {
    console.error('❌ Update contact failed:', error.message);
    res.status(500).json({ error: 'Failed to update contact.' });
  }
});

/**
 * DELETE /contacts/:userId/:contactId
 * Remove an emergency contact and re-order remaining contacts.
 */
router.delete('/:userId/:contactId', async (req: Request, res: Response) => {
  try {
    const { userId, contactId } = req.params;

    if (req.user?.uid !== userId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const db = getFirestore();
    const contactRef = db.collection('users').doc(userId).collection('contacts').doc(contactId);
    const contactDoc = await contactRef.get();

    if (!contactDoc.exists) {
      res.status(404).json({ error: 'Contact not found.' });
      return;
    }

    const deletedPriority = contactDoc.data()?.priority || 999;
    await contactRef.delete();

    // Re-order remaining contacts
    const remaining = await db.collection('users').doc(userId)
      .collection('contacts')
      .orderBy('priority', 'asc')
      .get();

    const batch = db.batch();
    let newPriority = 1;
    remaining.docs.forEach(doc => {
      batch.update(doc.ref, { priority: newPriority++ });
    });
    await batch.commit();

    console.log(`✅ Contact deleted for user ${userId}: ${contactId}`);

    res.json({ success: true });
  } catch (error: any) {
    console.error('❌ Delete contact failed:', error.message);
    res.status(500).json({ error: 'Failed to delete contact.' });
  }
});

/**
 * PUT /contacts/:userId/reorder
 * Reorder contact priorities. Body: { order: ['contactId1', 'contactId2', ...] }
 */
router.put('/:userId/reorder', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    if (req.user?.uid !== userId) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const { order } = req.body;

    if (!Array.isArray(order) || order.length === 0) {
      res.status(400).json({ error: 'Invalid order array.' });
      return;
    }

    const db = getFirestore();
    const batch = db.batch();

    order.forEach((contactId: string, index: number) => {
      const ref = db.collection('users').doc(userId).collection('contacts').doc(contactId);
      batch.update(ref, { priority: index + 1 });
    });

    await batch.commit();

    res.json({ success: true, newOrder: order });
  } catch (error: any) {
    console.error('❌ Reorder contacts failed:', error.message);
    res.status(500).json({ error: 'Failed to reorder contacts.' });
  }
});

export default router;
