# UniBolt X — Dashboard UI/UX Design System (`design.md`)

> Comprehensive UI/UX specification for all Student, Admin, Analytics, Mail, and Operations dashboards in `UNIBOLT`.
> Every token, layout rule, component, state, and breakpoint below is derived directly from the live stylesheets and dashboard pages.

---

## 1. Visual Philosophy & Architecture

UniBolt uses **Vanilla CSS** (no SCSS, Tailwind, or CSS-in-JS) built around a **Dark-First Bento & Glassmorphism** aesthetic:

* **Student Dashboards ("iPhone 3D Bento Theme"):** Deep charcoal/obsidian surfaces over a subtle dotted grid, 3D card elevation with inset rim lighting, vibrant track-specific gradients, and gamified pills (XP, Streaks, Level badges).
* **Admin Dashboards ("Apple Bento Dark Theme"):** Pure OLED black (`#000000`) canvas with elevated `#1c1c1e` / `#2c2c2e` surfaces, `24px` squircle corners, SF Pro system typography, and Apple Red (`#ff3b30`) primary accents.
* **Mail & Classic Admin Views:** Zinc dark (`#09090b` / `#18181b` / `#121212`) with crisp `1px` `#27272a` borders, semantic tinted icon squares, and `Chart.js` data visualizations.
* **Vault_OS Monitoring:** Slate NOC palette (`#020617` / `#0f172a` / `#1e293b`) paired with monospace telemetry (`JetBrains Mono`) and live status badges.

---

## 2. Design Tokens

### 2.1 Color Palettes

#### A. Master Student System (`dashboard.css`)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-dark` | `#09090b` | Master canvas background |
| `--bg-sidebar` | `#121214` | Sidebar surface |
| `--panel` | `#18181b` | Default card surface |
| `--primary` | `#8b5cf6` | Electric Violet primary accent |
| `--primary-glow` | `rgba(139, 92, 246, 0.5)` | Avatar/button glow shadow |
| `--accent` | `#06b6d4` | Cyan secondary accent & progress bars |
| `--success` | `#10b981` | Verified/completion state |
| `--danger` | `#ef4444` | Lock/error/logout state |
| `--text` | `#ffffff` | Primary text |
| `--text-muted` | `#a1a1aa` | Secondary labels & metadata |
| `--border` | `rgba(255, 255, 255, 0.08)` | Hairline card/nav borders |

#### B. Student 3D Bento Overrides (`dashboard.html` & `AI.html`)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-deep` | `#0f0e13` | Canvas with `radial-gradient(#2d2b3b 1px, transparent 1px)` (`30px × 30px`) |
| `--sidebar-bg` | `#050507` | Deep black sidebar |
| `--card-surface` | `#1a1920` | Elevated 3D Bento card surface |
| `--accent-primary` | `#8b5cf6` | Violet (overridden dynamically by Seasonal Theme) |
| `--accent-secondary` | `#ec4899` | Pink (AI mastery bar & tip gradients) |
| `--accent-green` | `#10b981` | Web track progress & certificates |
| `--accent-blue` | `#3b82f6` | Rank & AI system updates |
| `--text-main` | `#f8fafc` | Primary headings & copy |
| `--text-muted` | `#94a3b8` | Muted labels |

#### C. Track Accent Overrides
* **Full Stack Web (`dashboard.html`):** Violet `#4c1d95 → #7c3aed` hero, Blue `#0c2340 → #1a3a5c` Quick Actions card, Emerald `#10b981` Latest Update card.
* **AI & Data Science (`AI.html`):** Indigo `#1e1b4b → #4338ca` hero, Violet `#8b5cf6` + Pink `#ec4899` dual pipeline bars, Green `#22c55e` live community indicator.
* **App Development (`APP.html`):** Flutter Sky Blue `#0369a1 → #0ea5e9` hero, `#0ea5e9` deployment metrics, `#f59e0b` widget mastery bar.

#### D. Apple Bento Admin (`admin.html`, `admin-analytics.html`, `admin-students.html`, `admin-reports.html`)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg` | `#000000` | Pure OLED black background |
| `--surface` | `#1c1c1e` | Apple Dark Gray cards & containers |
| `--surface-highlight` | `#2c2c2e` | Hover state & elevated controls |
| `--primary` | `#ff3b30` | Apple Red primary CTA & brand icon |
| `--text` | `#ffffff` | Primary text |
| `--text-dim` | `#8e8e93` | Secondary text & table headers |
| `--border` | `rgba(255, 255, 255, 0.1)` | Divider & modal borders |
| Semantic Action Tints | `#30d158` (Green), `#ff9f0a` (Orange), `#ff453a` (Red), `#0a84ff` (Blue) | 15% opacity backgrounds with 100% foreground icons |

