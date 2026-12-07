/**
 * Fetch News Agent
 * ────────────────
 * Automated AI-powered news pipeline for Briefly.
 *
 * Runs every hour from 6 AM → 9 PM (16 phases × 6 articles = 96/day).
 *
 * Pipeline:
 *   1. Fetches ~10 articles from India & ~5 articles from World via NewsAPI
 *   2. Deduplicates across both pools
 *   3. AI ranks and selects the 6 most important stories
 *   4. AI summarises each (~60 words) + assigns a category
 *   5. Fetches images from Unsplash
 *   6. Saves to Supabase via insertNews()
 *
 * Can also be run standalone:  npm run fetch-news
 */

import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import supabase from '../config/supabase.js';

dotenv.config();

// ── API keys ──────────────────────────────────────────────────
const NEWS_API_KEY = process.env.NEWS_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

// ── Gemini client ─────────────────────────────────────────────
const genAI = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

function selectModel(models) {
  return models[0];
}

// ── Model priority list ──────────────────────────────────────
const MODELS = [
  'gemini-3.5-flash-lite',
];

// ── Fetch sources (only India & World) ───────────────────────
export const FETCH_SOURCES = [
  { name: 'India', endpoint: 'everything', params: { q: 'India', sortBy: 'publishedAt', language: 'en', pageSize: String(10) } },
  { name: 'World', endpoint: 'top-headlines', params: { category: 'general', sortBy: 'publishedAt', pageSize: String(5) } },
];

// ── Valid categories AI can assign ───────────────────────────
const VALID_CATEGORIES = [
  'India', 'World', 'Business', 'Technology',
  'Sports', 'Health', 'Politics', 'Entertainment',
];

/* ── Helpers ───────────────────────────────────────────────────── */

/**
 * Fetch articles from NewsAPI for a given source config.
 */
export async function fetchFromNewsAPI(sourceConfig) {
  const { endpoint, params } = sourceConfig;
  const qs = new URLSearchParams({
    ...params,
    apiKey: NEWS_API_KEY,
  });

  const url = `https://newsapi.org/v2/${endpoint}?${qs}`;
  const res = await fetch(url);

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`NewsAPI ${res.status}: ${body}`);
  }

  const json = await res.json();
  return (json.articles || []).filter(
    (a) => a.title && a.title !== '[Removed]' && a.description
  );
}

/**
 * Execute fetchFromNewsAPI function
 */
export async function fetchAllFromNewsAPI() {
  if (!NEWS_API_KEY) {
    console.warn('⚠️  NEWS_API_KEY is not set in .env — skipping NewsAPI.');
    return [];
  }

  const allArticles = [];

  for (const source of FETCH_SOURCES) {
    console.log(`📂  Fetching: ${source.name}`);
    try {
      const articles = await fetchFromNewsAPI(source);
      // Tag each article with its source for the ranking prompt
      articles.forEach((a) => { a._source = source.name; });
      allArticles.push(...articles);
      console.log(`  📥  Got ${articles.length} article(s) from ${source.name}`);
    } catch (err) {
      console.error(`  ❌  ${source.name} fetch failed:`, err.message);
    }
    await sleep(500);
  }

  return allArticles;
}

/**
 * Gemini call with grounding (tries grounding first, then without).
 * Used for summarization — benefits from web search.
 */
