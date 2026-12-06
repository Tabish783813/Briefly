/* ── Cron scheduler ────────────────────────────────────────────── */

/**
 * Start the hourly cron job: runs at the top of every hour from 6 AM to 9 PM.
 * 16 phases × 6 articles = 96 articles/day
 */

import { runFetchNews } from './runFetchNews.js';
import cron from 'node-cron';
import { deleteOldArticles } from '../services/newsService.js';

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
    }, {
        timezone: 'Asia/Kolkata'
    });

    // Deleting 3 days old articles on 6 AM everyday
    cron.schedule('0 6 * * *', async () => {
        console.log(`\n[CRON ${new Date().toISOString()}] 🧹 Deleting articles older than 3 days`);
        try {
            await deleteOldArticles();
        } catch (err) {
            console.error('[CRON] ❌  Database cleanup failed:', err.message);
        }
    }, {
        timezone: 'Asia/Kolkata'
    });
}

/* ── Standalone execution ──────────────────────────────────────── */

const isMainModule = process.argv[1]?.includes('cron');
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