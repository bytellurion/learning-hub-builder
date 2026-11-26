#!/usr/bin/env node
// Copyright (c) 2026 Alexander Neben (Tellurion). Licensed under FSL-1.1-MIT, see LICENSE-FSL.md and LICENSING.md:
// free for any use except a competing product; MIT two years after publication.
// Lern-Hub verifier — dependency-free. Usage:
//   node verify.mjs <hub.html> [template.html]
// Exit code 0 = clean (warnings allowed), 1 = errors found.
import fs from 'fs';
import vm from 'vm';
import { execSync } from 'child_process';

const [,, hubPath, tplPath] = process.argv;
if (!hubPath) { console.error('usage: node verify.mjs <hub.html> [template.html]'); process.exit(2); }
const raw = fs.readFileSync(hubPath, 'utf8');
const html = raw.replace(/<!--[\s\S]*?-->/g, '');
const errors = [], warns = [];
const err = m => errors.push(m), warn = m => warns.push(m);

/* ---------- 1. tag balance ---------- */
for (const t of ['div','section','script','style','details','summary','body','html','main','aside','header','footer','table','span','select','button']) {
  const open = (html.match(new RegExp('<' + t + '(\\s|>)', 'g')) || []).length;
  const close = (html.match(new RegExp('</' + t + '>', 'g')) || []).length;
  if (open !== close) err(`tag imbalance <${t}>: ${open} open vs ${close} close`);
}

/* ---------- 2. extract script + node --check ---------- */
const reS = /<script>([\s\S]*?)<\/script>/g; let m, script = '';
while ((m = reS.exec(html))) if (m[1].length > script.length) script = m[1];
if (!script) err('no <script> block found');
const tmp = '/tmp/learnhub-verify-' + process.pid + '.js';
fs.writeFileSync(tmp, script);
try { execSync(`node --check ${JSON.stringify(tmp)}`, { stdio: 'pipe' }); }
catch (e) { err('node --check failed: ' + e.stderr.toString().slice(0, 250)); }
fs.unlinkSync(tmp);

/* ---------- 3. eval config/data part ---------- */
const MARK = 'ENGINE  (do not edit when reusing)';
let cut = script.indexOf(MARK);
if (cut < 0) err('ENGINE marker missing'); else cut = script.lastIndexOf('/*', cut);
let COURSE, ROUND, SIM, POOL, CARDS, GLOSSARY, UI, MIGRATE;
try {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(script.slice(0, cut) + `\n;__out={COURSE,ROUND,POOL,CARDS,
    SIM:typeof SIM!=='undefined'?SIM:null, GLOSSARY:typeof GLOSSARY!=='undefined'?GLOSSARY:null,
    UI:typeof UI!=='undefined'?UI:null, MIGRATE:typeof MIGRATE!=='undefined'?MIGRATE:null};`, ctx, { timeout: 5000 });
  ({ COURSE, ROUND, SIM, POOL, CARDS, GLOSSARY, UI, MIGRATE } = ctx.__out);
} catch (e) { err('config/data eval failed: ' + e.message); }

