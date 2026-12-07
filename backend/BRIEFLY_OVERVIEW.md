# Briefly — Complete Project Documentation

> **AI-Powered News in 60 Words**
>
> *Automatically curated, AI-summarised news for the Indian general public.*

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Website Features](#2-website-features)
3. [News System](#3-news-system)
4. [AI Integration](#4-ai-integration)
5. [Backend Architecture](#5-backend-architecture)
6. [Frontend Architecture](#6-frontend-architecture)
7. [Database and Storage](#7-database-and-storage)
8. [External Services and APIs](#8-external-services-and-apis)
9. [Complete Data Flow](#9-complete-data-flow)
10. [Deployment and Hosting](#10-deployment-and-hosting)
11. [Project Folder Structure](#11-project-folder-structure)
12. [Current Limitations and Pending Work](#12-current-limitations-and-pending-work)
13. [Current Project Status](#13-current-project-status)

---

## 1. Project Introduction

### What Is Briefly?

Briefly is an **AI-powered news aggregation website** that delivers the most important stories from India and around the world, each summarised to approximately **60 words**. A fully automated backend agent fetches raw news articles from external sources, uses Google Gemini AI to rank, summarise, categorise, and enrich them with images, then publishes them to the website — all with zero human intervention.

### What Problem Does It Solve?

- News articles are long, repetitive, and time-consuming to read.
- Most Indian news apps are cluttered with clickbait and ads.
- There is no fully automated, AI-native short-news platform built specifically for the Indian market.

Briefly condenses each story into a concise ~60-word summary so readers can stay informed in seconds rather than minutes.

### Who Is the Target Audience?

- **Indian general public**, aged 18–45.
- Bilingual readers comfortable in **Hindi and/or English**.
- People who want to stay informed but have limited reading time.

### Primary Purpose

Serve as a **zero-touch, AI-automated news platform** that continuously fetches, summarises, and publishes concise news articles across multiple categories, available in both English and Hindi.

---

## 2. Website Features

### 2.1 AI-Summarised News Feed

| Aspect | Detail |
|---|---|
| **What it does** | Displays a vertical, scrollable list of news cards, each containing a headline, ~60-word AI-generated summary, category, source, timestamp, image, and a "Read More" link. |
| **User interaction** | Users scroll through the feed. Each card shows key information at a glance. Clicking "Read More" opens the original article in a new browser tab. |
| **How it works internally** | The `useNews` custom hook (`frontend/src/hooks/useNews.ts`) fetches articles from the backend API `GET /api/news`. Articles are rendered as styled cards in `App.tsx`. |
| **Responsible components** | **Frontend:** `App.tsx`, `useNews.ts` · **Backend:** `GET /api/news` route → `newsService.getAllNews()` |

### 2.2 Category Filtering

| Aspect | Detail |
|---|---|
| **What it does** | Provides a horizontally scrollable pill-based navigation bar at the top of the feed with nine category options: All, India, World, Business, Technology, Sports, Entertainment, Health, and Politics. |
| **User interaction** | Users tap/click a category pill. The feed instantly refreshes to show only articles in that category. An article count badge appears on each pill. |
| **How it works internally** | Clicking a category pill sets `activeCategory` state in `App.tsx`. The `useNews` hook re-fetches from `GET /api/news?category=<category>`. Category stats are fetched separately via `GET /api/news/categories/stats`. |
| **Responsible components** | **Frontend:** `App.tsx` (category nav), `constants.ts` (category list, colours, icons) · **Backend:** `GET /api/news?category=`, `GET /api/news/categories/stats` |

### 2.3 English ↔ Hindi Language Toggle

| Aspect | Detail |
|---|---|
| **What it does** | Provides an EN / हिन्दी toggle in the header. Switching to Hindi displays Hindi headlines and summaries where available. UI labels (e.g. category names, "Read More", empty/error states) also switch to Hindi. |
| **User interaction** | Click the "EN" or "हिन्दी" button in the header. |
| **How it works internally** | A `lang` state variable (`'en' | 'hi'`) controls which text fields are rendered. Articles with `headline_hindi` and `summary_hindi` fields display those values in Hindi mode; otherwise, the English text is shown. Category labels are translated via a local `getHindiCategoryLabel()` mapping function in `App.tsx`. |
| **Responsible components** | **Frontend:** `App.tsx` (toggle + rendering logic), `getHindiCategoryLabel()` |

> **Note:** Hindi content (`headline_hindi`, `summary_hindi`) is present only in the **fallback dataset** embedded in `constants.ts`. The backend AI pipeline currently generates English-only summaries. Hindi translation is **not yet implemented** in the automated pipeline.

### 2.4 Manual Feed Refresh

| Aspect | Detail |
|---|---|
| **What it does** | A circular refresh button in the header re-fetches the latest articles from the API. |
| **User interaction** | Click the refresh icon (↻) in the header. A toast notification confirms the refresh. |
| **How it works internally** | Calls `refreshNews()` from the `useNews` hook, which triggers a new API fetch. A 3-second toast notification is displayed using local state. |
| **Responsible components** | **Frontend:** `App.tsx` (button + toast), `useNews.ts` (`refreshNews`) |

### 2.5 Auto-Refresh (30-Minute Interval)

| Aspect | Detail |
|---|---|
| **What it does** | The frontend automatically re-fetches articles every 30 minutes without user action. |
| **How it works internally** | `useNews.ts` sets up a `setInterval` of 30 minutes (`AUTO_REFRESH_INTERVAL = 30 * 60 * 1000`) that calls `fetchNews()`. The interval is properly cleaned up when the component unmounts. |
| **Responsible components** | **Frontend:** `useNews.ts` |

### 2.6 Skeleton Loading State

| Aspect | Detail |
|---|---|
| **What it does** | While articles are loading, three animated skeleton placeholder cards are shown in place of real content. |
| **How it works internally** | When `loading` is `true` in `useNews`, `App.tsx` renders `.skeleton-card` elements with a CSS `pulse` animation. |
| **Responsible components** | **Frontend:** `App.tsx`, `App.css` |

### 2.7 Error & Empty States

| Aspect | Detail |
|---|---|
| **What it does** | If the API fails and no articles are available, an error message with a "Retry" button is shown. If the API succeeds but returns zero articles for the current filter, an empty-state message is shown. Both support Hindi. |
| **How it works internally** | Conditional rendering in `App.tsx` checks `error`, `loading`, and `articles.length`. |
| **Responsible components** | **Frontend:** `App.tsx` |

### 2.8 Fallback News Data

| Aspect | Detail |
|---|---|
| **What it does** | If the backend API is unreachable, the frontend falls back to a set of 10 hardcoded articles embedded in the source code. |
| **How it works internally** | `useNews.ts` catches fetch errors and loads `FALLBACK_NEWS_DATA` from `constants.ts`. These 10 articles include both English and Hindi text and cover multiple categories. |
| **Responsible components** | **Frontend:** `useNews.ts`, `constants.ts` (`FALLBACK_NEWS_DATA`) |

### 2.9 Relative Timestamps

| Aspect | Detail |
|---|---|
| **What it does** | Article timestamps are displayed as human-readable relative times (e.g. "2 hours ago", "3 days ago", "just now"). |
| **How it works internally** | `formatRelativeTime()` in `helpers.ts` computes the difference between the current time and `published_at`, returning appropriate relative strings. Dates older than 4 weeks show absolute dates in Indian locale (`en-IN`). |
| **Responsible components** | **Frontend:** `helpers.ts` |

### 2.10 Dark/Light Theme

| Aspect | Detail |
|---|---|
| **What it does** | The website defaults to a **dark theme** with a saffron (#ff6b35) accent colour, and automatically switches to a light theme if the user's OS/browser prefers light mode. |
| **How it works internally** | CSS custom properties in `index.css` define the dark theme by default. A `@media (prefers-color-scheme: light)` block overrides the colour tokens for light mode. There is no manual toggle — it is fully automatic based on system preference. |
| **Responsible components** | **Frontend:** `index.css` |

### 2.11 Responsive Design

| Aspect | Detail |
|---|---|
| **What it does** | News cards switch from a horizontal layout (image left, text right) on desktop to a vertical layout (image on top, text below) on mobile screens. |
| **How it works internally** | A `@media (max-width: 768px)` query in `App.css` changes `.news-card` to `flex-direction: column` and adjusts image sizing. |
| **Responsible components** | **Frontend:** `App.css` |

---

## 3. News System

### 3.1 How News Articles Are Collected

The backend runs an **automated AI news agent** (`backend/src/scripts/fetchNews.js`) that executes on a cron schedule. The pipeline:

1. **Fetches raw articles from NewsAPI** — two separate requests:
   - **India news:** `GET https://newsapi.org/v2/everything?q=India&sortBy=publishedAt&language=en&pageSize=10`
   - **World news:** `GET https://newsapi.org/v2/top-headlines?category=general&sortBy=publishedAt&pageSize=5`
2. Filters out articles with missing titles, removed titles (`[Removed]`), or missing descriptions.
3. Tags each article with its source pool name (`India` or `World`).

### 3.2 News Sources and APIs

| Source | API | Endpoint | What It Provides |
|---|---|---|---|
| NewsAPI | `newsapi.org/v2/everything` | India-focused | ~10 English articles about India, sorted by publication date |
| NewsAPI | `newsapi.org/v2/top-headlines` | Global/general | ~5 top headlines from around the world |

NewsAPI is the **sole news data source**. No RSS feeds, web scraping, or other news APIs are used.

### 3.3 India and International News Handling

- **India pool:** Fetched from the `everything` endpoint with `q=India`, yielding articles broadly related to India from any English-language source worldwide.
- **World pool:** Fetched from the `top-headlines` endpoint with `category=general`, yielding top global headlines.
- Both pools are **merged into one array** and then deduplicated together.
- The AI then assigns a fine-grained category (India, World, Business, Technology, Sports, Health, Politics, Entertainment) to each article during summarisation — the original India/World pool label is **not** used as the final category.

### 3.4 Article Categorisation

Categorisation is performed by **Google Gemini AI** during the summarisation step. The AI is instructed to choose **exactly one** category from:

| Category | Meaning |
|---|---|
| India | Indian domestic affairs |
| World | International relations, global affairs |
| Business | Markets, startups, economy |
| Technology | AI, gadgets, apps, science |
| Sports | Cricket, football, Olympics |
| Entertainment | Bollywood, OTT, music |
| Health | Medical news, wellness |
| Politics | Political events and policy |

The AI is told: *"If it's about India AND a specific topic (e.g. Indian business), choose the more specific category (Business). If it's primarily about Indian domestic affairs, choose India."*

If the AI returns an unrecognised category, the system falls back to `'World'`.

### 3.5 How Articles Are Stored and Retrieved

- **Primary storage:** Supabase PostgreSQL table `news_articles`.
- **Fallback storage:** Local `backend/news_data.json` file.
- Articles are inserted via `insertNews()` in `newsService.js`, which first checks for duplicates by headline.
- Articles are retrieved via `getAllNews()`, ordered by `published_at` descending, filtered to `is_active = true`.

### 3.6 Duplicate Handling

Duplicates are handled at **two levels**:

1. **Before AI processing (topic-level deduplication):**
   - `deduplicateByTopic()` in `fetchNews.js` compares article titles using keyword extraction and Jaccard-like similarity.
   - Titles sharing >50% of their significant keywords are considered duplicates.
   - Stop words are stripped; only words with >2 characters are compared.

2. **At database insertion time (headline-based deduplication):**
   - `insertNews()` in `newsService.js` queries existing headlines from the database.
   - Articles whose exact `headline` already exists are silently skipped.
   - In Supabase, a `UNIQUE INDEX idx_news_headline` enforces this at the database level.
   - In local file mode, a `Set` of existing headlines is used for the same check.

### 3.7 How News Is Displayed on the Frontend

Each article is rendered as a **news card** containing:

- **Image** — from Unsplash (fetched during processing), from the original article's image, or a fallback Unsplash URL.
- **Headline** — AI-rewritten or original title.
- **Summary** — AI-generated ~60-word summary.
- **Source name** — original publisher (e.g. "The Times of India").
- **Relative time** — e.g. "2 hours ago".
- **"Read More" link** — opens the original article URL in a new tab.

Cards are displayed in a single-column vertical feed, sorted by `published_at` (newest first).

---

## 4. AI Integration

### 4.1 Google Gemini API Integration

| Aspect | Detail |
|---|---|
| **SDK** | `@google/genai` npm package |
| **Model used** | `gemini-3.5-flash-lite` |
| **Authentication** | API key via `GEMINI_API_KEY` environment variable |
| **Client initialisation** | `new GoogleGenAI({ apiKey })` — created once at module load in `fetchNews.js` |

### 4.2 AI-Powered Article Ranking

**Function:** `rankArticlesByImportance(articles, count)`

- Sends all fetched article titles and descriptions to Gemini.
- Asks the AI to act as a *"senior news editor"* and pick the top 6 most important/newsworthy stories.
- The prompt prioritises:
  - Breaking/developing stories over routine news.
  - Stories with wide impact (millions affected).
  - Unique/exclusive stories over duplicates.
  - A mix of India and World — allocated by importance, not equally.
- The AI returns article numbers (1-indexed), parsed into 0-based indices.
- **Fallback:** If AI is unavailable or response cannot be parsed, the first 6 articles are used as-is.
- This step uses `callGemini()` (no grounding).

### 4.3 AI-Generated Article Summaries

**Function:** `summariseAndCategorise(title, description, content)`

- Sends the article's title, description, and content to Gemini with a detailed prompt.
- The prompt instructs the AI to:
  1. **Research the story** using Google Search grounding for complete facts.
  2. **Assign a category** from the predefined list.
  3. **Write a ~60-word summary** — data-driven, vivid, using simple English common in India.
  4. **Write a headline** — under 10–20 words, curiosity-driven but honest.
- The AI responds in a structured format (`CATEGORY: ... / HEADLINE: ... / SUMMARY: ...`), which is parsed by `parseGeminiOutput()`.
- This step uses `callGeminiWithGrounding()`.

### 4.4 AI Fallback Mechanisms

The system has multiple layers of fallback:

| Scenario | Fallback Behaviour |
|---|---|
| Gemini API key is not set (`GEMINI_API_KEY` missing) | Ranking skipped (all articles used). Summaries use the raw description trimmed to 60 words. Category defaults to `'World'`. |
| Grounding call fails (e.g. rate limit, API error) | Retries the same model **without grounding** (plain text generation). |
| Non-grounded call also fails | Returns `null`, triggering raw-description fallback with `'World'` category. |
| AI ranking response cannot be parsed | First N articles are used sequentially. |
| AI category output is invalid | Falls back to `'World'`. |

### 4.5 Google Search Grounding

- The summarisation step uses **Google Search grounding** (`tools: [{ googleSearch: {} }]`) to allow the AI to look up the latest facts about each story.
- This is specifically used for summarisation, **not** for ranking.
- If grounding fails (e.g. quota, model limitation), the system retries without grounding.

### 4.6 What AI Does NOT Do (Currently)

- **Hindi translation:** The AI pipeline does **not** generate Hindi summaries or headlines. Hindi content exists only in the hardcoded fallback dataset.
- **Personalisation:** There is no AI-driven personalised feed.
- **Sentiment analysis or topic tagging** beyond the single category assignment.

---

## 5. Backend Architecture

### 5.1 Framework and Structure

| Aspect | Detail |
|---|---|
| **Runtime** | Node.js |
| **Framework** | Express.js v4.21 |
| **Module system** | ES Modules (`"type": "module"`) |
| **Entry point** | `backend/src/index.js` |

### 5.2 API Endpoints

| Method | Endpoint | Purpose | Query Parameters |
|---|---|---|---|
| `GET` | `/api/health` | Health check — returns status, service name, timestamp, uptime | None |
| `GET` | `/api/news` | List articles (newest first), optionally filtered by category | `?category=India&limit=20` |
| `GET` | `/api/news/categories/stats` | Article count per category (for the category pill badges) | None |
| `GET` | `/api/news/headlines` | Latest headlines (id, headline, category, published_at) for ticker use | `?limit=10` |
| `GET` | `/api/news/:id` | Single article by UUID | None |
| `POST` | `/api/news` | Bulk-insert articles (used by the news agent internally) | Body: `{ articles: [...] }` |

### 5.3 Request Validation

- **Category validation:** Only the 8 predefined categories are accepted. Invalid categories return `400`.
- **Limit clamping:** `GET /api/news` clamps `limit` to `1–10000` (default: `1000`). `GET /api/news/headlines` clamps to `1–50` (default: `10`).
- **UUID validation:** `GET /api/news/:id` validates the ID against a UUID-v4 regex pattern.
- **POST body validation:** Each article in the `articles` array is checked for required fields: `headline`, `summary`, `category`, `source`, `source_url`, `published_at`. Category is validated against the allowed list.

### 5.4 Controllers, Services, and Scripts

| Layer | File | Responsibility |
|---|---|---|
| **Routes** | `src/routes/news.js` | HTTP endpoint definitions, request validation, response formatting |
| **Service** | `src/services/newsService.js` | All database operations (Supabase queries + local file fallback) |
| **Config** | `src/config/supabase.js` | Supabase client initialisation |
| **Script** | `src/scripts/fetchNews.js` | AI news pipeline + cron scheduler |
| **Script** | `src/scripts/seedNews.js` | One-time seed of `news_data.json` into Supabase |
| **Script** | `src/scripts/clearAndRefetch.js` | Wipes all Supabase articles and runs a fresh fetch |

### 5.5 Error Handling

- **Route-level:** Each route handler is wrapped in `try/catch`. Errors return a `500` JSON response with an error message.
- **Global 404 handler:** Unknown routes return `{ error: 'Route not found.' }` with a `404` status.
- **Global error handler:** Unhandled errors are caught by Express middleware, logged, and return a `500` JSON response.
- **Service-level:** Supabase errors are caught individually. If the table doesn't exist or Supabase is unreachable, the service silently falls back to the local JSON file.
- **Script-level:** Individual article processing failures are caught and logged but don't stop the pipeline — remaining articles continue processing.

### 5.6 Scheduled Tasks and Automation

| Schedule | Timezone | Task | Description |
|---|---|---|---|
| `0 6-21 * * *` (hourly, 6 AM–9 PM) | `Asia/Kolkata` | `runFetchNews()` | Full pipeline: fetch → deduplicate → AI rank → AI summarise → fetch images → save to DB |
| `0 6 * * *` (daily at 6 AM) | `Asia/Kolkata` | `deleteOldArticles()` | Deletes articles older than 3 days from the database |
| On server startup (if 6 AM–9 PM) | `Asia/Kolkata` | `runFetchNews()` | Runs an immediate fetch on server boot if within operating hours |

**Cron library:** `node-cron` v3.0.3

**Expected output:** 16 hourly runs × 6 articles per run = **~96 articles per day**.

### 5.7 NPM Scripts

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `node --watch src/index.js` | Start dev server with file watching |
| `npm start` | `node src/index.js` | Start production server |
| `npm run fetch-news` | `node src/scripts/fetchNews.js` | Run one fetch pipeline manually (standalone) |
| `npm run seed` | `node src/scripts/seedNews.js` | Seed `news_data.json` into Supabase |

---

## 6. Frontend Architecture

### 6.1 Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| React | 19.2.6 | UI library |
| TypeScript | 6.0.3 | Type-safe JavaScript |
| Vite | 8.0.12 | Build tool and dev server |
| ESLint | 10.3.0 | Code linting |

No state management library (Redux, Zustand, etc.) is used — the app relies entirely on React's built-in `useState` and `useEffect` hooks.

No routing library (React Router) is used — the entire app is a **single-page, single-view** application.

### 6.2 Main Pages and Components

The entire frontend is a **single page** rendered by `App.tsx`. There is no multi-page routing. The app is structured into logical sections within this one component:

| Section | Description |
|---|---|
| **Header** (`.glass-header`) | Brand logo + "AI News" badge, last-updated timestamp, refresh button, language toggle |
| **Category Nav** (`.category-nav`) | Horizontally scrollable pill buttons for filtering by category |
| **Feed Container** (`.feed-container`) | Main content area — shows skeleton loaders, error/empty states, or the articles list |
| **Article Cards** (`.news-card`) | Individual news cards with image, headline, summary, source, time, and "Read More" link |
| **Footer** (`.app-footer`) | Copyright and tagline |

### 6.3 Custom Hooks

**`useNews(activeCategory: string)`** — `frontend/src/hooks/useNews.ts`

The core data-fetching hook. Returns:

| Property | Type | Description |
|---|---|---|
| `articles` | `Article[]` | Current list of articles |
| `loading` | `boolean` | Whether a fetch is in progress |
| `error` | `string | null` | Error message if fetch failed |
| `lastUpdated` | `Date | null` | When articles were last fetched |
| `refreshNews` | `() => void` | Manually trigger a re-fetch |

**Behaviour:**
- Fetches articles on mount and whenever `activeCategory` changes.
- Auto-refreshes every 30 minutes via `setInterval`.
- On API failure, loads `FALLBACK_NEWS_DATA` from `constants.ts`.

### 6.4 Utility Modules

**`frontend/src/utils/constants.ts`**

| Export | Purpose |
|---|---|
| `API_BASE_URL` | Backend API base URL (from `VITE_API_BASE_URL` env var, defaults to `'/api'`) |
| `CATEGORIES` | Array of 9 category strings (`['All', 'India', 'World', ...]`) |
| `CATEGORY_COLORS` | Hex colour for each category |
| `CATEGORY_ICONS` | Emoji icon for each category |
| `FALLBACK_NEWS_DATA` | 10 hardcoded articles (English + Hindi) used when the API is down |

**`frontend/src/utils/helpers.ts`**

| Export | Purpose |
|---|---|
| `formatRelativeTime(iso)` | Converts ISO date to "2 hours ago" etc. |
| `countWords(text)` | Counts words in a string (defined but not currently used in the app) |
| `getCategoryColor(cat)` | Returns the hex colour for a category |
| `getCategoryIcon(cat)` | Returns the emoji for a category |
| `getArticleImage(keyword)` | Maps image keywords to curated Unsplash URLs; falls back to a generic news image |

### 6.5 API Communication

- The frontend uses the browser's native **`fetch()` API** — no Axios or other HTTP library.
- In development, Vite's dev server **proxies** `/api` requests to `http://localhost:3001` (configured in `vite.config.js`).
- In production, **Vercel rewrites** route `/api/:path*` to `https://briefly-production.up.railway.app/api/:path*` (configured in `vercel.json`).

### 6.6 Styling and UI

- **CSS approach:** Plain CSS with CSS custom properties (no Tailwind, no CSS-in-JS, no SCSS).
- **Design system:** Dark-mode-first with a saffron (#ff6b35) accent. Glass-morphism effects using `backdrop-filter: blur()`.
- **Typography:** Google Fonts — **Inter** (body) and **Outfit** (headlines/display).
- **Animations:** CSS `@keyframes` for skeleton pulse, toast slide-in, and logo glow.
- **Responsiveness:** Mobile breakpoint at 768px switches card layout from horizontal to vertical.

---

## 7. Database and Storage

### 7.1 Supabase Integration

| Aspect | Detail |
|---|---|
| **Service** | Supabase (hosted PostgreSQL + REST API) |
| **Client library** | `@supabase/supabase-js` v2.49 |
| **Authentication** | Uses `SUPABASE_SERVICE_ROLE_KEY` (preferred) or `SUPABASE_ANON_KEY` |
| **Initialisation** | `backend/src/config/supabase.js` — sanitises env vars, creates and exports a single client |

### 7.2 Database Table: `news_articles`

```sql
CREATE TABLE news_articles (
  id             UUID          DEFAULT gen_random_uuid() PRIMARY KEY,
  headline       TEXT          NOT NULL,
  summary        TEXT          NOT NULL,
  category       TEXT          NOT NULL CHECK (category IN (
                     'India', 'World', 'Business', 'Technology',
                     'Sports', 'Entertainment', 'Health', 'Politics'
                 )),
  source         TEXT          NOT NULL,
  source_url     TEXT          NOT NULL,
  image_url      TEXT,
  image_keyword  TEXT,
  published_at   TIMESTAMPTZ   NOT NULL,
  created_at     TIMESTAMPTZ   DEFAULT NOW(),
  is_active      BOOLEAN       DEFAULT TRUE
);
```

**Indexes:**

| Index | Column(s) | Purpose |
|---|---|---|
| `idx_news_category` | `category` | Fast category filtering |
| `idx_news_published` | `published_at DESC` | Fast ordering by publication date |
| `idx_news_headline` | `headline` (UNIQUE) | Duplicate prevention |

### 7.3 JSON Fallback Mechanism

The `newsService.js` implements a **local file database** fallback using `backend/news_data.json`.

**When the fallback activates:**

1. `USE_LOCAL_DB=true` is set in `.env` (forced local mode).
2. Supabase is unreachable (connection error).
3. The `news_articles` table does not exist in Supabase.

**How it works:**

- **Reading:** `readLocalNews()` reads and parses `news_data.json`. Articles without an `id` get a deterministic UUID generated from an MD5 hash of the headline. Articles without `is_active` default to `true`.
- **Writing:** `writeLocalNews()` overwrites the file with the updated array.
- **Deduplication:** On insert, existing headlines are collected into a `Set` and new articles with matching headlines are skipped.
- **Deletion:** `deleteOldArticles()` filters out articles older than 3 days and rewrites the file.

**Current state of `news_data.json`:** Contains **118 articles** (~141 KB). These are real articles that were fetched and processed by the AI pipeline.

### 7.4 Data Synchronisation

- The backend always **tries Supabase first**, then falls back to the local JSON file.
- There is no synchronisation between Supabase and the local file — they are independent storage backends.
- The `seedNews.js` script can be used to one-time import `news_data.json` into Supabase.

---

## 8. External Services and APIs

### 8.1 NewsAPI (`newsapi.org`)

| Aspect | Detail |
|---|---|
| **Purpose** | Primary source of raw news articles |
| **Endpoints used** | `/v2/everything` (India), `/v2/top-headlines` (World) |
| **Authentication** | API key via `NEWS_API_KEY` env var |
| **Data returned** | Title, description, content snippet, source name, URL, image URL, publication date |
| **Called by** | `fetchFromNewsAPI()` in `fetchNews.js` |

### 8.2 Google Gemini AI (`@google/genai`)

| Aspect | Detail |
|---|---|
| **Purpose** | Article ranking, summarisation, categorisation, and headline generation |
| **Model** | `gemini-3.5-flash-lite` |
| **Features used** | Text generation, Google Search grounding |
| **Authentication** | API key via `GEMINI_API_KEY` env var |
| **Called by** | `callGemini()` and `callGeminiWithGrounding()` in `fetchNews.js` |

### 8.3 Supabase

| Aspect | Detail |
|---|---|
| **Purpose** | Primary database (PostgreSQL) and REST API for article storage and retrieval |
| **Authentication** | `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_ANON_KEY`) |
| **Called by** | `newsService.js` (all CRUD operations) |

### 8.4 Unsplash (`api.unsplash.com`)

| Aspect | Detail |
|---|---|
| **Purpose** | Fetch relevant article images based on headline keywords |
| **Endpoint** | `GET /search/photos?query=<keyword>&per_page=1&orientation=landscape` |
| **Authentication** | `UNSPLASH_ACCESS_KEY` env var |
| **Called by** | `fetchUnsplashImage()` in `fetchNews.js` |
| **Image selection** | First result from the search, preferring `regular` size, falling back to `small` |
| **Fallback** | If Unsplash fails or key is missing, the original article's `urlToImage` is used. Frontend has an additional fallback to curated Unsplash URLs mapped by keyword in `helpers.ts`. |

### 8.5 Google Fonts (Frontend)

| Aspect | Detail |
|---|---|
| **Purpose** | Load Inter and Outfit typefaces for the UI |
| **Loaded via** | `<link>` tags in `frontend/index.html` |

### Summary of All External Services

| Service | Component | Required? |
|---|---|---|
| NewsAPI | Backend (fetchNews.js) | Yes — sole news source |
| Google Gemini | Backend (fetchNews.js) | Optional — degrades gracefully without it |
| Supabase | Backend (newsService.js) | Optional — falls back to local JSON |
| Unsplash | Backend (fetchNews.js) | Optional — falls back to article's own image |
| Google Fonts | Frontend (index.html) | Optional — system fonts are the fallback |

---

## 9. Complete Data Flow

### 9.1 Article Journey: End-to-End

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CRON TRIGGER                                │
│  Every hour from 6 AM to 9 PM IST (+ on server startup)            │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 1: FETCH RAW ARTICLES                                        │
│                                                                     │
│  NewsAPI /v2/everything?q=India  ──► ~10 articles (India pool)      │
│  NewsAPI /v2/top-headlines       ──► ~5 articles  (World pool)      │
│                                                                     │
│  Filter out: missing titles, [Removed] titles, missing descriptions │
│  Tag each article with its pool name (_source: 'India' | 'World')   │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 2: DEDUPLICATE                                                │
│                                                                     │
│  deduplicateByTopic() ──► keyword extraction + similarity check     │
│  Removes articles with >50% keyword overlap                         │
│  Typically: 15 fetched → ~12 unique                                 │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 3: AI RANKING                                                 │
│                                                                     │
│  Gemini (gemini-3.5-flash-lite) ranks all unique articles           │
│  Selects top 6 by importance / newsworthiness                       │
│  Fallback: first 6 articles if AI unavailable                       │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 4: AI SUMMARISE + CATEGORISE (per article)                    │
│                                                                     │
│  For each of the 6 selected articles:                               │
│    ├── Gemini with Google Search grounding                          │
│    │     ├── Research the story online                               │
│    │     ├── Write ~60-word summary                                  │
│    │     ├── Write 10-20 word headline                               │
│    │     └── Assign one of 8 categories                              │
│    │                                                                 │
│    ├── Fallback: Gemini without grounding                            │
│    └── Fallback: Raw description trimmed to 60 words, category=World│
│                                                                     │
│  3-second delay between articles to respect rate limits              │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 5: FETCH IMAGES                                               │
│                                                                     │
│  For each article:                                                  │
│    ├── Extract 4 keywords from headline (stop words removed)        │
│    ├── Search Unsplash for a landscape photo matching keywords      │
│    ├── Fallback: use original article's urlToImage                  │
│    └── Fallback: null (frontend uses curated map or default image)  │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 6: SAVE TO DATABASE                                           │
│                                                                     │
│  insertNews(articles) in newsService.js                             │
│    ├── Check for duplicate headlines in DB                          │
│    ├── Skip articles whose headline already exists                  │
│    ├── Insert new articles into Supabase                            │
│    └── Fallback: append to news_data.json                           │
│                                                                     │
│  Each saved article contains:                                       │
│    headline, summary, category, source, source_url,                 │
│    image_url, image_keyword, published_at, is_active                │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│  FRONTEND DISPLAY                                                   │
│                                                                     │
│  useNews hook fetches GET /api/news (or /api/news?category=X)       │
│  Articles rendered as cards: image + headline + summary + meta      │
│  Auto-refreshes every 30 minutes                                    │
│  Fallback: hardcoded FALLBACK_NEWS_DATA if API unreachable          │
└─────────────────────────────────────────────────────────────────────┘
```

### 9.2 Daily Cleanup Flow

```
[CRON: 6 AM daily] → deleteOldArticles()
  ├── Calculate 3-day threshold
  ├── DELETE FROM news_articles WHERE published_at < threshold
  └── Fallback: filter news_data.json and rewrite file
```

---

## 10. Deployment and Hosting

### 10.1 Frontend Hosting

| Aspect | Detail |
|---|---|
| **Platform** | **Vercel** |
| **Build tool** | Vite (`vite build`) |
| **Build output** | `frontend/dist/` |
| **Configuration file** | `frontend/vercel.json` |

### 10.2 Backend Hosting

| Aspect | Detail |
|---|---|
| **Platform** | **Railway** |
| **Production URL** | `https://briefly-production.up.railway.app` |
| **Start command** | `node src/index.js` |

### 10.3 API Proxy Configuration

In production, the frontend (on Vercel) proxies API requests to the backend (on Railway):

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://briefly-production.up.railway.app/api/:path*"
    }
  ]
}
```

In development, Vite's dev server proxies `/api` to `http://localhost:3001`:

```js
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:3001',
      changeOrigin: true,
    },
  },
}
```

### 10.4 CORS Configuration

The backend uses `cors()` middleware with **no origin restrictions** (all origins are allowed). The `CLIENT_URL` environment variable is logged but not used for CORS filtering in the current implementation.

### 10.5 Environment Variable Requirements

**Backend (`backend/.env`):**

| Variable | Required | Purpose |
|---|---|---|
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes (or service role key) | Supabase anonymous API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Recommended | Supabase service role key (preferred over anon key) |
| `PORT` | No (default: `3001`) | Express server port |
| `NODE_ENV` | No (default: `development`) | Environment mode |
| `USE_LOCAL_DB` | No (default: `false`) | Force local JSON file storage instead of Supabase |
| `CLIENT_URL` | No (default: `http://localhost:5173`) | Logged frontend URL (not enforced for CORS) |
| `GEMINI_API_KEY` | No (degrades gracefully) | Google Gemini API key for AI features |
| `NEWS_API_KEY` | Yes (for fetching) | NewsAPI key for article fetching |
| `UNSPLASH_ACCESS_KEY` | No (degrades gracefully) | Unsplash API key for article images |

**Frontend:**

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | No (default: `'/api'`) | Backend API base URL |

> **Security Note:** The `.env` file is listed in `.gitignore` and should never be committed. API keys shown in `.env.example` are placeholders.

---

## 11. Project Folder Structure

```
d:\Briefly\
│
├── backend/                          # Express.js API server
│   ├── src/
│   │   ├── config/
│   │   │   └── supabase.js           # Supabase client initialisation + table DDL docs
│   │   ├── routes/
│   │   │   └── news.js               # All /api/news/* endpoint definitions
│   │   ├── scripts/
│   │   │   ├── fetchNews.js          # AI news pipeline + cron scheduler (core engine)
│   │   │   ├── seedNews.js           # Seed news_data.json → Supabase
│   │   │   └── clearAndRefetch.js    # Wipe DB + fresh AI fetch
│   │   ├── services/
│   │   │   └── newsService.js        # Database operations (Supabase + JSON fallback)
│   │   └── index.js                  # Express app entry point, middleware, server start
│   │
│   ├── news_data.json                # Local JSON fallback database (118 articles)
│   ├── .env                          # Environment variables (gitignored)
│   ├── .env.example                  # Template for environment variables
│   ├── package.json                  # Backend dependencies & scripts
│   └── package-lock.json
│
├── frontend/                         # React + TypeScript + Vite SPA
│   ├── public/
│   │   ├── favicon.svg               # Lightning bolt SVG favicon
│   │   └── icons.svg                 # Additional SVG icons
│   ├── src/
│   │   ├── assets/
│   │   │   ├── hero.png              # Hero image asset
│   │   │   ├── react.svg             # React logo (Vite default)
│   │   │   └── vite.svg              # Vite logo (Vite default)
│   │   ├── hooks/
│   │   │   └── useNews.ts            # Custom hook: fetch, cache, auto-refresh articles
│   │   ├── utils/
│   │   │   ├── constants.ts          # API URL, categories, colours, icons, fallback data
│   │   │   └── helpers.ts            # Relative time, category colours/icons, image map
│   │   ├── App.tsx                   # Main (and only) page component
│   │   ├── App.css                   # Component styles, cards, skeleton, responsive
│   │   ├── index.css                 # Global styles, theme variables, dark/light mode
│   │   ├── main.tsx                  # React entry point, renders <App />
│   │   └── vite-env.d.ts             # Vite TypeScript env declarations
│   │
│   ├── vercel.json                   # Vercel rewrite rules (API proxy to Railway)
│   ├── vite.config.js                # Vite config with dev proxy to localhost:3001
│   ├── index.html                    # HTML shell (loads Google Fonts + React app)
│   ├── eslint.config.js              # ESLint configuration
│   ├── tsconfig.json                 # TypeScript root config
│   ├── tsconfig.app.json             # TypeScript app config
│   ├── tsconfig.node.json            # TypeScript Node config
│   ├── package.json                  # Frontend dependencies & scripts
│   └── package-lock.json
│
├── .gitignore                        # Ignores .env files and node_modules
├── PRD.md                            # Product Requirements Document (planning reference)
├── Briefly_PRD_v1.0.docx             # PRD in Word format
├── keys.docx                         # Key references document
└── BRIEFLY_OVERVIEW.md               # ← This documentation file
```

---

## 12. Current Limitations and Pending Work

### 12.1 Incomplete / Not Yet Implemented Features

| Feature | Status | Notes |
|---|---|---|
| **Hindi AI summaries** | ❌ Not implemented | The PRD calls for Hindi summaries generated by AI. The frontend has a language toggle and supports `headline_hindi` / `summary_hindi` fields, but the backend pipeline only generates English text. Hindi content exists only in the hardcoded fallback data. |
| **User authentication** | ❌ Not implemented | No login, signup, Google OAuth, or OTP. The PRD lists this as Phase 3. |
| **Personalised feed** | ❌ Not implemented | No user preferences, reading history, or AI personalisation. The PRD lists this as Phase 3. |
| **Bookmarks / save articles** | ❌ Not implemented | No bookmarking functionality. |
| **"For You" vs "All News" tabs** | ❌ Not implemented | Only a single feed exists. |
| **Push notifications** | ❌ Not implemented | PRD Phase 5. |
| **Mobile app** | ❌ Not implemented | PRD Phase 4 (React Native). |
| **News ticker** | ⚠️ Backend ready, frontend not implemented | `GET /api/news/headlines` endpoint exists but no ticker component renders headlines in the UI. |

### 12.2 Known Technical Limitations

| Limitation | Detail |
|---|---|
| **Single-component architecture** | The entire frontend is in one `App.tsx` file (~240 lines). As features grow, this will become difficult to maintain. No separate page, layout, or feature components exist. |
| **No routing** | No React Router. The app is a single view with no URL-based navigation, individual article pages, or deep linking. |
| **No state management library** | All state is local to `App.tsx` using `useState`. This is adequate for the current simple UI but won't scale well with authentication, bookmarks, and personalisation. |
| **CORS is fully open** | `cors()` is called without any origin restriction. In production, this should be locked down to the Vercel frontend domain. |
| **`CLIENT_URL` is unused** | The env var is logged but never passed to the `cors()` middleware. |
| **NewsAPI free tier limitations** | NewsAPI's free plan restricts requests per day and does not allow production use. The `everything` endpoint may require a paid plan. |
| **No API authentication** | The `POST /api/news` endpoint (used to insert articles) has no authentication. Anyone who discovers it can insert arbitrary articles. |
| **No image_url in Supabase DDL** | The `CREATE TABLE` DDL in the comments of `supabase.js` does not include an `image_url` column, but the code writes `image_url` to the database. This means the column was likely added manually or the DDL comment is outdated. |
| **Summaries in news_data.json are very long** | Many articles in `news_data.json` have summaries well over 60 words (some >100 words with multiple paragraphs), suggesting earlier versions of the pipeline didn't strictly enforce the 60-word limit, or the prompt has been refined since. |
| **`countWords()` helper is unused** | Defined in `helpers.ts` but never called anywhere in the frontend. |
| **`deleteOldArticles` imported but unused in routes** | The function is imported in `news.js` but not exposed via any API endpoint — it is only called by the cron job. |

### 12.3 Potential Improvements

- **Component decomposition:** Break `App.tsx` into separate components (Header, CategoryNav, NewsCard, Skeleton, Footer, etc.).
- **Add React Router:** Enable individual article pages, category pages with bookmarkable URLs.
- **Secure the POST endpoint:** Add an API key or JWT authentication for the article insertion endpoint.
- **Restrict CORS origins:** Configure `cors({ origin: CLIENT_URL })` to limit access to the frontend domain.
- **Implement Hindi translation in the pipeline:** Add a Gemini prompt step to generate Hindi summaries alongside English ones.
- **Add error boundary:** A React error boundary to gracefully handle rendering crashes.
- **Add the headlines ticker:** The backend endpoint exists; build a scrolling ticker UI component.

---

## 13. Current Project Status

### What Briefly Can Currently Do

✅ **Fully automated news collection** — Fetches real news from NewsAPI every hour from 6 AM to 9 PM IST.

✅ **AI-powered article processing** — Google Gemini ranks articles by importance, generates ~60-word summaries, writes new headlines, and assigns categories.

✅ **Article deduplication** — Topic-based deduplication before AI processing and headline-based deduplication at database insertion.

✅ **Image enrichment** — Fetches relevant landscape images from Unsplash for each article.

✅ **Persistent storage** — Stores articles in Supabase with automatic fallback to a local JSON file.

✅ **Automatic cleanup** — Deletes articles older than 3 days every morning.

✅ **Web frontend** — Clean, responsive, dark-mode-first single-page app with category filtering, skeleton loading, error/empty states, and a refresh button.

✅ **Language toggle** — English/Hindi switch in the UI (works with fallback data; pipeline generates English only).

✅ **Graceful degradation** — Every component has a fallback: AI → raw descriptions, Supabase → JSON file, API → hardcoded data, Unsplash → article image → default image.

✅ **Deployed and live** — Frontend on Vercel, backend on Railway, with API proxy configured.

### Development Stage

Briefly is in an **early post-MVP state**. The core pipeline (fetch → AI → store → display) is fully operational and deployed. The product covers **Phase 1 (MVP)** of its PRD and has partial groundwork for **Phase 2 (Hindi)**. Phases 3–5 (authentication, personalisation, mobile app, push notifications) have not been started.

The PRD references Claude (Anthropic) as the AI model, but the actual implementation uses **Google Gemini**. The PRD references Antigravity as the scheduling platform, but the actual implementation uses **node-cron** running within the Express server process.

### How Major Systems Work Together

```
                    ┌──────────────┐
                    │   NewsAPI    │
                    │  (raw news)  │
                    └──────┬───────┘
                           │
              ┌────────────▼────────────┐
              │  Backend (Railway)       │
              │  ┌────────────────────┐  │
              │  │  fetchNews.js      │  │ ◄── Cron: hourly 6AM-9PM IST
              │  │  (AI pipeline)     │  │
              │  └────────┬───────────┘  │
              │           │              │
              │  ┌────────▼───────────┐  │
              │  │  Google Gemini     │──┼──► AI ranking + summarisation
              │  │  Unsplash          │──┼──► Image fetching
              │  └────────┬───────────┘  │
              │           │              │
              │  ┌────────▼───────────┐  │
              │  │  newsService.js    │  │
              │  │  (DB operations)   │  │
              │  └────────┬───────────┘  │
              │           │              │
              │  ┌────────▼───────────┐  │
              │  │  Supabase (DB)     │  │ ◄── Primary storage
              │  │  news_data.json    │  │ ◄── Fallback storage
              │  └────────────────────┘  │
              │                          │
              │  ┌────────────────────┐  │
              │  │  Express API       │  │ ◄── GET /api/news, etc.
              │  │  (routes/news.js)  │  │
              │  └────────┬───────────┘  │
              └───────────┼──────────────┘
                          │
          Vercel Rewrite: /api/* → Railway
                          │
              ┌───────────▼──────────────┐
              │  Frontend (Vercel)        │
              │  React + TypeScript SPA   │
              │  ┌────────────────────┐   │
              │  │  useNews hook      │   │ ◄── Fetches from /api/news
              │  │  App.tsx           │   │ ◄── Renders news cards
              │  │  Fallback data     │   │ ◄── If API unreachable
              │  └────────────────────┘   │
              └───────────────────────────┘
                          │
                          ▼
                    ┌──────────┐
                    │  Reader  │
                    └──────────┘
```

---

*Documentation generated from source code inspection on 14 November 2026.*
*No application code was modified during this process.*
