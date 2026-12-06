import { scrapeAajTak } from "./scraper.js";
import {
    fetchAllFromNewsAPI,
    deduplicateByTopic,
    filterNewArticlesByOriginalTitle,
    processArticle,
    sleep,
} from "./fetchNews&summarizeFunction.js";
import { insertNews } from "../services/newsService.js";

/**
 * Run the full fetch → rank → summarise → save pipeline.
 */
export async function runFetchNews() {
    const timestamp = new Date().toISOString();
    console.log(`\n${'═'.repeat(60)}`);
    console.log(`📰  Briefly News Agent — ${timestamp}`);
    console.log(`${'═'.repeat(60)}\n`);

    // ── STEP 1: Fetching
    // Fetch from NewsAPI (India + World)
    const newsApiArticles = await fetchAllFromNewsAPI();
    let allArticles = [...newsApiArticles];

    // Fetch from Aaj Tak scraper
    console.log('📂  Fetching: Aaj Tak');
    try {
        const aajTakArticles = await scrapeAajTak();
        const normalizedAajTak = aajTakArticles.map((a) => ({
            ...a,
            _source: 'Aaj Tak',
            source: { name: a.source || 'Aaj Tak' },
            url: a.source_url || '',
            urlToImage: a.image_url || null,
            publishedAt: a.published_at || new Date().toISOString(),
        }));
        allArticles.push(...normalizedAajTak);
        console.log(`  📥  Got ${normalizedAajTak.length} article(s) from Aaj Tak`);
    } catch (err) {
        console.error('  ❌  Aaj Tak fetch failed:', err.message);
    }

    if (allArticles.length === 0) {
        console.log('⏩  No articles fetched — nothing to process.');
        return;
    }

    // ── STEP 2: Deduplicate across both sources ───────────────────
    const uniqueArticles = deduplicateByTopic(allArticles);
    const dupes = allArticles.length - uniqueArticles.length;
    console.log(`\n🔍  Pool: ${allArticles.length} fetched → ${uniqueArticles.length} unique (${dupes} duplicates removed)`);

    // ── STEP 3: Filter out articles already in DB (original_title) ──
    const unseenArticles = await filterNewArticlesByOriginalTitle(uniqueArticles);
    const dbDupes = uniqueArticles.length - unseenArticles.length;
    console.log(`🗄️  DB check: ${uniqueArticles.length} → ${unseenArticles.length} new (${dbDupes} already in database)`);

    if (unseenArticles.length === 0) {
        console.log('⏩  All articles already exist in database — skipping AI summarisation.');
        return;
    }

    // ── STEP 4: AI summarise + categorise each ────────────────────
    console.log(`\n🤖  Summarising & categorising…`);
    console.log(`${'─'.repeat(40)}`);

    const processedArticles = [];
    let totalErrors = 0;

    for (let i = 0; i < unseenArticles.length; i++) {
        const raw = unseenArticles[i];
        try {
            console.log(`  🤖  (${i + 1}/${unseenArticles.length}): "${raw.title.substring(0, 60)}…"`);
            const articles = await processArticle(raw);
            console.log(`  📁  Category assigned: ${articles[0].category} (EN + HI)`);
            processedArticles.push(...articles);

            // Small delay between articles
            if (i < unseenArticles.length - 1) {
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