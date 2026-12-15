// script.js — public page behaviour. Firebase (auth + chat) lives in comms.js
// and is imported only when it is actually needed, so the public page paints
// without downloading ~300 KB of Firebase.

import { MatrixText } from "./matrix.js";

// GitHub API Logic
// Cards that carry a data-repo attribute get their last push date
// from the GitHub API. Everything else on the card is
// authored in the HTML so crawlers and LLMs see real content without JS.
document.addEventListener('DOMContentLoaded', () => {
    const username = 'THEBLUEFLASH18';
    const FEED_SIZE = 5;
    const cards = document.querySelectorAll('.experiment-card[data-repo]');
    if (!cards.length) return;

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
    }
});

// Decorative monogram reveal. Keep the full name in a stable, crawlable H1.
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('matrix-identity') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        new MatrixText("matrix-identity", {
            letterAnimationDuration: 500,
            letterInterval: 100
        });
    }
});

// Only load Firebase when a visitor requests chat, or on the chat page.
const chat = document.getElementById('chat-demo');
const loadChat = async () => {
    const info = document.getElementById('auth-info');
    try {
        if (info) info.textContent = 'Loading sign-in…';
        await import('./comms.js?v=20261215');
        if (info) {
            info.textContent = 'Sign in to chat. Email is available without an account.';
            document.getElementById('login-form').hidden = false;
        }
    } catch {
        const message = 'Chat is unavailable. Please contact me by email.';
        (info || document.getElementById('chat-state')).textContent = message;
    }
};
if (document.body.hasAttribute('data-dashboard')) {
    loadChat();
} else if (chat && !chat.hasAttribute("data-disabled") && location.protocol !== "file:") {
    chat.hidden = false;
    const start = () => {
        if (!chat.open) return;
        chat.removeEventListener('toggle', start);
        loadChat();
    };
    chat.addEventListener('toggle', start);
}
