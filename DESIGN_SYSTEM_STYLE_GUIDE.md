# Briefly Design System Style Guide (Light & Dark Mode)

This guide maps the visual tokens and typography from the two uploaded style guides directly to your codebase files, showing exactly **what to change** and **where to change it** without touching your code directly.

---

## 1. Visual Comparison & Extracted Design Tokens

````carousel
![Dark Mode Design System](/C:/Users/admin/.gemini/antigravity/brain/c968180d-9471-4ac4-ae2e-d974632b930e/dark-mode-design.png)
<!-- slide -->
![Light Mode Design System](/C:/Users/admin/.gemini/antigravity/brain/c968180d-9471-4ac4-ae2e-d974632b930e/light-mode-design.png)
````

### Palette Breakdown

| Role | Token Name | Dark Mode (Image 1) | Light Mode (Image 2) | Usage in Briefly |
|---|---|---|---|---|
| **Primary** | `--color-primary` | `#FF6B35` (Vibrant Orange) | `#FF6B35` / `#B83E00` (Darker rust in buttons) | Active category pills, badges, brand accents, primary buttons |
| **Secondary** | `--color-secondary` | `#171B22` (Deep Charcoal Navy) | `#0F172A` (Rich Navy Slate) / `#E2EAF8` tint | Header cards, news article cards, secondary buttons |
| **Tertiary** | `--color-tertiary` | `#00A7CB` (Cyan / Bright Blue) | `#334155` (Slate Grey) | Technology/cyan tags, accents, progress indicators |
| **Neutral** | `--color-neutral` | `#0B0D10` (Ultra Dark Canvas) | `#64748B` (Neutral Muted Slate) | Base background canvas, subtle borders |
| **Background (Base)** | `--bg-primary` | `#0B0D10` | `#E8F0FE` / `#EDF3FC` (Soft icy light blue) | Full viewport body background |
| **Surface (Cards)** | `--bg-secondary` | `#171B22` | `#FFFFFF` or `#F4F8FD` | Glass header, news cards, search bars |
| **Surface Elevated** | `--bg-tertiary` | `#222733` | `#E1EBF9` | Skeleton cards, toggle pill track, hover backgrounds |
| **Text Primary** | `--text-primary` | `#F1F5F9` | `#0F172A` / `#1E293B` | Headlines, brand title, prominent labels |
| **Text Secondary** | `--text-secondary`| `#94A3B8` | `#475569` | 60-word summaries, source tags |
| **Text Peach/Warm** | `--text-warm` | `#E9D2C7` (Warm peach from Body sample) | `#5A3828` (Warm brown from Body sample) | Body accent / secondary highlights |

---

### Typography Rules

| Role | Font Family | Dark Mode | Light Mode |
|---|---|---|---|
| **Headline** | `--font-headline` | **Outfit** (Sans-Serif, bold, modern geometric) | **Newsreader** (Serif, editorial, high-end journalism) |
| **Body / Summary** | `--font-body` | **Inter** (Clean sans-serif) | **Work Sans** (Humanist geometric sans) |
| **Labels & Buttons** | `--font-label` | **Inter** (Medium / Semibold) | **Work Sans** (Medium / Semibold) |

---

## 2. Exact Changes by File

Here are the exact files and lines to update in your project:

---

### File 1: `frontend/index.html`

Add the new Google Fonts: **Newsreader** and **Work Sans** (alongside **Inter** and **Outfit**).

#### What to change:
Find the `<link>` tag loading Google Fonts around lines 7–9:

```html
<!-- REPLACE THIS: -->
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
```

```html
<!-- WITH THIS: -->
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400..800;1,6..72,400..800&family=Outfit:wght@400;500;600;700;800;900&family=Work+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
```

---

### File 2: `frontend/src/index.css`

Update your CSS custom properties (`:root` for Dark Mode and `@media (prefers-color-scheme: light)` for Light Mode). If you want an explicit toggle button or class-based theme, you can also support `[data-theme="light"]`.

#### What to change:

Replace lines 1–72 of `frontend/src/index.css` with the updated design tokens:

