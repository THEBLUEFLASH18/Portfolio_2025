import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const read = path => readFileSync(join(dist, path), 'utf8');
const origin = 'https://marcosgaldamezcruz.com';
const linkedin = 'https://www.linkedin.com/in/marcos-galdamez-89127b1ba/';
const pages = ['/', '/apsis-workflow/', '/usf-document-search/', '/geo-case-study/'];
const resume = '/Marcos_G_Forward_Deployed_Engineer.pdf';
const expected = [...pages, resume].map(path => origin + path);
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
assert.deepEqual(sitemap.sort(), expected.sort());
assert.deepEqual(readdirSync(dist).filter(path => /\.pdf$/i.test(path)), [resume.slice(1)]);
assert.ok(read('robots.txt').includes('User-agent: *\nAllow: /'));
assert.ok(read('dashboard.html').includes('noindex, nofollow'));
assert.ok(read('llms.txt').includes(linkedin));
for (const page of expected) assert.ok(read('llms.txt').includes(page), page);

const file = path => path.endsWith('/') ? path + 'index.html' : path;
const titles = new Set();
const personId = origin + '/#person';
for (const path of [...pages, '/dashboard.html']) {
    const html = read(file(path));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.ok(!html.includes('OCHIN'));
    for (const [, value] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
        const link = new URL(value, origin + path);
        if (link.hostname.endsWith('linkedin.com')) assert.equal(link.href, linkedin);
        if (link.origin !== origin) continue;
        const target = file(link.pathname);
        assert.ok(existsSync(join(dist, target)), path + ' → ' + link.pathname);
        if (link.hash) assert.ok(read(target).includes('id="' + link.hash.slice(1) + '"'), link.href);
    }
    if (!pages.includes(path)) continue;
    const canonical = origin + path;
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
    assert.ok(html.includes('property="og:url" content="' + canonical + '"'));
    assert.ok(!html.includes('noindex'));
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.ok(!titles.has(title));
    titles.add(title);
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    if (path === '/') {
        const graph = data['@graph'];
        const person = graph.find(p => p['@type'] === 'Person');
        const profile = graph.find(p => p['@type'] === 'ProfilePage');
        assert.equal(profile.mainEntity['@id'], personId);
        assert.equal(person['@id'], personId);
        assert.ok(person.sameAs.includes(linkedin));
        assert.equal(person.jobTitle, 'AI Engineer & ITS Analyst');
        assert.equal(person.name, 'Marcos Galdamez Cruz');
        assert.ok(html.split('<main')[1].includes('Forward Deployed Engineer'));
        assert.deepEqual(profile.hasPart.map(p => p.url), pages.slice(1).map(path => origin + path));
    } else {
        assert.equal(data['@type'], 'Article');
        assert.equal(data.url, canonical);
        assert.equal(data.author['@id'], personId);
        assert.ok(data.author.name && data.author.url);
    }
}
console.log('Validated 4 public pages, site navigation, article and identity data, résumé path, sitemap and chat exclusions.');
