/**
 * News Routes
 * ───────────
 * Mounts under /api/news
 *
 * GET  /api/news                  – List articles (optional ?category=&limit=)
 * GET  /api/news/categories/stats – Article counts by category
 * GET  /api/news/headlines        – Latest headlines for the ticker
 * GET  /api/news/:id              – Single article by UUID
 * POST /api/news                  – Bulk-insert articles (used by news agent)
 */

import { Router } from 'express';
import {
  getAllNews,
  getNewsById,
  insertNews,
  getCategoryStats,
  getLatestHeadlines,
  deleteOldArticles,
} from '../services/newsService.js';

const router = Router();

/* ── Allowed categories (for query-string validation) ────── */
const VALID_CATEGORIES = new Set([
  'India',
  'World',
  'Business',
  'Technology',
  'Sports',
  'Entertainment',
  'Health',
  'Politics',
]);

const VALID_LANGUAGES = new Set(['en', 'hi']);

/* ─────────────────────────────────────────────────────────── */
/*  GET /api/news                                              */
/* ─────────────────────────────────────────────────────────── */
router.get('/', async (req, res) => {
  try {
    const { category, limit, language } = req.query;

    // Validate category if supplied
    if (category && !VALID_CATEGORIES.has(category)) {
      return res.status(400).json({
        error: `Invalid category "${category}". Allowed: ${[...VALID_CATEGORIES].join(', ')}`,
      });
    }

    // Validate language if supplied
    if (language && !VALID_LANGUAGES.has(language)) {
      return res.status(400).json({
        error: `Invalid language "${language}". Allowed: ${[...VALID_LANGUAGES].join(', ')}`,
      });
    }

    const parsedLimit = limit ? Math.min(Math.max(parseInt(limit, 10) || 20, 1), 10000) : 1000;
    const { data, error } = await getAllNews(category || null, parsedLimit, language || 'en');

    if (error) {
      console.error('GET /api/news error:', error.message);
      return res.status(500).json({ error: 'Failed to fetch news articles.' });
    }

    return res.json({ count: data.length, articles: data });
  } catch (err) {
    console.error('GET /api/news unexpected error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ─────────────────────────────────────────────────────────── */
/*  GET /api/news/categories/stats                             */
/* ─────────────────────────────────────────────────────────── */
router.get('/categories/stats', async (req, res) => {
  try {
    const { language } = req.query;

    if (language && !VALID_LANGUAGES.has(language)) {
      return res.status(400).json({
        error: `Invalid language "${language}". Allowed: ${[...VALID_LANGUAGES].join(', ')}`,
      });
    }

    const { data, error } = await getCategoryStats(language || 'en');

    if (error) {
      console.error('GET /api/news/categories/stats error:', error.message);
      return res.status(500).json({ error: 'Failed to fetch category stats.' });
    }

    return res.json({ stats: data });
  } catch (err) {
    console.error('GET /api/news/categories/stats unexpected error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ─────────────────────────────────────────────────────────── */
/*  GET /api/news/headlines                                    */
/* ─────────────────────────────────────────────────────────── */
router.get('/headlines', async (req, res) => {
  try {
    const { language } = req.query;

    if (language && !VALID_LANGUAGES.has(language)) {
      return res.status(400).json({
        error: `Invalid language "${language}". Allowed: ${[...VALID_LANGUAGES].join(', ')}`,
      });
    }

    const limit = req.query.limit
      ? Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50)
      : 10;

    const { data, error } = await getLatestHeadlines(limit, language || 'en');

    if (error) {
      console.error('GET /api/news/headlines error:', error.message);
      return res.status(500).json({ error: 'Failed to fetch headlines.' });
    }

    return res.json({ headlines: data });
  } catch (err) {
    console.error('GET /api/news/headlines unexpected error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ─────────────────────────────────────────────────────────── */
/*  GET /api/news/:id                                          */
/* ─────────────────────────────────────────────────────────── */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Basic UUID-v4 format check
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return res.status(400).json({ error: 'Invalid article ID format.' });
    }

    const { data, error } = await getNewsById(id);

    if (error) {
      // Supabase returns error when .single() finds no rows
      if (error.code === 'PGRST116') {
        return res.status(404).json({ error: 'Article not found.' });
      }
      console.error(`GET /api/news/${id} error:`, error.message);
      return res.status(500).json({ error: 'Failed to fetch article.' });
    }

    return res.json({ article: data });
  } catch (err) {
    console.error('GET /api/news/:id unexpected error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ─────────────────────────────────────────────────────────── */
/*  POST /api/news                                             */
/* ─────────────────────────────────────────────────────────── */
router.post('/', async (req, res) => {
  try {
    const { articles } = req.body;

    if (!articles || !Array.isArray(articles) || articles.length === 0) {
      return res.status(400).json({
        error: 'Request body must contain a non-empty "articles" array.',
      });
    }

    // Validate each article has required fields
    const requiredFields = ['headline', 'summary', 'category', 'source', 'source_url', 'published_at'];
    for (const [i, article] of articles.entries()) {
      for (const field of requiredFields) {
        if (!article[field]) {
          return res.status(400).json({
            error: `Article at index ${i} is missing required field "${field}".`,
          });
        }
      }
      if (!VALID_CATEGORIES.has(article.category)) {
        return res.status(400).json({
          error: `Article at index ${i} has invalid category "${article.category}".`,
        });
      }
      if (article.language && !VALID_LANGUAGES.has(article.language)) {
        return res.status(400).json({
          error: `Article at index ${i} has invalid language "${article.language}".`,
        });
      }
    }

    const result = await insertNews(articles);

    if (result.errors.length > 0) {
      console.error('POST /api/news errors:', result.errors);
      return res.status(500).json({
        error: 'Some articles failed to insert.',
        details: result.errors,
        inserted: result.inserted,
        skipped: result.skipped,
      });
    }

    return res.status(201).json({
      message: `Successfully processed ${articles.length} article(s).`,
      inserted: result.inserted,
      skipped: result.skipped,
    });
  } catch (err) {
    console.error('POST /api/news unexpected error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;