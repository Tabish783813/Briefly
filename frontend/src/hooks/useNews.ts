import { useState, useEffect, useCallback, useRef } from 'react';
import { API_BASE_URL, FALLBACK_NEWS_DATA } from '../utils/constants';

const AUTO_REFRESH_INTERVAL = 30 * 60 * 1000; // 30 minutes

export interface Article {
  id?: string;
  original_title?: string;
  headline: string;
  headline_hindi?: string;
  summary: string;
  summary_hindi?: string;
  category: string;
  language?: 'en' | 'hi';
  source: string;
  source_url: string;
  image_url?: string;
  image_keyword?: string;
  published_at: string;
  created_at?: string;
  is_active?: boolean;
}

interface UseNewsResult {
  articles: Article[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refreshNews: () => void;
}

/**
 * Custom hook for fetching and managing news data.
 * Falls back to embedded data if the API is unreachable.
 */
export function useNews(activeCategory: string = 'All', lang: 'en' | 'hi' = 'en'): UseNewsResult {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchNews = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ language: lang });
      if (activeCategory !== 'All') {
        params.set('category', activeCategory);
      }
      const url = `${API_BASE_URL}/news?${params.toString()}`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const data = await response.json();
      const newsArray: Article[] = Array.isArray(data) ? data : data.articles || data.data || [];

      if (newsArray.length === 0) {
        throw new Error('No articles returned from API');
      }

      setArticles(newsArray);
      setLastUpdated(new Date());
    } catch (err: any) {
      console.warn('API fetch failed, using fallback data:', err.message);
      setError(err.message);

      // Filter fallback data by category if needed
      const filtered =
        activeCategory === 'All'
          ? FALLBACK_NEWS_DATA
          : FALLBACK_NEWS_DATA.filter(
              (article) => article.category === activeCategory
            );

      setArticles(filtered);
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  }, [activeCategory, lang]);

  const refreshNews = useCallback(() => {
    fetchNews();
  }, [fetchNews]);

  // Fetch on mount and when category changes
  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  // Auto-refresh every 30 minutes
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      fetchNews();
    }, AUTO_REFRESH_INTERVAL);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchNews]);

  return {
    articles,
    loading,
    error,
    lastUpdated,
    refreshNews,
  };
}
