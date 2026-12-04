// i18n tooling for the landing page. Zero dependencies.
//   node scripts/i18n.js          extract every translatable string to i18n/en.json, stamp data-t keys into site/index.html, lint for uncovered text
//   node scripts/i18n.js --check  also validate i18n/<lang>.json against the English source (missing, orphaned, broken placeholders, tags, numbers, URLs)
// English is the source of truth. A key is a hash of the normalised English text, so editing the English changes the key and the
// old translation is reported as orphaned and the new string as missing; nothing silently goes stale.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { h, norm } from '../site/js/i18n.js';

const SITE = 'site/', HTML = SITE + 'index.html';
const AUTO = new Set(['h1', 'h2', 'h3', 'h4', 'p', 'li', 'td', 'th', 'summary', 'button', 'label', 'option', 'dt', 'dd', 'title']);
const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr', 'col']);
const SKIP = new Set(['script', 'style', 'pre', 'svg', 'noscript']);
const letters = s => /[A-Za-z\u00C0-\u024F]{2,}/.test(s.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' '));

const entries = new Map(); // key -> { en, where }
const add = (en, where) => { en = norm(en); if (!en || !letters(en)) return null; const k = h(en); if (!entries.has(k)) entries.set(k, { en, where: [where] }); else if (!entries.get(k).where.includes(where)) entries.get(k).where.push(where); return k; };

/* ---- 1. static HTML ---- */
let html = readFileSync(HTML, 'utf8');
const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
const edits = []; const uncovered = [];
const stack = []; let m, section = 'head';
const lineOf = i => html.slice(0, i).split('\n').length;
while ((m = re.exec(html))) {
  if (m[4] !== undefined) {
    const txt = m[4];
    if (letters(txt) && !stack.some(s => s.tr || s.noT || SKIP.has(s.tag)) && norm(txt) && !stack.some(s => s.tag === 'head' && s.tag !== 'title')) uncovered.push(`line ${lineOf(m.index)}: "${norm(txt).slice(0, 70)}"`);
    continue;
  }
  if (!m[2]) continue; // comment
  const close = m[1] === '/', tag = m[2].toLowerCase(), attrs = m[3] ?? '';
  if (!close) {
    const idm = attrs.match(/\sid="([^"]+)"/); if (idm && /^(summary|problem|solutions|limits|log|lab|attacks|day|privacy|classify|learn|review|objections|plan|run|menu|top)$/.test(idm[1])) section = idm[1];
    const dta = attrs.match(/\sdata-ta="([^"]+)"/);
    if (dta) for (const a of dta[1].split(/\s+/)) { const v = attrs.match(new RegExp('\\s' + a + '="([^"]*)"')); if (v) add(v[1], section + ' [' + a + ']'); }
    const selfClosing = /\/\s*$/.test(attrs) || VOID.has(tag);
    const hasT = /\sdata-t(?:=|\s|$|\/)/.test(attrs);
    const inTr = stack.some(s => s.tr), inSkip = stack.some(s => SKIP.has(s.tag));
    const start = !selfClosing && !inTr && !inSkip && (hasT || AUTO.has(tag)) && !/\sdata-no-t/.test(attrs);
    if (!selfClosing) stack.push({ tag, noT: /\sdata-no-t/.test(attrs), tr: start, openEnd: m.index + m[0].length, openStart: m.index, openLen: m[0].length, attrs, section });
  } else {
    let i = stack.length - 1; while (i >= 0 && stack[i].tag !== tag) i--; if (i < 0) continue;
    const el = stack[i]; stack.length = i;
    if (el.tr) {
      const inner = html.slice(el.openEnd, m.index); const key = add(inner, el.section);
      const openTag = html.slice(el.openStart, el.openEnd);
      let stamped = openTag;
      if (key) stamped = /\sdata-t="[^"]*"/.test(openTag) ? openTag.replace(/\sdata-t="[^"]*"/, ` data-t="${key}"`) : /\sdata-t(?=[\s>\/])/.test(openTag) ? openTag.replace(/\sdata-t(?=[\s>\/])/, ` data-t="${key}"`) : openTag.replace(/(\s*\/?>)$/, ` data-t="${key}"$1`);
      else stamped = openTag.replace(/\sdata-t(="[^"]*")?(?=[\s>\/])/, '');
      if (stamped !== openTag) edits.push([el.openStart, el.openEnd, stamped]);
    }
  }
}
for (const [a, b, s] of edits.sort((x, y) => y[0] - x[0])) html = html.slice(0, a) + s + html.slice(b);
writeFileSync(HTML, html);
const staticCount = entries.size;

