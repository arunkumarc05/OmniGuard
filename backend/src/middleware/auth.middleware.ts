/**
 * Firebase Authentication Middleware
 * 
 * Verifies Firebase ID tokens from the Authorization header.
 * Attaches the decoded user information to the request object
 * for downstream route handlers.
 */

import { Request, Response, NextFunction } from 'express';
import { getAuth } from '../config/firebase';

// Extend Express Request to include authenticated user info
declare global {
  namespace Express {
    interface Request {
      user?: {
        uid: string;
        email?: string;
        name?: string;
      };
    }
  }
}

/**
 * Middleware that verifies Firebase ID token from Authorization header.
 * Format: Authorization: Bearer <firebase-id-token>
 */
export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing or invalid Authorization header. Expected: Bearer <token>',
    });
    return;
  }

  const token = authHeader.split('Bearer ')[1];

  if (!token) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Token not provided.',
    });
    return;
  }

  try {
    const auth = getAuth();
    const decodedToken = await auth.verifyIdToken(token);

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name,
    };

    next();
  } catch (error: any) {
    console.error('❌ Auth token verification failed:', error.message);

    if (error.code === 'auth/id-token-expired') {
      res.status(401).json({
        error: 'Token expired',
        message: 'Your session has expired. Please log in again.',
      });
      return;
    }

    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid authentication token.',
    });
  }
}

/**
 * Optional auth middleware — attaches user info if token is present,
 * but allows unauthenticated requests to pass through.
 * Used for endpoints that support both authenticated and token-based access.
 */
export async function optionalAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    if (token) {
      try {
        const auth = getAuth();
        const decodedToken = await auth.verifyIdToken(token);
        req.user = {
          uid: decodedToken.uid,
          email: decodedToken.email,
          name: decodedToken.name,
        };
      } catch {
        // Token invalid — proceed without user context
      }
    }
  }

  next();
}
