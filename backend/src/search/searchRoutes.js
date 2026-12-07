/**
 * Search Routes
 * ─────────────
 * Mounts under /api/search
 *
 * GET /api/search?q=<query>&limit=<1..50> – Full-text search via Supabase RPC
 */

import { Router } from 'express';
import { searchNews } from './searchController.js';

const router = Router();

router.get('/', searchNews);

export default router;
