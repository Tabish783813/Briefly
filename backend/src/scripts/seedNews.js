/**
 * Seed News Script
 * ────────────────
 * Reads d:\Briefly\news_data.json and inserts all articles
 * into Supabase via the shared newsService.
 *
 * Usage:
 *   node src/scripts/seedNews.js
 *   npm run seed
 */

import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { insertNews } from '../services/newsService.js';

// Resolve the path to news_data.json (two levels up from backend/src/scripts/)
const __dirname = dirname(fileURLToPath(import.meta.url));
const NEWS_DATA_PATH = resolve(__dirname, '..', '..', 'news_data.json');

async function seed() {
  console.log('📂  Reading news data from:', NEWS_DATA_PATH);

  let articles;
  try {
    const raw = await readFile(NEWS_DATA_PATH, 'utf-8');
    articles = JSON.parse(raw);
  } catch (err) {
    console.error('❌  Failed to read or parse news_data.json:', err.message);
    process.exit(1);
  }

  console.log(`📰  Found ${articles.length} article(s). Inserting…\n`);

  const result = await insertNews(articles);

  console.log('─── Seed Results ───');
  console.log(`  ✅  Inserted : ${result.inserted}`);
  console.log(`  ⏩  Skipped  : ${result.skipped} (duplicate headlines)`);

  if (result.errors.length > 0) {
    console.log(`  ❌  Errors   :`);
    result.errors.forEach((e) => console.log(`       • ${e}`));
  }

  console.log('\n✨  Seeding complete.');
  process.exit(0);
}

seed();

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