/* ---- 2. t('...') literals in the scripts ---- */
const jsFiles = ['app.js', ...readdirSync(SITE + 'js').filter(f => f.endsWith('.js') && f !== 'i18n.js').map(f => 'js/' + f)];
const lit = /\b[tN]\(\s*('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/g;
for (const f of jsFiles) { const src = readFileSync(SITE + f, 'utf8'); let k; while ((k = lit.exec(src))) add(Function('return ' + k[1])(), f); }
const jsCount = entries.size - staticCount;

/* ---- 3. data files ---- */
const J = f => JSON.parse(readFileSync(SITE + 'data/' + f, 'utf8'));
const L = J('learning.json'), O = J('objections.json'), C = J('content.json'), A = J('attacks.json'), S = J('splitview.json');
L.glossary.forEach(g => { add(g.term, 'learn:glossary'); add(g.def, 'learn:glossary'); });
L.myths.forEach(x => { add(x.myth, 'learn:myths'); add(x.reality, 'learn:myths'); });
L.faq.forEach(x => { add(x.q, 'learn:faq'); add(x.a, 'learn:faq'); });
L.exercises.forEach(e => { add(e.title, 'learn:exercises'); e.parts.filter(p => p.type === 'p').forEach(p => add(p.text, 'learn:exercises')); });
O.forEach(o => { add(o.who, 'objections'); add(o.objection, 'objections'); add(o.answer, 'objections'); add(o.status, 'objections'); });
C.ps.forEach(p => { add(p.p, 'solutions'); add(p.problem, 'solutions'); add(p.fix, 'solutions'); add(p.tradeoff, 'solutions'); });
C.tl.forEach(x => { add(x.t, 'plan'); add(x.d, 'plan'); });
A.forEach(a => add(a.name, 'attacks'));
S.steps.forEach(s => { add(s.title, 'log:splitview'); s.witnesses.filter(w => w.startsWith('INCONSISTENT')).forEach(w => add(w, 'log:splitview')); });

/* ---- write English source ---- */
const out = {}; for (const [k, v] of [...entries].sort((a, b) => a[0].localeCompare(b[0]))) out[k] = { en: v.en, where: v.where.join(', ') };
writeFileSync('i18n/en.json', JSON.stringify(out, null, 1) + '\n');
console.log(`i18n/en.json: ${entries.size} strings (${staticCount} in index.html, ${jsCount} in scripts, ${entries.size - staticCount - jsCount} from data)`);
let bad = 0;
if (uncovered.length) { bad++; console.log('\nUncovered visible text in index.html (add data-t, or data-no-t if it must stay English):'); uncovered.forEach(u => console.log('  ' + u)); }

/* ---- 4. validate translations ---- */
if (process.argv.includes('--check')) {
  const tags = s => (s.match(/<\/?[a-z][^>]*>/gi) ?? []).map(x => x.replace(/\s+[a-z-]+="[^"]*"/gi, '').toLowerCase()).sort().join('');
  const hrefs = s => (s.match(/https?:\/\/[^\s"')<]+/g) ?? []).sort().join('|');
  const nums = s => (s.replace(/<[^>]+>/g, ' ').match(/\d+(?:[.,]\d+)?/g) ?? []).map(x => x.replace(',', '.')).sort().join('|');
  const ph = s => (s.match(/\{\w+\}/g) ?? []).sort().join('');
  const code = s => (s.match(/`[^`]+`/g) ?? []).sort().join('|');
  for (const f of readdirSync('i18n').filter(f => /^[a-z]{2}\.json$/.test(f) && f !== 'en.json')) {
    const tr = JSON.parse(readFileSync('i18n/' + f, 'utf8')); const miss = [], orphan = [], broken = [];
    for (const [k, v] of Object.entries(out)) {
      const x = tr[k]; if (x === undefined || x === '') { miss.push(k); continue; }
      const why = []; if (tags(v.en) !== tags(x)) why.push('tags'); if (ph(v.en) !== ph(x)) why.push('placeholders'); if (hrefs(v.en) !== hrefs(x)) why.push('urls'); if (nums(v.en) !== nums(x)) why.push('numbers'); if (code(v.en) !== code(x)) why.push('code');
      if (why.length) broken.push(`${k} [${why.join(', ')}] ${v.en.slice(0, 50)}`);
    }
    for (const k of Object.keys(tr)) if (!(k in out)) orphan.push(k);
    console.log(`\n${f}: ${Object.keys(out).length - miss.length}/${Object.keys(out).length} translated, ${miss.length} missing, ${orphan.length} orphaned, ${broken.length} structurally different`);
    miss.slice(0, 15).forEach(k => console.log('  missing  ' + k + '  ' + out[k].en.slice(0, 60)));
    broken.slice(0, 40).forEach(b => console.log('  broken   ' + b));
    if (miss.length || broken.length) bad++;
  }
}
process.exit(bad ? 1 : 0);