```css
:root {
  /* Typography Tokens */
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --font-display: 'Outfit', system-ui, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-label: 'Inter', system-ui, sans-serif;
  --font-mono: ui-monospace, Consolas, monospace;

  /* === DARK MODE TOKENS (Image 1) === */
  --color-primary: #FF6B35;
  --color-primary-rgb: 255, 107, 53;
  --color-secondary: #171B22;
  --color-tertiary: #00A7CB;
  --color-neutral: #0B0D10;

  /* Backgrounds */
  --bg-primary: #0B0D10;            /* Neutral #0B0D10 */
  --bg-secondary: #171B22;          /* Secondary #171B22 */
  --bg-tertiary: #202530;           /* Elevated pill & input tracks */
  --bg-glass: rgba(23, 27, 34, 0.75);
  --bg-glass-hover: rgba(32, 37, 48, 0.85);

  /* Borders */
  --border-color: #262B37;
  --border-color-glow: rgba(255, 107, 53, 0.25);

  /* Text Colors */
  --text-primary: #F1F5F9;
  --text-secondary: #94A3B8;
  --text-muted: #64748B;
  --text-warm: #E9D2C7;             /* Peach text from style guide */

  /* Accents */
  --accent: #FF6B35;
  --accent-rgb: 255, 107, 53;
  --accent-light: #FF8558;
  --accent-glow: rgba(255, 107, 53, 0.18);
  --accent-cyan: #00A7CB;

  --success: #10B981;
  --error: #EF4444;

  /* Shadows */
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.3);
  --shadow-md: 0 4px 10px -1px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 12px 24px -4px rgba(0, 0, 0, 0.5);
  --shadow-glow: 0 0 24px 0 rgba(255, 107, 53, 0.15);

  --radius-sm: 6px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-full: 9999px;

  --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-normal: 250ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-slow: 350ms cubic-bezier(0.4, 0, 0.2, 1);

  color-scheme: dark;
  background-color: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-body);
}

/* === LIGHT MODE TOKENS (Image 2) === */
@media (prefers-color-scheme: light) {
  :root {
    /* Editorial Light Typography */
    --font-display: 'Newsreader', Georgia, serif;
    --font-body: 'Work Sans', system-ui, sans-serif;
    --font-label: 'Work Sans', system-ui, sans-serif;

    /* Color Palette */
    --color-primary: #FF6B35;
    --color-primary-dark: #B83E00;   /* Rust orange from primary button in image 2 */
    --color-secondary: #0F172A;
    --color-tertiary: #334155;
    --color-neutral: #64748B;

    /* Backgrounds: Fresh light blue/slate canvas */
    --bg-primary: #EAF1FB;           /* Icy soft blue from image 2 canvas */
    --bg-secondary: #FFFFFF;         /* Crisp white cards */
    --bg-tertiary: #DCE7F7;          /* Track / pill / search bar bg */
    --bg-glass: rgba(255, 255, 255, 0.85);
    --bg-glass-hover: rgba(235, 243, 253, 0.95);

    /* Borders */
    --border-color: #D3DFEE;
    --border-color-glow: rgba(255, 107, 53, 0.2);

    /* Text */
    --text-primary: #0F172A;         /* Deep Navy #0F172A */
    --text-secondary: #334155;       /* Slate #334155 */
    --text-muted: #64748B;          /* Neutral #64748B */
    --text-warm: #5A3828;            /* Warm brown from Image 2 Body Aa */

    /* Accents */
    --accent: #B83E00;               /* Deeper Rust Orange for contrast against light bg */
    --accent-rgb: 184, 62, 0;
    --accent-light: #FF6B35;
    --accent-glow: rgba(255, 107, 53, 0.12);
    --accent-cyan: #334155;

    /* Shadows */
    --shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.05);
    --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.06);
    --shadow-lg: 0 12px 24px -2px rgba(15, 23, 42, 0.08);
    --shadow-glow: 0 0 20px 0 rgba(255, 107, 53, 0.1);

    color-scheme: light;
  }
}
```

---

### File 3: `frontend/src/App.css`

Align component typography, buttons, and card borders with the style guide:

#### 1. Headlines (`.news-headline`, lines 307–319)
Ensure headlines use the serif font (`Newsreader`) in light mode and geometric sans (`Outfit`) in dark mode:
```css
.news-headline {
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--text-primary);
  letter-spacing: -0.2px;
  transition: color var(--transition-fast);
}
```

#### 2. Body Summaries (`.news-summary`, lines 320–324)
Use the warm body color and clean readable font:
```css
.news-summary {
  font-family: var(--font-body);
  font-size: 14.5px;
  line-height: 1.65;
  color: var(--text-secondary);
}
```

#### 3. Category Nav & Buttons (`.category-pill`, lines 193–221)
Give buttons rounded corners and exact label font:
```css
.category-pill {
  font-family: var(--font-label);
  font-weight: 600;
  border-radius: var(--radius-md); /* Matching the rounded-corner button style in guide */
}
```

#### 4. Header Brand (`.header-brand h1`, lines 76–85)
```css
.header-brand h1 {
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.5px;
}
```

---

## 3. Checklist for Application

1. **[ ] Update `frontend/index.html`**: Add Newsreader and Work Sans fonts.
2. **[ ] Update `frontend/src/index.css`**: Replace the CSS custom properties in `:root` and `@media (prefers-color-scheme: light)`.
3. **[ ] Update `frontend/src/App.css`**: Verify that `.news-headline` references `var(--font-display)` and body text references `var(--font-body)`.
4. **[ ] Verify in browser**: Test both system dark mode and system light mode to verify contrast, card backgrounds, and font switching.
