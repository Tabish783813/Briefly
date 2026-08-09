/**
 * Fetch News Agent
 * ────────────────
 * Automated AI-powered news pipeline for Briefly.
 *
 * Runs every hour from 6 AM → 9 PM (16 phases × 6 articles = 96/day).
 *
 * Pipeline:
 *   1. Fetches ~10 articles each from India & World via NewsAPI
 *   2. Deduplicates across both pools
 *   3. AI ranks and selects the 6 most important stories
 *   4. AI summarises each (~60 words) + assigns a category
 *   5. Fetches images from Unsplash
 *   6. Saves to Supabase via insertNews()
 *
 * Can also be run standalone:  npm run fetch-news
 */

import dotenv from 'dotenv';
import cron from 'node-cron';
import { GoogleGenAI } from '@google/genai';
import { insertNews } from '../services/newsService.js';

dotenv.config();

// ── API keys ──────────────────────────────────────────────────
const NEWS_API_KEY = process.env.NEWS_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

// ── Gemini client ─────────────────────────────────────────────
const genAI = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

// ── Rate-limit cooldown tracker (module-level, persists across calls) ──
const rateLimitedAt = new Map();          // modelName → Date.now() when 429 hit
const RATE_LIMIT_COOLDOWN_MS = 61_000;    // 61 seconds

function isModelAvailable(modelName) {
  const limitedAt = rateLimitedAt.get(modelName);
  if (!limitedAt) return true;
  if (Date.now() - limitedAt >= RATE_LIMIT_COOLDOWN_MS) {
    rateLimitedAt.delete(modelName);
    console.log(`  🔄  ${modelName} cooldown expired — available again`);
    return true;
  }
  return false;
}

function markRateLimited(modelName) {
  rateLimitedAt.set(modelName, Date.now());
}

// ── Model priority list ──────────────────────────────────────
const MODELS = [
  'gemini-3.5-flash',
  'gemini-3.1-flash-lite',
  'gemini-2.5-pro',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
];

// ── Fetch sources (only India & World) ───────────────────────
const FETCH_SOURCES = [
  { name: 'India', endpoint: 'everything', params: { q: 'India', sortBy: 'publishedAt', language: 'en' } },
  { name: 'World', endpoint: 'top-headlines', params: { category: 'general' } },
];

const MAX_ARTICLES_PER_SOURCE = 10;  // fetch 10 from each = ~20 article pool
const ARTICLES_PER_RUN = 6;          // AI picks the top 6

// ── Valid categories AI can assign ───────────────────────────
const VALID_CATEGORIES = [
  'India', 'World', 'Business', 'Technology',
  'Sports', 'Health', 'Politics', 'Entertainment',
];

/* ── Helpers ───────────────────────────────────────────────────── */

/**
 * Fetch articles from NewsAPI for a given source config.
 */
