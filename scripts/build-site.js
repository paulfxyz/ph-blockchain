// Prepares the static site: copies the dependency-free reference modules into site/lib so the landing page runs the REAL
// scoring code in the browser, and extracts the learning pack and objections from the docs so the site and the repo share one source.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
mkdirSync('site/lib', { recursive: true });
for (const f of ['algorithm.js', 'algorithm.config.js', 'tables.js', 'synth.js', 'canonical.js']) copyFileSync('src/' + f, 'site/lib/' + f);

const md = readFileSync('docs/LEARNING.md', 'utf8');
const section = (h) => { const i = md.indexOf('\n## ' + h); const j = md.indexOf('\n## ', i + 4); return md.slice(i, j < 0 ? undefined : j); };
const glossary = [...section('Glossary (40 terms)').matchAll(/^(\d+)\. \*\*(.+?)\*\*: (.+)$/gm)].map(m => ({ term: m[2], def: m[3] }));
const myths = [...section('Twelve myths versus reality').matchAll(/^\| (\d+) \| "(.+?)" \| (.+) \|$/gm)].map(m => ({ myth: m[2], reality: m[3] }));
const faq = [...section('Thirty questions').matchAll(/^(\d+)\. \*\*(.+?)\*\* (.+)$/gm)].map(m => ({ q: m[2], a: m[3] }));
const exSec = section('Eight exercises');
const exercises = exSec.split(/\n### \d+\. /).slice(1).map(b => { const [t, ...rest] = b.split('\n'); const parts = rest.join('\n').trim().split(/```[a-z]*\n?/).map((p, k) => ({ type: k % 2 ? 'code' : 'p', text: p.trim() })).filter(p => p.text); return { title: t.trim(), parts }; });
const analogies = [...section('Five beginner analogies').matchAll(/^- (.+?): (.+)$/gm)].map(m => ({ name: m[1], text: m[2] }));
writeFileSync('site/data/learning.json', JSON.stringify({ glossary, myths, faq, exercises, analogies }));

const ob = readFileSync('docs/OBJECTIONS.md', 'utf8');
const rows = [...ob.matchAll(/^\| (\d+) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \|$/gm)].map(m => ({ n: +m[1], who: m[2], objection: m[3], answer: m[4], status: m[5] }));
writeFileSync('site/data/objections.json', JSON.stringify(rows));
console.log('site/lib updated;', glossary.length, 'terms,', myths.length, 'myths,', faq.length, 'faq,', exercises.length, 'exercises,', rows.length, 'objections');

// language packs: i18n/<lang>.json (translations keyed by hash of the English source) are shipped as-is next to the page
mkdirSync('site/i18n', { recursive: true });
for (const f of readdirSync('i18n').filter(f => /^[a-z]{2}\.json$/.test(f) && f !== 'en.json')) { writeFileSync('site/i18n/' + f, JSON.stringify(JSON.parse(readFileSync('i18n/' + f, 'utf8')))); console.log('site/i18n/' + f); }

// Cache busting. Some hosts (SiteGround among them) keep serving the old copy of an unchanged URL after a file is replaced, so every
// stylesheet, script, module import and data fetch carries ?v=<content hash>. The hash ignores the stamps themselves, so it is stable.
const STAMP = /\?v=[0-9a-f]{8}\b/g;
const names = readdirSync('site', { recursive: true }).filter(f => /\.(js|css|json|svg|html)$/.test(f) && statSync('site/' + f).isFile()).sort();
const hash = createHash('sha256');
for (const f of names) hash.update(f + '\0' + readFileSync('site/' + f, 'utf8').replace(STAMP, '') + '\0');
const V = hash.digest('hex').slice(0, 8);
const stamp = (f, re) => { const src = readFileSync(f, 'utf8'); const out = src.replace(re, (_, a, path, _old, z) => `${a}${path}?v=${V}${z}`); if (out !== src) writeFileSync(f, out); };
stamp('site/index.html', /(\b(?:href|src)=")((?:style|ui|cursor)\.css|app\.js)(\?v=[0-9a-f]{8})?(")/g);
for (const f of ['site/app.js', ...readdirSync('site/js').map(x => 'site/js/' + x), ...readdirSync('site/lib').map(x => 'site/lib/' + x)]) stamp(f, /(from\s+')([^']+\.js)(\?v=[0-9a-f]{8})?(')/g);
console.log('asset version', V);
