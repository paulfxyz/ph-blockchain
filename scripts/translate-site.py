#!/usr/bin/env python3
"""Translate the landing page strings with OpenRouter (inference is billed to your OpenRouter account).

  OPENROUTER_API_KEY=... python3 scripts/translate-site.py fr            # translate what is missing or changed
  python3 scripts/translate-site.py fr --review                          # second model proofreads and proposes fixes (written to i18n/review.fr.json)

Reads i18n/en.json (made by `npm run i18n`), writes i18n/<lang>.json keyed by the same hashes. Only missing keys are sent, so
accepted translations are never paid for twice. Behind a credential-injecting HTTPS proxy no key is needed.
"""
import json, os, sys, re, time, concurrent.futures as cf
import httpx

LANG = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else 'fr'
REVIEW = '--review' in sys.argv
MODEL = os.environ.get('TRANSLATE_MODEL', 'openai/gpt-6.2-sol')
REVIEW_MODEL = os.environ.get('REVIEW_MODEL', 'google/gemini-4-hydrogen')
KEY = os.environ.get('OPENROUTER_API_KEY', '')
NAMES = {'fr': 'French (France)'}
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
EN = json.load(open(f'{ROOT}/i18n/en.json'))
OUT = f'{ROOT}/i18n/{LANG}.json'
TR = json.load(open(OUT)) if os.path.exists(OUT) else {}
USAGE = {'prompt': 0, 'completion': 0, 'calls': 0}

RULES = f"""You are a professional localiser translating a technical, open-source landing page from English into {NAMES.get(LANG, LANG)}.
The page proposes a public transparency log of Product Hunt upvotes and an open scoring algorithm. Tone: warm, direct, a little funny in the "fun" voice (a parody of the character Bubbles from Trailer Park Boys, who loves counting his kitties and hates cheaters), and technically serious everywhere else. Natural, idiomatic, concise French that a French engineer or maker would write. Address the reader formally (vouvoiement) when you need an imperative.

HARD RULES
1. Output ONLY a JSON object mapping each given key to its translation. Same keys, no extras, no commentary.
2. Keep every HTML tag and attribute exactly as in the source (<b>, <i>, <code>, <a href="...">, <br>, <span ...>). Translate only the human text between them. Keep the same number of tags in the same nesting.
3. Keep {{placeholders}} such as {{n}} or {{names}} exactly, and Markdown: `code` stays in backticks and untranslated, **bold** stays bold, [link text](url) keeps its URL and you translate only the link text.
4. Keep all numbers exactly as written (digits and decimal points, e.g. 0.40, 1.00, 28, 5-of-7), all URLs, file names, commands (npm run lab), identifiers (FOSS_PURE, FREE_CLOSED, OPEN_CORE, FREEMIUM, COMMERCIAL, tierAtCast, fresh-heavy, low-trust-heavy, p_evil) and the middle dot separator " · ".
5. Never translate these product and technical names: Product Hunt, Raw, Clean, Kitty, gated, flat, floor, neutral, Bubbles, Merkle, Ed25519, SHA-256, RFC numbers, C2SP, OpenTimestamps, OSI, GitHub, OpenRouter, model names, MIT, Node, DPIA, GDPR, k-anonymity terms in code.
6. Do not add, remove or soften facts, numbers or caveats. Keep the same register and roughly the same length so interface text still fits.
7. French typography: use « » (with non-breaking spaces inside) for prose quotes but keep straight quotes inside code, identifiers and HTML attributes; put a non-breaking space (U+00A0) before : ; ! ? ; use the French apostrophe style of a normal keyboard (').
8. Keep ALL-CAPS labels in capitals (e.g. "RAW", "CLEAN", "KITTY" stay as they are; "WEIGHT OF THIS BALLOT" becomes capitals too).
9. Strings that are only a key name, a number or a product name are returned unchanged.

GLOSSARY (use consistently): log / transparency log = journal / journal de transparence; witness = témoin; checkpoint = point de contrôle; cosignature = cosignature; consistency proof = preuve de cohérence; inclusion proof = preuve d'inclusion; leaf = feuille; root = racine; hash = hash; Merkle tree = arbre de Merkle; split-view attack = attaque de split-view; upvote = upvote; vote = vote; ballot = bulletin; launch = lancement; maker = maker; sybil = sybil; farm (of fake accounts) = ferme (de faux comptes); tier = palier; free and open source = gratuit et open source; trust = confiance; weight = poids; cohort = cohorte; nullifier = nullifier; tamper = falsifier; audit = audit; appeal = recours; shadow mode = mode shadow; kill criteria = critères d'arrêt; honest = honnête; newcomers = nouveaux venus; regulars = habitués; fake = faux; Truth (view of honest votes) = Vérité; kittie(s) = chaton(s); "Count the kitties. Check the count." = « Comptez les chatons. Vérifiez le compte. ».
For the Bubbles quote, keep it in his voice: first person, short sentences, and keep the censored f*** form."""

