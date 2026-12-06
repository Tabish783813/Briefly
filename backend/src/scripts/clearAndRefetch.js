/**
 * Clear all articles from Supabase and re-fetch with grounded AI summaries.
 * Run: node src/scripts/clearAndRefetch.js
 */

import dotenv from 'dotenv';
import supabase from '../config/supabase.js';
import { runFetchNews } from './runFetchNews.js';

dotenv.config();

async function clearAndRefetch() {
  console.log('🗑️  Deleting all existing articles from Supabase…');

  // Delete all rows (Supabase requires a filter, so we use is_active in (true, false))
  const { error } = await supabase
    .from('news_articles')
    .delete()
    .or('is_active.eq.true,is_active.eq.false');

  if (error) {
    console.error('❌  Failed to delete articles:', error.message);
    process.exit(1);
  }

  console.log('✅  All old articles deleted.\n');
  console.log('🔄  Now fetching fresh articles with grounded AI summaries…\n');

  await runFetchNews();
}

clearAndRefetch()
  .then(() => {
    console.log('\n✨  Clear & refetch complete!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌  Failed:', err);
    process.exit(1);
  });
