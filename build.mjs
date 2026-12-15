// Build from the project root with Node. The source HTML also works as a local reading copy.
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const studies = ['apsis-workflow', 'usf-document-search', 'geo-case-study'];
const resume = 'Marcos_G_Forward_Deployed_Engineer.pdf';
const read = (file) => readFileSync(join(root, file), 'utf8');
const write = (file, data) => writeFileSync(join(output, file), data);

// Only the deployable assets go into dist. In particular, exclude historical résumés.
rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const asset of [
    resume, 'fonts', 'images', 'robots.txt', 'sitemap.xml', 'llms.txt', '_headers',
    'nav.js', 'matrix.js', 'script.js',
]) {
    cpSync(join(root, asset), join(output, asset), { recursive: true });
}
const key = process.env.FIREBASE_KEY;
if (key) {
    write('comms.js', read('comms.js').replace('"FIREBASE_KEY_PLACEHOLDER"', () => JSON.stringify(key)));
} else {
    console.warn('No FIREBASE_KEY supplied. Portfolio available with email contact only.');
    write('comms.js', 'throw new Error("Chat is not configured");');
}

// Inline the shared stylesheet without rewriting CSS selectors. Resolve relative
// local files against the site root, including when an article has its own directory.
const css = read('styles.css').replaceAll('url("fonts/', 'url("/fonts/');
function render(source) {
    return read(source)
        .replace('<link rel="stylesheet" href="styles.css">', () => '<style>\n' + css + '\n</style>')
        .replace(/(href|src)="([^"]+)"/g, (tag, attr, path) => {
            if (/^(?:[a-z]+:|#|\/)/i.test(path)) return tag;
            if (/^index\.html(#|$)/.test(path)) path = path.slice('index.html'.length);
            if (studies.includes(path.replace(/\.html$/, ''))) path = path.replace(/\.html$/, '/');
            if (attr === 'src' && path.endsWith('.js')) path += '?v=20261215';
            return attr + '="/' + path + '"';
        });
}
write('index.html', render('index.html').replace('id="chat-demo"', key ? 'id="chat-demo"' : 'id="chat-demo" data-disabled'));
write('dashboard.html', render('dashboard.html'));
for (const study of studies) {
    mkdirSync(join(output, study));
    write(study + '/index.html', render(study + '.html'));
}
console.log('Built home, three articles, résumé, chat page and discovery files in dist.');
