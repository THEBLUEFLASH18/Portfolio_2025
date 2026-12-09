// script.js — public page behaviour. Firebase (auth + chat) lives in comms.js
// and is imported only when it is actually needed, so the public page paints
// without downloading ~300 KB of Firebase.

import { MatrixText } from "./matrix.js";

// GitHub API Logic
// Cards that carry a data-repo attribute get their last-commit date and
// activity status from the GitHub API. Everything else on the card is
// authored in the HTML so crawlers and LLMs see real content without JS.
document.addEventListener('DOMContentLoaded', () => {
    const username = 'THEBLUEFLASH18';
    const FEED_SIZE = 5;
    const cards = document.querySelectorAll('.experiment-card[data-repo]');

    // One request covers every card and the recent-repos feed. The endpoint
    // only returns public repositories, newest push first.
    fetch(`https://api.github.com/users/${username}/repos?type=owner&sort=pushed&per_page=100`)
        .then(response => {
            if (!response.ok) throw new Error(`GitHub API Error: ${response.status}`);
            return response.json();
        })
        .then(repos => {
            const byName = new Map(repos.map(repo => [repo.name.toLowerCase(), repo]));
            cards.forEach(card => {
                const repo = byName.get(card.dataset.repo.toLowerCase());
                if (repo) updateCard(card, repo);
            });
            renderFeed(repos);
        })
        .catch(error => console.error('Error fetching GitHub repositories:', error));

    function renderFeed(repos) {
        const feed = document.getElementById('repo-feed');
        if (!feed) return;
        const list = feed.querySelector('.repo-feed-list');
        const recent = repos
            .filter(repo => !repo.fork && !repo.archived && repo.name !== username)
            .slice(0, FEED_SIZE);
        if (!recent.length) return;

        recent.forEach(repo => {
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.className = 'repo-feed-item';
            link.href = repo.html_url;
            link.target = '_blank';
            link.rel = 'noopener';

            const name = document.createElement('span');
            name.className = 'repo-feed-name';
            name.textContent = repo.name.replace(/[_-]+/g, ' ').toUpperCase();

            const meta = document.createElement('span');
            meta.className = 'repo-feed-meta';
            const pushed = new Date(repo.pushed_at).toISOString().split('T')[0];
            meta.textContent = [repo.language && repo.language.toUpperCase(), `PUSHED ${pushed}`]
                .filter(Boolean).join(' · ');

            link.append(name, meta);
            if (repo.description) {
                const desc = document.createElement('span');
                desc.className = 'repo-feed-desc';
                desc.textContent = repo.description;
                link.append(desc);
            }
            item.append(link);
            list.append(item);
        });
        feed.hidden = false;
    }

    function updateCard(card, repo) {
        const row = card.querySelector('[data-row="last-commit"]');
        if (row && repo.pushed_at) {
            const date = new Date(repo.pushed_at);
            row.querySelector('.detail-value').textContent = date.toISOString().split('T')[0];
            row.hidden = false;
        }

        const statusValEl = findDetailValue(card, 'STATUS:');
        if (statusValEl && repo.pushed_at) {
            const diffDays = (Date.now() - new Date(repo.pushed_at)) / (1000 * 60 * 60 * 24);
            if (diffDays < 30) {
                statusValEl.textContent = 'ACTIVE';
                statusValEl.className = 'detail-value status-active';
            }
        }
    }

    function findDetailValue(card, labelText) {
        const rows = card.querySelectorAll('.detail-row');
        for (const row of rows) {
            const label = row.querySelector('.detail-label');
            if (label && label.textContent.includes(labelText)) {
                return row.querySelector('.detail-value');
            }
        }
        return null;
    }
});

// Matrix name reveal
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('matrix-identity')) {
        new MatrixText("matrix-identity", {
            letterAnimationDuration: 500,
            letterInterval: 100
        });
    }
});

// Comms // Uplink: load Firebase on demand
(() => {
    const isDashboard = window.location.pathname.includes('dashboard.html');
    let loaded = false;
    const loadComms = () => {
        if (loaded) return;
        loaded = true;
        import('./comms.js').catch((err) => console.error('Comms failed to load:', err));
    };

    if (isDashboard) { loadComms(); return; }

    const section = document.getElementById('comms-uplink');
    if (!section) return;

    // Any interaction with the auth form loads immediately.
    ['focusin', 'pointerdown'].forEach((evt) => section.addEventListener(evt, loadComms, { once: true, passive: true }));

    // Otherwise load once the section is close to the viewport.
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) { loadComms(); io.disconnect(); }
        }, { rootMargin: '600px 0px' });
        io.observe(section);
    } else {
        loadComms();
    }
})();
