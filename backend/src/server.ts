/**
 * OmniGuard Backend Server
 * 
 * Express.js + Socket.io server providing:
 * - REST API for auth, user management, emergency operations, contacts
 * - WebSocket server for real-time location streaming
 * - Integration with Twilio (SMS/Voice), Firebase (Auth/Firestore/FCM), OpenAI (Whisper)
 */

import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

import { initializeFirebase } from './config/firebase';
import { setupLocationSocket } from './socket/locationSocket';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import emergencyRoutes from './routes/emergency.routes';
import contactRoutes from './routes/contact.routes';
import twilioRoutes from './routes/twilio.routes';

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.warn(`⚠️  Warning: Missing environment variable: ${envVar}`);
  }
}

// Initialize Firebase Admin SDK
initializeFirebase();

// Create Express app
const app = express();
const httpServer = createServer(app);

// Create Socket.io server
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// ─── Middleware ───────────────────────────────────────────────────────────────

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

// Request logging
app.use(morgan('dev'));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting — general API
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting — emergency trigger (more lenient — emergencies are critical)
const emergencyLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  message: { error: 'Emergency trigger rate limit exceeded.' },
});

// ─── Routes ──────────────────────────────────────────────────────────────────

// Root endpoint
app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'OmniGuard API Server',
    message: 'OmniGuard Emergency Assistant Backend is active.',
    healthCheck: '/health',
  });
});

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'OmniGuard API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
app.use('/auth', apiLimiter, authRoutes);
app.use('/user', apiLimiter, userRoutes);
app.use('/emergency', emergencyLimiter, emergencyRoutes);
app.use('/contacts', apiLimiter, contactRoutes);
app.use('/twilio', twilioRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('❌ Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// ─── Socket.io ───────────────────────────────────────────────────────────────

setupLocationSocket(io);

// ─── Start Server ────────────────────────────────────────────────────────────

const PORT = parseInt(process.env.PORT || '3001', 10);

httpServer.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════╗
  ║                                              ║
  ║       🛡️  OmniGuard API Server               ║
  ║       "Your voice is your lifeline."         ║
  ║                                              ║
  ║       Port: ${PORT}                            ║
  ║       Env:  ${process.env.NODE_ENV || 'development'}                   ║
  ║       Twilio Sandbox: ${process.env.TWILIO_SANDBOX === 'true' ? 'YES' : 'NO'}                 ║
  ║                                              ║
  ╚══════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
const shutdown = () => {
  console.log('\n🔄 Shutting down gracefully...');
  io.close();
  httpServer.close(() => {
    console.log('✅ Server closed.');
    process.exit(0);
  });
  // Force close after 10 seconds
  setTimeout(() => {
    console.error('⚠️  Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export { app, io, httpServer };
