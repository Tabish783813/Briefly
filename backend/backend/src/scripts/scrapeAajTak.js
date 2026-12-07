import { scrapeAajTak } from "./scraper.js";
import supabase from "../config/supabase.js";

async function main() {
    try {
        const articles = await scrapeAajTak();

        if (articles.length === 0) {
            console.log("No valid articles found.");
            return;
        }

        // Deduplicate within the batch by headline before upserting
        const seen = new Set();
        const uniqueArticles = articles.filter((article) => {
            if (seen.has(article.headline)) return false;
            seen.add(article.headline);
            return true;
        });

        const { data: insertedData, error } = await supabase
            .from("news_articles")
            .upsert(uniqueArticles, {
                onConflict: "headline",
                ignoreDuplicates: true,
            })
            .select();

        if (error) {
            throw new Error(error.message);
        }

        const inserted = insertedData?.length ?? 0;
        const skipped = articles.length - inserted;

        console.log("\n========== SCRAPER RESULT ==========");
        console.log("Fetched:", articles.length);
        console.log("Inserted:", inserted);
        console.log("Skipped:", skipped);
        console.log("Errors:", []);
        console.log("====================================\n");
    } catch (error) {
        console.error("Aaj Tak scraper failed:", error.message);
        process.exitCode = 1;
    }
}

main();
