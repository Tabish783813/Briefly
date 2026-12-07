/**
 * Briefly — Express API Server
 * ─────────────────────────────
 * Entry point: configures middleware, mounts routes,
 * starts the HTTP server, and launches the AI news
 * fetch agent on a 30-minute cron schedule.
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import newsRoutes from './routes/news.js';
import searchRoutes from './search/searchRoutes.js';
import { startNewsCron } from './scripts/cron.js';

// ── Load environment variables (reloaded) ─────────────────────
dotenv.config();

const PORT = process.env.PORT || 3001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// ── Create Express app ────────────────────────────────────────
const app = express();

// ── Middleware ─────────────────────────────────────────────────
app.use(cors());

app.use(express.json({ limit: '5mb' })); // generous limit for bulk article POSTs

// ── Health check ──────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Briefly API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ── Mount routes ──────────────────────────────────────────────
app.use('/api/news', newsRoutes);
app.use('/api/search', searchRoutes);

// ── 404 fallback ──────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// ── Global error handler ──────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

// ── Start server & launch news agent ──────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀  Briefly API running → http://localhost:${PORT}`);
  console.log(`📡  CORS origin         → ${CLIENT_URL}`);
  console.log(`🕐  News agent          → AI fetch hourly 6 AM–9 PM\n`);

  // Start the AI-powered news fetch cron job
  startNewsCron();
});
