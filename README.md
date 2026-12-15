# Marcos Galdamez Cruz · Engineering portfolio

The site is static HTML with a GitHub activity feed and an optional Firebase messaging demo. The home page, case studies, contact links and résumé work without JavaScript. Open index.html directly for a local reading copy. Use the Netlify build for production paths and chat.

## Build and verify

Run `node build.mjs` and then `node verify.mjs` with Node 22. No package install is needed. The build replaces the generated dist directory, which is the only directory Netlify should publish. The source directory contains historical files including an older job-specific résumé. Do not publish the repository root.

The build copies the public assets and selected PDF, inlines styles and maps the three case studies to directory URLs. The verifier checks local targets and anchors, public page metadata, author identity, the PDF path, sitemap and dashboard indexing rules. To inspect the result over HTTP, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`. This static server does not process Netlify redirects or headers.

## Content maintenance

- Keep the visible identity, job title, dates and external URLs in sync with the Person and ProfilePage objects in index.html. Use the permanent LinkedIn profile URL in every link.
- Article pages have one author with the same identifier as the homepage. Update dateModified, the visible update date and sitemap.xml together when the page changes materially.
- Keep llms.txt a short index of public pages. Search engines can read the HTML directly.
- Keep the social preview and diagram in images. Version the filenames when replacing them because the asset cache is long-lived.
- If changing the résumé filename, update HTML, build.mjs, verify.mjs, netlify.toml, sitemap.xml and llms.txt. Keep older inbound links pointing directly to the current PDF.
- The current-title date differs from overall Apsis tenure. Cost savings cover the publishing workflow’s monthly tooling only. The document search figure is an estimate.

## Optional integrations

The GitHub feed is public and does not require a token. A failed request leaves the authored project descriptions intact. Chat loads when visitors expand the demo or open the chat page. Without a Firebase web API key the build hides the chat option and keeps email available.

For chat, retain the existing Firebase project, its authorized domains and the Netlify FIREBASE_KEY environment setting. The web key is part of client code. Never put service account credentials in this build. Verify Firebase Authentication and Firestore rules before releasing. The messages query uses conversationId and timestamp. The dashboard is excluded from the sitemap and has a noindex directive. Access to data must be governed by Firestore rules.

## Release checks

Use a private preview to check mobile and desktop layouts, keyboard navigation, article links, PDF download and chat before deploying. Confirm that historical PDF URLs and the old GEO article resolve to the new destinations. Verify the public sitemap and robots responses on the final domain, then inspect the canonical URLs in Google Search Console and Bing Webmaster Tools. Track impressions for name and role queries separately from referrals and interviews.
