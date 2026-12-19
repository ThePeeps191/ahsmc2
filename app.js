/* AHSMC Round 2 practice: a small single-page app. State lives in localStorage and, when the person connects
   GitHub, in a secret gist through gist-sync.js. No build step, no server. */
(() => {
  'use strict';

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plural = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`;
  function dur(secs, long) {
    secs = Math.max(0, Math.round(secs || 0));
    const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    if (long) return h ? `${h} h ${m} min` : m ? `${m} min` : secs ? `${s} s` : '0 min';
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  }
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.append(t); setTimeout(() => t.remove(), 2600);
  }

  const TOPICS = { A: 'Algebra', C: 'Combinatorics', G: 'Geometry', N: 'Number Theory' };
  const STATUS = { solved: 'Solved', partial: 'Partial', unsolved: 'Not solved' };
  const svg = d => `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`;
  const ICON = {
    solved: svg('<path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
    partial: svg('<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor"/>'),
    unsolved: svg('<path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  };
  const RANK = { solved: 3, partial: 2, unsolved: 1 };
  const IDLE = 5 * 60 * 1000; // stop counting practice time after 5 minutes without any input
  const ARCHIVED = '2007/08 to 2012/13 and 2014/15';

  /* ---------- problems ---------- */
  const PAPERS = window.AHSMC_PAPERS.slice().sort((a, b) => b.year - a.year);
  const ALL = [], BY = {};
  const plain = t => t.replace(/\\[a-zA-Z]+/g, ' ').replace(/[${}^_\\*]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const p of PAPERS) {
    p.items = p.problems.map((q, i) => {
      const o = { ...q, id: `${p.year}-${i + 1}`, year: p.year, n: i + 1, paper: p, plain: plain(q.text).toLowerCase() };
      ALL.push(o); BY[o.id] = o; return o;
    });
  }
  const label = q => `${q.year} #${q.n}`;
  const yearsText = (() => { const ys = PAPERS.map(p => p.year).sort((a, b) => a - b); return `${ys[0]}–${ys[ys.length - 1]}`; })();

  /* ---------- saved state ----------
     Synced:  problems { "2025-3": { status, day, star, notes, time } }, activity { "2026-12-19": { acts, secs } }, mocks [ { id, ... } ]
     This device only: theme, last problem viewed, browse context, a mock in progress. */
  const KEY = 'ahsmc2:data', LKEY = 'ahsmc2:local';
  const fresh = () => ({ problems: {}, activity: {}, mocks: [] });
  function normalize(d) {
    const s = fresh();
    if (isObj(d)) {
      if (isObj(d.problems)) for (const [k, v] of Object.entries(d.problems)) if (isObj(v)) s.problems[k] = v;
      if (isObj(d.activity)) for (const [k, v] of Object.entries(d.activity)) if (isObj(v)) s.activity[k] = v;
      if (Array.isArray(d.mocks)) s.mocks = d.mocks.filter(m => isObj(m) && m.id);
    }
    return s;
  }
  const readJSON = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  let state = normalize(readJSON(KEY));
  const local = isObj(readJSON(LKEY)) ? readJSON(LKEY) : {};
  const saveLocal = () => { try { localStorage.setItem(LKEY, JSON.stringify(local)); } catch (e) { /* storage full or blocked */ } };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Could not save on this device: storage is full or blocked.'); } };
  let sync = null;
  function save() { persist(); if (sync) sync.changed(); }

  const rec = id => state.problems[id] || {};
  function edit(id, fn) {
    const r = state.problems[id] || (state.problems[id] = {});
    fn(r);
    for (const k of Object.keys(r)) if (r[k] == null || r[k] === '' || r[k] === false || r[k] === 0) delete r[k];
    if (!Object.keys(r).length) delete state.problems[id];
  }
  function bump(field, amount = 1) {
    const k = dayKey(), a = state.activity[k] || (state.activity[k] = {});
    a[field] = (a[field] || 0) + amount;
  }
  function setStatus(id, s, opts = {}) {
    edit(id, r => {
      const next = opts.keepBest && RANK[r.status] >= RANK[s] ? r.status : (r.status === s && !opts.force ? null : s);
      if (next !== r.status) r.day = dayKey();
      r.status = next;
      if (!r.status) r.day = null;
    });
    bump('acts'); save();
  }
  const toggleStar = id => { edit(id, r => { r.star = !r.star; }); save(); };

  /* ---------- practice timer ----------
     Counts seconds while a problem is open, the tab is visible and the person did something in the last 5 minutes. */
  let lastInput = Date.now();
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel']) addEventListener(e, () => { lastInput = Date.now(); }, { passive: true, capture: true });
  const clock = { id: null, pending: 0, visit: 0, tick: null };
  function clockFlush() {
    if (!clock.id || !clock.pending) return;
    const n = clock.pending; clock.pending = 0;
    edit(clock.id, r => { r.time = (r.time || 0) + n; });
    bump('secs', n); save();
  }
  function clockStop() { clockFlush(); clearInterval(clock.tick); clock.id = null; clock.tick = null; }
  function clockStart(id) {
    clockStop(); clock.id = id; clock.visit = 0; clock.pending = 0;
    clock.tick = setInterval(() => {
      if (document.visibilityState === 'hidden' || Date.now() - lastInput > IDLE) return;
      clock.pending++; clock.visit++;
      if (clock.pending >= 30) clockFlush();
      const el = $('#timer'); if (el) el.textContent = `This visit ${dur(clock.visit)} · total ${dur((rec(clock.id).time || 0) + clock.pending)}`;
    }, 1000);
  }
  // Registered before gist-sync starts, so practice time is saved before the sync's own flush when the tab is hidden.
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') clockFlush(); });
  addEventListener('pagehide', clockFlush);

  /* ---------- text and math ---------- */
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\s$][^*$]*?)\*(?=[\s.,;:)]|$)/g, '$1<em>$2</em>');
  function fmt(text) {
    return text.trim().split(/\n\s*\n/).map(block => {
      let html = '', para = [], parts = [];
      const fp = () => { if (para.length) { html += `<p>${inline(para.join(' '))}</p>`; para = []; } };
      const fl = () => { if (parts.length) { html += `<ol class="parts">${parts.map(([l, t]) => `<li><span>(${esc(l)})</span><span>${inline(t)}</span></li>`).join('')}</ol>`; parts = []; } };
      for (const line of block.split('\n')) {
        const m = line.match(/^\s*\(([a-h]|i{1,3}|iv|vi{0,3}|ix|x)\)\s+(.*)$/);
        if (m) { fp(); parts.push([m[1], m[2]]); } else { fl(); para.push(line.trim()); }
      }
      fp(); fl(); return html;
    }).join('');
  }
  function figs(q) {
    return (q.fig || []).map(f => `<figure class="fig"><a href="${esc(f.src)}" target="_blank" rel="noopener" title="Open the diagram full size"><img src="${esc(f.src)}" alt="${esc(f.alt || '')}" style="width:${+f.w || 400}px"></a></figure>`).join('');
  }
  function math(el) {
    if (window.renderMathInElement) {
      try { renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, ignoredClasses: ['nomath'] }); } catch (e) { console.warn(e); }
    }
  }

  /* ---------- small pieces of markup ---------- */
  const topicTag = t => `<span class="ttag"><span class="dot t-${t}"></span>${TOPICS[t]}</span>`;
  const stTag = s => (s ? `<span class="st ${s}">${ICON[s]} ${STATUS[s]}</span>` : '');
  const sdots = (p, cur) => `<span class="sdots">${p.items.map(q => { const s = rec(q.id).status; return `<a class="sdot ${s ? 's-' + s : ''} ${cur === q.id ? 'cur' : ''}" href="#/p/${q.id}" title="Problem ${q.n}${s ? ' · ' + STATUS[s] : ''}">${q.n}</a>`; }).join('')}</span>`;
  const statTile = (v, k) => `<div class="card stat"><b>${v}</b><span>${k}</span></div>`;

  function stats() {
    const s = { solved: 0, partial: 0, unsolved: 0, star: 0, time: 0, notes: 0 };
    for (const q of ALL) { const r = rec(q.id); if (r.status) s[r.status]++; if (r.star) s.star++; if (r.notes) s.notes++; s.time += r.time || 0; }
    s.tried = s.solved + s.partial + s.unsolved;
    return s;
  }
  function streak() {
    const act = k => { const a = state.activity[k]; return a && ((a.acts || 0) > 0 || (a.secs || 0) >= 60); };
    const d = new Date(); let n = 0;
    if (!act(dayKey(d))) d.setDate(d.getDate() - 1); // today doesn't break the streak until it's over
    while (act(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function pickRandom(pool = ALL) {
    const open = pool.filter(q => rec(q.id).status !== 'solved');
    const fresh = open.filter(q => !rec(q.id).status);
    const from = fresh.length ? fresh : open.length ? open : pool;
    return from[Math.floor(Math.random() * from.length)];
  }

  /* ---------- views ---------- */
  const view = $('#view');
  const views = {};

  views.home = () => {
    const s = stats(), last = BY[local.last];
    const topicCount = t => ALL.filter(q => q.topic === t).length;
    return {
      title: 'AHSMC Round 2 Practice',
      html: `<div class="page">
      <div class="hero">
        <div class="card">
          <h1>Practise for AHSMC Round 2</h1>
          <p class="lead">Every Round 2 (Part II) problem in the official archive: ${ALL.length} problems from ${PAPERS.length} papers, ${yearsText}, copied as they were set. Five problems, three hours, full written solutions, no calculators.</p>
          <div class="row">
            <a class="btn pri" href="#/mock">Start a mock Round 2</a>
            <button type="button" class="btn" data-act="random">Random problem</button>
            ${last ? `<a class="btn" href="#/p/${last.id}">Continue: ${label(last)}</a>` : `<a class="btn" href="#/browse">Browse all problems</a>`}
          </div>
        </div>
        <div class="stats">
          ${statTile(ALL.length, 'Problems')}
          ${statTile(PAPERS.length, 'Papers')}
          ${statTile(`${s.solved}<span class="faint" style="font-size:1rem;font-weight:500"> / ${ALL.length}</span>`, 'Solved by you')}
          ${statTile(dur(s.time, true), 'Time practised')}
        </div>
      </div>

      <div class="section-title"><h2>Topics</h2><a class="small" href="#/browse">Browse all →</a></div>
      <div class="row">
        ${Object.keys(TOPICS).map(t => `<a class="chip" href="#/browse?topic=${t}"><span class="dot t-${t}"></span>${TOPICS[t]} · ${topicCount(t)}</a>`).join('')}
        <span class="faint small" style="margin-left:.4rem">By position:</span>
        ${[1, 2, 3, 4, 5].map(n => `<a class="chip" href="#/browse?num=${n}">#${n}</a>`).join('')}
      </div>

      <div class="section-title"><h2>Papers</h2><a class="small" href="#/papers">All papers →</a></div>
      <div class="paper-cards">
        ${PAPERS.map(p => `<div class="card paper-card"><a href="#/paper/${p.year}" style="color:inherit"><div class="yr">${p.year}</div><div class="muted small">${p.season}<br>${esc(p.date)}</div></a><div class="dots">${sdots(p)}</div></div>`).join('')}
      </div>
    </div>`,
    };
  };

  /* Browse: filters live in the URL, so a filtered list can be bookmarked. Only the results re-render while typing. */
  function readFilters(q) {
    return {
      text: q.get('q') || '',
      topic: (q.get('topic') || '').split(',').filter(t => TOPICS[t]),
      num: (q.get('num') || '').split(',').map(Number).filter(n => n >= 1 && n <= 5),
      status: q.get('status') || 'all',
      from: +q.get('from') || 0, to: +q.get('to') || 0,
      sort: q.get('sort') || 'new',
    };
  }
  function filterProblems(f) {
    const words = f.text.toLowerCase().split(/\s+/).filter(Boolean);
    let out = ALL.filter(q => {
      const r = rec(q.id);
      if (f.topic.length && !f.topic.includes(q.topic)) return false;
      if (f.num.length && !f.num.includes(q.n)) return false;
      if (f.from && q.year < f.from) return false;
      if (f.to && q.year > f.to) return false;
      if (f.status === 'new' && r.status) return false;
      if (f.status === 'open' && r.status === 'solved') return false;
      if (['solved', 'partial', 'unsolved'].includes(f.status) && r.status !== f.status) return false;
      if (f.status === 'star' && !r.star) return false;
      if (f.status === 'notes' && !r.notes) return false;
      if (words.length) { const hay = `${q.plain} ${q.year} ${TOPICS[q.topic].toLowerCase()} ${(r.notes || '').toLowerCase()}`; if (!words.every(w => hay.includes(w))) return false; }
      return true;
    });
    if (f.sort === 'old') out = out.slice().sort((a, b) => a.year - b.year || a.n - b.n);
    if (f.sort === 'num') out = out.slice().sort((a, b) => a.n - b.n || b.year - a.year);
    return out;
  }
  function filtersToQuery(f) {
    const q = new URLSearchParams();
    if (f.text) q.set('q', f.text);
    if (f.topic.length) q.set('topic', f.topic.join(','));
    if (f.num.length) q.set('num', f.num.join(','));
    if (f.status !== 'all') q.set('status', f.status);
    if (f.from) q.set('from', f.from);
    if (f.to) q.set('to', f.to);
    if (f.sort !== 'new') q.set('sort', f.sort);
    return q.toString();
  }

  views.browse = q => {
    const f = readFilters(q);
    const years = PAPERS.map(p => p.year);
    const yearOpts = (sel, none) => `<option value="0">${none}</option>` + years.slice().sort((a, b) => a - b).map(y => `<option value="${y}" ${sel === y ? 'selected' : ''}>${y}</option>`).join('');
    const statuses = [['all', 'All'], ['new', 'Not tried'], ['open', 'Not solved yet'], ['solved', 'Solved'], ['partial', 'Partial'], ['unsolved', 'Not solved'], ['star', 'Starred'], ['notes', 'With notes']];
    return {
      title: 'Browse problems',
      html: `<div class="page">
        <div class="head"><div><h1>Browse problems</h1><p>Filter by topic, position on the paper, year and how you did. Filters are kept in the link, so you can bookmark a list.</p></div></div>
        <div class="side browse">
          <aside><div class="card filters" id="filters">
            <div><label class="upper" for="f-q">Search</label><input class="field" id="f-q" type="search" placeholder="words, e.g. polynomial" value="${esc(f.text)}"></div>
            <div><span class="upper">Topic</span><div class="chips">${Object.keys(TOPICS).map(t => `<button type="button" class="chip ${f.topic.includes(t) ? 'on' : ''}" data-topic="${t}"><span class="dot t-${t}"></span>${TOPICS[t]}</button>`).join('')}</div></div>
            <div><span class="upper">Problem number</span><div class="chips">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="chip ${f.num.includes(n) ? 'on' : ''}" data-num="${n}">#${n}</button>`).join('')}</div><p class="tiny faint" style="margin:.4rem 0 0">Later problems on a paper are usually harder.</p></div>
            <div><label class="upper" for="f-st">Status</label><select class="field" id="f-st">${statuses.map(([v, t]) => `<option value="${v}" ${f.status === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
            <div><span class="upper">Years</span><div class="yr-range"><select class="field" id="f-from" aria-label="From year">${yearOpts(f.from, 'Any')}</select><span class="faint">to</span><select class="field" id="f-to" aria-label="To year">${yearOpts(f.to, 'Any')}</select></div></div>
            <div><label class="upper" for="f-sort">Order</label><select class="field" id="f-sort"><option value="new">Newest first</option><option value="old" ${f.sort === 'old' ? 'selected' : ''}>Oldest first</option><option value="num" ${f.sort === 'num' ? 'selected' : ''}>By problem number</option></select></div>
            <button type="button" class="btn sm ghost" id="f-clear">Clear filters</button>
          </div></aside>
          <section>
            <div class="row" style="margin-bottom:.7rem"><b id="count"></b><span class="spacer"></span><button type="button" class="btn sm pri" id="practise">Practise these →</button></div>
            <div class="list" id="results"></div>
          </section>
        </div>
      </div>`,
      after() {
        const box = $('#filters');
        const update = () => {
          const qs = filtersToQuery(f);
          history.replaceState(null, '', '#/browse' + (qs ? '?' + qs : ''));
          const list = filterProblems(f);
          $('#count').textContent = plural(list.length, 'problem');
          $('#practise').disabled = !list.length;
          $('#results').innerHTML = list.length ? list.map(q => {
            const r = rec(q.id);
            return `<a class="card pcard" href="#/p/${q.id}" data-id="${q.id}"><div class="meta"><b>${q.year} · Problem ${q.n}</b>${topicTag(q.topic)}${stTag(r.status)}${r.star ? '<span class="star" title="Starred">★</span>' : ''}${r.notes ? '<span class="faint tiny">has notes</span>' : ''}</div><div class="prev">${fmt(q.text)}</div></a>`;
          }).join('') : `<div class="card empty">No problems match these filters.</div>`;
          math($('#results'));
          local.ctx = { ids: list.map(q => q.id), name: 'Browse results', back: location.hash }; saveLocal();
        };
        let t;
        $('#f-q').addEventListener('input', e => { f.text = e.target.value; clearTimeout(t); t = setTimeout(update, 150); });
        box.addEventListener('click', e => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.dataset.topic) { const x = b.dataset.topic; f.topic = f.topic.includes(x) ? f.topic.filter(y => y !== x) : [...f.topic, x]; b.classList.toggle('on'); }
          else if (b.dataset.num) { const x = +b.dataset.num; f.num = f.num.includes(x) ? f.num.filter(y => y !== x) : [...f.num, x]; b.classList.toggle('on'); }
          else if (b.id === 'f-clear') { location.hash = '#/browse'; return; }
          update();
        });
        $('#f-st').onchange = e => { f.status = e.target.value; update(); };
        $('#f-from').onchange = e => { f.from = +e.target.value; update(); };
        $('#f-to').onchange = e => { f.to = +e.target.value; update(); };
        $('#f-sort').onchange = e => { f.sort = e.target.value; update(); };
        $('#practise').onclick = () => { const ids = local.ctx.ids; if (ids.length) location.hash = '#/p/' + ids[0]; };
        update();
      },
    };
  };

  function navContext(id) {
    const c = local.ctx;
    if (c && Array.isArray(c.ids) && c.ids.includes(id)) return { ids: c.ids, name: c.name, back: c.back };
    return { ids: ALL.map(q => q.id), name: 'All problems', back: '#/browse' };
  }

  views.problem = (q, id) => {
    const p = BY[id];
    if (!p) return views.notFound();
    const r = rec(id), ctx = navContext(id), i = ctx.ids.indexOf(id);
    const prev = BY[ctx.ids[i - 1]], next = BY[ctx.ids[i + 1]];
    const similar = shuffleSeeded(ALL.filter(x => x.topic === p.topic && x.id !== id), id).sort((a, b) => (rec(a.id).status === 'solved') - (rec(b.id).status === 'solved')).slice(0, 5);
    local.last = id; saveLocal();
    return {
      title: `${p.year} Problem ${p.n}`,
      html: `<div class="page side">
        <section>
          <div class="crumbs"><a href="#/papers">Papers</a> › <a href="#/paper/${p.year}">${p.year} Round 2</a> › Problem ${p.n} · <a href="${esc(ctx.back)}">${esc(ctx.name)}</a> ${i + 1} / ${ctx.ids.length}</div>
          <div class="ptitle"><h1>AHSMC ${p.year} · Problem ${p.n}</h1>${topicTag(p.topic)}<span class="spacer"></span>
            <button type="button" class="btn sm ghost" id="star" aria-pressed="${!!r.star}" title="Star (S)"><span class="star">${r.star ? '★' : '☆'}</span> ${r.star ? 'Starred' : 'Star'}</button></div>
          <div class="card statement">${fmt(p.text)}${figs(p)}</div>
          <div class="card attempt">
            <div class="row" style="margin-bottom:.6rem"><h2>How did it go?</h2><span class="spacer"></span><span class="timer" id="timer">This visit 0:00 · total ${dur(r.time || 0)}</span></div>
            <div class="row" id="status">
              ${['solved', 'partial', 'unsolved'].map(s => `<button type="button" class="sbtn ${s} ${r.status === s ? 'on' : ''}" data-s="${s}" aria-pressed="${r.status === s}">${ICON[s]} ${s === 'solved' ? 'I solved it' : s === 'partial' ? 'Partial progress' : "Didn't solve it"}</button>`).join('')}
            </div>
            <p class="tiny faint" style="margin:.5rem 0 1rem">Round 2 answers are full written solutions, so you mark yourself. Click a choice again to clear it.</p>
            <label class="upper" for="notes" style="display:block;margin-bottom:.4rem">Notes</label>
            <textarea class="field" id="notes" placeholder="Key idea, where you got stuck, mistakes to avoid...">${esc(r.notes || '')}</textarea>
            <div class="saved" id="saved">&nbsp;</div>
          </div>
          <div class="card">
            <h2>Solution</h2>
            ${p.solution ? `<details class="sol"><summary>Show the solution</summary><div class="statement" style="padding:.8rem 0 0">${fmt(p.solution)}</div></details>` : `<p class="solution-note">Solutions haven't been added to this site yet. Try writing a complete solution, as you would in the contest.</p>`}
          </div>
          <div class="navrow">
            ${prev ? `<a class="btn" href="#/p/${prev.id}">← ${label(prev)}</a>` : '<span></span>'}
            <span class="tiny faint no-print"><span class="kbd">←</span> <span class="kbd">→</span> move · <span class="kbd">S</span> star · <span class="kbd">R</span> random</span>
            ${next ? `<a class="btn pri" href="#/p/${next.id}">${label(next)} →</a>` : '<span></span>'}
          </div>
        </section>
        <aside>
          <div class="card"><span class="upper">About this problem</span>
            <dl class="kv"><dt>Contest</dt><dd>Alberta High School Mathematics Competition, Round 2 (Part II)</dd><dt>Season</dt><dd>${p.paper.season}</dd><dt>Written</dt><dd>${esc(p.paper.date)}</dd><dt>Position</dt><dd>Problem ${p.n} of 5</dd><dt>Topic</dt><dd>${TOPICS[p.topic]}</dd>
            ${r.day ? `<dt>Marked</dt><dd>${STATUS[r.status]}, ${r.day}</dd>` : ''}</dl>
            <p class="small" style="margin:.7rem 0 0"><a href="${esc(p.paper.source)}" target="_blank" rel="noopener">Original paper ↗</a></p>
          </div>
          <div class="card"><span class="upper">Same paper</span><div style="margin-top:.55rem">${sdots(p.paper, id)}</div><p class="small" style="margin:.6rem 0 0"><a href="#/paper/${p.year}">Read the whole paper</a></p></div>
          <div class="card"><span class="upper">More ${TOPICS[p.topic].toLowerCase()}</span><div class="simlist" style="margin-top:.3rem">${similar.map(x => `<a href="#/p/${x.id}"><span>${x.year} · Problem ${x.n}</span>${stTag(rec(x.id).status) || '<span class="faint tiny">new</span>'}</a>`).join('')}</div></div>
        </aside>
      </div>`,
      after() {
        clockStart(id);
        $('#status').onclick = e => {
          const b = e.target.closest('[data-s]'); if (!b) return;
          setStatus(id, b.dataset.s);
          const s = rec(id).status;
          $$('#status .sbtn').forEach(x => { x.classList.toggle('on', x.dataset.s === s); x.setAttribute('aria-pressed', x.dataset.s === s); });
          if (s === 'solved') toast('Marked as solved. Nice work!');
          $$('.sdot.cur').forEach(d => { d.className = `sdot cur ${s ? 's-' + s : ''}`; });
        };
        $('#star').onclick = () => { toggleStar(id); const on = !!rec(id).star; const b = $('#star'); b.innerHTML = `<span class="star">${on ? '★' : '☆'}</span> ${on ? 'Starred' : 'Star'}`; b.setAttribute('aria-pressed', on); };
        let t;
        const notes = $('#notes'), saved = $('#saved');
        const commit = () => { clearTimeout(t); if ((rec(id).notes || '') === notes.value) return; edit(id, r => { r.notes = notes.value; }); save(); saved.textContent = 'Saved'; };
        notes.addEventListener('input', () => { saved.textContent = 'Saving…'; clearTimeout(t); t = setTimeout(commit, 700); });
        notes.addEventListener('blur', commit);
        // keyboard: arrows move, S stars
        keys = e => {
          if (e.key === 'ArrowLeft' && prev) location.hash = '#/p/' + prev.id;
          else if (e.key === 'ArrowRight' && next) location.hash = '#/p/' + next.id;
          else if (e.key === 's' || e.key === 'S') $('#star').click();
          else return false;
          return true;
        };
      },
    };
  };
  function shuffleSeeded(list, seed) { // stable "random" order per problem, so the sidebar doesn't jump around
    let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
    const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
  }

  views.papers = () => ({
    title: 'Papers',
    html: `<div class="page">
      <div class="head"><div><h1>Past Round 2 papers</h1><p>Each paper as it was set: five problems, three hours. Read it, or write it as a timed mock.</p></div></div>
      <div class="card" style="padding:.3rem 1.2rem">
        ${PAPERS.map(p => {
          const done = p.items.filter(q => rec(q.id).status === 'solved').length;
          const mocked = state.mocks.some(m => m.year === p.year);
          return `<div class="row" style="padding:.8rem 0;border-top:1px solid var(--line)">
            <div style="width:185px;flex:none"><a href="#/paper/${p.year}" style="font-weight:600;color:var(--ink)">${p.year}</a><div class="muted small">${p.season} · ${esc(p.date)}</div></div>
            ${sdots(p)}<span class="faint small">${done}/5 solved${mocked ? ' · mock done' : ''}</span>
            <span class="spacer"></span>
            <a class="btn sm" href="#/paper/${p.year}">Read</a>
            <button type="button" class="btn sm" data-mock="${p.year}">Timed mock</button>
          </div>`;
        }).join('').replace('border-top:1px solid var(--line)', 'border-top:0')}
      </div>
      <p class="small muted" style="margin-top:1rem">Every Round 2 paper in the official archive is here, 2006/07 to 2025/26. The archive's links for ${ARCHIVED} point to an old University of Alberta server that no longer responds, so those papers were copied from the Internet Archive's saved copies of the same official PDFs, and their "Original PDF" links go there.</p>
    </div>`,
  });
  function mockButton(e) {
    const b = e.target.closest('[data-mock]'); if (!b) return;
    startMock({ kind: 'paper', year: +b.dataset.mock, limit: 3 * 3600 });
  }

  views.paper = (q, year) => {
    const p = PAPERS.find(x => x.year === +year);
    if (!p) return views.notFound();
    return {
      title: `${p.year} Round 2 paper`,
      html: `<div class="page">
        <div class="crumbs"><a href="#/papers">Papers</a> › ${p.year}</div>
        <div class="head"><div><h1>AHSMC ${p.year} Round 2</h1><p>${p.season} contest, written ${esc(p.date)}.</p></div><span class="spacer"></span>
          <div class="row no-print"><a class="btn sm" href="${esc(p.source)}" target="_blank" rel="noopener">Original PDF ↗</a><button type="button" class="btn sm" onclick="print()">Print</button><button type="button" class="btn sm pri" data-mock="${p.year}">Write it as a timed mock</button></div></div>
        <div class="card paper-sheet">
          <div class="ph"><h2>The Alberta High School Mathematics Competition</h2><div>Part II, ${esc(p.date)}</div></div>
          ${p.items.map(x => `<div class="pitem"><div class="ph2"><b>Problem ${x.n}.</b>${topicTag(x.topic)}${stTag(rec(x.id).status)}<span class="spacer"></span><a class="small no-print" href="#/p/${x.id}">Open and mark →</a></div><div class="statement">${fmt(x.text)}${figs(x)}</div></div>`).join('')}
        </div>
      </div>`,
      after() { local.ctx = { ids: p.items.map(x => x.id), name: `${p.year} paper`, back: `#/paper/${p.year}` }; saveLocal(); },
    };
  };

  /* ---------- mock Round 2 ---------- */
  function startMock(m) {
    if (local.mock && !local.mock.ended && !confirm('A mock is already in progress. Abandon it and start a new one?')) return;
    let ids;
    if (m.kind === 'paper') ids = PAPERS.find(p => p.year === m.year).items.map(q => q.id);
    else {
      const used = new Set();
      ids = [1, 2, 3, 4, 5].map(n => {
        let pool = ALL.filter(q => q.n === n && !used.has(q.year));
        if (m.fresh) { const f = pool.filter(q => !rec(q.id).status); if (f.length) pool = f; }
        const q = pool[Math.floor(Math.random() * pool.length)]; used.add(q.year); return q.id;
      });
    }
    local.mock = { id: uid(), kind: m.kind, year: m.year || null, ids, start: Date.now(), limit: m.limit || 0 };
    saveLocal(); location.hash = '#/mock/run';
  }
  const mockLeft = m => (m.limit ? m.limit - (Date.now() - m.start) / 1000 : null);
  const mockUsed = m => Math.round(((m.ended || Date.now()) - m.start) / 1000);
  function mockName(m) { return m.kind === 'paper' ? `${m.year} paper` : 'Mixed paper'; }

  views.mock = () => {
    const cur = local.mock;
    const defYear = (PAPERS.find(p => !state.mocks.some(m => m.year === p.year) && p.items.every(q => !rec(q.id).status)) || PAPERS[0]).year;
    const recent = state.mocks.slice().sort((a, b) => b.start - a.start).slice(0, 6);
    return {
      title: 'Mock Round 2',
      html: `<div class="page">
        <div class="head"><div><h1>Mock Round 2</h1><p>Five problems against the clock, then mark yourself. Results go into your progress.</p></div></div>
        ${cur ? `<div class="card" style="border-color:var(--pri);margin-bottom:.9rem"><div class="row"><b>${cur.ended ? 'A finished mock is waiting to be marked.' : 'You have a mock in progress.'}</b><span class="muted small">${mockName(cur)} · started ${new Date(cur.start).toLocaleString()}</span><span class="spacer"></span><a class="btn pri sm" href="#/mock/run">${cur.ended ? 'Mark it' : 'Go back to it'}</a></div></div>` : ''}
        <div class="grid g2">
          <div class="card">
            <div class="form-row"><span class="upper">Problems</span><div class="seg" id="m-kind"><button type="button" class="on" data-v="paper">A real paper</button><button type="button" data-v="mixed">Mixed paper</button></div></div>
            <div class="form-row" id="m-paper"><label class="upper" for="m-year">Paper</label><select class="field" id="m-year" style="max-width:280px">${PAPERS.map(p => `<option value="${p.year}" ${p.year === defYear ? 'selected' : ''}>${p.year} (${p.season})${state.mocks.some(m => m.year === p.year) ? ' · done before' : ''}</option>`).join('')}</select></div>
            <div class="form-row" id="m-mixed" hidden><p class="small muted" style="margin-top:0">Problem 1 from one year, problem 2 from another, and so on, so the difficulty climbs like a real paper.</p><label class="check"><input type="checkbox" id="m-fresh" checked> Prefer problems I haven't tried</label></div>
            <div class="form-row"><span class="upper">Time limit</span><div class="seg" id="m-time"><button type="button" class="on" data-v="10800">3 hours</button><button type="button" data-v="5400">90 min</button><button type="button" data-v="0">No limit</button></div></div>
            <button type="button" class="btn pri" id="m-go">Start</button>
          </div>
          <div class="card">
            <h2>How it works</h2>
            <p class="small muted">The real Round 2 is written from 9:00 to 12:00, with no calculators. Work on paper. When time runs out, or when you finish early, mark each problem as solved, partial or not solved. Marks only ever raise a problem's status, so a weaker attempt never hides an earlier solve.</p>
            <h3 style="margin-top:1rem">Recent mocks</h3>
            <div class="hist">${recent.length ? recent.map(m => mockRow(m)).join('') : '<p class="small faint">None yet.</p>'}</div>
          </div>
        </div>
      </div>`,
      after() {
        let kind = 'paper', limit = 10800;
        $('#m-kind').onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.v; $$('#m-kind button').forEach(x => x.classList.toggle('on', x === b)); $('#m-paper').hidden = kind !== 'paper'; $('#m-mixed').hidden = kind !== 'mixed'; };
        $('#m-time').onclick = e => { const b = e.target.closest('button'); if (!b) return; limit = +b.dataset.v; $$('#m-time button').forEach(x => x.classList.toggle('on', x === b)); };
        $('#m-go').onclick = () => startMock({ kind, year: +$('#m-year').value, fresh: $('#m-fresh').checked, limit });
      },
    };
  };
  function mockRow(m) {
    const res = m.results || {}, n = s => Object.values(res).filter(x => x === s).length;
    return `<a href="#/mock/review/${esc(m.id)}"><b style="min-width:110px">${mockName(m)}</b><span class="muted">${new Date(m.start).toLocaleDateString()}</span><span class="spacer"></span><span class="st solved">${n('solved')} solved</span>${n('partial') ? `<span class="st partial">${n('partial')} partial</span>` : ''}<span class="faint">${dur(m.used, true)}</span></a>`;
  }

  views.mockRun = () => {
    const m = local.mock;
    if (!m) { location.replace('#/mock'); return { html: '' }; }
    const items = m.ids.map(id => BY[id]).filter(Boolean);
    if (m.ended) {
      return {
        title: 'Mark your mock',
        html: `<div class="page">
          <div class="head"><div><h1>Mark your mock</h1><p>${mockName(m)} · ${dur(mockUsed(m), true)} used${m.limit ? ` of ${dur(m.limit, true)}` : ''}. Be honest: would this be a complete written solution?</p></div></div>
          <div class="card" id="grades">
            ${items.map((q, i) => `<div class="grade"><div><b>Problem ${i + 1}</b> <span class="muted small">${label(q)} · ${TOPICS[q.topic]}</span></div><div class="seg" data-id="${q.id}">${['solved', 'partial', 'unsolved', 'skip'].map(s => `<button type="button" data-v="${s}">${s === 'skip' ? "Didn't try" : STATUS[s]}</button>`).join('')}</div></div>`).join('')}
          </div>
          <div class="row" style="margin-top:1rem"><button type="button" class="btn pri" id="g-save" disabled>Save results</button><span class="small muted" id="g-hint">Mark all five problems to save.</span><span class="spacer"></span><button type="button" class="btn sm danger" id="g-drop">Discard this mock</button></div>
        </div>`,
        after() {
          const marks = {};
          $('#grades').onclick = e => {
            const b = e.target.closest('button'); if (!b) return; const seg = b.parentElement;
            marks[seg.dataset.id] = b.dataset.v; $$('button', seg).forEach(x => x.classList.toggle('on', x === b));
            const all = Object.keys(marks).length === items.length; $('#g-save').disabled = !all; $('#g-hint').hidden = all;
          };
          $('#g-save').onclick = () => {
            const results = {};
            for (const q of items) { const s = marks[q.id]; if (s !== 'skip') { results[q.id] = s; setStatus(q.id, s, { keepBest: true, force: true }); } }
            const rec2 = { id: m.id, kind: m.kind, year: m.year, ids: m.ids, start: m.start, used: mockUsed(m), limit: m.limit, results };
            state.mocks.push(rec2); save(); delete local.mock; saveLocal();
            location.hash = '#/mock/review/' + m.id;
          };
          $('#g-drop').onclick = () => { if (confirm('Discard this mock without saving it?')) { delete local.mock; saveLocal(); location.hash = '#/mock'; } };
        },
      };
    }
    return {
      title: 'Mock in progress',
      html: `<div class="page">
        <div class="card mockbar"><div><div class="upper">${m.limit ? 'Time left' : 'Time used'}</div><div class="clock" id="clock">–</div></div><div class="muted small">${mockName(m)}<br>No calculators. Write full solutions on paper.</div><span class="spacer"></span><button type="button" class="btn sm" id="r-quit">Abandon</button><button type="button" class="btn pri" id="r-end">I'm done, mark it</button></div>
        <div class="card paper-sheet">
          <div class="ph"><h2>The Alberta High School Mathematics Competition</h2><div>Round 2 · mock</div></div>
          ${items.map((q, i) => `<div class="pitem"><div class="ph2"><b>Problem ${i + 1}.</b></div><div class="statement">${fmt(q.text)}${figs(q)}</div></div>`).join('')}
          <p class="tiny faint" style="margin-bottom:0">Topics and years are hidden until you mark the mock.</p>
        </div>
      </div>`,
      after() {
        const tick = () => { const el = $('#clock'); if (!el) return; const left = mockLeft(m); el.textContent = dur(left == null ? mockUsed(m) : left); el.classList.toggle('low', left != null && left < 600); };
        tick(); mockTimer = setInterval(tick, 1000);
        $('#r-end').onclick = () => { if (confirm('Finish now and mark your answers?')) { m.ended = Date.now(); saveLocal(); render(); } };
        $('#r-quit').onclick = () => { if (confirm('Abandon this mock? Nothing will be saved.')) { delete local.mock; saveLocal(); location.hash = '#/mock'; } };
      },
    };
  };
  let mockTimer = null;
  function mockWatch() { // runs every second on every page: header pill, and ends the mock when time is up
    const m = local.mock, pill = $('#mock-pill');
    if (!m || m.ended) { pill.hidden = true; return; }
    const left = mockLeft(m);
    if (left != null && left <= 0) { m.ended = m.start + m.limit * 1000; saveLocal(); toast("Time's up! Mark your mock."); if (location.hash === '#/mock/run') render(); else location.hash = '#/mock/run'; return; }
    pill.hidden = location.hash.startsWith('#/mock/run');
    pill.textContent = `Mock ${dur(left == null ? mockUsed(m) : left)}`;
  }

  views.mockReview = (q, id) => {
    const m = state.mocks.find(x => x.id === id);
    if (!m) return views.notFound();
    const res = m.results || {}, n = s => Object.values(res).filter(x => x === s).length;
    return {
      title: 'Mock results',
      html: `<div class="page">
        <div class="crumbs"><a href="#/mock">Mock Round 2</a> › Results</div>
        <div class="head"><div><h1>${mockName(m)}: ${n('solved')} of 5 solved</h1><p>${new Date(m.start).toLocaleString()} · ${dur(m.used, true)} used${m.limit ? ` of ${dur(m.limit, true)}` : ''}</p></div></div>
        <div class="grid g4" style="margin-bottom:.9rem">${statTile(n('solved'), 'Solved')}${statTile(n('partial'), 'Partial')}${statTile(n('unsolved'), 'Not solved')}${statTile(5 - Object.keys(res).length, "Didn't try")}</div>
        <div class="card"><div class="hist">${m.ids.map((pid, i) => { const p = BY[pid]; return p ? `<a href="#/p/${pid}"><b>Problem ${i + 1}</b><span class="muted">${label(p)} · ${TOPICS[p.topic]}</span><span class="spacer"></span>${stTag(res[pid]) || '<span class="faint small">not tried</span>'}</a>` : ''; }).join('')}</div></div>
        <div class="row" style="margin-top:1rem"><a class="btn pri" href="#/mock">Another mock</a><a class="btn" href="#/progress">Progress</a><span class="spacer"></span><button type="button" class="btn sm danger" id="del">Delete this result</button></div>
      </div>`,
      after() {
        local.ctx = { ids: m.ids, name: 'Mock', back: '#/mock/review/' + m.id }; saveLocal();
        $('#del').onclick = () => { if (confirm('Delete this mock result? Problem statuses stay as they are.')) { state.mocks = state.mocks.filter(x => x.id !== id); save(); location.hash = '#/mock'; } };
      },
    };
  };

  /* ---------- progress ---------- */
  views.progress = q => {
    const s = stats();
    const tb = t => { const list = t ? ALL.filter(x => x.topic === t) : ALL; return { total: list.length, solved: list.filter(x => rec(x.id).status === 'solved').length, partial: list.filter(x => rec(x.id).status === 'partial').length }; };
    const bar = (name, b) => `<div class="bar"><span>${name}</span><span class="track"><i class="a" style="width:${100 * b.solved / b.total}%"></i><i class="b" style="width:${100 * b.partial / b.total}%"></i></span><span class="num">${b.solved}/${b.total}</span></div>`;
    const byNum = n => { const list = ALL.filter(x => x.n === n); return { total: list.length, solved: list.filter(x => rec(x.id).status === 'solved').length, partial: list.filter(x => rec(x.id).status === 'partial').length }; };
    // activity calendar: the last 26 weeks, one column per week
    const start = new Date(); start.setHours(12); start.setDate(start.getDate() - start.getDay() - 25 * 7);
    const cells = []; let active = 0;
    for (let d = new Date(start), i = 0; i < 26 * 7; i++, d.setDate(d.getDate() + 1)) {
      const k = dayKey(d), a = state.activity[k] || {}, score = (a.acts || 0) + (a.secs || 0) / 600, future = d > new Date();
      if (score > 0) active++;
      cells.push(`<i class="${future ? '' : score >= 6 ? 'l3' : score >= 2 ? 'l2' : score > 0 ? 'l1' : ''}" ${future ? 'style="visibility:hidden"' : ''} title="${k}${a.acts ? ` · ${plural(a.acts, 'mark')}` : ''}${a.secs ? ` · ${dur(a.secs, true)}` : ''}"></i>`);
    }
    const starred = ALL.filter(x => rec(x.id).star), noted = ALL.filter(x => rec(x.id).notes && !rec(x.id).star);
    const mocks = state.mocks.slice().sort((a, b) => b.start - a.start);
    return {
      title: 'Your progress',
      html: `<div class="page">
        <div class="head"><div><h1>Your progress</h1><p>Saved in this browser. Turn on sync below to carry it to your other devices.</p></div><span class="spacer"></span><a class="btn sm" href="#sync-card" id="jump-sync">Sync across devices</a></div>
        <div class="grid g3">${statTile(`${s.solved}<span class="faint" style="font-size:1rem;font-weight:500"> / ${ALL.length}</span>`, 'Solved')}${statTile(s.partial, 'Partial')}${statTile(s.unsolved, 'Tried, not solved')}${statTile(dur(s.time, true), 'Time practised')}${statTile(plural(streak(), 'day'), 'Current streak')}${statTile(state.mocks.length, 'Mocks written')}</div>

        <div class="grid g2" style="margin-top:.9rem">
          <div class="card"><h2>Every problem</h2><p class="small muted">One row per paper, one square per problem. Click a square to open it.</p>
            <table class="heat"><thead><tr><th></th>${[1, 2, 3, 4, 5].map(n => `<th>#${n}</th>`).join('')}</tr></thead><tbody>
            ${PAPERS.map(p => `<tr><th class="yl"><a href="#/paper/${p.year}" style="color:var(--muted)">${p.year}</a></th>${p.items.map(x => { const st = rec(x.id).status; return `<td><a class="${st ? 's-' + st : ''}" href="#/p/${x.id}" title="${label(x)} · ${TOPICS[x.topic]}${st ? ' · ' + STATUS[st] : ''}${rec(x.id).star ? ' · starred' : ''}"></a></td>`; }).join('')}</tr>`).join('')}
            </tbody></table>
            <div class="legend"><span><i style="background:var(--ok);border-color:var(--ok)"></i>Solved</span><span><i style="background:var(--part);border-color:var(--part)"></i>Partial</span><span><i style="background:var(--bad-soft);border-color:var(--bad)"></i>Not solved</span><span><i></i>Not tried</span></div>
          </div>
          <div>
            <div class="card"><h2>By topic</h2><p class="small muted">Solved in green, partial in amber.</p><div class="bars">${Object.keys(TOPICS).map(t => bar(TOPICS[t], tb(t))).join('')}</div></div>
            <div class="card"><h2>By problem number</h2><div class="bars" style="margin-top:.6rem">${[1, 2, 3, 4, 5].map(n => bar(`Problem ${n}`, byNum(n))).join('')}</div></div>
            <div class="card"><h2>Activity</h2><p class="small muted">The last 26 weeks · active on ${plural(active, 'day')}.</p><div class="cal">${cells.join('')}</div></div>
          </div>
        </div>

        <div class="grid g2" style="margin-top:.9rem">
          <div class="card"><h2>Mock results</h2><div class="hist" style="margin-top:.4rem">${mocks.length ? mocks.map(mockRow).join('') : '<p class="small faint">No mocks yet. <a href="#/mock">Write one</a>.</p>'}</div></div>
          <div class="card"><h2>Starred and noted</h2><div class="simlist" style="margin-top:.4rem">${starred.concat(noted).length ? starred.concat(noted).map(x => `<a href="#/p/${x.id}"><span>${rec(x.id).star ? '<span class="star">★</span> ' : ''}${x.year} · Problem ${x.n}</span><span class="faint tiny">${rec(x.id).notes ? esc(rec(x.id).notes.slice(0, 40)) + (rec(x.id).notes.length > 40 ? '…' : '') : ''}</span></a>`).join('') : '<p class="small faint">Star problems or write notes on them and they show up here.</p>'}</div></div>
        </div>

        <div class="grid g2" style="margin-top:.9rem">
          <div class="card" id="sync-card"><h2>Sync across devices</h2>
            <p class="small muted">Your progress is kept in a secret gist in your own GitHub account, so it follows you to every computer and phone. No account on this site, and nobody else can change it. Changes from different devices are merged, and it works offline.</p>
            <div id="sync-slot"></div>
          </div>
          <div class="card"><h2>Your data</h2>
            <p class="small muted">Download a copy of your progress, or load one back in. Loading replaces what's in this browser.</p>
            <div class="row"><button type="button" class="btn sm" id="exp">Download a backup</button><label class="btn sm" for="imp">Load a backup…</label><input type="file" id="imp" accept="application/json,.json" hidden></div>
            <p class="small muted" style="margin-top:1rem">Start over: clears all marks, notes, stars, time and mocks${sync && sync.connected ? ', here and on your synced devices' : ' in this browser'}.</p>
            <button type="button" class="btn sm danger" id="reset">Reset all progress</button>
          </div>
        </div>
      </div>`,
      after() {
        $('#sync-slot').append($('#sync-panel'));
        if (q.has('sync')) setTimeout(() => $('#sync-card').scrollIntoView({ block: 'start' }), 0);
        $('#jump-sync').onclick = e => { e.preventDefault(); $('#sync-card').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        $('#exp').onclick = () => {
          clockFlush();
          const blob = new Blob([JSON.stringify({ app: 'ahsmc2', exported: new Date().toISOString(), data: state }, null, 2)], { type: 'application/json' });
          const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `ahsmc2-progress-${dayKey()}.json` });
          document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        };
        $('#imp').onchange = async e => {
          const file = e.target.files[0]; e.target.value = ''; if (!file) return;
          try {
            const j = JSON.parse(await file.text()), d = normalize(j && j.app === 'ahsmc2' ? j.data : j);
            if (!Object.keys(d.problems).length && !d.mocks.length) throw new Error('empty');
            if (!confirm(`Replace your progress with this backup? It has ${plural(Object.keys(d.problems).length, 'problem')} with marks or notes and ${plural(d.mocks.length, 'mock')}.`)) return;
            state = d; save(); render(); toast('Backup loaded.');
          } catch (err) { alert("That file isn't a backup from this site."); }
        };
        $('#reset').onclick = () => {
          if (!confirm('Reset all progress? This clears every mark, note, star, practice time and mock result. It cannot be undone.')) return;
          clockStop(); state = fresh(); save(); render(); toast('Progress reset.');
        };
      },
    };
  };

  views.about = () => ({
    title: 'About',
    html: `<div class="page" style="max-width:760px">
      <h1>About this site</h1>
      <div class="card" style="margin-top:1rem">
        <h2>The contest</h2>
        <p>The <a href="https://www.ualberta.ca/en/mathematical-and-statistical-sciences/outreach/alberta-high-school-math-competition/index.html" target="_blank" rel="noopener">Alberta High School Mathematics Competition</a> has two rounds. Round 1 (Part I) is 16 multiple-choice questions in November. The top students are invited to Round 2 (Part II), written on the first Wednesday of February from 9:00 to 12:00: <b>five problems that need full written solutions, with no calculators</b>. Fellowships are awarded on Round 2 results.</p>
      </div>
      <div class="card">
        <h2>The problems</h2>
        <p>All ${ALL.length} problems here are copied from the Round 2 papers in the <a href="https://www.ualberta.ca/en/mathematical-and-statistical-sciences/outreach/alberta-high-school-math-competition/past-questions-solutions.html" target="_blank" rel="noopener">official archive</a>, with the wording, notation and diagrams of the originals. Each problem links to its original paper. Only Round 2 is included.</p>
        <p>The archive's links for ${ARCHIVED} point to an old University of Alberta server that no longer responds, so those seven papers were copied from the Internet Archive's saved copies of the same official PDFs. Their "Original paper" links go to those copies.</p>
        <p>Two small fixes: in 2013/14 Problem 1 the question sheet prints "$E = B$" where the official solutions read "$E \\neq B$", and the ≠ is used here. The diagram for 2013/14 Problem 5 appears only in the official solutions, and is taken from there. The diagrams for 2008/09 Problem 3, 2010/11 Problem 1 and 2021/22 Problem 5 are redrawn exactly from the papers; the others are taken from the papers themselves.</p>
        <p>The topic tags (algebra, combinatorics, geometry, number theory) are this site's own, to help you choose problems. Solutions will be added later.</p>
      </div>
      <div class="card">
        <h2>Your progress and sync</h2>
        <p>Marks, notes, stars, practice time and mock results are saved in your browser. Nothing is sent anywhere unless you turn on sync on the <a href="#/progress?sync">Progress</a> page.</p>
        <p>Sync uses a GitHub token that can only read and write gists. Your progress goes into one secret gist in your own account, and each device merges its changes with it, so you can practise offline and on several devices. A secret gist is unlisted rather than private: anyone with its exact link could read it, so don't write anything sensitive in your notes. On a shared computer, use <b>Disconnect and erase this computer</b> when you're done.</p>
      </div>
      <div class="card">
        <h2>Keyboard</h2>
        <p><span class="kbd">R</span> random problem you haven't solved · on a problem: <span class="kbd">←</span> <span class="kbd">→</span> previous and next, <span class="kbd">S</span> star.</p>
      </div>
    </div>`,
  });

  views.notFound = () => ({ title: 'Not found', html: `<div class="page"><div class="card empty"><h2>That page doesn't exist.</h2><p><a href="#/">Go home</a></p></div></div>` });

  /* ---------- router ---------- */
  let keys = null, lastRoute = '';
  function parse() {
    const h = location.hash.replace(/^#/, '') || '/';
    const i = h.indexOf('?'), path = i < 0 ? h : h.slice(0, i), qs = i < 0 ? '' : h.slice(i + 1);
    let parts; try { parts = path.split('/').filter(Boolean).map(decodeURIComponent); } catch (e) { parts = ['?']; }
    return { parts, q: new URLSearchParams(qs), path };
  }
  function pick({ parts, q }) {
    const [a, b, c] = parts;
    if (!a) return ['home', views.home(q)];
    if (a === 'browse') return ['browse', views.browse(q)];
    if (a === 'p' && b) return ['browse', views.problem(q, b)];
    if (a === 'papers') return ['papers', views.papers(q)];
    if (a === 'paper' && b) return ['papers', views.paper(q, b)];
    if (a === 'mock' && b === 'run') return ['mock', views.mockRun(q)];
    if (a === 'mock' && b === 'review' && c) return ['mock', views.mockReview(q, c)];
    if (a === 'mock') return ['mock', views.mock(q)];
    if (a === 'progress') return ['progress', views.progress(q)];
    if (a === 'about') return ['about', views.about(q)];
    return ['', views.notFound()];
  }
  function render() {
    const r = parse();
    if (/^sync-card$/.test(r.path)) return; // in-page anchor
    clockStop(); keys = null; clearInterval(mockTimer);
    $('#sync-home').append($('#sync-panel')); // keep the panel alive while the view is replaced
    const [nav, v] = pick(r);
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === nav));
    $('#nav').classList.remove('open'); $('#menu-btn').setAttribute('aria-expanded', 'false');
    document.title = v.title && v.title !== 'AHSMC Round 2 Practice' ? `${v.title} · AHSMC Round 2 Practice` : 'AHSMC Round 2 Practice';
    view.innerHTML = v.html;
    math(view);
    if (v.after) v.after();
    const key = r.path;
    if (key !== lastRoute) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
    lastRoute = key;
    mockWatch();
  }
  addEventListener('hashchange', render);

  /* ---------- global controls ---------- */
  function goRandom() { const q = pickRandom(); local.ctx = null; saveLocal(); location.hash = '#/p/' + q.id; }
  $('#random-btn').onclick = goRandom;
  view.addEventListener('click', e => { if (e.target.closest('[data-act="random"]')) goRandom(); else mockButton(e); });
  $('#theme-btn').onclick = () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; local.theme = t; saveLocal();
  };
  $('#menu-btn').onclick = () => { const n = $('#nav'), open = !n.classList.contains('open'); n.classList.toggle('open', open); $('#menu-btn').setAttribute('aria-expanded', open); };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (keys && keys(e)) { e.preventDefault(); return; }
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); goRandom(); }
  });
  setInterval(mockWatch, 1000);

  /* ---------- sync ----------
     Merge rules: practice time and daily activity are counters (time spent on two devices adds up);
     mocks are a list with ids; everything else merges key by key. */
  let rerenderWaiting = false;
  function onRemote() {
    const a = document.activeElement;
    if (a && view.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { // don't yank a field out from under the person
      if (!rerenderWaiting) { rerenderWaiting = true; a.addEventListener('blur', () => { rerenderWaiting = false; setTimeout(render, 0); }, { once: true }); }
      return;
    }
    const y = scrollY; render(); scrollTo(0, y);
  }
  try {
    sync = GistSync.start({
      app: 'ahsmc2',
      title: 'AHSMC Round 2 practice',
      read: () => ({ problems: state.problems, activity: state.activity, mocks: state.mocks }),
      write: d => { clockFlush(); const n = normalize(d); state.problems = n.problems; state.activity = n.activity; state.mocks = n.mocks; persist(); },
      onRemote,
      erase: () => { localStorage.removeItem(KEY); localStorage.removeItem(LKEY); state = fresh(); },
      merge: { counters: ['time', 'acts', 'secs'], lists: { mocks: 'id' } },
      panel: '#sync-panel',
      status: '#sync-status',
    });
  } catch (e) { console.error(e); $('#sync-panel').textContent = 'Sync could not start in this browser.'; }

  // Old ids or bad links: send people home rather than to a blank page.
  if (!location.hash) history.replaceState(null, '', '#/');
  render();
})();
