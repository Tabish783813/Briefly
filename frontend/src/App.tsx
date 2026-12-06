import { useState, useEffect } from 'react';
import { useNews } from './hooks/useNews';
import { CATEGORIES, API_BASE_URL } from './utils/constants';
import { formatRelativeTime, getCategoryColor, getCategoryIcon, getArticleImage } from './utils/helpers';
import './App.css';

interface CategoryStatsResponse {
  stats: Array<{
    category: string;
    count: number;
  }>;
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
  const [showRefreshToast, setShowRefreshToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const { articles, loading, error, lastUpdated, refreshNews } = useNews(activeCategory, lang);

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

  const handleRefresh = () => {
    refreshNews();
    setToastMessage(lang === 'en' ? 'Feed refreshed successfully!' : 'समाचार फीड को सफलतापूर्वक अपडेट किया गया!');
    setShowRefreshToast(true);
    setTimeout(() => setShowRefreshToast(false), 3000);
  };

  // Switch language helper
  const toggleLanguage = (selectedLang: 'en' | 'hi') => {
    setLang(selectedLang);
  };

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {showRefreshToast && (
        <div className="toast-notification">
          <span>✨ {toastMessage}</span>
        </div>
      )}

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

          <button className="btn-refresh" onClick={handleRefresh} aria-label="Refresh news">
            <svg className="refresh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l.57.57" />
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

      {/* Category Scrolling Bar */}
      <nav className="category-nav">
        <div className="category-scroll-wrapper">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat;
            const count = categoryStats[cat] || 0;
            const icon = cat === 'All' ? '🗞️' : getCategoryIcon(cat);
            const displayLabel = lang === 'en' ? cat : getHindiCategoryLabel(cat);

            return (
              <button
                key={cat}
                className={`category-pill ${isActive ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat)}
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
        {loading ? (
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
        ) : error && articles.length === 0 ? (
          <div className="error-state">
            <span className="error-emoji">⚠️</span>
            <h2>{lang === 'en' ? 'Failed to load news' : 'समाचार लोड करने में विफल'}</h2>
            <p>{error}</p>
            <button className="btn-retry" onClick={handleRefresh}>
              {lang === 'en' ? 'Retry' : 'पुनः प्रयास करें'}
            </button>
          </div>
        ) : articles.length === 0 ? (
          <div className="empty-state">
            <span className="empty-emoji">📭</span>
            <h2>{lang === 'en' ? 'No articles found' : 'कोई समाचार नहीं मिला'}</h2>
            <p>{lang === 'en' ? 'Check back later for fresh updates.' : 'ताज़ा अपडेट के लिए बाद में दोबारा जांचें।'}</p>
          </div>
        ) : (
          // Articles List
          <div className="articles-list">
            {articles.map((article, idx) => {
              const headlineText = lang === 'hi' && article.headline_hindi ? article.headline_hindi : article.headline;
              const summaryText = lang === 'hi' && article.summary_hindi ? article.summary_hindi : article.summary;
              const catColor = getCategoryColor(article.category);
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
