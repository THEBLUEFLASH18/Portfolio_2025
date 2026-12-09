# Portfolio 2025

Portfolio for Marcos Galdamez, AI Engineer (Tampa, FL), with a gated dashboard-style comms uplink powered by Firebase Auth and Firestore. Built to be readable by search engines and LLMs: every page ships real content in the HTML, JSON-LD structured data, Open Graph tags, and the site publishes `robots.txt`, `sitemap.xml`, and `llms.txt`.

## Discoverability files
- `index.html` head: title, meta description, canonical, Open Graph, Twitter card, favicon links, and a JSON-LD graph (`Person`, `WebSite`, `ProfilePage`). A `<noscript>` summary covers crawlers that do not run JavaScript.
- `geo-case-study.html`: standalone case study page with `Article` JSON-LD.
- `llms.txt`: plain-text resume summary for AI crawlers (linked in the footer). Update it whenever the resume changes.
- `robots.txt` / `sitemap.xml`: allow all crawlers (AI bots listed explicitly), disallow `dashboard.html` (also `noindex`).
- `images/preview-*.jpg`: 800px screenshots of live sites used on project cards. Retake them when those sites change.
- Resume PDF: `MarcosG_Dec_2026_Resume.pdf`. When replacing it, update the download links in `index.html`, `dashboard.html`, `geo-case-study.html`, `sitemap.xml`, and `llms.txt`.

## What’s here
- **Static pages**: `index.html` (public landing with auth form) and `dashboard.html` (authenticated view with chat UI). Both share the same layout/sections and load `script.js` as a module.
- **Styling**: `styles.css` for the retro console theme; `Loading.html/.css/.js` for a progress splash screen.
- **Project cards**: all six “Experiments” cards are authored in `index.html`. Cards with a `data-repo` attribute get their last-commit date and activity status from the GitHub API in `script.js`; everything else is static so crawlers see real content.
- **Auth**: Firebase email/password and Google Sign-In; auth state listener redirects between `index.html` and `dashboard.html`.
- **Comms**: Firestore-backed chat. Each message is a document in `messages` with `conversationId` = visitor UID, `senderId`, `senderEmail`, `role` (`visitor` or `admin`), and `timestamp`. The dashboard subscribes to `conversationId == currentUser.uid` ordered by `timestamp`.
- **Build step**: `netlify.toml` runs `node build.mjs`, which injects the Netlify env var `FIREBASE_KEY` into `comms.js` and inlines a minified `styles.css` into every HTML page so first paint needs no extra request. Source files stay untouched; only the deployed copy changes.
- **Firebase loads on demand**: `script.js` handles the public page (GitHub cards, name animation) and dynamically imports `comms.js` (Firebase Auth + Firestore chat) only when the Comms section nears the viewport or the form is touched. `dashboard.html` loads it immediately.
- **Assets**: self-hosted Space Mono in `fonts/`, WebP images, an inline SVG sprite for UI icons (Lucide + Simple Icons), and Recraft-generated outline icons in `images/icons/` for section headings and project cards. `_headers` sets long cache lifetimes for images and fonts.

## Firebase setup
1) Create a Firebase project and a web app; enable Email/Password and Google providers.  
2) In Firestore, create the composite index that the chat query needs: collection `messages`, fields `conversationId` (ASC) and `timestamp` (ASC).  
3) Add your Firebase config to `script.js` (or keep the placeholder if Netlify injects it).  
4) For Netlify: set env var `FIREBASE_KEY` and keep the `netlify.toml` build command as-is (`node build.mjs`).

## Admin replies (no UI yet)
Use the Firebase console → Firestore → `messages` → “Add document” with:
- `conversationId`: the visitor’s UID
- `senderId`: something like `admin`
- `senderEmail`: your email (optional)
- `role`: `admin`
- `text`: your reply
- `timestamp`: server timestamp

The dashboard already renders any doc where `conversationId` matches the visitor and orders them by `timestamp`, showing admin vs visitor styling.

## Running locally
Serve the files with any static server (or open `index.html`). If not deploying through Netlify, replace `FIREBASE_KEY_PLACEHOLDER` in `comms.js` with your real `apiKey` before loading the page, or run `FIREBASE_KEY=... node build.mjs` on a copy. Replace CDN Firebase version numbers if you want to pin a different release.