/* ---------- 4. engine + style identity vs template ---------- */
if (!/const ENGINE_VERSION=/.test(script)) err('ENGINE_VERSION constant missing in engine');
if (tplPath) {
  const tpl = fs.readFileSync(tplPath, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const reT = /<script>([\s\S]*?)<\/script>/g; let tm, tscript = '';
  while ((tm = reT.exec(tpl))) if (tm[1].length > tscript.length) tscript = tm[1];
  const eng = s => { const i = s.indexOf(MARK); return i < 0 ? null : s.slice(s.lastIndexOf('/*', i)); };
  if (eng(script) !== eng(tscript)) err('ENGINE differs from template (must be byte-identical)');
  const styleOf = s => { const x = s.match(/<style>([\s\S]*?)<\/style>/); return x ? x[1] : ''; };
  const strip = css => css.split('\n').filter(l => !/--accent/.test(l)).join('\n');
  if (strip(styleOf(html)) !== strip(styleOf(tpl))) err('<style> differs from template beyond --accent* lines');
  // all secondary script blocks (e.g. the early-theme snippet) must match the template
  const others = s => { const r = /<script>([\s\S]*?)<\/script>/g; const out = []; let x; while ((x = r.exec(s))) out.push(x[1]); const longest = out.reduce((a, b) => b.length > a.length ? b : a, ''); return out.filter(b => b !== longest).sort().join('\n@@\n'); };
  if (others(html) !== others(tpl)) err('secondary <script> blocks differ from template (head theme snippet)');
}

/* ---------- 4b. language ---------- */
// The hub says which language its content is written in (COURSE.lang). The lang attribute of the page must say the same:
// the widgets read it before the engine starts. German content gets the German interface, every other language the English one.
if (COURSE && typeof COURSE === 'object') {
  const pageLang = ((raw.match(/<html\b[^>]*>/i) || [''])[0].match(/\blang\s*=\s*["']?([A-Za-z-]+)/) || [])[1] || '';
  const code = /^[a-z]{2,3}(-[a-z]{2,4})?$/i;
  if (COURSE.lang == null) warn("COURSE.lang missing: add the two-letter code of the content language (lang:'de', lang:'en', ...). Without it the interface follows the page's lang attribute (" + (pageLang || 'none') + ')');
  else if (typeof COURSE.lang !== 'string' || !code.test(COURSE.lang)) err("COURSE.lang must be a language code such as 'de' or 'en'");
  else if (pageLang.toLowerCase().slice(0, 2) !== COURSE.lang.toLowerCase().slice(0, 2)) err('the page says lang="' + pageLang + '" but COURSE.lang is "' + COURSE.lang + '": set both to the language of the content');
  if (COURSE.ui != null && COURSE.ui !== 'de' && COURSE.ui !== 'en') err("COURSE.ui must be 'de' or 'en' (the interface language this hub starts in)");
}

/* ---------- 5. data integrity ---------- */
if (POOL && CARDS) {
  const secIds = [...html.matchAll(/<section[^>]*class="learn"[^>]*data-sec="([^"]+)"/g)].map(x => x[1]);
  if (!secIds.length) err('no <section class="learn" data-sec=…> found');
  if (new Set(secIds).size !== secIds.length) err('duplicate data-sec ids');
  // accordion counts per section, for ref#N anchor validation
  const accCount = {};
  for (const id of secIds) {
    const m2 = html.match(new RegExp('<section[^>]*data-sec="' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[\\s\\S]*?(?=<section[^>]*class="learn"|</main>)'));
    accCount[id] = m2 ? (m2[0].match(/<details class="acc/g) || []).length : 0;
  }
  const refSec = r => String(r || '').split('#')[0];
  const refOk = (r, at) => {
    const sec = refSec(r), anch = String(r || '').split('#')[1];
    if (!secIds.includes(sec)) { err(`${at}: ref "${r}" matches no data-sec`); return; }
    if (anch !== undefined) {
      const nAcc = parseInt(anch, 10);
      if (!Number.isInteger(nAcc) || nAcc < 1 || nAcc > accCount[sec]) err(`${at}: ref anchor "#${anch}" out of range (section "${sec}" has ${accCount[sec]} accordions)`);
    }
  };
  const posWords = /\b(alle (drei|vier|genannten|oben|obigen)|beide[ns]? (Antworten|Aussagen)|[Kk]eine der (genannten|obigen)|[Aa]lle Antworten|all of the above|none of the above|both [AaBb] and)/;
  const qSeen = new Map(), fSeen = new Map();
  POOL.forEach((it, i) => {
    const at = `POOL[${i}] (${(it.q || '').slice(0, 50)}…)`;
    if (!['mc','tf','cloze','short','match'].includes(it.t)) err(`${at}: unknown type "${it.t}"`);
    if (it.pri !== 'core' && it.pri !== 'ext') err(`${at}: pri must be core|ext`);
    refOk(it.ref, at);
    if (typeof it.e !== 'string' || !it.e.trim()) err(`${at}: explanation e is required for every item (incl. short)`);
    if (qSeen.has(it.q)) err(`${at}: duplicate question text with POOL[${qSeen.get(it.q)}] → progress-ID collision`); else qSeen.set(it.q, i);
    if (it.t === 'mc') {
      if (!Array.isArray(it.o) || it.o.length < 2) err(`${at}: mc needs >=2 options`);
      else {
        if (!Number.isInteger(it.a) || it.a < 0 || it.a >= it.o.length) err(`${at}: mc answer index out of range`);
        if (new Set(it.o.map(o => o.trim())).size !== it.o.length) err(`${at}: duplicate mc option text`);
        it.o.forEach(o => { if (posWords.test(o)) warn(`${at}: option may break under shuffle: "${o.slice(0, 60)}"`); });
      }
    }
    if (it.t === 'tf' && typeof it.a !== 'boolean') err(`${at}: tf answer must be boolean`);
    if (it.t === 'cloze') {
      const blanks = ((it.q || '').match(/___/g) || []).length;
      if (blanks !== 1) err(`${at}: cloze must contain exactly one ___ (has ${blanks})`);
      if (!Array.isArray(it.a) || !it.a.length || it.a.some(x => !String(x).trim())) err(`${at}: cloze needs non-empty answer array`);
      else it.a.forEach(a => { if (/&[a-zA-Z#0-9]+;/.test(a)) err(`${at}: HTML entity in cloze answer "${a}" — use the literal character`); });
    }
    if (it.t === 'short' && (typeof it.a !== 'string' || !it.a.trim())) err(`${at}: short needs model answer string`);
    if (it.t === 'match') {
      if (!Array.isArray(it.pairs) || it.pairs.length < 2) err(`${at}: match needs >=2 pairs`);
      else {
        it.pairs.forEach((p, k) => { if (!Array.isArray(p) || p.length !== 2) err(`${at}: pair[${k}] must be [term, statement]`); });
        const terms = it.pairs.map(p => p && p[0]);
        if (new Set(terms).size !== terms.length) err(`${at}: duplicate terms in match pairs`);
      }
    }
  });
  CARDS.forEach((c, i) => {
    const at = `CARDS[${i}] (${(c.front || '').slice(0, 40)}…)`;
    if (c.pri !== 'core' && c.pri !== 'ext') err(`${at}: pri must be core|ext`);
    refOk(c.ref, at);
    if (!c.front || !c.back) err(`${at}: front/back required`);
    if (fSeen.has(c.front)) err(`${at}: duplicate front with CARDS[${fSeen.get(c.front)}] → progress-ID collision`); else fSeen.set(c.front, i);
  });

  /* ---------- 6. policy warnings ---------- */
  const corePct = Math.round(100 * ([...POOL, ...CARDS].filter(x => x.pri === 'core').length) / (POOL.length + CARDS.length));
  if (corePct < 45 || corePct > 70) warn(`core share ${corePct}% outside 45-70% band (Prüfungsfokus loses meaning when too high, misses content when too low)`);
  if (POOL.length < 70) warn(`POOL has ${POOL.length} quiz items; skill floor is >=70 (100-160+ for broad courses)`);
  if (CARDS.length < 55) warn(`CARDS has ${CARDS.length} cards; skill floor is >=55`);
  secIds.forEach(id => {
    const q = POOL.filter(x => refSec(x.ref) === id).length, cc = CARDS.filter(x => refSec(x.ref) === id).length;
    if (q < 4) warn(`section "${id}": only ${q} quiz items (aim >=4)`);
    if (cc < 3) warn(`section "${id}": only ${cc} cards (aim >=3)`);
  });

  /* ---------- 7. glossary audit + dash policy ---------- */
  const lcM = html.match(/<div class="content" id="learnContent">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/);
  const itemText = [];
  POOL.forEach(it => { itemText.push(it.q, it.e || ''); if (it.o) itemText.push(...it.o); if (typeof it.a === 'string') itemText.push(it.a); if (Array.isArray(it.a)) itemText.push(...it.a.map(String)); if (it.pairs) it.pairs.forEach(p => itemText.push(...p)); });
  CARDS.forEach(c => itemText.push(c.front, c.back));
  const deent = t => String(t)
    .replace(/&auml;/g, 'ä').replace(/&ouml;/g, 'ö').replace(/&uuml;/g, 'ü')
    .replace(/&Auml;/g, 'Ä').replace(/&Ouml;/g, 'Ö').replace(/&Uuml;/g, 'Ü')
    .replace(/&szlig;/g, 'ß').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, d) => String.fromCodePoint(parseInt(d, 16)))
    .replace(/&rsquo;/g, '’').replace(/&lsquo;/g, '‘').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/&bdquo;/g, '„').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  const corpus = deent((lcM ? lcM[1] : '') + '\n' + itemText.join('\n'));
  if (GLOSSARY) {
    const dead = [];
    for (const [k, v] of Object.entries(GLOSSARY)) {
      const names = [k, ...((v && v.alias) || [])];
      names.forEach(nm => { if (/&[a-zA-Z#0-9]+;/.test(nm)) err(`GLOSSARY key/alias "${nm}" contains an HTML entity; runtime matching uses decoded text, use the literal character`); });
      if (!names.some(nm => corpus.includes(nm))) dead.push(k);
      if (v && v.ref) refOk(v.ref, `GLOSSARY["${k}"]`);
      if (v && v.alias) v.alias.forEach(a => { if (GLOSSARY[a]) err(`GLOSSARY["${k}"]: alias "${a}" collides with an existing glossary key`); });
    }
    if (dead.length) warn(`glossary entries never found in content (dead, check spelling or add alias): ${dead.slice(0, 10).join(', ')}${dead.length > 10 ? ` +${dead.length - 10} more` : ''}`);
    const known = new Set(Object.keys(GLOSSARY).concat(...Object.values(GLOSSARY).map(v => (v && v.alias) || [])));
    const freq = {};
    (corpus.replace(/<[^>]+>/g, ' ').match(/(?<![\p{L}\p{N}])[A-ZÄÖÜ]{2,6}(?![\p{L}\p{N}])/gu) || []).forEach(t => freq[t] = (freq[t] || 0) + 1);
    const cand = Object.entries(freq).filter(([t, n]) => n >= 2 && !known.has(t) && !/^(II|III|IV|VI|VII|VIII|IX|XI|XII|SS|WS|OK|NEIN|JA|UND|ODER|NICHT|ABER|MEHR|ALLE|KEIN|SEHR|AUCH|NUR|VS)$/.test(t)).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (cand.length) warn(`possible glossary candidates (all-caps, seen >=2x, not covered): ${cand.map(([t, n]) => `${t}(${n}x)`).join(', ')}`);
    /* glossary policy (see SKILL.md): lean descs, abbrevs as aliases, refs, rare terms */
    const longD = Object.entries(GLOSSARY).filter(([k, v]) => v && v.desc && deent(v.desc).length > 220).map(([k]) => k);
    if (longD.length) warn(`glossary desc over 220 chars (tooltips define, they do not teach): ${longD.join(', ')}`);
    const abbrDup = [];
    for (const [k, v] of Object.entries(GLOSSARY)) {
      if (!/^[A-ZÄÖÜ0-9-]{2,8}$/.test(k)) continue;
      for (const [k2, v2] of Object.entries(GLOSSARY)) {
        if (k2 === k || /^[A-ZÄÖÜ0-9-]{2,8}$/.test(k2)) continue;
        const vLong = ((v && v.long) || '').trim().replace(/\s*\(.*/, '');
        const rx = new RegExp('(^|[^A-Za-z0-9])' + k + '([^A-Za-z0-9]|$)');
        if (vLong === k2 || rx.test((v2 && v2.long) || '')) { abbrDup.push(`${k} (make it an alias of "${k2}")`); break; }
      }
    }
    if (abbrDup.length) warn(`abbreviation keys duplicating a spelled-out entry: ${abbrDup.join('; ')}`);
    const secsHtml = (lcM ? lcM[1] : '').split(/<section class="learn" data-sec="/).slice(1).map(deent);
    const rare = [], noRef = [];
    for (const [k, v] of Object.entries(GLOSSARY)) {
      const names = [k, ...((v && v.alias) || [])];
      let occ = 0; names.forEach(nm => { occ += corpus.split(nm).length - 1; });
      if (occ === 1) rare.push(k);
      const hits = secsHtml.filter(sh => names.some(nm => sh.includes(nm))).length;
      if (!(v && v.ref) && hits >= 2) noRef.push(k);
    }
    if (rare.length) warn(`glossary entries appearing only once in all content (tooltip adds little there, keep consciously): ${rare.slice(0, 10).join(', ')}${rare.length > 10 ? ` +${rare.length - 10} more` : ''}`);
    if (noRef.length) warn(`glossary entries without ref though the term appears in 2+ sections (add ref for the Im-Skript jump): ${noRef.slice(0, 10).join(', ')}${noRef.length > 10 ? ` +${noRef.length - 10} more` : ''}`);
  }
  const emDashes = (corpus.match(/—/g) || []).length;
  if (emDashes) warn(`dash policy: ${emDashes} em dash(es) in content/items; use commas, colons or periods`);
  const enDashes = (corpus.match(/ – /g) || []).length;
  if (enDashes) warn(`dash policy: ${enDashes} spaced en dash(es) used as clause separator; use commas, colons or periods (unspaced en dash for ranges like 8.–13. Jh. is fine)`);
  const exN = POOL.filter(x => x.exam).length + CARDS.filter(x => x.exam).length;
  if (!exN) warn('no exam:true items — if past exams/quizzes exist in the sources, tag them (Altfragen features stay hidden otherwise)');
  /* question-type mix: variety floor (a hub of 70 tf items passes counts but fails learners) */
  {
    const n = POOL.length || 1;
    const cnt = {}; POOL.forEach(it => cnt[it.t] = (cnt[it.t] || 0) + 1);
    ['mc', 'tf', 'cloze'].forEach(t => {
      const share = (cnt[t] || 0) / n;
      if (share < 0.10) warn(`question-type mix: only ${cnt[t] || 0} '${t}' items (${Math.round(share * 100)}%; aim >=10% each for mc/tf/cloze)`);
    });
    if (!cnt.short) warn(`question-type mix: no 'short' (Kurzantwort) items; add some if the exam has open questions`);
    if (!cnt.match) warn(`question-type mix: no 'match' (Zuordnung) items; add some if the material has term/definition or category structure`);
  }
  /* volume scaling: the global floor is too low for section-rich courses */
  {
    const per = POOL.length / Math.max(1, secIds.length);
    if (secIds.length >= 8 && per < 8) warn(`volume: ${POOL.length} quiz items over ${secIds.length} sections (${per.toFixed(1)}/section; broad courses should average >=8, i.e. 100-160+ total)`);
    const cper = CARDS.length / Math.max(1, secIds.length);
    if (secIds.length >= 8 && cper < 5) warn(`volume: ${CARDS.length} cards over ${secIds.length} sections (${cper.toFixed(1)}/section; broad courses should average >=5)`);
  }
  /* anchor usage: long sections should mostly use ref:'sec#N' precision */
  {
    const accCount = {};
    (lcM ? lcM[1] : '').replace(/<section class="learn" data-sec="([a-z0-9-]+)">([\s\S]*?)(?=<section class="learn" |$)/g, (m, id, body) => { accCount[id] = (body.match(/<details class="acc"/g) || []).length; return m; });
    const lazy = [];
    for (const [id, n] of Object.entries(accCount)) {
      if (n < 4) continue;
      const refs = [...POOL, ...CARDS].filter(it => String(it.ref || '').split('#')[0] === id);
      if (!refs.length) continue;
      const anchored = refs.filter(it => String(it.ref).includes('#')).length;
      if (anchored / refs.length < 0.3) lazy.push(`${id} (${anchored}/${refs.length} anchored, ${n} accordions)`);
    }
    if (lazy.length) warn(`anchor usage: long sections with mostly section-level refs, prefer ref:'sec#N' so Im-Skript jumps land exactly: ${lazy.join('; ')}`);
  }
  /* accent readability: active buttons render white text on --accent */
  {
    const accs = [...html.matchAll(/--accent:\s*#([0-9a-fA-F]{6})/g)].slice(0, 2);
    const lum = hex => { const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    accs.forEach((m, i) => { const contrast = 1.05 / (lum(m[1]) + .05); if (contrast < 2.2) warn(`accent #${m[1]} (${i === 0 ? 'light' : 'dark'} theme) has only ${contrast.toFixed(1)}:1 contrast to the white button text; pick a deeper shade`); });
  }
  if (COURSE && COURSE.title && COURSE.title.length > 35) warn(`COURSE.title is ${COURSE.title.length} chars; keep it to the course name (<=35 chars) and put descriptors in subtitle, or the app bar wraps`);
  const gN = GLOSSARY ? Object.keys(GLOSSARY).length : 0;
  if (gN > 0 && gN < 12) warn(`glossary has ${gN} entries; Glossar tab appears at >=12 (tooltips work regardless)`);
  console.log(`stats: ${POOL.length} quiz items, ${CARDS.length} cards, ${secIds.length} sections, core ${corePct}%, exam-flagged ${exN}, glossary ${gN}, ROUND ${ROUND}${SIM ? `, SIM ${SIM.n}q/${SIM.minutes}min` : ''}`);
}

/* ---------- report ---------- */
warns.forEach(w => console.log('WARN:', w));
errors.forEach(e => console.log('ERROR:', e));
console.log(errors.length ? `\n${hubPath.split('/').pop()}: ${errors.length} error(s), ${warns.length} warning(s)` : `\n${hubPath.split('/').pop()}: OK (${warns.length} warning(s))`);
process.exit(errors.length ? 1 : 0);
