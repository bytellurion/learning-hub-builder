/* ===========================================================================
   LERN-HUB WIDGETS MODULE v1.4 (for engine v4.20 and later)
   Offline interactive learning elements for the Lernen content. Author them as
     <div class="wx" data-wx="TYPE"> + one JSON data element (type="application/json") holding { …config… } </div>
   Types: plot · calc · steps · order · sort · flow · bars · timeline · check · hotspot · figure · scene
   Rendered while the page parses (before the engine init) and re-rendered inside the
   Skript-Auszug drawer. No libraries, theme tokens only, keyboard operable.
   =========================================================================== */
(function () {
  'use strict';
  if (window.LernWidgets) return; // another copy of the kit already rendered the widgets
  // the language of the buttons: the one the reader chose for the interface (footer of the hub), else the hub's own (the lang attribute of the page)
  const LANG = (() => { let l = null; try { l = localStorage.getItem('hub:lang'); } catch (e) {} return l === 'de' || l === 'en' ? l : (document.documentElement.lang || 'de').slice(0, 2).toLowerCase(); })();
  const L = LANG !== 'de' ? { // every language but German gets the English strings
    check: 'Check', reset: 'Start over', solution: 'Show solution', shuffle: 'Shuffle', next: 'Next step', all: 'Show all', again: 'Try again',
    right: 'Correct.', wrong: 'Not quite.', ofRight: (a, b) => a + ' of ' + b + ' correct', posRight: (a, b) => a + ' of ' + b + ' in the right place',
    up: 'Move up', down: 'Move down', pick: 'Pick an item, then its category.', place: 'Place here', pool: 'Not sorted yet', step: 'Step', of: 'of',
    reveal: 'Show answer', think: 'Think first, then reveal.', allSpots: 'Show all labels', spotHint: 'Select a number to see what it marks.', table: 'Table',
    open: n => n + (n === 1 ? ' item is' : ' items are') + ' not sorted yet.', chart: 'Chart', model: 'Model answer:', quick: 'Quick check', back: 'Back', play: 'Play', stop: 'Stop', figure: 'Figure', scene: 'Interactive scene', sceneErr: 'This scene could not be loaded. The text of the section contains everything you need.', bad: n => 'Widget "' + n + '" has no valid configuration.'
  } : {
    check: 'Prüfen', reset: 'Von vorne', solution: 'Lösung zeigen', shuffle: 'Neu mischen', next: 'Nächster Schritt', all: 'Alle zeigen', again: 'Nochmal',
    right: 'Richtig.', wrong: 'Noch nicht ganz.', ofRight: (a, b) => a + ' von ' + b + ' richtig', posRight: (a, b) => a + ' von ' + b + ' an der richtigen Stelle',
    up: 'Nach oben', down: 'Nach unten', pick: 'Erst ein Element wählen, dann die Kategorie.', place: 'Hierher', pool: 'Noch nicht zugeordnet', step: 'Schritt', of: 'von',
    reveal: 'Antwort zeigen', think: 'Erst selbst überlegen, dann aufdecken.', allSpots: 'Alle Beschriftungen zeigen', spotHint: 'Eine Nummer wählen, um zu sehen, was sie markiert.', table: 'Tabelle',
    open: n => n + (n === 1 ? ' Element ist' : ' Elemente sind') + ' noch nicht zugeordnet.', chart: 'Diagramm', model: 'Musterantwort:', quick: 'Kurz prüfen', back: 'Zurück', play: 'Abspielen', stop: 'Stopp', figure: 'Abbildung', scene: 'Interaktive Szene', sceneErr: 'Diese Szene konnte nicht geladen werden. Der Text des Abschnitts enthält alles Nötige.', bad: n => 'Widget "' + n + '" ohne gültige Konfiguration.'
  };
  const DEC = LANG === 'de' ? ',' : '.', GRP = LANG === 'de' ? '.' : ',';
  const TONES = ['var(--accent)', 'var(--warn)', 'var(--good)', 'var(--violet)', 'var(--bad)', 'var(--gold)'];
  const tone = t => typeof t === 'string' && t ? (/^(accent|warn|good|violet|bad|gold|muted|soft|ink)$/.test(t) ? 'var(--' + t + ')' : t) : TONES[((t || 1) - 1) % TONES.length];
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const icon = (n, sm) => typeof ic === 'function' ? ic(n, sm) : '';

  /* icons the engine sprite does not carry: added once so ic('name') resolves */
  const SPRITE = {"calc": "<symbol id=\"i-calc\" viewBox=\"0 0 24 24\"><rect width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\" /><line x1=\"8\" x2=\"16\" y1=\"6\" y2=\"6\" /><line x1=\"16\" x2=\"16\" y1=\"14\" y2=\"18\" /><path d=\"M16 10h.01\" /><path d=\"M12 10h.01\" /><path d=\"M8 10h.01\" /><path d=\"M12 14h.01\" /><path d=\"M8 14h.01\" /><path d=\"M12 18h.01\" /><path d=\"M8 18h.01\" /></symbol>", "chevron-down": "<symbol id=\"i-chevron-down\" viewBox=\"0 0 24 24\"><path d=\"m6 9 6 6 6-6\" /></symbol>", "chevron-up": "<symbol id=\"i-chevron-up\" viewBox=\"0 0 24 24\"><path d=\"m18 15-6-6-6 6\" /></symbol>", "history": "<symbol id=\"i-history\" viewBox=\"0 0 24 24\"><path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /><path d=\"M3 3v5h5\" /><path d=\"M12 7v5l4 2\" /></symbol>", "list-ordered": "<symbol id=\"i-list-ordered\" viewBox=\"0 0 24 24\"><path d=\"M10 12h11\" /><path d=\"M10 18h11\" /><path d=\"M10 6h11\" /><path d=\"M4 10h2\" /><path d=\"M4 6h1v4\" /><path d=\"M6 18H4c0-1 2-2 2-3s-1-1.5-2-1\" /></symbol>", "scan-eye": "<symbol id=\"i-scan-eye\" viewBox=\"0 0 24 24\"><path d=\"M3 7V5a2 2 0 0 1 2-2h2\" /><path d=\"M17 3h2a2 2 0 0 1 2 2v2\" /><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\" /><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\" /><circle cx=\"12\" cy=\"12\" r=\"1\" /><path d=\"M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0\" /></symbol>", "workflow": "<symbol id=\"i-workflow\" viewBox=\"0 0 24 24\"><rect width=\"8\" height=\"8\" x=\"3\" y=\"3\" rx=\"2\" /><path d=\"M7 11v4a2 2 0 0 0 2 2h4\" /><rect width=\"8\" height=\"8\" x=\"13\" y=\"13\" rx=\"2\" /></symbol>", "circle-help": "<symbol id=\"i-circle-help\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\" /><path d=\"M12 17h.01\" /></symbol>"};
  (function () {
    const need = Object.keys(SPRITE).filter(n => !document.getElementById('i-' + n));
    if (!need.length || !document.body) return;
    const host = document.createElement('div');
    host.innerHTML = '<svg class="sr" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' + need.map(n => SPRITE[n]).join('') + '</defs></svg>';
    document.body.appendChild(host.firstChild);
  })();
  let uid = 0;
  const nid = p => 'wx' + p + (++uid);
  function fmtN(v, digits, fixed) {
    if (v == null || !isFinite(v)) return '–';
    const d = digits == null ? 2 : digits, neg = v < 0 && Math.abs(v) >= Math.pow(10, -d) / 2;
    let [i, f] = Math.abs(v).toFixed(d).split('.');
    i = i.replace(/\B(?=(\d{3})+(?!\d))/g, GRP);
    if (!fixed) f = (f || '').replace(/0+$/, '');
    return (neg ? '−' : '') + i + (f ? DEC + f : '');
  }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- safe expression compiler: + - * / ^, comparisons, functions, if(c,a,b) */
  const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, exp: Math.exp, ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2, sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max, pow: Math.pow, round: (v, d) => d ? Math.round(v * Math.pow(10, d)) / Math.pow(10, d) : Math.round(v), floor: Math.floor, ceil: Math.ceil, sign: Math.sign };
  /* statistics helpers: erf (Abramowitz–Stegun 7.1.26, |error| < 1.5e-7), standard normal pdf/cdf */
  const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
  Object.assign(FN, { erf, npdf: z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI), ncdf: z => 0.5 * (1 + erf(z / Math.SQRT2)) });
  const CONST = { pi: Math.PI, e: Math.E };
  function compile(src) {
    const s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/·|×/g, '*'); // decimals are written with '.', arguments separated by ',' or ';'
    let i = 0;
    const peek = () => s[i], eat = c => { if (s.startsWith(c, i)) { i += c.length; return true; } return false; };
    function primary() {
      if (eat('(')) { const e = cmp(); if (!eat(')')) throw new Error('")" expected'); return e; }
      const m = /^\d+(\.\d+)?(e[+-]?\d+)?/i.exec(s.slice(i));
      if (m) { i += m[0].length; const v = parseFloat(m[0]); return () => v; }
      const id = /^[a-zA-Z_][a-zA-Z_0-9]*/.exec(s.slice(i));
      if (id) {
        i += id[0].length; const name = id[0];
        if (eat('(')) {
          const args = []; if (!eat(')')) { do { args.push(cmp()); } while (eat(',') || eat(';')); if (!eat(')')) throw new Error('")" expected'); }
          if (name === 'if') return v => args[0](v) ? args[1](v) : args[2](v);
          const f = FN[name]; if (!f) throw new Error('unknown function ' + name);
          return v => f(...args.map(a => a(v)));
        }
        if (name in CONST) { const c = CONST[name]; return () => c; }
        return v => { const x = v[name]; return typeof x === 'number' ? x : NaN; };
      }
      throw new Error('invalid expression at "' + s.slice(i, i + 8) + '"');
    }
    function unary() { if (eat('-')) { const a = unary(); return v => -a(v); } if (eat('+')) return unary(); return power(); }
    function power() { const a = primary(); if (eat('^')) { const b = unary(); return v => Math.pow(a(v), b(v)); } return a; }
    function mul() { let a = unary(); for (; ;) { if (eat('*')) { const l = a, r = unary(); a = v => l(v) * r(v); } else if (peek() === '/') { i++; const l = a, r = unary(); a = v => l(v) / r(v); } else return a; } }
    function add() { let a = mul(); for (; ;) { if (eat('+')) { const l = a, r = mul(); a = v => l(v) + r(v); } else if (peek() === '-') { i++; const l = a, r = mul(); a = v => l(v) - r(v); } else return a; } }
    function cmp() {
      let a = add();
      for (const op of ['<=', '>=', '==', '!=', '<', '>']) if (eat(op)) { const l = a, r = add(); const F = { '<=': (x, y) => x <= y, '>=': (x, y) => x >= y, '==': (x, y) => Math.abs(x - y) < 1e-9, '!=': (x, y) => Math.abs(x - y) >= 1e-9, '<': (x, y) => x < y, '>': (x, y) => x > y }[op]; return v => F(l(v), r(v)) ? 1 : 0; }
      return a;
    }
    const e = cmp();
    if (i !== s.length) throw new Error('invalid expression at "' + s.slice(i, i + 8) + '"');
    return e;
  }
  const evalAt = (fn, vars) => { try { const v = fn(vars); return isFinite(v) ? v : NaN; } catch (e) { return NaN; } };

  /* ---------- shell */
  function shell(el, cfg, kind, iconName) {
    el.classList.add('wx-t-' + kind); // type class (wx-t-*) never collides with inner element classes
    const head = cfg.title ? '<div class="wx-h">' + icon(iconName, 1) + '<b>' + cfg.title + '</b></div>' : '';
    const wrap = document.createElement('div');
    wrap.className = 'wx-b';
    el.insertAdjacentHTML('beforeend', head);
    el.appendChild(wrap);
    if (cfg.note) el.insertAdjacentHTML('beforeend', '<p class="wx-note">' + cfg.note + '</p>');
    return wrap;
  }
  const slider = (key, p, val) => {
    const id = nid('s');
    return '<label class="wx-sl" for="' + id + '"><span>' + (p.label || key) + '</span><input type="range" id="' + id + '" data-k="' + esc(key) + '" min="' + p.min + '" max="' + p.max + '" step="' + (p.step || 1) + '" value="' + val + '"><output data-o="' + esc(key) + '">' + fmtN(val, p.digits == null ? 2 : p.digits) + (p.unit ? ' ' + p.unit : '') + '</output></label>';
  };

  /* ---------- plot: functions, data series, points, parameters, hover readout */
  function plot(el, c) {
    const b = shell(el, c, 'plot', 'chart');
    const narrow = (window.innerWidth || 1024) < 560; // phones get a smaller canvas, so labels stay readable
    const W = narrow ? 380 : 640, H = Math.round((c.height || 360) * (narrow ? 0.86 : 1)), m = { l: narrow ? 44 : 54, r: 14, t: 14, b: 42 };
    const [x0, x1] = c.x || [0, 10], [y0, y1] = c.y || [0, 10];
    const P = {}; Object.entries(c.params || {}).forEach(([k, p]) => { P[k] = p.value != null ? p.value : p.min; });
    const fns = (c.fns || []).map((f, k) => ({ ...f, fn: compile(f.f), col: tone(f.tone || k + 1) }));
    const pts = (c.points || []).map(p => ({ ...p, fx: compile(String(p.x)), fy: compile(String(p.y)) }));
    const reads = (c.readout || []).map(r => ({ ...r, fn: compile(r.v) }));
    const series = (c.series || []).map((s, k) => ({ ...s, col: tone(s.tone || fns.length + k + 1) }));
    const sx = x => m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r), sy = y => H - m.b - (y - y0) / (y1 - y0) * (H - m.t - m.b);
    const nice = (lo, hi) => { const raw = (hi - lo) / 6, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag; };
    const tx = nice(x0, x1), ty = nice(y0, y1), dx = c.xdigits == null ? (tx < 1 ? 2 : 0) : c.xdigits, dy = c.ydigits == null ? (ty < 1 ? 2 : 0) : c.ydigits;
    let grid = '';
    for (let v = Math.ceil(x0 / tx) * tx; v <= x1 + 1e-9; v += tx) grid += '<line class="wx-g" x1="' + sx(v) + '" x2="' + sx(v) + '" y1="' + m.t + '" y2="' + (H - m.b) + '"/><text class="wx-tk" x="' + sx(v) + '" y="' + (H - m.b + 16) + '" text-anchor="middle">' + fmtN(v, dx) + '</text>';
    for (let v = Math.ceil(y0 / ty) * ty; v <= y1 + 1e-9; v += ty) grid += '<line class="wx-g" y1="' + sy(v) + '" y2="' + sy(v) + '" x1="' + m.l + '" x2="' + (W - m.r) + '"/><text class="wx-tk" x="' + (m.l - 6) + '" y="' + (sy(v) + 4) + '" text-anchor="end">' + fmtN(v, dy) + '</text>';
    const axes = '<line class="wx-ax" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + (H - m.b) + '" y2="' + (H - m.b) + '"/><line class="wx-ax" x1="' + m.l + '" x2="' + m.l + '" y1="' + m.t + '" y2="' + (H - m.b) + '"/>' +
      (c.xlabel ? '<text class="wx-al" x="' + (W - m.r) + '" y="' + (H - 8) + '" text-anchor="end">' + esc(c.xlabel) + '</text>' : '') +
      (c.ylabel ? '<text class="wx-al" x="12" y="' + (m.t + 2) + '" transform="rotate(-90 12 ' + (m.t + 2) + ')" text-anchor="end">' + esc(c.ylabel) + '</text>' : '');
    const legend = fns.map(f => f.label ? '<span><i style="background:' + f.col + '"></i>' + esc(f.label) + '</span>' : '').join('') + series.map(s => s.label ? '<span><i style="background:' + s.col + '"></i>' + esc(s.label) + '</span>' : '').join('');
    const svgId = nid('p');
    b.innerHTML = '<div class="wx-plot"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="' + svgId + '"><title id="' + svgId + '">' + esc(c.alt || c.title || L.chart) + '</title><g>' + grid + axes + '</g><g class="wx-dyn"></g><g class="wx-hov"></g><rect class="wx-hit" x="' + m.l + '" y="' + m.t + '" width="' + (W - m.l - m.r) + '" height="' + (H - m.t - m.b) + '"/></svg></div>' +
      (legend ? '<div class="wx-leg">' + legend + '</div>' : '') +
      (Object.keys(P).length ? '<div class="wx-sls">' + Object.entries(c.params).map(([k, p]) => slider(k, p, P[k])).join('') + '</div>' : '') +
      (reads.length ? '<div class="wx-reads"></div>' : '');
    const dyn = b.querySelector('.wx-dyn'), hov = b.querySelector('.wx-hov'), rd = b.querySelector('.wx-reads');
    const clipY = y => Math.max(y0 - (y1 - y0) * 0.5, Math.min(y1 + (y1 - y0) * 0.5, y));
    function draw() {
      let h = '';
      series.forEach(s => {
        const p = s.pts || [];
        if (s.type === 'scatter') h += p.map(([x, y]) => '<circle cx="' + sx(x) + '" cy="' + sy(y) + '" r="4" fill="' + s.col + '"/>').join('');
        else h += '<path d="' + p.map(([x, y], k) => (k ? 'L' : 'M') + sx(x).toFixed(1) + ' ' + sy(y).toFixed(1)).join(' ') + '" fill="none" stroke="' + s.col + '" stroke-width="2.4"' + (s.dash ? ' stroke-dasharray="6 5"' : '') + '/>' + p.map(([x, y]) => '<circle cx="' + sx(x) + '" cy="' + sy(y) + '" r="3" fill="' + s.col + '"/>').join('');
      });
      fns.forEach(f => {
        const N = 260; let d = '', pen = false;
        for (let k = 0; k <= N; k++) {
          const x = x0 + (x1 - x0) * k / N, y = evalAt(f.fn, { ...P, x });
          if (!isFinite(y) || (f.from != null && x < f.from) || (f.to != null && x > f.to)) { pen = false; continue; }
          d += (pen ? 'L' : 'M') + sx(x).toFixed(1) + ' ' + sy(clipY(y)).toFixed(1) + ' '; pen = true;
        }
        h += '<path d="' + d + '" fill="none" stroke="' + f.col + '" stroke-width="2.6"' + (f.dash ? ' stroke-dasharray="7 5"' : '') + '/>';
      });
      pts.forEach(p => {
        const x = evalAt(p.fx, P), y = evalAt(p.fy, P);
        if (!isFinite(x) || !isFinite(y) || x < x0 || x > x1 || y < y0 || y > y1) return;
        h += '<line class="wx-guide" x1="' + sx(x) + '" x2="' + sx(x) + '" y1="' + sy(y) + '" y2="' + (H - m.b) + '"/><line class="wx-guide" x1="' + m.l + '" x2="' + sx(x) + '" y1="' + sy(y) + '" y2="' + sy(y) + '"/>' +
          '<circle class="wx-pt" cx="' + sx(x) + '" cy="' + sy(y) + '" r="5.5"/>' + (p.label ? '<text class="wx-pl" x="' + (sx(x) + 9) + '" y="' + (sy(y) - 9) + '">' + esc(p.label) + '</text>' : '');
      });
      dyn.innerHTML = h;
      if (rd) rd.innerHTML = reads.map(r => '<div><span>' + esc(r.label) + '</span><b>' + fmtN(evalAt(r.fn, P), r.digits, r.fixed) + (r.unit ? ' ' + esc(r.unit) : '') + '</b></div>').join('');
    }
    b.addEventListener('input', e => {
      const k = e.target.dataset && e.target.dataset.k; if (!k) return;
      P[k] = parseFloat(e.target.value);
      const o = b.querySelector('output[data-o="' + k + '"]'), p = c.params[k];
      if (o) o.textContent = fmtN(P[k], p.digits == null ? 2 : p.digits) + (p.unit ? ' ' + p.unit : '');
      draw();
    });
    const svg = b.querySelector('svg');
    const hit = b.querySelector('.wx-hit');
    function hover(ev) {
      if (!fns.length) return;
      const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W;
      const x = x0 + (px - m.l) / (W - m.l - m.r) * (x1 - x0);
      if (x < x0 || x > x1) { hov.innerHTML = ''; return; }
      let h = '<line class="wx-cross" x1="' + sx(x) + '" x2="' + sx(x) + '" y1="' + m.t + '" y2="' + (H - m.b) + '"/>';
      const rows = [];
      fns.forEach(f => { const y = evalAt(f.fn, { ...P, x }); if (isFinite(y) && y >= y0 && y <= y1) { h += '<circle cx="' + sx(x) + '" cy="' + sy(y) + '" r="4" fill="' + f.col + '"/>'; rows.push([f, y]); } });
      const bx = sx(x) + 10 > W - 150 ? sx(x) - 150 : sx(x) + 10;
      h += '<g class="wx-tip"><rect x="' + bx + '" y="' + (m.t + 4) + '" width="140" height="' + (20 + rows.length * 17) + '" rx="6"/><text x="' + (bx + 8) + '" y="' + (m.t + 19) + '">' + esc(c.xname || 'x') + ' = ' + fmtN(x, c.hoverDigits == null ? 2 : c.hoverDigits) + '</text>' +
        rows.map(([f, y], k) => '<text x="' + (bx + 8) + '" y="' + (m.t + 36 + k * 17) + '" fill="' + f.col + '">' + esc(f.label || 'y') + ': ' + fmtN(y, c.hoverDigits == null ? 2 : c.hoverDigits) + '</text>').join('') + '</g>';
      hov.innerHTML = h;
    }
    hit.addEventListener('pointermove', hover);
    hit.addEventListener('pointerleave', () => { hov.innerHTML = ''; });
    draw();
  }

  /* ---------- calc: formula explorer with optional table */
  function calc(el, c) {
    const b = shell(el, c, 'calc', 'calc');
    const V = {}; Object.entries(c.inputs || {}).forEach(([k, p]) => { V[k] = p.value != null ? p.value : p.min || 0; });
    const outs = (c.outputs || []).map(o => ({ ...o, fn: compile(o.f) }));
    const tb = c.table ? { rows: compile(String(c.table.rows)), cols: c.table.cols.map(cc => ({ ...cc, fn: compile(cc.f) })) } : null;
    b.innerHTML = '<div class="wx-ins">' + Object.entries(c.inputs || {}).map(([k, p]) => {
      const id = nid('i');
      return '<div class="wx-in"><label for="' + id + '">' + (p.label || k) + '</label><div><input type="range" data-k="' + esc(k) + '" min="' + p.min + '" max="' + p.max + '" step="' + (p.step || 1) + '" value="' + V[k] + '" aria-label="' + esc(p.label || k) + '"><input type="number" id="' + id + '" data-n="' + esc(k) + '" min="' + p.min + '" max="' + p.max + '" step="' + (p.step || 1) + '" value="' + V[k] + '">' + (p.unit ? '<span class="wx-u">' + p.unit + '</span>' : '') + '</div></div>';
    }).join('') + '</div><div class="wx-outs" aria-live="polite"></div>' + (tb ? '<div class="wx-tbl"></div>' : '');
    const outEl = b.querySelector('.wx-outs'), tEl = b.querySelector('.wx-tbl');
    function upd() {
      outEl.innerHTML = outs.map(o => '<div class="' + (o.main ? 'main' : '') + '"><span>' + o.label + '</span><b>' + fmtN(evalAt(o.fn, V), o.digits, o.fixed) + (o.unit ? ' ' + o.unit : '') + '</b>' + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</div>').join('');
      if (tEl) {
        const n = Math.max(0, Math.min(40, Math.round(evalAt(tb.rows, V) || 0)));
        let h = '<table class="tbl"><tr>' + tb.cols.map(cc => '<th' + (cc.f === 'i' ? '' : ' class="r"') + '>' + cc.label + '</th>').join('') + '</tr>';
        for (let i = 1; i <= n; i++) h += '<tr>' + tb.cols.map(cc => '<td class="' + (cc.f === 'i' ? '' : 'r') + '">' + fmtN(evalAt(cc.fn, { ...V, i }), cc.digits == null ? (cc.f === 'i' ? 0 : 2) : cc.digits, cc.fixed) + '</td>').join('') + '</tr>';
        tEl.innerHTML = '<div class="tblwrap">' + h + '</table></div>';
      }
    }
    b.addEventListener('input', e => {
      const t = e.target, k = t.dataset.k || t.dataset.n; if (!k) return;
      const v = parseFloat(t.value); if (!isFinite(v)) return;
      V[k] = v;
      const other = t.dataset.k ? b.querySelector('input[data-n="' + k + '"]') : b.querySelector('input[data-k="' + k + '"]');
      if (other) other.value = v;
      upd();
    });
    upd();
  }

  /* ---------- steps: worked example revealed step by step */
  function steps(el, c) {
    const b = shell(el, c, 'steps', 'list-ordered');
    const S = c.steps || [], page = c.mode === 'page';
    let n = page ? 0 : 1;
    b.innerHTML = '<ol class="wx-st">' + S.map((s, k) => '<li data-i="' + k + '"><div class="wx-sn">' + (k + 1) + '</div><div class="wx-sc">' + (s.t ? '<b class="wx-stt">' + s.t + '</b>' : '') + (s.html ? '<div>' + s.html + '</div>' : '') + '</div></li>').join('') + '</ol><div class="wx-bar"><span class="wx-cnt" aria-live="polite"></span><button type="button" class="btn" data-a="prev">' + icon('chevL', 1) + '</button><button type="button" class="btn primary" data-a="next"></button><button type="button" class="btn" data-a="all">' + L.all + '</button></div>';
    const lis = [...b.querySelectorAll('.wx-st li')], cnt = b.querySelector('.wx-cnt'), nb = b.querySelector('[data-a="next"]'), pb = b.querySelector('[data-a="prev"]');
    function upd() {
      lis.forEach((li, k) => { li.hidden = page ? k !== n : k >= n; li.classList.toggle('cur', page ? k === n : k === n - 1); });
      const shown = page ? n + 1 : n;
      cnt.textContent = L.step + ' ' + shown + ' ' + L.of + ' ' + S.length;
      const done = page ? n >= S.length - 1 : n >= S.length;
      nb.innerHTML = done ? icon('rotate', 1) + L.reset : L.next + ' ' + icon('chevR', 1);
      pb.hidden = !page; pb.disabled = page && n === 0;
    }
    b.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'next') { const done = page ? n >= S.length - 1 : n >= S.length; n = done ? (page ? 0 : 1) : n + 1; }
      else if (a.dataset.a === 'prev') n = Math.max(0, n - 1);
      else n = page ? S.length - 1 : S.length;
      upd();
      if (!page && a.dataset.a === 'next') { const cur = lis[n - 1]; if (cur) cur.scrollIntoView({ block: 'nearest' }); }
    });
    upd();
  }

  /* ---------- order: bring items into the right sequence */
  function order(el, c) {
    const b = shell(el, c, 'order', 'list-ordered');
    const items = c.items.map((t, k) => ({ t, k }));
    let cur = shuffle(items);
    if (cur.every((x, i) => x.k === i) && cur.length > 1) cur = cur.slice(1).concat(cur[0]);
    b.innerHTML = '<ol class="wx-ord"></ol><div class="wx-bar"><span class="wx-res" aria-live="polite"></span><button type="button" class="btn primary" data-a="check">' + icon('check', 1) + L.check + '</button><button type="button" class="btn" data-a="sol">' + L.solution + '</button><button type="button" class="btn" data-a="mix">' + icon('shuffle', 1) + L.shuffle + '</button></div>' + (c.explain ? '<div class="wx-exp" hidden>' + c.explain + '</div>' : '');
    const ol = b.querySelector('.wx-ord'), res = b.querySelector('.wx-res'), ex = b.querySelector('.wx-exp');
    function draw(mark) {
      ol.innerHTML = cur.map((x, i) => '<li class="' + (mark ? (x.k === i ? 'ok' : 'bad') : '') + '"><span class="wx-on">' + (i + 1) + '</span><span class="wx-ot">' + x.t + '</span><button type="button" class="wx-ib" data-mv="-1" data-i="' + i + '" aria-label="' + L.up + '"' + (i === 0 ? ' disabled' : '') + '>' + icon('chevron-up', 1) + '</button><button type="button" class="wx-ib" data-mv="1" data-i="' + i + '" aria-label="' + L.down + '"' + (i === cur.length - 1 ? ' disabled' : '') + '>' + icon('chevron-down', 1) + '</button></li>').join('');
    }
    b.addEventListener('click', e => {
      const mv = e.target.closest('[data-mv]');
      if (mv) { const i = +mv.dataset.i, j = i + +mv.dataset.mv; [cur[i], cur[j]] = [cur[j], cur[i]]; draw(); res.textContent = ''; if (ex) ex.hidden = true; const btn = ol.querySelector('[data-i="' + j + '"][data-mv="' + mv.dataset.mv + '"]') || ol.querySelector('[data-i="' + j + '"]'); if (btn) btn.focus(); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'check') { const r = cur.filter((x, i) => x.k === i).length; draw(true); res.textContent = (r === cur.length ? L.right + ' ' : '') + L.posRight(r, cur.length); res.className = 'wx-res ' + (r === cur.length ? 'ok' : 'bad'); if (ex && r === cur.length) ex.hidden = false; }
      else if (a.dataset.a === 'sol') { cur = items.slice(); draw(true); res.textContent = ''; if (ex) ex.hidden = false; }
      else { cur = shuffle(items); draw(); res.textContent = ''; if (ex) ex.hidden = true; }
    });
    draw();
  }

  /* ---------- sort: assign items to categories */
  function sort(el, c) {
    const b = shell(el, c, 'sort', 'shuffle');
    const items = c.items.map((it, k) => ({ ...it, k, at: -1 }));
    let sel = null;
    b.innerHTML = '<p class="wx-hint">' + L.pick + '</p><div class="wx-pool" aria-label="' + L.pool + '"></div><div class="wx-bks">' + c.buckets.map((bk, j) => '<div class="wx-bk" data-b="' + j + '"><button type="button" class="wx-bkh" data-b="' + j + '"><span class="wx-key">' + (j + 1) + '</span>' + bk + '</button><div class="wx-bkl"></div></div>').join('') + '</div><div class="wx-bar"><span class="wx-res" aria-live="polite"></span><button type="button" class="btn primary" data-a="check">' + icon('check', 1) + L.check + '</button><button type="button" class="btn" data-a="reset">' + icon('rotate', 1) + L.reset + '</button></div><div class="wx-fb"></div>';
    const pool = b.querySelector('.wx-pool'), res = b.querySelector('.wx-res'), fb = b.querySelector('.wx-fb');
    function draw(mark) {
      const chip = it => '<button type="button" class="wx-chip' + (sel === it.k ? ' sel' : '') + (mark ? (it.at === it.b ? ' ok' : ' bad') : '') + '" data-k="' + it.k + '" aria-pressed="' + (sel === it.k) + '">' + it.t + '</button>';
      pool.innerHTML = items.filter(it => it.at < 0).map(chip).join('') || '<span class="wx-empty">–</span>';
      b.querySelectorAll('.wx-bk').forEach(bk => { const j = +bk.dataset.b; bk.querySelector('.wx-bkl').innerHTML = items.filter(it => it.at === j).map(chip).join(''); bk.classList.toggle('tgt', sel != null); });
    }
    function place(j) { if (sel == null) return; items[sel].at = j; const k = sel; sel = null; res.textContent = ''; fb.innerHTML = ''; draw(); const nx = pool.querySelector('.wx-chip') || b.querySelector('.wx-chip[data-k="' + k + '"]'); if (nx) nx.focus(); }
    b.addEventListener('click', e => {
      const ch = e.target.closest('.wx-chip');
      if (ch) { const k = +ch.dataset.k; sel = sel === k ? null : k; draw(); const again = b.querySelector('.wx-chip[data-k="' + k + '"]'); if (again) again.focus(); return; }
      const bh = e.target.closest('.wx-bkh, .wx-bk');
      if (bh && sel != null) { place(+bh.dataset.b); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'check') {
        const r = items.filter(it => it.at === it.b).length, open = items.filter(it => it.at < 0).length;
        draw(true);
        res.textContent = L.ofRight(r, items.length); res.className = 'wx-res ' + (r === items.length ? 'ok' : 'bad');
        fb.innerHTML = items.filter(it => it.at !== it.b).map(it => '<p><b>' + it.t + '</b> → ' + c.buckets[it.b] + (it.e ? ': ' + it.e : '') + '</p>').join('') + (r === items.length && c.explain ? '<p>' + c.explain + '</p>' : '');
        if (open) fb.insertAdjacentHTML('afterbegin', '<p class="wx-open">' + L.open(open) + '</p>');
      } else { items.forEach(it => { it.at = -1; }); sel = null; res.textContent = ''; fb.innerHTML = ''; draw(); }
    });
    b.addEventListener('keydown', e => {
      if (sel == null || !/^[1-9]$/.test(e.key)) return;
      const j = +e.key - 1; if (j < c.buckets.length) { e.preventDefault(); e.stopPropagation(); place(j); }
    });
    draw();
  }

  /* ---------- flow: process steps with arrows */
  function flow(el, c) {
    const b = shell(el, c, 'flow', 'workflow');
    const N = c.nodes || [];
    b.innerHTML = '<div class="wx-flow' + (c.dir === 'col' ? ' col' : N.length > 6 ? ' many' : '') + '">' + N.map((n, k) => (k ? '<span class="wx-arr" aria-hidden="true">' + icon(c.dir === 'col' ? 'arrow-down' : 'arrow-right', 1) + '</span>' : '') +
      '<div class="wx-node"' + (n.tone ? ' style="--wxc:' + tone(n.tone) + '"' : '') + '><span class="wx-nn">' + (n.n || k + 1) + '</span><b>' + n.t + '</b>' + (n.d ? '<span>' + n.d + '</span>' : '') + '</div>').join('') + '</div>' +
      (c.cycle ? '<div class="wx-cyc">' + icon('rotate', 1) + '<span>' + c.cycle + '</span></div>' : '');
  }

  /* ---------- bars: horizontal bar comparison with reference lines */
  function bars(el, c) {
    const b = shell(el, c, 'bars', 'chart');
    const B = c.bars || [], max = c.max || Math.max(...B.map(x => x.v), ...(c.targets || []).map(r => r.v)) * 1.1;
    b.innerHTML = '<div class="wx-bars">' + B.map(x => '<div class="wx-br"><span class="wx-bl">' + x.label + '</span><div class="wx-bt"><div class="wx-bf" style="width:' + Math.max(0, Math.min(100, x.v / max * 100)).toFixed(2) + '%;background:' + tone(x.tone || 1) + '"></div>' +
      (c.targets || []).map(r => '<div class="wx-ref" style="left:' + (r.v / max * 100).toFixed(2) + '%"></div>').join('') + '</div><b class="wx-bv">' + fmtN(x.v, c.digits, c.fixed) + (c.unit ? ' ' + c.unit : '') + '</b></div>').join('') + '</div>' +
      ((c.targets || []).length ? '<div class="wx-refs">' + c.targets.map(r => '<span><i></i>' + r.label + ' (' + fmtN(r.v, c.digits) + (c.unit ? ' ' + c.unit : '') + ')</span>').join('') + '</div>' : '');
  }

  /* ---------- timeline */
  function timeline(el, c) {
    const b = shell(el, c, 'timeline', 'history');
    b.innerHTML = '<ol class="wx-tl">' + (c.events || []).map(ev => '<li' + (ev.tone ? ' style="--wxc:' + tone(ev.tone) + '"' : '') + '><span class="wx-when">' + ev.when + '</span><div><b>' + ev.t + '</b>' + (ev.d ? '<p>' + ev.d + '</p>' : '') + '</div></li>').join('') + '</ol>';
  }

  /* ---------- check: inline self-test (not scored) */
  function check(el, c) {
    const b = shell(el, Object.assign({ title: c.title || L.quick }, c), 'check', 'circle-help');
    if (Array.isArray(c.o)) {
      b.innerHTML = '<p class="wx-q">' + c.q + '</p><div class="wx-opts">' + c.o.map((o, k) => '<button type="button" class="wx-opt" data-k="' + k + '"><span class="wx-key">' + String.fromCharCode(65 + k) + '</span>' + o + '</button>').join('') + '</div><div class="wx-fb" aria-live="polite"></div>';
      const fb = b.querySelector('.wx-fb');
      b.addEventListener('click', e => {
        const o = e.target.closest('.wx-opt'); if (!o) return;
        const k = +o.dataset.k, ok = k === c.a;
        b.querySelectorAll('.wx-opt').forEach(x => { x.classList.remove('ok', 'bad'); if (+x.dataset.k === c.a && ok) x.classList.add('ok'); });
        o.classList.add(ok ? 'ok' : 'bad');
        fb.innerHTML = '<b class="' + (ok ? 'ok' : 'bad') + '">' + (ok ? L.right : L.wrong) + '</b> ' + (ok || c.showOnWrong ? (c.e || '') : (c.hint || ''));
      });
    } else {
      b.innerHTML = '<p class="wx-q">' + c.q + '</p><p class="wx-hint">' + L.think + '</p><button type="button" class="btn" data-a="rev">' + icon('eye', 1) + L.reveal + '</button><div class="wx-fb" hidden><b>' + L.model + '</b> ' + c.a + (c.e ? '<p>' + c.e + '</p>' : '') + '</div>';
      b.addEventListener('click', e => { if (e.target.closest('[data-a="rev"]')) { b.querySelector('.wx-fb').hidden = false; e.target.closest('[data-a]').hidden = true; } });
    }
  }

  /* ---------- hotspot: numbered markers on a figure */
  function hotspot(el, c) {
    const b = shell(el, c, 'hotspot', 'scan-eye');
    const S = c.spots || [];
    const fig = c.svg ? c.svg : '<img src="' + esc(c.img) + '" alt="' + esc(c.alt || c.title || '') + '">';
    b.innerHTML = '<div class="wx-hs"><div class="wx-fig">' + fig + S.map((s, k) => '<button type="button" class="wx-spot" style="left:' + s.x + '%;top:' + s.y + '%" data-k="' + k + '" aria-label="' + (k + 1) + (c.quiz ? '' : ': ' + esc(s.t)) + '">' + (k + 1) + '</button>').join('') + '</div><div class="wx-det" aria-live="polite"><p class="wx-hint">' + L.spotHint + '</p></div></div>' +
      (c.quiz ? '<div class="wx-bar"><button type="button" class="btn" data-a="all">' + L.allSpots + '</button></div>' : '<ol class="wx-sl-list">' + S.map((s, k) => '<li><b>' + (k + 1) + '</b> ' + s.t + '</li>').join('') + '</ol>');
    const det = b.querySelector('.wx-det');
    b.addEventListener('click', e => {
      const sp = e.target.closest('.wx-spot');
      if (sp) { const s = S[+sp.dataset.k]; b.querySelectorAll('.wx-spot').forEach(x => x.classList.toggle('on', x === sp)); sp.classList.add('seen'); det.innerHTML = '<b>' + (+sp.dataset.k + 1) + ' · ' + s.t + '</b>' + (s.d ? '<p>' + s.d + '</p>' : ''); return; }
      if (e.target.closest('[data-a="all"]')) det.innerHTML = '<ol>' + S.map(s => '<li><b>' + s.t + '</b>' + (s.d ? ' – ' + s.d : '') + '</li>').join('') + '</ol>';
    });
  }

  /* ---------- figure: annotated schematic chart (curves, zones, labels, dots), optional step-through.
     Coordinates are 0–100 on both axes, y upwards. Elements with "step": n appear at step n. */
  function figure(el, c) {
    const b = shell(el, c, 'figure', 'chart');
    const X0 = 48, XR = 456, Y0 = 34, Y1 = 215, W = 480;
    const sx = x => +(X0 + Math.max(0, Math.min(100, x)) / 100 * (XR - X0)).toFixed(1);
    const sy = y => +(Y1 - Math.max(0, Math.min(100, y)) / 100 * (Y1 - Y0)).toFixed(1);
    const zones = c.zones || [], curves = c.curves || [], labels = c.labels || [], lines = c.lines || [], dots = c.dots || [], steps = c.steps || [];
    const st = o => o && o.step ? ' data-s="' + (+o.step) + '"' : '';
    const txt = (x, y, t, cls, anchor, o) => '<text x="' + x + '" y="' + y + '" class="' + cls + '"' + (anchor && anchor !== 'start' ? ' text-anchor="' + anchor + '"' : '') + st(o) + '>' + esc(t) + '</text>';
    function path(pts) { // smooth curve through the points; control points are clamped so the curve never overshoots
      const P = pts.map(p => [sx(p[0]), sy(p[1])]);
      let d = 'M' + P[0][0] + ' ' + P[0][1];
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
        const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]), cl = v => Math.max(lo, Math.min(hi, v));
        d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + cl(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ',' +
          (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + cl(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ',' + p2[0] + ' ' + p2[1];
      }
      return d;
    }
    let s = '<path class="wx-fg-axis" d="M' + X0 + ' 28V' + Y1 + 'H465"/><path class="wx-fg-axis" d="M44 34L48 27L52 34"/><path class="wx-fg-axis" d="M459 211L466 215L459 219"/>';
    let from = 0; const zoneLabels = zones.some(z => z.label);
    zones.forEach(z => {
      const to = z.to == null ? 100 : z.to;
      if (to < 100) s += '<path class="wx-fg-dash" d="M' + sx(to) + ' 36V' + Y1 + '"' + st(z) + '/>';
      if (z.label) s += txt(sx((from + to) / 2), 232, z.label, 'wx-fg-t', 'middle', z);
      from = to;
    });
    lines.forEach(l => {
      if (l.x != null) {
        s += '<path class="wx-fg-dash" d="M' + sx(l.x) + ' ' + sy(l.to == null ? 100 : l.to) + 'V' + Y1 + '"' + st(l) + '/>';
        if (l.label) s += zoneLabels ? txt(sx(l.x) + 5, sy(l.to == null ? 100 : l.to) + 12, l.label, 'wx-fg-sub', 'start', l) : txt(sx(l.x), 232, l.label, 'wx-fg-t', 'middle', l);
      } else if (l.y != null) {
        s += '<path class="wx-fg-dash" d="M' + X0 + ' ' + sy(l.y) + 'H' + sx(l.to == null ? 100 : l.to) + '"' + st(l) + '/>';
        if (l.label) s += l.side === 'end' ? txt(sx(l.to == null ? 100 : l.to) - 4, sy(l.y) + 15, l.label, 'wx-fg-sub', 'end', l) : txt(X0 + 6, sy(l.y) - 7, l.label, 'wx-fg-sub', 'start', l);
      }
    });
    curves.forEach((k, i) => {
      s += '<path class="wx-fg-cv" d="' + path(k.pts) + '" style="stroke:' + tone(k.tone || i + 1) + (k.dash ? ';stroke-dasharray:7 5' : '') + '"' + st(k) + '/>';
    });
    dots.forEach(p => {
      s += '<g' + st(p) + '><circle class="wx-fg-dot" cx="' + sx(p.x) + '" cy="' + sy(p.y) + '" r="10.5"/>' + (p.n != null ? '<text class="wx-fg-dn" x="' + sx(p.x) + '" y="' + sy(p.y) + '" text-anchor="middle" dominant-baseline="central">' + esc(p.n) + '</text>' : '') + '</g>';
    });
    labels.forEach(l => {
      s += txt(sx(l.x), sy(l.y), l.t, 'wx-fg-lb', l.anchor, l);
      if (l.sub) s += txt(sx(l.x), sy(l.y) + 15, l.sub, 'wx-fg-sub wx-fg-lsub', l.anchor, l);
    });
    if (c.y) s += txt(52, 20, c.y, 'wx-fg-t');
    let y = 232;
    if (c.x) { if (zoneLabels) y += 19; s += txt(465, y, c.x, 'wx-fg-t', 'end'); }
    // the legend is plain HTML below the drawing, so it wraps and stays readable at every width
    const legend = curves.filter(k => k.label).map(k => '<span class="wx-fg-li"' + st(k) + '><i style="border-top-color:' + tone(k.tone || curves.indexOf(k) + 1) + (k.dash ? ';border-top-style:dashed' : '') + '"></i>' + esc(k.label) + '</span>').join('');
    const n = steps.length;
    b.innerHTML = '<div class="wx-fig"><svg viewBox="0 0 ' + W + ' ' + (y + 10) + '" role="img" aria-label="' + esc(c.alt || c.title || L.figure) + '">' + s + '</svg>' + (legend ? '<div class="wx-fg-leg">' + legend + '</div>' : '') + '</div>' +
      (n ? '<p class="wx-fg-cap" aria-live="polite"></p><div class="wx-bar"><button type="button" class="btn" data-a="back">' + L.back + '</button><button type="button" class="btn" data-a="next">' + L.next + '</button>' +
        '<button type="button" class="btn" data-a="play">' + L.play + '</button><button type="button" class="btn" data-a="all">' + L.all + '</button><span class="wx-fg-cnt"></span></div>' : '');
    { // keep the figure's text readable on narrow screens: the drawing scales down, the text is scaled back up
      const svg = b.querySelector('.wx-fig svg');
      const fit = () => { const w = svg.getBoundingClientRect().width; if (w) svg.style.setProperty('--fz', Math.min(1.4, Math.max(1, 391 / w)).toFixed(2)); };
      fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(svg);
    }
    if (!n) return;
    const parts = [...b.querySelectorAll('[data-s]')], cap = b.querySelector('.wx-fg-cap'), cnt = b.querySelector('.wx-fg-cnt');
    const btn = a => b.querySelector('[data-a="' + a + '"]');
    let cur = 1, timer = null;
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } btn('play').textContent = L.play; };
    function show(k) {
      cur = Math.max(1, Math.min(n, k));
      parts.forEach(p => p.classList.toggle('wx-off', +p.dataset.s > cur));
      cap.innerHTML = steps[cur - 1] || '';
      cnt.textContent = L.step + ' ' + cur + ' ' + L.of + ' ' + n;
      btn('back').disabled = cur === 1; btn('next').disabled = cur === n;
    }
    b.addEventListener('click', e => {
      const a = (e.target.closest('[data-a]') || {}).dataset;
      if (!a) return;
      if (a.a === 'back') { stop(); show(cur - 1); }
      else if (a.a === 'next') { stop(); show(cur + 1); }
      else if (a.a === 'all') { stop(); show(n); }
      else if (a.a === 'play') {
        if (timer) return stop();
        if (cur === n) show(1);
        btn('play').textContent = L.stop;
        timer = setInterval(() => { if (cur >= n) return stop(); show(cur + 1); if (cur >= n) stop(); }, 2200);
      }
    });
    show(1);
  }

  /* ---------- scene: a bespoke interactive explainer written for one concept. It runs in a locked frame:
     scripts only, no network, no storage, no access to the hub. The frame receives the hub's theme colours
     as CSS variables, window.REDUCED (reduced motion) and sceneFit() to report its height. */
  const SCENE_VARS = ['ink', 'ink-strong', 'soft', 'muted', 'line', 'paper', 'surface-2', 'accent', 'accent-text', 'accent-soft', 'good', 'warn', 'bad', 'violet', 'gold'];
  function scene(el, c) {
    if (!c.html) { el.hidden = true; return; } // a scene that was only briefed, never written: show nothing
    const b = shell(el, c, 'scene', 'eye');
    const id = nid('sc'), clamp = h => Math.max(160, Math.min(900, h)), S = 'scr' + 'ipt';
    b.innerHTML = '<div class="wx-scene"><iframe sandbox="allow-scripts" title="' + esc(c.alt || c.title || L.scene) + '" style="height:' + clamp(+c.height || 420) + 'px"></iframe></div>';
    const frame = b.querySelector('iframe');
    function doc() {
      const cs = getComputedStyle(document.documentElement), theme = document.documentElement.getAttribute('data-theme') || 'light';
      const vars = SCENE_VARS.map(v => '--' + v + ':' + (cs.getPropertyValue('--' + v).trim() || 'currentColor')).join(';');
      return '<!doctype html><html lang="' + LANG + '" data-theme="' + esc(theme) + '"><head><meta charset="utf-8">' +
        '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; font-src data:">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<style>:root{' + vars + ';color-scheme:' + (theme === 'light' ? 'light' : 'dark') + '}html,body{margin:0;padding:0;background:transparent;color:var(--ink);font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}*{box-sizing:border-box}button,input{font:inherit;color:inherit}</style>' +
        '<' + S + '>(function(){var id=' + JSON.stringify(id) + ';function post(m){m.wxScene=id;parent.postMessage(m,"*")}' +
        'window.addEventListener("error",function(e){post({err:String(e.message||e)})});' +
        'window.addEventListener("unhandledrejection",function(e){post({err:String(e.reason&&e.reason.message||e.reason)})});' +
        'window.REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches;' +
        'window.sceneFit=function(){post({h:Math.ceil(document.body.getBoundingClientRect().height)})};' +
        'window.addEventListener("load",function(){sceneFit();post({ready:1});if(window.ResizeObserver)new ResizeObserver(sceneFit).observe(document.body)});})();</' + S + '>' +
        '</head><body>' + String(c.html || '') + '</body></html>';
    }
    let loaded = false;
    const load = () => { loaded = true; frame.srcdoc = doc(); };
    window.addEventListener('message', e => {
      const m = e.data;
      if (!m || m.wxScene !== id || e.source !== frame.contentWindow) return;
      if ('h' in m) { el.dataset.h = +m.h || 0; if (m.h) frame.style.height = clamp(m.h) + 'px'; }
      if (m.ready) el.classList.add('wx-ready');
      if (m.err) el.dataset.err = String(m.err).slice(0, 300);
      if (m.err && !b.querySelector('.wx-err')) b.insertAdjacentHTML('beforeend', '<p class="wx-err">' + esc(L.sceneErr) + '</p>');
    });
    if (!window.WX_EAGER && 'IntersectionObserver' in window) { // WX_EAGER: load at once (Studio's load test)
      const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '300px' });
      io.observe(frame);
    } else load();
    new MutationObserver(() => { if (loaded) load(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  const R = { plot, calc, steps, order, sort, flow, bars, timeline, check, hotspot, figure, scene };
  function init(el) {
    const cfgEl = el.querySelector(':scope > script[type="application/json"]');
    const type = el.dataset.wx;
    [...el.childNodes].forEach(n => { if (n !== cfgEl) n.remove(); });
    el.className = 'wx';
    if (!cfgEl || !R[type]) { el.insertAdjacentHTML('beforeend', '<p class="wx-err">' + esc(L.bad(type)) + '</p>'); return; }
    try { R[type](el, JSON.parse(cfgEl.textContent)); }
    catch (e) { console.error('widget ' + type, e); el.insertAdjacentHTML('beforeend', '<p class="wx-err">Widget "' + esc(type) + '": ' + esc(e.message) + '</p>'); }
  }
  const initAll = root => root.querySelectorAll('.wx[data-wx]').forEach(init);
  window.LernWidgets = { init, initAll, compile, types: Object.keys(R) };
  const lc = document.getElementById('learnContent');
  if (lc) initAll(lc);
  const db = document.getElementById('drawerBody');
  if (db) new MutationObserver(() => { if (db.querySelector('.wx[data-wx]')) initAll(db); }).observe(db, { childList: true });
})();
