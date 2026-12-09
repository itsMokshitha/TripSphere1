import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDatabase, isMongoConnected } from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import destinationRoutes from './routes/destinationRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import {
  checklistRoutes,
  reviewRoutes,
  adminRoutes,
  utilityRoutes,
} from './routes/extraRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set(
    [
      process.env.CLIENT_URL,
      process.env.APP_URL,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ]
      .filter(Boolean)
      .map((u) => u.replace(/\/$/, ''))
  );

  app.use((req, res, next) => {
    const reqHost = req.headers['x-forwarded-host'] || req.headers.host;
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/$/, '');
        if (allowedOrigins.has(normalized)) {
          return callback(null, true);
        }
        try {
          const parsed = new URL(normalized);
          if (reqHost && parsed.host === String(reqHost)) {
            return callback(null, true);
          }
        } catch {
          return callback(null, false);
        }
        return callback(null, false);
      },
      credentials: true,
    })(req, res, next);
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'TripSphere API',
      database: isMongoConnected() ? 'mongodb' : 'local-store',
    });
  });

  // REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/destinations', destinationRoutes);
  app.use('/api/trips', tripRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/checklists', checklistRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', utilityRoutes);

  // Serve generated photographic assets and vanilla HTML/CSS/JS frontend
  const rootDir = path.resolve(__dirname, '..');
  const assetsDir = path.resolve(rootDir, 'src/assets');
  const frontendDir = path.resolve(rootDir, 'frontend');

  app.use('/src/assets', express.static(assetsDir, { maxAge: '7d' }));
  app.use('/assets', express.static(assetsDir, { maxAge: '7d' }));
  app.use(express.static(frontendDir, { extensions: ['html'] }));

  // Clean fallback for API 404s
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Fallback for frontend routes
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDir, 'index.html'));
  });

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    console.error('[TripSphere Error]', err);
    const status = err?.status || (err?.name === 'ValidationError' ? 400 : 500);
    res.status(status).json({
      error: status === 500 ? 'Internal server error. Please try again.' : err.message,
    });
  });

  return app;
}

export async function startServer() {
  await connectDatabase();
  const app = createApp();
  const port = Number(process.env.PORT) || 3000;
  return app.listen(port, '0.0.0.0', () => {
    console.log(`[TripSphere] Server listening on http://0.0.0.0:${port}`);
  });
}

// Run directly when executed as `node backend/server.js` (e.g., on Render)
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectRun) {
  startServer();
}