def call(model, system, user, max_tokens=7000, effort=None):
    headers = {'Content-Type': 'application/json'}
    if KEY: headers['Authorization'] = 'Bearer ' + KEY
    body = {'model': model, 'messages': [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}], 'temperature': 0.2, 'max_tokens': max_tokens, 'response_format': {'type': 'json_object'}}
    if effort: body['reasoning'] = {'effort': effort}
    for attempt in range(3):
        try:
            r = httpx.post('https://openrouter.ai/api/v1/chat/completions', headers=headers, json=body, timeout=95)
            if r.status_code >= 500 or r.status_code == 429: raise RuntimeError(f'http {r.status_code}')
            r.raise_for_status(); d = r.json()
            u = d.get('usage', {}); USAGE['prompt'] += u.get('prompt_tokens', 0); USAGE['completion'] += u.get('completion_tokens', 0); USAGE['calls'] += 1
            txt = d['choices'][0]['message']['content']
            if not txt: raise RuntimeError('empty reply, finish_reason=' + str(d['choices'][0].get('finish_reason')))
            m = re.search(r'\{.*\}', txt, re.S); return json.loads(m.group(0))
        except Exception as e:
            print('  retry', attempt + 1, str(e)[:120], flush=True); time.sleep(2 + attempt * 3)
    return {}

def batches(items, limit=3800):
    cur, size = [], 0
    for k, v in items:
        n = len(v['en']) + 40
        if cur and size + n > limit: yield cur; cur, size = [], 0
        cur.append((k, v)); size += n
    if cur: yield cur

def translate_batch(b):
    payload = {k: {'en': v['en'], 'where': v['where'].split(',')[0]} for k, v in b}
    res = call(MODEL, RULES, 'Translate the "en" value of each entry. Return {"key": "translation", ...}.\n' + json.dumps(payload, ensure_ascii=False))
    return {k: res[k] for k, _ in b if isinstance(res.get(k), str) and res[k].strip()}

if not REVIEW:
    todo = [(k, v) for k, v in sorted(EN.items(), key=lambda kv: (kv[1]['where'], kv[0])) if not TR.get(k)]
    print(f'{len(todo)} strings to translate with {MODEL}', flush=True)
    with cf.ThreadPoolExecutor(5) as ex:
        for res in ex.map(translate_batch, list(batches(todo))):
            TR.update(res); json.dump(TR, open(OUT, 'w'), ensure_ascii=False, indent=1); print('  saved', len(TR), flush=True)
else:
    SYS = f"""You proofread an English to {NAMES.get(LANG, LANG)} translation of a technical landing page. Compare each pair against the glossary and rules below and report ONLY real problems: wrong or lost meaning, a changed number or caveat, English left untranslated (except allowed names), unnatural or ungrammatical French, inconsistent glossary terms, broken typography, text that is much longer than the English. Do not report style preferences. For each problem return a corrected full translation that keeps all HTML tags, {{placeholders}}, Markdown and URLs unchanged.
Output a JSON object {{"issues": [{{"key": "...", "problem": "short reason", "fix": "corrected translation"}}]}}; use an empty list if all is fine.

{RULES}"""
    pairs = [(k, {'en': EN[k]['en'], 'where': EN[k]['where']}) for k in EN if TR.get(k)]
    def rev(b):
        payload = {k: {'en': v['en'], 'fr': TR[k]} for k, v in b}
        return call(REVIEW_MODEL, SYS, json.dumps(payload, ensure_ascii=False), max_tokens=12000, effort='low').get('issues', [])
    issues = []
    with cf.ThreadPoolExecutor(5) as ex:
        for r in ex.map(rev, list(batches(pairs, 4200))): issues += r
    json.dump(issues, open(f'{ROOT}/i18n/review.{LANG}.json', 'w'), ensure_ascii=False, indent=1)
    print(len(issues), 'issues proposed')
json.dump(USAGE, open(f'{ROOT}/i18n/.usage.{LANG}.{"review" if REVIEW else "translate"}.json', 'w'))
print('usage', USAGE)