#### E. Classic Admin / Mail / Vault_OS
* **Classic Admin (`admin-style.css` / `css/admin-style.css`):** `--bg-dark: #09090b`, `--bg-card: #18181b`, `--border: #27272a`, `--primary: #ef4444`.
* **Mail Dashboard (`mail-dashboard.html`):** `--bg: #09090b`, `--surface: #121212`, `--border: #27272a`, `--primary: #ef4444`, plus 10%-opacity icon tiles (`.bg-blue`, `.bg-green`, `.bg-orange`, `.bg-purple`, `.bg-gold`, `.bg-cyan`).
* **Vault_OS (`system-health.html`):** `--bg: #020617`, `--surface: #0f172a`, `--border: #1e293b`, `--primary: #ef4444`, `--accent: #10b981`.

#### F. Dynamic Seasonal Theme Engine (`dashboard.html`)
Controlled via Firestore `platform_settings/config.season`, updating `--accent-primary`, `--accent-secondary`, body background gradient, and `#season-badge`:

| Month Key | Accent | Secondary | Badge |
| :--- | :--- | :--- | :--- |
| `january` | `#64b5f6` | `#1565c0` | `❄️ New Year` |
| `february` | `#f48fb1` | `#c2185b` | `💝 Valentine's` |
| `march` | `#a5d6a7` | `#2e7d32` | `🌸 Holi Spring` |
| `april` | `#80cbc4` | `#00695c` | `🌧️ Spring Rain` |
| `may` | `#fff176` | `#f57f17` | `☀️ Early Summer` |
| `june` | `#ffcc80` | `#e65100` | `🌤️ Pre-Monsoon` |
| `july` | `#4dd0e1` | `#0097a7` | `⛈️ Peak Monsoon` |
| `august` | `#ef9a9a` | `#b71c1c` | `🇮🇳 Independence` |
| `september` | `#ffab40` | `#e65100` | `🍂 Autumn` |
| `october` | `#ff7043` | `#bf360c` | `🎃 Festive` |
| `november` | `#bcaaa4` | `#4e342e` | `🍁 Pre-Winter` |
| `december` | `#80cbc4` | `#006064` | `🎄 Christmas` |

---

### 2.2 Typography

| Role | Font Family | Weights & Sizes |
| :--- | :--- | :--- |
| **Student & Vault_OS UI** | `'Outfit', sans-serif` | `300–800`; Page H1 `28px–32px` (700), Card H2 `32px–36px` (700, `-0.5px` tracking), Body/Small `13px–14px` |
| **Apple Admin UI** | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif` | Header H2 `32px` (700), Stat H3 `36px` (700, `-1px` tracking), Stat Label `13px` uppercase (`0.5px` tracking), Table Header `12px` uppercase |
| **Code & Telemetry** | `'Fira Code'` (Code Arena) / `'JetBrains Mono'` (Vault_OS) | `11px` timestamps (`Vault_OS`), `14px` editor code (`line-height: 1.6`) |

---

### 2.3 Radii & Elevation

* **Radii:**
  * Student 3D Bento cards & Apple Admin cards/modals: `24px` (`--radius: 24px`)
  * Master `dashboard.css` cards & Mail cards: `20px`
  * Vault_OS & Classic Admin cards: `12px–14px`
  * Nav items & inputs: `12px–14px` (Admin/Student Bento), `6px–8px` (Classic Admin)
  * Pills & Avatars: `20px–50px` / `50%`
* **Elevation & Glass:**
  * **Student 3D Shadow:** `0 10px 40px -10px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08) inset, 0 20px 25px -5px rgba(0,0,0,0.2)`
  * **Apple Bento Shadow:** `0 20px 40px -10px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)`
  * **Glass Header / Overlay:** `backdrop-filter: blur(10px)` to `blur(20px)` over semi-transparent dark layers (`rgba(9,9,11,0.6–0.85)`, `rgba(0,0,0,0.6–0.9)`).

---

## 3. Layout Architecture

### 3.1 App Shell
```text
+--------------------+---------------------------------------------------+
| SIDEBAR            | TOP HEADER (Sticky/Blurred on Student; Title+CTA |
| 260px (Student)    | on Admin/Mail/Vault_OS)                           |
| 280px (Admin/Mail) +---------------------------------------------------+
|                    | PAGE BODY / MAIN CONTENT                          |
| [Brand Logo]       | - Welcome + Date / Seasonal Badge                 |
| [Scrollable Nav]   | - Bento Grid / Stats Row / Charts / Data Table    |
|                    |                                                   |
| [Pinned Footer]    |                                                   |
+--------------------+---------------------------------------------------+
```

* **Sidebar (`260px` Student / `280px` Admin & Mail):**
  * **Student Active Nav Item:** Gradient fill `linear-gradient(90deg, rgba(139,92,246,0.2), transparent)` + `3px solid var(--accent-primary)` left border.
  * **Admin Bento Sidebar:** Split into 3 flex zones — `.sidebar-header` (`flex-shrink: 0`), `.sidebar-scroll` (`flex: 1; overflow-y: auto`), `.sidebar-footer` (`flex-shrink: 0`, border-top). Active item uses `#2c2c2e` pill fill.
  * **Mail Dashboard Active Nav:** `border-left: 3px solid #ef4444` + `rgba(239, 68, 68, 0.08)` tint.
  * **Vault_OS Active Nav:** `border-right: 3px solid #ef4444` + right-aligned red gradient.

