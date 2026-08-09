# OmniGuard Firebase Rules & Deployment

This directory contains security rules, composite index definitions, and deployment configuration for Firebase.

## Setup & Deployment

1. Install Firebase CLI globally if not already installed:
   ```bash
   npm install -g firebase-tools
   ```

2. Login to your Firebase account:
   ```bash
   firebase login
   ```

3. Deploy Firestore & Storage rules:
   ```bash
   firebase deploy --only firestore:rules,storage:rules
   ```

4. Deploy Firestore indexes:
   ```bash
   firebase deploy --only firestore:indexes
   ```
