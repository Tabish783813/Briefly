/**
 * Search Service
 * ──────────────
 * Queries the dedicated search_articles table via the
 * Supabase PostgreSQL Full-Text Search RPC `search_briefly`.
 */

import supabase from '../config/supabase.js';

/**
 * Execute full-text search across articles using the `search_briefly` RPC.
 * @param {string} query – Validated search query text
 * @param {number} limit – Max number of results to return (1–50)
 * @returns {Promise<{ data: Array<Object>|null, error: Object|null }>}
 */
export async function searchArticles(query, limit = 20) {
  const { data, error } = await supabase.rpc('search_briefly', {
    query_text: query,
    result_limit: limit,
  });

  if (error) {
    return { data: null, error };
  }

  return { data: data || [], error: null };
}
