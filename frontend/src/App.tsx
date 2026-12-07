import { useState, useEffect, useRef } from 'react';
import { useNews, Article } from './hooks/useNews';
import { CATEGORIES, API_BASE_URL } from './utils/constants';
import { formatRelativeTime, getCategoryColor, getCategoryIcon, getArticleImage } from './utils/helpers';
import './App.css';

interface CategoryStatsResponse {
  stats: Array<{
    category: string;
    count: number;
  }>;
}

interface SearchResultItem {
  article_id?: string;
  id?: string;
  headline: string;
  original_title?: string;
  summary: string;
  category: string;
  source: string;
  source_url?: string;
  image_url?: string;
  image_keyword?: string;
  published_at: string;
  language?: string;
  relevance?: number;
}

interface SearchApiResponse {
  success: boolean;
  query: string;
  totalResults: number;
  results: SearchResultItem[];
  error?: string;
}

function App() {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  // Track theme ('light' or 'dark'), defaulting to saved preference or system preference
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('briefly-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });

  // Update data-theme attribute on document root whenever theme changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('briefly-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };
  const [categoryStats, setCategoryStats] = useState<Record<string, number>>({});
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchInput, setSearchInput] = useState<string>('');
  const [activeSearchQuery, setActiveSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<Article[] | null>(null);
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const { articles, loading, error, refreshNews } = useNews(activeCategory, lang);

  // Fetch category stats from server
  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch(`${API_BASE_URL}/news/categories/stats?language=${lang}`);
        if (res.ok) {
          const json: CategoryStatsResponse = await res.json();
          const statsMap: Record<string, number> = {};
          let totalCount = 0;
          json.stats.forEach(item => {
            statsMap[item.category] = item.count;
            totalCount += item.count;
          });
          statsMap['All'] = totalCount;
          setCategoryStats(statsMap);
        }
      } catch (err: any) {
        console.warn('Failed to fetch category stats, using fallback calculation:', err.message);
      }
    }
    fetchStats();
  }, [articles, lang]);

  // Focus search input when opened
  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const clearSearch = () => {
    setSearchInput('');
    setActiveSearchQuery('');
    setSearchResults(null);
    setSearchError(null);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    clearSearch();
  };

  const toggleSearch = () => {
    if (searchOpen) {
      closeSearch();
    } else {
      setSearchOpen(true);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();

    if (trimmed.length < 2) {
      setSearchError(
        lang === 'en'
          ? 'Please enter at least 2 characters to search.'
          : 'खोजने के लिए कम से कम 2 अक्षर दर्ज करें।'
      );
      return;
    }

    setSearchLoading(true);
    setSearchError(null);
    setActiveSearchQuery(trimmed);

    try {
      const res = await fetch(`${API_BASE_URL}/search?q=${encodeURIComponent(trimmed)}&limit=20`);
      const json: SearchApiResponse = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || `Search failed with status ${res.status}`);
      }

      const mapped: Article[] = (json.results || []).map((item) => ({
        id: item.article_id || item.id,
        headline: item.headline,
        original_title: item.original_title,
        summary: item.summary,
        category: item.category,
        source: item.source,
        source_url: item.source_url || '',
        image_url: item.image_url,
        image_keyword: item.image_keyword,
        published_at: item.published_at,
      }));

      setSearchResults(mapped);
    } catch (err: any) {
      setSearchError(err.message || 'Failed to search articles.');
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  // Switch language helper
  const toggleLanguage = (selectedLang: 'en' | 'hi') => {
    setLang(selectedLang);
  };

  const isSearchMode = searchResults !== null || searchLoading;
  const displayedArticles = searchResults !== null ? searchResults : articles;
  const displayedLoading = isSearchMode ? searchLoading : loading;
  const displayedError = isSearchMode ? searchError : error;

  return (
    <div className="app-container">
      {/* Header Section */}
      <header className="glass-header">
        <div className="header-brand">
          <span className="logo-emoji">⚡</span>
          <h1>Briefly</h1>
          <span className="badge">AI News</span>
        </div>

        <div className="header-meta">
          <button
            className="btn-theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? (
              /* Moon icon for Light mode (click to switch to Dark) */
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="theme-icon">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              /* Sun icon for Dark mode (click to switch to Light) */
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="theme-icon">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            )}
          </button>

          <button
            className={`btn-search-toggle ${searchOpen ? 'active' : ''}`}
            onClick={toggleSearch}
            aria-label={lang === 'en' ? 'Search news' : 'समाचार खोजें'}
            title={lang === 'en' ? 'Search news' : 'समाचार खोजें'}
            aria-expanded={searchOpen}
          >
            <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>

          <div className="language-toggle">
            <button
              className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => toggleLanguage('en')}
            >
              EN
            </button>
            <button
              className={`lang-btn ${lang === 'hi' ? 'active' : ''}`}
              onClick={() => toggleLanguage('hi')}
            >
              हिन्दी
            </button>
          </div>
        </div>
      </header>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <section className="search-panel" aria-label="Search articles">
          <form className="search-form" onSubmit={handleSearchSubmit}>
            <div className="search-input-wrapper">
              <svg className="search-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (searchError) setSearchError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    closeSearch();
                  }
                }}
                placeholder={
                  lang === 'en'
                    ? 'Search news (e.g. India, cricket, technology)...'
                    : 'समाचार खोजें (जैसे India, cricket, technology)...'
                }
                className="search-input"
                maxLength={100}
              />
              {(searchInput || searchResults !== null) && (
                <button
                  type="button"
                  className="btn-clear-search"
                  onClick={clearSearch}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
            <button type="submit" className="btn-search-submit" disabled={searchLoading}>
              {searchLoading
                ? (lang === 'en' ? 'Searching...' : 'खोज रहा है...')
                : (lang === 'en' ? 'Search' : 'खोजें')}
            </button>
          </form>

          {searchError && <p className="search-inline-error">{searchError}</p>}

          {searchResults !== null && !searchLoading && !searchError && (
            <div className="search-status-bar">
              <span>
                {lang === 'en'
                  ? `Showing ${searchResults.length} result${searchResults.length === 1 ? '' : 's'} for "${activeSearchQuery}"`
                  : `"${activeSearchQuery}" के लिए ${searchResults.length} परिणाम`}
              </span>
              <button type="button" className="btn-exit-search" onClick={closeSearch}>
                {lang === 'en' ? 'Back to feed' : 'फीड पर वापस'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Category Scrolling Bar */}
      <nav className="category-nav">
        <div className="category-scroll-wrapper">
          {CATEGORIES.map((cat) => {
            const isActive = !isSearchMode && activeCategory === cat;
            const count = categoryStats[cat] || 0;
            const icon = cat === 'All' ? '🗞️' : getCategoryIcon(cat);
            const displayLabel = lang === 'en' ? cat : getHindiCategoryLabel(cat);

            return (
              <button
                key={cat}
                className={`category-pill ${isActive ? 'active' : ''}`}
                onClick={() => {
                  closeSearch();
                  setActiveCategory(cat);
                }}
                style={{
                  '--accent-color': cat === 'All' ? 'var(--accent)' : getCategoryColor(cat)
                } as React.CSSProperties}
              >
                <span className="cat-icon">{icon}</span>
                <span className="cat-label">{displayLabel}</span>
                {count > 0 && <span className="cat-count">{count}</span>}
              </button>
            );
          })}
        </div>
      </nav>

      {/* News Feed Section */}
      <main className="feed-container">
        {displayedLoading ? (
          // Skeleton Loader Cards
          <div className="skeleton-list">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton-card">
                <div className="skeleton-image"></div>
                <div className="skeleton-content">
                  <div className="skeleton-line skeleton-tag"></div>
                  <div className="skeleton-line skeleton-title"></div>
                  <div className="skeleton-line skeleton-text"></div>
                  <div className="skeleton-line skeleton-text"></div>
                  <div className="skeleton-line skeleton-footer"></div>
                </div>
              </div>
            ))}
          </div>
        ) : displayedError && displayedArticles.length === 0 ? (
          <div className="error-state">
            <span className="error-emoji">⚠️</span>
            <h2>
              {isSearchMode
                ? (lang === 'en' ? 'Search failed' : 'खोज विफल रही')
                : (lang === 'en' ? 'Failed to load news' : 'समाचार लोड करने में विफल')}
            </h2>
            <p>{displayedError}</p>
            <button className="btn-retry" onClick={isSearchMode ? closeSearch : refreshNews}>
              {isSearchMode
                ? (lang === 'en' ? 'Back to feed' : 'फीड पर वापस')
                : (lang === 'en' ? 'Retry' : 'पुनः प्रयास करें')}
            </button>
          </div>
        ) : displayedArticles.length === 0 ? (
          <div className="empty-state">
            <span className="empty-emoji">{isSearchMode ? '🔍' : '📭'}</span>
            <h2>
              {isSearchMode
                ? (lang === 'en' ? `No results for "${activeSearchQuery}"` : `"${activeSearchQuery}" के लिए कोई परिणाम नहीं`)
                : (lang === 'en' ? 'No articles found' : 'कोई समाचार नहीं मिला')}
            </h2>
            <p>
              {isSearchMode
                ? (lang === 'en' ? 'Try another keyword or check your spelling.' : 'कोई अन्य शब्द आज़माएं।')
                : (lang === 'en' ? 'Check back later for fresh updates.' : 'ताज़ा अपडेट के लिए बाद में दोबारा जांचें।')}
            </p>
          </div>
        ) : (
          // Articles List
          <div className="articles-list">
            {displayedArticles.map((article, idx) => {
              const headlineText = lang === 'hi' && article.headline_hindi ? article.headline_hindi : article.headline;
              const summaryText = lang === 'hi' && article.summary_hindi ? article.summary_hindi : article.summary;
              const imageUrl = article.image_url || getArticleImage(article.image_keyword);

              return (
                <article key={article.id || idx} className="news-card">
                  <div className="news-image-container">
                    <img
                      src={imageUrl}
                      alt={headlineText}
                      className="news-image"
                      loading="lazy"
                    />
                  </div>

                  <div className="news-content">
                    <h2 className="news-headline">{headlineText}</h2>
                    <p className="news-summary">{summaryText}</p>

                    <footer className="news-footer">
                      <div className="news-meta-info">
                        <span className="news-source">{article.source}</span>
                        <span className="meta-dot">•</span>
                        <span className="news-time">{formatRelativeTime(article.published_at)}</span>
                      </div>

                      {article.source_url ? (
                        <a
                          href={article.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="read-more-link"
                        >
                          <span>{lang === 'en' ? 'Read More' : 'विस्तार से'}</span>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="link-arrow">
                            <line x1="7" y1="17" x2="17" y2="7"></line>
                            <polyline points="7 7 17 7 17 17"></polyline>
                          </svg>
                        </a>
                      ) : (
                        <span className="search-category-tag">{article.category}</span>
                      )}
                    </footer>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>© 2026 Briefly News. {lang === 'en' ? 'AI-native 60-word news platform.' : 'एआई-संचालित ६० शब्दों का समाचार मंच।'}</p>
      </footer>
    </div>
  );
}

// Simple translation mapper for categories in Hindi
function getHindiCategoryLabel(category: string): string {
  const mapping: Record<string, string> = {
    'All': 'सभी',
    'India': 'भारत',
    'World': 'विश्व',
    'Business': 'व्यापार',
    'Technology': 'तकनीकी',
    'Sports': 'खेल',
    'Entertainment': 'मनोरंजन',
    'Health': 'स्वास्थ्य',
    'Politics': 'राजनीति'
  };
  return mapping[category] || category;
}

export default App;