async function callGeminiWithGrounding(prompt) {
  if (!genAI) return null;
  const modelName = selectModel(MODELS);
  // // Try WITH grounding
  // try {
  //   const response = await genAI.models.generateContent({
  //     model: modelName,
  //     contents: prompt,
  //     config: { tools: [{ googleSearch: {} }] },
  //   });

  //   const text = response?.text?.trim();
  //   if (text) {
  //     console.log(`  ✨  Summarised with ${modelName} + Search Grounding`);
  //     return text;
  //   }
  // } catch (err) {
  //   console.error(`  ⚠️  ${modelName} error : ${JSON.parse(err.message || '{}').error?.message || err.message}`);
  //   console.log(`  ⚠️  ${modelName} failed with grounding`);
  // }

  // Try WITHOUT grounding
  try {
    const response = await genAI.models.generateContent({
      model: modelName,
      contents: prompt,
    });

    const text = response?.text?.trim();
    if (text) {
      console.log(`  ✨  Summarised with ${modelName} (no grounding)`);
      return text;
    }
  } catch (err) {
    console.error(`  ⚠️  ${modelName} error : ${JSON.parse(err.message || '{}').error?.message || err.message}`);
    console.log(`  ⚠️  ${modelName} failed without grounding`);
  }
  return null;
}

/* ── AI: Summarise + Categorise ────────────────────────────────── */

/**
 * Summarise an article in BOTH English and Hindi AND assign a category
 * using Gemini with Search Grounding.
 * Returns { category, en: { headline, summary }, hi: { headline, summary } }
 */
async function summariseAndCategorise(title, description, content) {
  if (!genAI) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const sourceText = [title, description, content].filter(Boolean).join('. ');

  const prompt = `You are an elite news journalist and editor with 20 years of experience writing for viral publications.

Below is a BRIEF SNIPPET from a news article (it may be in English or Hindi).
Read and understand the full context.

SNIPPET:
"""${sourceText}"""

INSTRUCTIONS:

1. RESEARCH FIRST: Search the web for this exact news story. Find the complete facts, key data points, quotes, and context from multiple sources.

2. CATEGORIZE: Assign exactly ONE primary category from this list:
   India, World, Business, Technology, Sports, Health, Politics, Entertainment
   Choose based on the story's primary topic. If it's about India AND a specific topic (e.g. Indian business), choose the more specific category (Business). If it's primarily about Indian domestic affairs, choose India.

3. WRITE BOTH ENGLISH AND HINDI VERSIONS:
   For BOTH versions:
   - Summary must be 50-70 words (±3 words tolerance)
   - Open with the most gripping fact, data point, or human detail you found from your research
   - Data and facts must be accurate
   - Every sentence must earn its place — zero filler, zero generic phrases
   - Include at least 1 specific data point or statistic from your research
   - End with a line that leaves the reader thinking or feeling something
   - Write as if explaining to a smart friend — clear, vivid, compelling
   - The Summary will be read by Indian Public so use english words which is generally used in india and don't use english words which is not common in india
   - Summary must sense logical, complete and easy to understand
   - People should get the clear picture of the article/event by reading the summary

   ENGLISH VERSION:
   - ONE headline, under 10-20 words
   - It must create genuine curiosity — make someone stop scrolling
   - Never clickbait — it must be honest and specific
   - It will be read by Indian Public so use english words which is generally used in india and don't use english words which is not common in india
   - Headline must sense logical, complete and easy to understand
   - People should get the clear picture of the article by reading the headline

   HINDI VERSION:
   - Write in natural, everyday Hindi (Devanagari script) that Indian readers easily understand.
   - Do not translate word-for-word awkwardly; make it read naturally like a top Hindi news brief.
   - ONE headline, under 10-20 words
   - It must create genuine curiosity — make someone stop scrolling
   - Never clickbait — it must be honest and specific
   - It will be read by Indian Public so use english words which is generally used in india and don't use english words which is not common in india
   - Headline must sense logical, complete and easy to understand
   - People should get the clear picture of the article by reading the headline

RESPOND IN THIS EXACT FORMAT (no markdown, no extra text):
CATEGORY: <category>
HEADLINE_EN: <english headline>
SUMMARY_EN: <english summary>
HEADLINE_HI: <hindi headline>
SUMMARY_HI: <hindi summary>
`;

  const text = await callGeminiWithGrounding(prompt);

  if (!text) {
    throw new Error('Gemini returned no response.');
  }

  return parseGeminiOutput(text);
}

/**
 * Parse Gemini's structured bilingual output into category, en, and hi objects.
 */
