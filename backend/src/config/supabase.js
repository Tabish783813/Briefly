/**
 * Supabase Client Configuration
 * ─────────────────────────────
 * Initializes and exports a Supabase client using environment variables.
 *
 * SQL to create the news_articles table (run once in Supabase SQL Editor):
 * ───────────────────────────────────────────────────────────────────────
 *
 * CREATE TABLE news_articles (
 *   id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
 *   headline TEXT NOT NULL,
 *   summary TEXT NOT NULL,
 *   category TEXT NOT NULL CHECK (category IN ('India', 'World', 'Business', 'Technology', 'Sports', 'Entertainment', 'Health', 'Politics')),
 *   source TEXT NOT NULL,
 *   source_url TEXT NOT NULL,
 *   image_keyword TEXT,
 *   published_at TIMESTAMPTZ NOT NULL,
 *   created_at TIMESTAMPTZ DEFAULT NOW(),
 *   is_active BOOLEAN DEFAULT TRUE
 * );
 *
 * CREATE INDEX idx_news_category ON news_articles(category);
 * CREATE INDEX idx_news_published ON news_articles(published_at DESC);
 * CREATE UNIQUE INDEX idx_news_headline ON news_articles(headline);
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables (safe to call multiple times)
dotenv.config();

function sanitizeEnvVar(value) {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed === 'undefined' || trimmed === 'null' || trimmed === '') {
    return undefined;
  }
  // Strip surrounding quotes
  return trimmed.replace(/^['"]|['"]$/g, '');
}

const supabaseUrl = sanitizeEnvVar(process.env.SUPABASE_URL);
const supabaseKey = sanitizeEnvVar(process.env.SUPABASE_SERVICE_ROLE_KEY) || sanitizeEnvVar(process.env.SUPABASE_ANON_KEY);

if (!supabaseUrl || !supabaseKey) {
  console.error('❌  Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY in environment.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

export default supabase;
