/**
 * Search Controller
 * ─────────────────
 * Handles validation, error handling, and JSON formatting
 * for article search requests.
 */

import { searchArticles } from './searchService.js';

const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 100;
const DEFAULT_LIMIT = 20;
const MIN_LIMIT = 1;
const MAX_LIMIT = 50;

/**
 * GET /api/search?q=<query>&limit=<1..50>
 */
export async function searchNews(req, res) {
  try {
    const rawQuery = req.query.q;
    const rawLimit = req.query.limit;

    // Validate query parameter presence and type
    if (typeof rawQuery !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required.',
      });
    }

    const query = rawQuery.trim();

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Search query cannot be empty or whitespace only.',
      });
    }

    if (query.length < MIN_QUERY_LENGTH) {
      return res.status(400).json({
        success: false,
        error: `Search query must be at least ${MIN_QUERY_LENGTH} characters long.`,
      });
    }

    if (query.length > MAX_QUERY_LENGTH) {
      return res.status(400).json({
        success: false,
        error: `Search query must not exceed ${MAX_QUERY_LENGTH} characters.`,
      });
    }

    // Validate and bound optional limit parameter
    let limit = DEFAULT_LIMIT;
    if (rawLimit !== undefined) {
      if (typeof rawLimit !== 'string' || !/^-?\d+$/.test(rawLimit.trim())) {
        return res.status(400).json({
          success: false,
          error: `Query parameter "limit" must be an integer between ${MIN_LIMIT} and ${MAX_LIMIT}.`,
        });
      }

      const parsedLimit = parseInt(rawLimit.trim(), 10);
      limit = Math.min(Math.max(parsedLimit, MIN_LIMIT), MAX_LIMIT);
    }

    const { data, error } = await searchArticles(query, limit);

    if (error) {
      console.error('Search RPC failed:', error.message);
      return res.status(500).json({
        success: false,
        error: 'Failed to execute search query.',
      });
    }

    return res.json({
      success: true,
      query,
      totalResults: data.length,
      results: data,
    });
  } catch (err) {
    console.error('GET /api/search unexpected error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal server error.',
    });
  }
}
