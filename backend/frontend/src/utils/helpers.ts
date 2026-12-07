import { CATEGORY_COLORS, CATEGORY_ICONS } from './constants';

/**
 * Formats an ISO date string into a human-readable relative time string.
 * @param {string} isoString - ISO 8601 date string
 * @returns {string} Relative time like "2 hours ago", "just now", etc.
 */
export function formatRelativeTime(isoString: string | null | undefined): string {
  if (!isoString) return 'Unknown';

  const now = new Date();
  const date = new Date(isoString);
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);

  if (diffSeconds < 60) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  if (diffWeeks < 4) return `${diffWeeks} week${diffWeeks !== 1 ? 's' : ''} ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Counts the number of words in a text string.
 * @param {string} text
 * @returns {number}
 */
export function countWords(text: string | null | undefined): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Returns the theme color for a given category.
 * @param {string} category
 * @returns {string} Hex color code
 */
export function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS] || '#6b7280';
}

/**
 * Returns the emoji icon for a given category.
 * @param {string} category
 * @returns {string} Emoji
 */
export function getCategoryIcon(category: string): string {
  return CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS] || '📰';
}

/**
 * Maps article image keywords to high-quality curated Unsplash images.
 * @param {string} keyword
 * @returns {string} URL to Unsplash image
 */
export function getArticleImage(keyword: string | null | undefined): string {
  const cleanKeyword = (keyword || '').toLowerCase().trim();
  
  const imageMap: Record<string, string> = {
    'delhi hotel fire': 'https://images.unsplash.com/photo-1563201377-2b74e62d0ddc?auto=format&fit=crop&w=600&q=80',
    'kuwait airport drone': 'https://images.unsplash.com/photo-1542296332-2b4473fac56e?auto=format&fit=crop&w=600&q=80',
    'rbi monetary policy': 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=600&q=80',
    'india us trade': 'https://images.unsplash.com/photo-1494412574643-ff11b0a5c1c3?auto=format&fit=crop&w=600&q=80',
    'ai executive order': 'https://images.unsplash.com/photo-1677442136019-21780efad99a?auto=format&fit=crop&w=600&q=80',
    'india cricket test': 'https://images.unsplash.com/photo-1531415080290-bc9854593f6f?auto=format&fit=crop&w=600&q=80',
    'bollywood ott release': 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80',
    'india public health': 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=600&q=80',
    'india monsoon rainfall': 'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?auto=format&fit=crop&w=600&q=80',
    'ai data centre energy': 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80'
  };

  return imageMap[cleanKeyword] || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=600&q=80';
}