async function fetchFromNewsAPI(sourceConfig) {
  const { endpoint, params } = sourceConfig;
  const qs = new URLSearchParams({
    ...params,
    pageSize: String(MAX_ARTICLES_PER_SOURCE),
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
 * Generic Gemini call with model fallback (no grounding).
 * Used for ranking — doesn't need web search.
 */
async function callGemini(prompt) {
  if (!genAI) return null;

  for (const modelName of MODELS) {
    if (!isModelAvailable(modelName)) continue;

    try {
      const response = await genAI.models.generateContent({
        model: modelName,
        contents: prompt,
      });

      const text = response?.text?.trim();
      if (text) {
        console.log(`  🧠  AI responded via ${modelName}`);
        return text;
      }
    } catch (err) {
      const is429 = err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED');
      if (is429) {
        console.log(`  ⚠️  ${modelName} rate-limited — cooldown 61s`);
        markRateLimited(modelName);
      } else {
        console.log(`  ⚠️  ${modelName} failed — trying next…`);
      }
      continue;
    }
  }
  return null;
}

/**
 * Gemini call with grounding (tries grounding first, then without).
 * Used for summarization — benefits from web search.
 */
async function callGeminiWithGrounding(prompt) {
  if (!genAI) return null;

  for (const modelName of MODELS) {
    if (!isModelAvailable(modelName)) continue;

    // Try WITH grounding
    try {
      const response = await genAI.models.generateContent({
        model: modelName,
        contents: prompt,
        config: { tools: [{ googleSearch: {} }] },
      });

      const text = response?.text?.trim();
      if (text) {
        console.log(`  ✨  Summarised with ${modelName} + Search Grounding`);
        return text;
      }
    } catch (err) {
      const is429 = err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED');
      if (is429) {
        console.log(`  ⚠️  ${modelName} rate-limited — cooldown 61s`);
        markRateLimited(modelName);
        continue;
      }
      console.log(`  ⚠️  ${modelName} grounding failed — retrying without grounding…`);
    }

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
      const is429 = err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED');
      if (is429) {
        console.log(`  ⚠️  ${modelName} rate-limited — cooldown 61s`);
        markRateLimited(modelName);
      } else {
        console.log(`  ⚠️  ${modelName} failed — trying next model…`);
      }
      continue;
    }
  }
  return null;
}

/* ── AI: Rank articles by importance ───────────────────────────── */

/**
 * Send all article titles to AI → get back the top N ranked by importance.
 * Returns an array of 0-based indices of the selected articles.
 */
async function rankArticlesByImportance(articles, count = 6) {
  if (!genAI || articles.length <= count) {
    // Not enough articles to rank — return all indices
    return articles.map((_, i) => i);
  }

  const articleList = articles
    .map((a, i) => `${i + 1}. [${a._source}] "${a.title}" — ${a.description?.substring(0, 100)}`)
    .join('\n');

  const prompt = `You are a senior news editor deciding which stories make the front page.

Below are ${articles.length} news articles from India and World sources. Pick exactly ${count} that are the MOST important and newsworthy for a general audience. Prioritize:
- Breaking/developing stories over routine news
- Stories with wide impact (millions of people affected)
- Unique/exclusive stories over duplicates
- Mix of India and World — but allocate based on importance, not equally

ARTICLES:
${articleList}

RESPOND WITH ONLY the article numbers (1-indexed), one per line, in order of importance (most important first). No explanations, no other text.

Example response:
3
7
1
5
12
9`;

  console.log(`  📊  Asking AI to rank ${articles.length} articles → top ${count}…`);
  const response = await callGemini(prompt);

  if (!response) {
    console.log(`  ⚠️  AI ranking failed — using first ${count} articles`);
    return articles.slice(0, count).map((_, i) => i);
  }

  // Parse the response — extract numbers
  const indices = response
    .split('\n')
    .map(line => parseInt(line.trim(), 10))
    .filter(n => !isNaN(n) && n >= 1 && n <= articles.length)
    .map(n => n - 1)  // convert to 0-indexed
    .slice(0, count); // take only the requested count

  if (indices.length === 0) {
    console.log(`  ⚠️  Could not parse AI ranking — using first ${count} articles`);
    return articles.slice(0, count).map((_, i) => i);
  }

  console.log(`  ✅  AI selected ${indices.length} articles: [${indices.map(i => i + 1).join(', ')}]`);
  return indices;
}

/* ── AI: Summarise + Categorise ────────────────────────────────── */

/**
 * Summarise an article AND assign a category using Gemini with Search Grounding.
 * Returns { headline, summary, category }
 */
async function summariseAndCategorise(title, description, content) {
  if (!genAI) {
    return { headline: title, summary: trimToWords(description || title, 60), category: 'World' };
  }

  const sourceText = [title, description, content].filter(Boolean).join('. ');

  const prompt = `You are an elite news journalist and editor with 20 years of experience writing for viral publications.

Below is a BRIEF SNIPPET from a news article. It may be incomplete, truncated, or from a paywalled source.
You MUST use Google Search to find full coverage of this exact story from multiple news sources before writing anything. Read and understand the full context — do NOT rely only on the snippet below.

SNIPPET:
"""${sourceText}"""

INSTRUCTIONS:

1. RESEARCH FIRST: Search the web for this exact news story. Find the complete facts, key data points, quotes, and context from multiple sources.

2. CATEGORIZE: Assign exactly ONE primary category from this list:
   India, World, Business, Technology, Sports, Health, Politics, Entertainment
   Choose based on the story's primary topic. If it's about India AND a specific topic (e.g. Indian business), choose the more specific category (Business). If it's primarily about Indian domestic affairs, choose India.

3. WRITE THE HEADLINE:
   - ONE headline, under 12 words
   - It must create genuine curiosity or urgency — make someone stop scrolling
   - Never clickbait — it must be honest and specific
   - Use a hook: a surprising number, a human angle, or a tension

4. WRITE THE 60-WORD SUMMARY:
   - Exactly 60 words (±3 words tolerance)
   - Open with the most gripping fact, data point, or human detail you found from your research
   - Every sentence must earn its place — zero filler, zero generic phrases
   - Include at least 1 specific data point or statistic from your research
   - Mix short punchy sentences with one longer one for rhythm
   - End with a line that leaves the reader thinking or feeling something
   - Write as if explaining to a smart friend — clear, vivid, compelling
   - The summary must contain information BEYOND what the snippet provides

RESPOND IN THIS EXACT FORMAT (no markdown, no extra text):
CATEGORY: <category>
HEADLINE: <headline>
SUMMARY: <summary>
`;

  const text = await callGeminiWithGrounding(prompt);

  if (!text) {
    console.error('  ❌  All models exhausted — using raw description as fallback');
    return { headline: title, summary: trimToWords(description || title, 60), category: 'World' };
  }

  return parseGeminiOutput(text, title);
}

/**
 * Parse Gemini's structured output into headline, summary, and category.
 */
function parseGeminiOutput(text, fallbackHeadline) {
  const categoryMatch = text.match(/CATEGORY:\s*(.+?)(?:\n|$)/i);
  const headlineMatch = text.match(/HEADLINE:\s*(.+?)(?:\n|$)/i);
  const summaryMatch = text.match(/SUMMARY:\s*([\s\S]+)/i);

  const headline = headlineMatch ? headlineMatch[1].trim() : fallbackHeadline;
  const summary = summaryMatch ? summaryMatch[1].trim() : text.replace(/CATEGORY:.*\n?/i, '').replace(/HEADLINE:.*\n?/i, '').trim();

  // Validate category — default to 'World' if AI gives something unexpected
  let category = categoryMatch ? categoryMatch[1].trim() : 'World';
  if (!VALID_CATEGORIES.includes(category)) {
    // Try case-insensitive match
    const match = VALID_CATEGORIES.find(c => c.toLowerCase() === category.toLowerCase());
    category = match || 'World';
  }

  return { headline, summary, category };
}

/* ── Other helpers ─────────────────────────────────────────────── */

/**
 * Filter out articles that cover the same topic.
 */
function deduplicateByTopic(articles) {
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ── Main pipeline ─────────────────────────────────────────────── */

/**
 * Process a single article: AI summarise + categorise + fetch image.
 */
async function processArticle(raw) {
  // AI summarise + categorise → { headline, summary, category }
  const aiResult = await summariseAndCategorise(raw.title, raw.description, raw.content);

  const headline = aiResult.headline || raw.title.trim();
  const summary = aiResult.summary;
  const category = aiResult.category;

  const imageKeyword = extractImageKeyword(headline);
  const unsplashImage = await fetchUnsplashImage(imageKeyword);
  const imageUrl = unsplashImage || raw.urlToImage || null;

  return {
    headline,
    summary,
    category,
    source: raw.source?.name || 'Unknown',
    source_url: raw.url || '',
    image_url: imageUrl,
    image_keyword: imageKeyword,
    published_at: raw.publishedAt || new Date().toISOString(),
    is_active: true,
  };
}

/**
 * Run the full fetch → rank → summarise → save pipeline.
 */
export async function runFetchNews() {
  const timestamp = new Date().toISOString();
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`📰  Briefly News Agent — ${timestamp}`);
  console.log(`${'═'.repeat(60)}\n`);

  // Validate API keys
  if (!NEWS_API_KEY) {
    console.error('❌  NEWS_API_KEY is not set in .env — aborting fetch.');
    return;
  }

  // ── STEP 1: Fetch from India + World ──────────────────────────
  let allArticles = [];

  for (const source of FETCH_SOURCES) {
    console.log(`📂  Fetching: ${source.name}`);
    try {
      const articles = await fetchFromNewsAPI(source);
      // Tag each article with its source for the ranking prompt
      articles.forEach(a => { a._source = source.name; });
      allArticles.push(...articles);
      console.log(`  📥  Got ${articles.length} article(s) from ${source.name}`);
    } catch (err) {
      console.error(`  ❌  ${source.name} fetch failed:`, err.message);
    }
    await sleep(500);
  }

  if (allArticles.length === 0) {
    console.log('⏩  No articles fetched — nothing to process.');
    return;
  }

  // ── STEP 2: Deduplicate across both sources ───────────────────
  const uniqueArticles = deduplicateByTopic(allArticles);
  const dupes = allArticles.length - uniqueArticles.length;
  console.log(`\n🔍  Pool: ${allArticles.length} fetched → ${uniqueArticles.length} unique (${dupes} duplicates removed)`);

  // ── STEP 3: AI ranks top 6 by importance ──────────────────────
  const selectedIndices = await rankArticlesByImportance(uniqueArticles, ARTICLES_PER_RUN);
  const selectedArticles = selectedIndices.map(i => uniqueArticles[i]);

  console.log(`\n📋  Selected ${selectedArticles.length} articles for this hour:`);
  selectedArticles.forEach((a, i) => {
    console.log(`  ${i + 1}. [${a._source}] ${a.title.substring(0, 70)}…`);
  });

  // ── STEP 4: AI summarise + categorise each ────────────────────
  console.log(`\n🤖  Summarising & categorising…`);
  console.log(`${'─'.repeat(40)}`);

  const processedArticles = [];
  let totalErrors = 0;

  for (let i = 0; i < selectedArticles.length; i++) {
    const raw = selectedArticles[i];
    try {
      console.log(`  🤖  (${i + 1}/${selectedArticles.length}): "${raw.title.substring(0, 60)}…"`);
      const article = await processArticle(raw);
      console.log(`  📁  Category assigned: ${article.category}`);
      processedArticles.push(article);

      // Small delay between articles
      if (i < selectedArticles.length - 1) {
        await sleep(3000);
      }
    } catch (err) {
      console.error(`  ❌  Failed to process "${raw.title}":`, err.message);
      totalErrors++;
    }
  }

  // ── STEP 5: Save to database ──────────────────────────────────
  if (processedArticles.length > 0) {
    const result = await insertNews(processedArticles);
    console.log(`\n  ✅  Inserted: ${result.inserted} | ⏩ Skipped: ${result.skipped}`);

    if (result.errors.length > 0) {
      result.errors.forEach((e) => console.error(`  ❌  ${e}`));
      totalErrors += result.errors.length;
    }

    // Log category breakdown
    const catBreakdown = {};
    processedArticles.forEach(a => {
      catBreakdown[a.category] = (catBreakdown[a.category] || 0) + 1;
    });
    console.log(`  📊  Categories: ${Object.entries(catBreakdown).map(([k, v]) => `${k}(${v})`).join(' · ')}`);
  }

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`📊  Run complete — ${processedArticles.length} articles processed | ${totalErrors} error(s)`);
  console.log(`${'═'.repeat(60)}\n`);
}

/* ── Cron scheduler ────────────────────────────────────────────── */

/**
 * Start the hourly cron job: runs at the top of every hour from 6 AM to 9 PM.
 * 16 phases × 6 articles = 96 articles/day
 */
export function startNewsCron() {
  console.log('⏰  News agent scheduled — every hour from 6 AM to 9 PM');
  console.log(`🕐  Next run: top of the next hour`);

  // Run once immediately on startup (if within operating hours)
  const currentHour = new Date().getHours();
  if (currentHour >= 6 && currentHour <= 21) {
    console.log('▶️  Within operating hours — running initial fetch now…');
    runFetchNews().catch((err) => {
      console.error('❌  Initial news fetch failed:', err.message);
    });
  } else {
    console.log(`💤  Outside operating hours (${currentHour}:00) — waiting for 6 AM`);
  }

  // Hourly from 6 AM to 9 PM (hours 6-21)
  cron.schedule('0 6-21 * * *', async () => {
    console.log(`\n[CRON ${new Date().toISOString()}] 🔄  Hourly news fetch…`);
    try {
      await runFetchNews();
    } catch (err) {
      console.error('[CRON] ❌  News fetch failed:', err.message);
    }
  });
}

/* ── Standalone execution ──────────────────────────────────────── */

const isMainModule = process.argv[1]?.includes('fetchNews');
if (isMainModule) {
  runFetchNews()
    .then(() => {
      console.log('✨  Standalone fetch complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌  Standalone fetch failed:', err);
      process.exit(1);
    });
}
