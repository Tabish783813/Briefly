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
