// Prepares the static site: copies the dependency-free reference modules into site/lib so the landing page runs the REAL
// scoring code in the browser, and extracts the learning pack and objections from the docs so the site and the repo share one source.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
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
