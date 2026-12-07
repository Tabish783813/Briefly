/**
 * News Service
 * ────────────
 * All Supabase queries for the news_articles table live here,
 * keeping routes thin and logic testable.
 *
 * Implements a local file-based database fallback (reading/writing to news_data.json)
 * if the Supabase database connection is down, the table does not exist,
 * or if USE_LOCAL_DB=true is specified in the environment variables.
 */

import supabase from '../config/supabase.js';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const NEWS_DATA_PATH = resolve(__dirname, '..', '..', 'news_data.json');
const USE_LOCAL_DB = process.env.USE_LOCAL_DB === 'true';

/* ── Local File DB Helpers ──────────────────────────────────── */

/**
 * Reads local articles and assigns stable UUID-like IDs based on the headlines.
 */
async function readLocalNews() {
  try {
    const raw = await readFile(NEWS_DATA_PATH, 'utf-8');
    const articles = JSON.parse(raw);

    articles.forEach((a) => {
      if (!a.id) {
        // Generate a stable, deterministic UUID based on the headline
        const hash = crypto.createHash('md5').update(a.headline).digest('hex');
        a.id = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
      }
      if (a.is_active === undefined) {
        a.is_active = true;
      }
      if (!a.language) {
        a.language = 'en';
      }
    });

    return articles;
  } catch (err) {
    console.error('❌ Failed to read local news_data.json:', err.message);
    return [];
  }
}

/**
 * Writes updated articles back to the local file.
 */
