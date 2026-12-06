import axios from "axios";
import * as cheerio from "cheerio";
const BASE_URL = "https://www.aajtak.in";
const HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; Briefly)",
    "Accept": "text/html,application/xhtml+xml"
}

const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

function clean(value) {
    if (typeof value != "string") {
        return;
    }
    return value.replace(/\s+/g, " ").trim();
}

function absoluteUrl(url) {
    try {
        return new URL(url, BASE_URL).href;
    } catch {
        return null;
    }
}

async function discoverUrls() {
    const response = await axios.get(BASE_URL, {
        headers: HEADERS,
        timeout: 20000,
    });
    const $ = cheerio.load(response.data);
    const urls = new Set();

    //This block of code finds news article links from the Aaj Tak homepage 
    // and stores them in a collection called urls.
    $("a[href]").each((_, element) => {
        const href = $(element).attr("href");
        if (!href) return;

        const url = absoluteUrl(href);
        if (!url) return;

        const parsed = new URL(url);

        if (
            parsed.pathname.includes("/story/") &&
            !parsed.pathname.includes("/search/")
        ) {
            urls.add(url);
        }
    });

    return [...urls].slice(0, 20);
}

// Extract NewsArticle data from JSON-LD.
function extractJsonLd($) {
    let article = null;

    $('script[type="application/ld+json"]').each((_, element) => {
        try {
            const parsed = JSON.parse($(element).contents().text());

            const items = Array.isArray(parsed)
                ? parsed
                : [parsed, ...(parsed["@graph"] || [])];

            const match = items.find((item) => {
                const types = Array.isArray(item["@type"])
                    ? item["@type"]
                    : [item["@type"]];

                return types.some((type) =>
                    ["NewsArticle", "Article", "ReportageNewsArticle"].includes(type)
                );
            });

            if (match && !article) article = match;
        } catch {
            // Ignore malformed JSON-LD blocks.
        }
    });

    return article;
}

// Extract one article page.
async function scrapeArticle(url) {
    try {
        const response = await axios.get(url, {
            headers: HEADERS,
            timeout: 20000,
        });

        const $ = cheerio.load(response.data);

        const jsonLd = extractJsonLd($);

        const meta = (name) =>
            clean(
                $(`meta[property="${name}"]`).attr("content") ||
                $(`meta[name="${name}"]`).attr("content")
            );

        const title =
            meta("og:title") ||
            clean($("h1").first().text()) ||
            clean(jsonLd?.headline) ||
            clean($("title").first().text()) ||
            "";

        const description =
            clean(jsonLd?.description) ||
            meta("og:description") ||
            meta("description") ||
            "";

        const content =
            $("p")
                .map((_, el) => clean($(el).text()))
                .get()
                .find((text) => text && text.length > 40) || "";

        // Keep the article as long as meta description or paragraph exists
        if (!description && !content) return null;

        const fallbackTitle = description || content;
        const resolvedTitle =
            title ||
            (fallbackTitle.length > 100
                ? `${fallbackTitle.slice(0, 100).trim()}...`
                : fallbackTitle);

        let image =
            jsonLd?.image?.url ||
            (typeof jsonLd?.image === "string" ? jsonLd.image : null) ||
            meta("og:image");

        if (Array.isArray(jsonLd?.image)) {
            image = jsonLd.image[0]?.url || jsonLd.image[0] || image;
        }

        const publishedAt =
            jsonLd?.datePublished ||
            meta("article:published_time") ||
            null;

        return {
            title: resolvedTitle,
            description,
            content,
            source: "Aaj Tak",
            source_url: meta("og:url") || url,
            image_url: absoluteUrl(image),
            image_keyword: null,
            published_at:
                publishedAt && !Number.isNaN(Date.parse(publishedAt))
                    ? new Date(publishedAt).toISOString()
                    : new Date().toISOString(),
            is_active: true,
        };
    } catch (error) {
        console.error("Aaj Tak article error:", url, error.message);
        return null;
    }
}

// Main scraper.
export async function scrapeAajTak() {
    console.log("Starting Aaj Tak scraper...");

    const urls = await discoverUrls();

    console.log(`Discovered ${urls.length} article URLs`);

    const articles = [];

    for (const url of urls) {
        const article = await scrapeArticle(url);

        if (article) {
            articles.push(article);
            console.log("Extracted:", article.title);
        }

        // Avoid sending rapid requests.
        await sleep(1000);
    }

    console.log(`Scraping completed: ${articles.length} articles`);

    return articles;
}
