import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import { Server as SocketIOServer } from 'socket.io';
import { rateLimit } from 'express-rate-limit';
import path from 'path';

import { connectDB } from './config/db';
import authRoutes from './routes/auth';
import contactRoutes from './routes/contact';
import donationRoutes from './routes/donations';
import userRoutes from './routes/users';
import vehicleRoutes from './routes/vehicles';
import adminRoutes from './routes/admin';
import { setupSocketIO } from './socket';
import { initCronJobs } from './services/cronService';

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

// Helmet with Content Security Policy allowing OSM tiles, OSRM, and Nominatim
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          '*.tile.openstreetmap.org',
          'unpkg.com',
        ],
        connectSrc: [
          "'self'",
          '*.tile.openstreetmap.org',
          'router.project-osrm.org',
          'nominatim.openstreetmap.org',
          'ws:',
          'wss:',
        ],
        workerSrc: ["'self'", 'blob:'],
        fontSrc: ["'self'", 'fonts.googleapis.com', 'fonts.gstatic.com'],
        objectSrc: ["'none'"],
        frameSrc: ["'none'"],
      },
    },
  })
);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 'RATE_LIMIT_EXCEEDED' },
});

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/admin', adminRoutes);

// Static uploads directory
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Socket.IO
setupSocketIO(io);

// Cron Jobs
initCronJobs();

const PORT = parseInt(process.env.PORT || '5000', 10);

async function start(): Promise<void> {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`[server] FoodBridge server listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});

export { app, server, io };