### 3.2 Grid Systems

| Dashboard | Grid Definition | Spans & Special Cells |
| :--- | :--- | :--- |
| **Student Bento (`dashboard.html`, `AI.html`, `APP.html`)** | `grid-template-columns: repeat(4, 1fr); gap: 20px; grid-auto-rows: minmax(160px, auto); perspective: 1000px;` | `.card-large` (`span 2` cols × `span 2` rows), `.card-tall` (`span 1` col × `span 2` rows), `.card-wide` (`span 2` cols), `#daily-mission-card` (`span 2` cols) |
| **Apple Admin Stats (`admin.html`, `admin-analytics.html`)** | `repeat(3, 1fr); gap: 16px;` (`repeat(4, 1fr)` on `admin-students.html`) | Equal-height KPI cards (`min-height: 120px`) |
| **Analytics Split (`admin-analytics.html`, `mail-dashboard.html`)** | `grid-template-columns: 2fr 1fr; gap: 20px;` | Wide `Chart.js` panel left + ranked list (`#top-performers` / pie chart) right |
| **Classic Analytics (`analytics.html`)** | `grid-template-columns: 1fr 1fr; gap: 20px;` | `.full-width { grid-column: span 2; }`, `height: 350px` cards |
| **Mail Stats (`mail-dashboard.html`)** | `grid-template-columns: repeat(2, 1fr); gap: 20px;` | Horizontal icon + metric cards |
| **Vault_OS (`system-health.html`)** | `.metrics-row`: `repeat(4, 1fr); gap: 14px;` <br> `.services-grid`: `repeat(2, 1fr); gap: 16px;` | Telemetry bars top, 2-col service cards middle, events list bottom |

---

## 4. Core Component Specifications

### 4.1 Bento Cards & Hover Micro-Interactions
* **Student 3D Bento (`dashboard.html`):**
  * `transform-style: preserve-3d; transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);`
  * Hover: `transform: translateY(-8px) scale(1.02); box-shadow: 0 20px 40px -5px rgba(0,0,0,0.6); border-color: rgba(255,255,255,0.2); z-index: 10;`
* **Apple Admin Stat Cards:**
  * Hover: `transform: scale(1.02); background: var(--surface-highlight);`
  * Top-right decorative `.card-icon` (`24px`, `opacity: 0.2`).

### 4.2 Header Utility Strip (Student)
* **Notification Bell + Dropdown (`.notif-dropdown`):** `320px` wide, `#1a1920` surface, `border-radius: 18px`, spring origin `top right`, toggles `.hidden` (`scale(0.9) translateY(-20px)` + `opacity: 0`), unread red `#notif-dot` (`8×8px`).
* **Gamification Pills (`.xp-pill`):** Dark `#18181b` / `rgba(255,255,255,0.05)` pill (`border-radius: 20px–30px`) for Bolt XP (`#fbbf24`) and Fire Streak (`#f59e0b` / `#ef4444`).
* **Avatar (`.avatar`):** `38px–45px` circle with gradient background (`#4338ca → #6366f1` or `var(--primary) → var(--accent)`) and hover `scale(1.1) rotate(10deg)`.

### 4.3 Progress & Telemetry Bars
* **Course / Track Progress (`dashboard.html`, `dashboard.css`):** `6px–8px` rounded track (`#333` or `#000`) with animated `.fill` (`transition: width 1s ease-out`).
* **Vault_OS Uptime & Metric Bars:** `5px–6px` rounded `#1e293b` track with `1s–1.5s ease` width fill.