async function writeLocalNews(articles) {
  try {
    await writeFile(NEWS_DATA_PATH, JSON.stringify(articles, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('❌ Failed to write to local news_data.json:', err.message);
    return false;
  }
}

/* ── Queries ────────────────────────────────────────────────── */

/**
 * Fetch news articles, optionally filtered by category and language.
 * @param {string|null} category  – Category name (e.g. "India", "Business")
 * @param {number}      limit     – Max rows to return (default 20)
 * @param {string}      language  – Language code ("en" or "hi", default "en")
 * @returns {Promise<Object>}     – { data, error }
 */
export async function getAllNews(category = null, limit = 20, language = 'en') {
  if (!USE_LOCAL_DB) {
    try {
      let query = supabase
        .from('news_articles')
        .select('*')
        .eq('is_active', true)
        .eq('language', language)
        .order('published_at', { ascending: false })
        .limit(limit);

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;
      if (!error) {
        return { data, error: null };
      }

      if (error.message && (error.message.includes('news_articles') || error.message.includes('Could not find the table'))) {
        console.warn('⚠️ Supabase news_articles table not found. Falling back to local file database.');
      } else {
        throw error;
      }
    } catch (supabaseError) {
      console.error('🔌 Supabase fetch failed. Using local fallback:', supabaseError.message);
    }
  } else {
    console.log('💻 Using local file database for getAllNews');
  }

  // Fallback to local file database
  const localArticles = await readLocalNews();
  let filtered = localArticles.filter(
    (a) => a.is_active !== false && (a.language || 'en') === language
  );

  if (category) {
    filtered = filtered.filter((a) => a.category === category);
  }

  filtered.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
  return { data: filtered.slice(0, limit), error: null };
}

/**
 * Fetch a single article by its UUID.
 * @param {string} id
 * @returns {Promise<Object>} – { data, error }
 */
export async function getNewsById(id) {
  if (!USE_LOCAL_DB) {
    try {
      const { data, error } = await supabase
        .from('news_articles')
        .select('*')
        .eq('id', id)
        .single();

      if (!error) {
        return { data, error: null };
      }

      if (error.code === 'PGRST116') {
        return { data: null, error }; // Row not found is a valid db response
      }

      if (error.message && (error.message.includes('news_articles') || error.message.includes('Could not find the table'))) {
        // Missing table fallback
      } else {
        throw error;
      }
    } catch (supabaseError) {
      console.error('🔌 Supabase getById failed. Using local fallback:', supabaseError.message);
    }
  }

  // Fallback to local file database
  const localArticles = await readLocalNews();
  const article = localArticles.find((a) => a.id === id);

  if (!article) {
    return { data: null, error: { code: 'PGRST116', message: 'Article not found.' } };
  }

  return { data: article, error: null };
}

/**
 * Return the latest N headlines (for the ticker component).
 * @param {number} limit
 * @param {string} language – Language code ("en" or "hi", default "en")
 * @returns {Promise<Object>} – { data, error }
 */
export async function getLatestHeadlines(limit = 10, language = 'en') {
  if (!USE_LOCAL_DB) {
    try {
      const { data, error } = await supabase
        .from('news_articles')
        .select('id, headline, category, language, published_at')
        .eq('is_active', true)
        .eq('language', language)
        .order('published_at', { ascending: false })
        .limit(limit);

      if (!error) {
        return { data, error: null };
      }

      if (error.message && (error.message.includes('news_articles') || error.message.includes('Could not find the table'))) {
        // Missing table fallback
      } else {
        throw error;
      }
    } catch (supabaseError) {
      console.error('🔌 Supabase headlines failed. Using local fallback:', supabaseError.message);
    }
  }

  // Fallback to local file database
  const localArticles = await readLocalNews();
  const sorted = localArticles
    .filter((a) => a.is_active !== false && (a.language || 'en') === language)
    .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
    .slice(0, limit)
    .map((a) => ({
      id: a.id,
      headline: a.headline,
      headline_hindi: a.headline_hindi,
      category: a.category,
      language: a.language || 'en',
      published_at: a.published_at,
    }));

  return { data: sorted, error: null };
}

/* ── Aggregation ────────────────────────────────────────────── */

/**
 * Count articles per category for a given language.
 * @param {string} language – Language code ("en" or "hi", default "en")
 * @returns {Promise<Object>} – { data, error }
 */
export async function getCategoryStats(language = 'en') {
  if (!USE_LOCAL_DB) {
    try {
      const { data, error } = await supabase
        .from('news_articles')
        .select('category')
        .eq('is_active', true)
        .eq('language', language);

      if (!error) {
        const stats = data.reduce((acc, row) => {
          acc[row.category] = (acc[row.category] || 0) + 1;
          return acc;
        }, {});

        const formatted = Object.entries(stats)
          .map(([category, count]) => ({ category, count }))
          .sort((a, b) => a.category.localeCompare(b.category));

        return { data: formatted, error: null };
      }

      if (error.message && (error.message.includes('news_articles') || error.message.includes('Could not find the table'))) {
        // Missing table fallback
      } else {
        throw error;
      }
    } catch (supabaseError) {
      console.error('🔌 Supabase stats failed. Using local fallback:', supabaseError.message);
    }
  }

  // Fallback to local file database
  const localArticles = await readLocalNews();
  const activeArticles = localArticles.filter(
    (a) => a.is_active !== false && (a.language || 'en') === language
  );

  const stats = activeArticles.reduce((acc, row) => {
    acc[row.category] = (acc[row.category] || 0) + 1;
    return acc;
  }, {});

  const formatted = Object.entries(stats)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => a.category.localeCompare(b.category));

  return { data: formatted, error: null };
}

/* ── Mutations ──────────────────────────────────────────────── */

/**
 * Bulk-insert articles, silently skipping any whose headline or (original_title, language) already exists.
 * @param {Array<Object>} articles – Array of article objects
 * @returns {Promise<Object>}      – { inserted, skipped, errors }
 */
export async function insertNews(articles) {
  if (!Array.isArray(articles) || articles.length === 0) {
    return { inserted: 0, skipped: 0, errors: ['No articles provided.'] };
  }

  const normalizedArticles = articles.map((a) => ({
    ...a,
    language: a.language || 'en',
  }));

  const filterUnseen = (existingRows) => {
    const existingHeadlines = new Set();
    const existingOriginalLang = new Set();

    for (const row of existingRows || []) {
      if (row.headline) existingHeadlines.add(row.headline.trim());
      if (row.original_title) {
        existingOriginalLang.add(`${row.original_title.trim()}::${row.language || 'en'}`);
      }
    }

    const seenHeadlines = new Set();
    const seenOriginalLang = new Set();

    return normalizedArticles.filter((a) => {
      const headlineKey = a.headline?.trim();
      const origKey = a.original_title ? `${a.original_title.trim()}::${a.language}` : null;

      if (!headlineKey) return false;
      if (existingHeadlines.has(headlineKey) || seenHeadlines.has(headlineKey)) return false;
      if (origKey && (existingOriginalLang.has(origKey) || seenOriginalLang.has(origKey))) return false;

      seenHeadlines.add(headlineKey);
      if (origKey) seenOriginalLang.add(origKey);
      return true;
    });
  };

  if (!USE_LOCAL_DB) {
    try {
      const { data: existing, error: fetchError } = await supabase
        .from('news_articles')
        .select('headline, original_title, language');

      if (!fetchError) {
        const newArticles = filterUnseen(existing);
        const skipped = normalizedArticles.length - newArticles.length;

        if (newArticles.length === 0) {
          return { inserted: 0, skipped, errors: [] };
        }

        const { data: insertedData, error: insertError } = await supabase
          .from('news_articles')
          .insert(newArticles)
          .select();

        if (insertError) {
          throw insertError;
        }

        return { inserted: insertedData.length, skipped, errors: [] };
      }

      if (fetchError.message && (fetchError.message.includes('news_articles') || fetchError.message.includes('Could not find the table'))) {
        // Missing table fallback
      } else {
        throw fetchError;
      }
    } catch (supabaseError) {
      console.error('🔌 Supabase insert failed. Using local fallback:', supabaseError.message);
    }
  }

  // Fallback to local file database
  const localArticles = await readLocalNews();
  const newArticles = filterUnseen(localArticles);
  const skipped = normalizedArticles.length - newArticles.length;

  if (newArticles.length > 0) {
    newArticles.forEach((a) => {
      if (!a.id) {
        const hash = crypto.createHash('md5').update(a.headline).digest('hex');
        a.id = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
      }
      if (a.is_active === undefined) {
        a.is_active = true;
      }
    });

    const updatedArticles = [...localArticles, ...newArticles];
    const success = await writeLocalNews(updatedArticles);
    if (!success) {
      return { inserted: 0, skipped, errors: ['Failed to write to local database file.'] };
    }
  }

  return { inserted: newArticles.length, skipped, errors: [] };
}

/* ── Deletion ──────────────────────────────────────────────── */
/** Deleting articles older than 3 days */
export async function deleteOldArticles() {
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  if (!USE_LOCAL_DB) {
    try {
      const { count, error } = await supabase
        .from('news_articles')
        .delete({ count: 'exact' })
        .lt('published_at', threeDaysAgo);

      if (!error) {
        console.log(`🧹 Deleted ${count ?? 0} article(s) older than 3 days from Supabase.`);
        return { count: count ?? 0, error: null };
      }

      if (error.message && (error.message.includes('news_articles') || error.message.includes('Could not find the table'))) {
        console.warn('⚠️ Supabase table not found during deleteOldArticles. Falling back to local file DB.');
      } else {
        throw error;
      }
    } catch (supabaseError) {
      console.error('🔌 Supabase deleteOldArticles failed. Using local fallback:', supabaseError.message);
    }
  }

  // Fallback to local file database
  const localArticles = await readLocalNews();
  const threeDaysAgoTime = new Date(threeDaysAgo).getTime();

  const filtered = localArticles.filter((a) => {
    const pubTime = new Date(a.published_at).getTime();
    return !isNaN(pubTime) && pubTime >= threeDaysAgoTime;
  });

  const deletedCount = localArticles.length - filtered.length;
  if (deletedCount > 0) {
    await writeLocalNews(filtered);
    console.log(`🧹 Deleted ${deletedCount} article(s) older than 3 days from news_data.json.`);
  }

  return { count: deletedCount, error: null };
}