function parseGeminiOutput(text) {
  const categoryMatch = text.match(/CATEGORY:\s*(.+?)(?:\n|$)/i);
  const headlineEnMatch = text.match(/HEADLINE_EN:\s*(.+?)(?:\n|$)/i);
  const summaryEnMatch = text.match(/SUMMARY_EN:\s*([\s\S]*?)(?=\n\s*HEADLINE_HI:|$)/i);
  const headlineHiMatch = text.match(/HEADLINE_HI:\s*(.+?)(?:\n|$)/i);
  const summaryHiMatch = text.match(/SUMMARY_HI:\s*([\s\S]+)/i);

  const headlineEn = headlineEnMatch?.[1]?.trim() || '';
  const summaryEn = summaryEnMatch?.[1]?.trim() || '';
  const headlineHi = headlineHiMatch?.[1]?.trim() || '';
  const summaryHi = summaryHiMatch?.[1]?.trim() || '';

  // Validate category — default to 'World' if AI gives something unexpected
  let category = categoryMatch ? categoryMatch[1].replace(/[*`]/g, '').trim() : 'World';
  if (!VALID_CATEGORIES.includes(category)) {
    const match = VALID_CATEGORIES.find(c => c.toLowerCase() === category.toLowerCase());
    category = match || 'World';
  }

  return {
    category,
    en: { headline: headlineEn, summary: summaryEn },
    hi: { headline: headlineHi, summary: summaryHi },
  };
}

/* ── Main pipeline ─────────────────────────────────────────────── */

const __dirname = dirname(fileURLToPath(import.meta.url));
const NEWS_DATA_PATH = resolve(__dirname, '..', '..', 'news_data.json');

/**
 * Check existing original titles in Supabase (with local JSON fallback)
 * and return only articles not already stored.
 */
export async function filterNewArticlesByOriginalTitle(articles) {
  if (!Array.isArray(articles) || articles.length === 0) return [];

  const existingOriginalTitles = new Set();
  const existingHeadlines = new Set();
  let loadedFromSupabase = false;

  if (process.env.USE_LOCAL_DB !== 'true') {
    try {
      const { data, error } = await supabase
        .from('news_articles')
        .select('original_title, headline');

      if (!error && data) {
        for (const row of data) {
          if (row.original_title) existingOriginalTitles.add(row.original_title.trim());
          if (row.headline) existingHeadlines.add(row.headline.trim());
        }
        loadedFromSupabase = true;
      } else if (error) {
        console.warn('⚠️  Supabase duplicate check failed, using local fallback:', error.message);
      }
    } catch (err) {
      console.warn('⚠️  Supabase duplicate check error, using local fallback:', err.message);
    }
  }

  if (!loadedFromSupabase) {
    try {
      const raw = await readFile(NEWS_DATA_PATH, 'utf-8');
      const localArticles = JSON.parse(raw);
      for (const row of localArticles) {
        if (row.original_title) existingOriginalTitles.add(row.original_title.trim());
        if (row.headline) existingHeadlines.add(row.headline.trim());
      }
    } catch {
      // If local file doesn't exist yet, treat all incoming articles as new
    }
  }

  const seenInBatch = new Set();
  return articles.filter((article) => {
    const rawTitle = article.title?.trim();
    if (!rawTitle) return false;
    if (seenInBatch.has(rawTitle)) return false;
    if (existingOriginalTitles.has(rawTitle) || existingHeadlines.has(rawTitle)) {
      return false;
    }
    seenInBatch.add(rawTitle);
    return true;
  });
}

/**
 * Process a single article: AI summarise (EN + HI) + categorise + fetch image.
 * Returns an array of 2 article objects: [{ language: 'en', ... }, { language: 'hi', ... }].
 */
export async function processArticle(raw) {
  const title = raw.title;
  // AI summarise + categorise → { category, en: { headline, summary }, hi: { headline, summary } }
  const aiResult = await summariseAndCategorise(title, raw.description, raw.content);

  if (
    !aiResult.en?.headline ||
    !aiResult.en?.summary ||
    !aiResult.hi?.headline ||
    !aiResult.hi?.summary
  ) {
    throw new Error('Gemini output missing English or Hindi headline/summary.');
  }

  const category = aiResult.category;
  const imageKeyword = extractImageKeyword(aiResult.en.headline);
  const unsplashImage = await fetchUnsplashImage(imageKeyword);
  const imageUrl = unsplashImage || raw.urlToImage || null;

  const shared = {
    original_title: title.trim(),
    category,
    source: raw.source?.name || 'Unknown',
    source_url: raw.url || '',
    image_url: imageUrl,
    image_keyword: imageKeyword,
    published_at: raw.publishedAt || new Date().toISOString(),
    is_active: true,
  };

  return [
    {
      ...shared,
      language: 'en',
      headline: aiResult.en.headline,
      summary: aiResult.en.summary,
    },
    {
      ...shared,
      language: 'hi',
      headline: aiResult.hi.headline,
      summary: aiResult.hi.summary,
    },
  ];
}

/* ── Other helpers ─────────────────────────────────────────────── */

/**
 * Filter out articles that cover the same topic.
 */
export function deduplicateByTopic(articles) {
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'in', 'on', 'at',
    'to', 'for', 'of', 'with', 'by', 'from', 'as', 'and', 'or', 'but',
    'after', 'before', 'over', 'under', 'its', 'it', 'has', 'have', 'had',
    'be', 'been', 'being', 'will', 'would', 'could', 'should', 'may',
    'might', 'can', 'that', 'this', 'those', 'these', 'not', 'no',
    'says', 'said', 'new', 'how', 'what', 'why', 'who', 'when', 'where',
    'just', 'more', 'about', 'into', 'than', 'also', 'back', 'up',
  ]);

  function getKeywords(title) {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w));
  }

  function similarity(kwA, kwB) {
    if (kwA.length === 0 || kwB.length === 0) return 0;
    const setB = new Set(kwB);
    const shared = kwA.filter((w) => setB.has(w)).length;
    return shared / Math.min(kwA.length, kwB.length);
  }

  const unique = [];
  const keywordsCache = [];

  for (const article of articles) {
    const kw = getKeywords(article.title);
    const isDuplicate = keywordsCache.some((existing) => similarity(kw, existing) > 0.5);

    if (!isDuplicate) {
      unique.push(article);
      keywordsCache.push(kw);
    }
  }

  return unique;
}

/**
 * Fetch a relevant image URL from Unsplash.
 */
async function fetchUnsplashImage(keyword) {
  if (!UNSPLASH_ACCESS_KEY) return null;

  try {
    const qs = new URLSearchParams({
      query: keyword,
      per_page: '1',
      orientation: 'landscape',
      client_id: UNSPLASH_ACCESS_KEY,
    });

    const url = `https://api.unsplash.com/search/photos?${qs}`;
    const res = await fetch(url);

    if (!res.ok) return null;

    const json = await res.json();
    const photo = json.results?.[0];

    return photo?.urls?.regular || photo?.urls?.small || null;
  } catch (err) {
    console.error('  ⚠️  Unsplash fetch failed:', err.message);
    return null;
  }
}

function trimToWords(text, n) {
  const words = text.split(/\s+/);
  return words.slice(0, n).join(' ');
}

function extractImageKeyword(headline) {
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'in', 'on', 'at',
    'to', 'for', 'of', 'with', 'by', 'from', 'as', 'and', 'or', 'but',
    'after', 'before', 'over', 'under', 'its', 'it', 'has', 'have', 'had',
    'be', 'been', 'being', 'will', 'would', 'could', 'should', 'may',
    'might', 'can', 'that', 'this', 'those', 'these', 'not', 'no',
  ]);

  const words = headline
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w.toLowerCase()));

  return words.slice(0, 4).join(' ') || headline.split(/\s+/).slice(0, 3).join(' ');
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}