### 4.4 Tables & Data Controls (Admin)
* **Glass Inputs (`admin-style.css`):** `.glass-input`, `.glass-select` (`rgba(0,0,0,0.3)` + cyan focus glow `rgba(0, 243, 255, 0.1)`).
* **Apple Controls (`admin.html`, `admin-students.html`):** Pill-rounded `14px` `.search-bar` and `select.apple-select` with inset top shadow, focusing to `#2c2c2e` + `0 0 0 2px var(--primary)`.
* **Data Table:** Uppercase `11px–12px` muted headers, `15px–20px` cell padding, subtle `rgba(255,255,255,0.02)` header/hover tint.

---

## 5. Interactive, Restricted & PWA States

| State | Visual & UX Behavior |
| :--- | :--- |
| **Payment Pending / Rejected Lock** | `#locked-modal` (`backdrop-filter: blur(8–10px)`), red `#ef4444` border (`#09090b` / `#1a1920` card), monospace UTR box (`border: 1px dashed #333`), WhatsApp green (`#25D366`) CTA. Daily Mission card switches to `.locked-card-style` (red border + dark red gradient), CTA gets `.locked-btn-style`, and sidebar links switch to `.locked-nav-item` (`#ef4444`, `not-allowed`). |
| **Course Cross-Access Security Block** | `#security-modal` (`z-index: 99999`) applies `filter: blur(20px); pointer-events: none` to `.app-container` and renders a `#1a0505` red-bordered modal with `@keyframes shake`. |
| **Payment Verified Celebration** | `#verified-modal` with emerald (`#10b981`) or sky-blue (`#0ea5e9`) border glow + `canvas-confetti` celebration. |
| **PWA Install Overlay** | `#install-overlay` fullscreen (`rgba(0,0,0,0.95)`, `z-index: 99999`) transitioning from `.big-spinner` (`60px`, rotating `1s linear infinite`) to `.success-circle` (`80px`, `@keyframes popIn`) with auto-dismiss. |
| **Toast Notification (`admin.html`)** | Bottom-centered floating pill (`border-radius: 50px`, `backdrop-filter: blur(20px)`) sliding up from `translateY(100px)` to `0`. |

---

## 6. Responsive Breakpoints & Mobile Patterns

### Tablet (`<= 900px`)
* **Student Bento (`dashboard.html`, `AI.html`):** Collapses from 4 columns → 2 columns (`grid-template-columns: repeat(2, 1fr)`); `.card-large`, `#daily-mission-card`, and `.card-tall` span 2 columns.
* **Analytics (`admin-analytics.html`, `mail-dashboard.html`):** `.analytics-grid` and `.charts-wrapper` collapse from `2fr 1fr` → `1fr`.
* **Mail Stats (`mail-dashboard.html`):** Stats cards switch to vertical stack inside a 2-column grid (`padding: 16px`).

### Mobile (`<= 768px`)
* **Off-Canvas Sidebar:** Fixed sidebar slides out (`translateX(-100%)` / `translateX(-105%)`), revealed via `.mobile-menu-toggle` / `.menu-toggle` over a blurred `.sidebar-overlay` (`backdrop-filter: blur(4px–10px)`).
* **Sticky Mobile Header (`dashboard.html`, `AI.html`):** Full-bleed sticky top bar (`backdrop-filter: blur(12px)`).
* **Student Bento Grid:**
  * `dashboard.html`: Switches to `display: flex; flex-direction: column; gap: 15px;` (`min-height: 140px`).
  * `AI.html`: Uses compact 2-column grid (`grid-template-columns: 1fr 1fr; gap: 10px`), with large/tall/mission cards spanning 2 columns.
* **Admin Stats & iOS Card-Tables (`admin.html`, `admin-reports.html`):**
  * `.stats` becomes `grid-template-columns: 1fr 1fr` with `.stats .card:last-child { grid-column: span 2; }`.
  * `<table>` hides `<thead>`, and every `<tr>` transforms into an iOS Settings-style card (`border-radius: 20px; padding: 20px; margin-bottom: 16px;`) using `td::before { content: attr(data-label); }` for left-aligned labels and right-aligned values.

---

## 7. Dashboard Design File Map

* **Core Stylesheets:** `dashboard.css`, `admin-style.css`, `css/admin-style.css`
* **Student Dashboards:** `dashboard.html` (Web), `dashboards.html` (Legacy Web), `AI.html` (AI & Data Science), `APP.html` (Mobile App Dev)
* **Admin Dashboards:** `admin.html` (Master Control), `admin-analytics.html`, `admin-students.html`, `admin-reports.html`, `analytics.html`
* **Specialized Dashboards:** `mail-dashboard.html` (Mail Center), `system-health.html` (Vault_OS Telemetry)
