/* gist-sync: keep one person's data in step across their computers, with no server.
   Data goes into one secret gist in their own GitHub account. No dependencies.

   const sync = GistSync.start({
     app: 'my-app',                    // short id, unique per app: letters, digits, dashes
     title: 'My app',                  // shown to the person
     read: () => state,                // the JSON data to sync
     write: data => { ... },           // put merged data back into memory AND local storage
     panel: '#sync-panel',             // empty element for the setup form and status
     status: '#sync-status',           // optional small element, e.g. in the header
     merge: { lists: { todos: 'id' } } // optional rules, see below
   });
   sync.changed();                     // call after every local save

   Other options: onRemote(data), erase(), days. Rules: lists, sets, slots, counters, max, newest. */
(root => {
  'use strict';
  const isO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const empty = x => x == null || x === '' || (Array.isArray(x) ? x.every(empty) : isO(x) && Object.values(x).every(empty));

  /* Same meaning, not same text: null, '', [] and {} all count as "nothing here". */
  function same(a, b) {
    if (a === b || (empty(a) && empty(b))) return true;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
    if (isO(a) && isO(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => same(a[k], b[k]));
    return false;
  }

  /* ---------- three-way merge ----------
     o is the last version both sides agreed on (undefined if unknown), a is this computer, b is the gist.
     A change made on one side only always wins. If both sides changed the same value, the rules decide, and
     without a rule this computer wins. Rules go by property name, at any depth. */
  function merge(o, a, b, rules = {}) {
    const R = { lists: {}, sets: [], slots: [], counters: [], max: [], newest: ['updatedAt'], ...rules };
    const ids = (xs, k) => xs.map(x => (isO(x) ? x[k] : undefined));
    const idKey = (key, ...lists) => {
      const all = lists.filter(Array.isArray), ok = k => all.every(xs => { const i = ids(xs, k); return i.every(v => v != null) && new Set(i).size === i.length; });
      if (R.lists[key]) { if (!ok(R.lists[key])) throw new Error(`gist-sync: items in "${key}" need a unique "${R.lists[key]}"`); return R.lists[key]; }
      return all.some(xs => xs.length) && ok('id') ? 'id' : null;
    };
    function list(o, a, b, k) {
      const by = xs => new Map((Array.isArray(xs) ? xs : []).map(x => [x[k], x])), O = by(o), A = by(a), B = by(b), out = new Map();
      for (const i of new Set([...A.keys(), ...B.keys()])) { const x = go(O.get(i), A.get(i), B.get(i)); if (x !== undefined) out.set(i, x); }
      const kept = (xs, other) => [...xs.keys()].filter(i => O.has(i) && other.has(i)).join('\n');
      const moved = kept(A, O) === kept(O, A) && kept(B, O) !== kept(O, B); // only the gist's side was reordered
      const [main, rest] = moved ? [B, A] : [A, B], order = [...main.keys()].filter(i => out.has(i));
      let prev = -1; for (const i of rest.keys()) { if (!out.has(i)) continue; const at = order.indexOf(i); if (at >= 0) prev = at; else order.splice(++prev, 0, i); }
      return order.map(i => out.get(i));
    }
    function go(o, a, b, key) {
      if (same(a, b)) return a === undefined ? b : a;
      if (same(b, o)) return a;
      if (same(a, o)) return b;
      if (!(Array.isArray(a) && Array.isArray(b)) && !(isO(a) && isO(b))) { // deleted on one side, changed on the other: keep the change
        if (empty(a)) return b;
        if (empty(b)) return a;
      }
      if (typeof a === 'number' && typeof b === 'number') {
        if (R.max.includes(key)) return Math.max(a, b);
        if (R.counters.includes(key)) return typeof o === 'number' ? a + b - o : Math.max(a, b);
      }
      if (Array.isArray(a) && Array.isArray(b)) {
        const was = Array.isArray(o) ? o : [];
        if (R.sets.includes(key)) return [...new Set([...a, ...b])].filter(x => !was.includes(x) || (a.includes(x) && b.includes(x)));
        if (R.slots.includes(key)) return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => { const x = go(was[i], a[i], b[i]); return x === undefined ? null : x; });
        const k = idKey(key, was, a, b); return k ? list(was, a, b, k) : a;
      }
      if (isO(a) && isO(b)) {
        for (const t of R.newest) if (a[t] && b[t] && a[t] !== b[t]) return b[t] > a[t] ? b : a;
        const was = isO(o) ? o : {}, out = {};
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (k === '__proto__') continue; const x = go(was[k], a[k], b[k], k); if (x !== undefined) out[k] = x; }
        return out;
      }
      return a;
    }
    return go(o, a, b);
  }

  const CSS = `:where(.gs-row){display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin:.8rem 0}:where(.gs-row input){flex:1 1 16rem;min-width:0;font:inherit;padding:.5rem .6rem}:where(.gs-row button,.gs-news button){font:inherit;padding:.5rem .9rem;cursor:pointer}:where(.gs-bad){font-weight:600}:where(.gs-small){opacity:.75;font-size:.92em}:where(.gs-news){position:fixed;left:50%;bottom:1.2rem;transform:translateX(-50%);z-index:9999;width:max-content;max-width:calc(100vw - 2rem);background:Canvas;color:CanvasText;border:1px solid;border-radius:6px;padding:.7rem 1rem;box-shadow:0 2px 14px rgb(0 0 0/.2)}`;

  function start(opt) {
    const { app, title = app, read, write, erase, onRemote, merge: rules = {}, days = 240 } = opt;
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(app || '')) throw new Error('gist-sync: "app" must be a short id made of letters, digits and dashes');
    if (typeof read !== 'function' || typeof write !== 'function') throw new Error('gist-sync: "read" and "write" must be functions');
    const API = 'https://api.github.com', FILE = `${app}.sync.json`, TOKEN = 'gist-sync:github', PRE = 'gist-sync:app:', ME = PRE + app, BIG = 9e5;
    const el = x => (typeof x === 'string' ? document.querySelector(x) : x || null), panel = el(opt.panel), badge = el(opt.status);
    const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    const conf = () => { const t = get(TOKEN), c = get(ME); return t && c ? c : null; }; // what this browser knows about the gist
    const token = () => (get(TOKEN) || {}).token;
    const data = () => clone(read()) || {};
    let quiet = false, timer = null, wrote = 0, pulled = 0, leaving = false, touched = false, running = null, again = false, problem = null, ask = null;
    const mark = c => JSON.stringify(c && [c.gist, c.v, c.pend && c.pend.v]), note = c => ({ base: c && c.base, pend: c && c.pend, mark: mark(c) });
    let mine = note(conf()); // the version this tab's memory is based on. Other tabs may move on without it.

    /* ---------- GitHub ---------- */
    const err = status => Object.assign(new Error('gist-sync ' + status), { status });
    async function api(t, method, path, body) {
      const r = await fetch(API + path, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body });
      if (!r.ok) throw err(r.status);
      return r.json();
    }
    function pack(v, d, more = {}) {
      const content = JSON.stringify({ app, v, data: d }); if (content.length > BIG) throw err('big');
      return JSON.stringify({ ...more, files: { [FILE]: { content } } });
    }
    function unpack(g) {
      const f = g.files && g.files[FILE]; let x = null;
      if (f && !f.truncated) try { x = JSON.parse(f.content); } catch (e) { /* reported below */ }
      if (!x || x.app !== app || !isO(x.data)) throw err('file');
      return { v: x.v || {}, data: x.data };
    }
    const FATAL = [401, 404, 'file', 'big', 'app'];
    const explain = s => ({
      401: 'GitHub no longer accepts this token. It may have expired. Make a new one and connect again.',
      403: 'GitHub refused for now, probably because of too many requests. It will try again by itself.',
      404: 'The synced file can\'t be found or changed. The gist may have been deleted, or the token may lack the Gists permission.',
      file: 'The synced file is damaged, so nothing was changed. Open the gist\'s revisions on GitHub to restore an older version.',
      big: 'There is too much data to sync (the limit is about 900 KB). It is still saved on this computer.',
      app: 'Something in this app stopped the sync. Your data is still saved on this computer.',
    }[s === 429 ? 403 : s] || 'GitHub can\'t be reached. Your work is saved on this computer and will sync later.');

    /* ---------- one sync: read, merge, write ----------
       Every write bumps a counter for this computer inside v. If the gist's counters are behind what this
       browser last agreed on, someone overwrote a version they hadn't seen, so the old base can't be trusted:
       merge without it, which combines both sides and deletes nothing. */
    function adopt() { // another tab has synced or sent something this tab hasn't seen: catch up before doing anything else
      const c = conf(); if (!c || mark(c) === mine.mark) return undefined;
      const from = mine.pend ? mine.pend.data : mine.base, now = c.pend ? c.pend.data : c.base; mine = note(c);
      if (now === undefined) return undefined;
      const here = data(), both = clone(merge(from, here, now, rules)) || {}; if (same(both, here)) return undefined;
      quiet = true; let w; try { w = write(clone(both)); } finally { quiet = false; }
      return Promise.resolve(w).then(() => arrived(both));
    }
    const top = (a, b) => { const v = { ...a }; for (const k in b) v[k] = Math.max(v[k] || 0, b[k]); return v; };
    async function once() {
      let c = conf(); if (!c) return null;
      const there = unpack(await api(token(), 'GET', '/gists/' + c.gist)); pulled = Date.now();
      try { await adopt(); } catch (e) { console.error(e); throw err('app'); }
      if (!(c = conf())) return null;
      let base = c.base, bv = c.v || {}, both, here;
      if (c.pend && (there.v[c.dev] || 0) >= c.pend.v[c.dev]) { base = c.pend.data; bv = c.pend.v; }
      if (Object.keys(bv).some(k => (there.v[k] || 0) < bv[k])) base = undefined;
      try { here = data(); both = clone(merge(base, here, there.data, rules)) || {}; } catch (e) { console.error(e); throw err('app'); }
      const news = !same(both, here), v = top(there.v, bv);
      if (news) { quiet = true; try { await write(clone(both)); } catch (e) { console.error(e); throw err('app'); } finally { quiet = false; } }
      if (!same(both, there.data)) {
        v[c.dev] = Math.max(v[c.dev] || 0, c.pend ? c.pend.v[c.dev] : 0) + 1;
        const body = pack(v, both); c.pend = { v, data: both }; put(ME, c); mine = note(c); wrote = Date.now();
        await api(token(), 'PATCH', '/gists/' + c.gist, body);
        if (!(c = conf())) return null;
      }
      if (c.pend && c.pend.v[c.dev] > v[c.dev]) { c.last = Date.now(); put(ME, c); return news ? both : null; } // another tab sent something newer meanwhile
      Object.assign(c, { base: both, v, last: Date.now() }); delete c.pend; put(ME, c); mine = note(c);
      return news ? both : null;
    }
    const lock = f => (navigator.locks ? navigator.locks.request(ME, f) : f()); // one tab at a time
    async function run() {
      if (!conf()) return; if (running) { again = true; return running; }
      clearTimeout(timer); timer = null; show('Syncing');
      running = lock(once).then(d => { problem = null; if (d) arrived(d); }, e => { problem = e.status || 'net'; if (!FATAL.includes(problem)) timer = setTimeout(run, 6e4); });
      await running; running = null; show(); if (again) { again = false; changed(); }
    }
    const dirty = () => { const d = data(); return !same(d, mine.base) && !(mine.pend && same(d, mine.pend.data)); };
    function changed() { // at most one write every 15 seconds
      if (quiet) return; const c = conf(); if (!c) return;
      if (!timer && !problem) timer = setTimeout(() => { timer = null; run(); }, Math.max(4e3, wrote + 15e3 - Date.now()));
      if (!running) show();
    }
    function flush() { // the page is being hidden or closed: send what's here without waiting for a reply
      let c = conf(); if (!c || leaving || running || problem === 401 || !dirty()) return;
      try { adopt(); } catch (e) { console.error(e); return; } if (!dirty()) return;
      const v = top(c.v || {}, c.pend ? c.pend.v : {}), d = data(); v[c.dev] = (v[c.dev] || 0) + 1;
      let body; try { body = pack(v, d); } catch (e) { return; } if (body.length > 6e4) return; // browsers cap this kind of request at 64 KB
      c.pend = { v, data: d }; put(ME, c); mine = note(c); clearTimeout(timer); timer = null;
      fetch(API + '/gists/' + c.gist, { method: 'PATCH', keepalive: true, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body }).catch(() => {});
    }
    function arrived(d) { // data from another computer has been written into the app
      if (onRemote) { onRemote(d); return; }
      const sig = JSON.stringify(conf().v); let seen = sig; // reload once per version, so a page can never loop
      try { seen = sessionStorage.getItem(ME); sessionStorage.setItem(ME, sig); } catch (e) { /* ask instead */ }
      if (!touched && seen !== sig) { leaving = true; location.reload(); return; }
      if (document.querySelector('.gs-news')) return;
      const n = document.createElement('div'); n.className = 'gs-news'; n.setAttribute('role', 'status'); n.innerHTML = 'Changes from another computer are in. <button type="button">Show them</button>';
      n.querySelector('button').onclick = () => { leaving = true; location.reload(); }; document.body.append(n);
    }

    /* ---------- what the person sees ---------- */
    const link = () => 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: `${title} sync`.slice(0, 40), description: `Lets ${title} save its data in a gist`, expires_in: days, gists: 'write' });
    const form = () => `<form data-gs="token"><input type="text" name="username" value="gist-sync" autocomplete="username" hidden><div class="gs-row"><input type="password" name="password" autocomplete="current-password" required aria-label="GitHub token" placeholder="Paste your GitHub token"><button>Connect</button></div></form>`;
    const setup = () => `<ol><li><a href="${esc(link())}" target="_blank" rel="noopener">Make a token on GitHub</a>. The form is already filled in and should give access to <b>Gists</b> only. Generate it and copy it.</li><li>Paste it here and connect.</li><li>Do the same on your other computers, with the same token or a new one.</li></ol>${form()}<p class="gs-small">The token works like a password, so don't share it. It stays in this browser and can only reach your gists. Your data goes into a secret gist that only you can change, though anyone with its exact link could read it.</p>`;
    function draw(msg) {
      if (!panel) return; const c = conf();
      if (c) panel.innerHTML = `<p><b>${problem ? 'Sync has a problem' : 'Sync is on'}</b>${c.user ? ` for ${esc(c.user)}` : ''}. ${problem ? esc(explain(problem)) : c.last ? `Last synced ${esc(new Date(c.last).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}` : ''}</p><p class="gs-small">Synced file: <a href="https://gist.github.com/${esc(c.gist)}" target="_blank" rel="noopener">gist.github.com/${esc(c.gist)}</a></p>${problem === 401 || problem === 404 ? setup() : ''}<div class="gs-row"><button type="button" data-gs="now">Sync now</button><button type="button" data-gs="off">Disconnect this computer</button>${erase ? '<button type="button" data-gs="erase">Disconnect and erase this computer</button>' : ''}</div>`;
      else if (ask) panel.innerHTML = `<p><b>The token works, but it can't see any saved data for ${esc(title)} yet.</b></p><p>Is this the first computer you're connecting?</p><div class="gs-row"><button type="button" data-gs="first">Yes, start syncing from here</button></div><form data-gs="link"><p>If another computer is already connected, copy the synced file's link from there:</p><div class="gs-row"><input name="g" required aria-label="Synced file link" placeholder="gist.github.com/..."><button>Use that file</button></div></form>`;
      else if (token()) panel.innerHTML = `<p>This browser already has a GitHub token from another app on this site.</p><div class="gs-row"><button type="button" data-gs="reuse">Turn on sync for ${esc(title)}</button></div><details><summary>Use a different token</summary>${setup()}</details>`;
      else panel.innerHTML = setup();
      if (msg) panel.insertAdjacentHTML('beforeend', `<p class="gs-bad" role="alert">${esc(msg)}</p>`);
    }
    function show(s) {
      const c = conf();
      if (badge) { badge.hidden = !c; if (c) { badge.textContent = s || (problem ? 'Not synced' : dirty() ? 'Saving' : 'Synced'); badge.title = problem ? explain(problem) : ''; } }
      if (panel && !(panel.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) draw(); // don't redraw under someone's cursor
    }
    const failed = s => (s === 401 ? 'GitHub didn\'t accept that token. Copy it again, or make a new one.' : [403, 404, 422].includes(s) ? 'The token works but can\'t save gists. Make a new one with the Gists permission set to read and write.' : s === 'file' ? `That gist doesn't hold data from ${title}.` : s === 'big' ? explain('big') : 'GitHub can\'t be reached. Check your connection and try again.');
    const busy = async f => { panel.querySelectorAll('button,input').forEach(b => (b.disabled = true)); try { await f(); } catch (e) { draw(failed(e.status)); } };
    async function join(t, g) {
      const old = get(ME), user = g.owner && g.owner.login;
      put(TOKEN, { token: t, user });
      put(ME, { gist: g.id, user, dev: (old && old.dev) || Math.random().toString(36).slice(2, 10), ...(old && old.gist === g.id ? { base: old.base, v: old.v, pend: old.pend } : {}) });
      mine = note(conf()); ask = null; problem = null; if (document.activeElement) document.activeElement.blur(); await run();
    }
    async function connect(t) {
      const old = get(ME); if (old) { const g = await api(t, 'GET', '/gists/' + old.gist); unpack(g); return join(t, g); }
      const found = [];
      for (let p = 1; p <= 10; p++) { const l = await api(t, 'GET', `/gists?per_page=100&page=${p}`); found.push(...l.filter(g => g.files && g.files[FILE])); if (l.length < 100) break; }
      if (found.length) return join(t, await api(t, 'GET', '/gists/' + found.sort((a, b) => (a.created_at < b.created_at ? -1 : 1))[0].id));
      ask = t; draw();
    }
    async function disconnect(wipe) {
      await run(); const c = conf(), risk = problem || (c && dirty());
      if (!confirm(`${risk ? 'Warning: the latest changes on this computer have NOT reached GitHub.\n\n' : ''}${wipe ? `Remove ${title}'s data and the GitHub token from this browser? The copy on GitHub and your other computers are not affected.` : 'Stop syncing on this computer? Your data stays here, and the copy on GitHub is not affected.'}`)) return;
      leaving = true; localStorage.removeItem(ME);
      if (wipe) { localStorage.removeItem(TOKEN); await erase(); } else if (!Object.keys(localStorage).some(k => k.startsWith(PRE))) localStorage.removeItem(TOKEN); // last app using it
      location.reload();
    }
    if (panel) {
      panel.addEventListener('submit', e => {
        e.preventDefault(); const f = e.target;
        if (f.dataset.gs === 'token') { const t = f.password.value.trim(); busy(() => connect(t)); }
        if (f.dataset.gs === 'link') { const id = (f.g.value.match(/([0-9a-f]{20,})\W*$/i) || [])[1], t = ask; if (!id) return draw('That doesn\'t look like a gist link.'); busy(async () => { const g = await api(t, 'GET', '/gists/' + id); unpack(g); await join(t, g); }); }
      });
      panel.addEventListener('click', e => {
        const b = e.target.closest('button[data-gs]'); if (!b) return; const t = ask;
        ({ now: () => { problem = null; run(); }, off: () => disconnect(false), erase: () => disconnect(true), reuse: () => busy(() => connect(token())),
          first: () => busy(async () => join(t, await api(t, 'POST', '/gists', pack({}, {}, { description: `Synced data for ${title}. The app reads and writes this file, so leave it as it is.`, public: false })))) }[b.dataset.gs])();
      });
    }

    /* ---------- when to sync: on load, after changes, on return, when back online, on leaving ---------- */
    for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { touched = true; }, true);
    addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && a.origin === location.origin && !a.target && !e.ctrlKey && !e.metaKey && !e.shiftKey) { leaving = true; setTimeout(() => { leaving = false; }, 2e3); } }, true); // the next page will sync
    let hid = 0;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { hid = Date.now(); flush(); } else { leaving = false; if (Date.now() - hid > 6e4) touched = false; catchUp(); if (Date.now() - pulled > 2e4) run(); } });
    addEventListener('pageshow', e => { leaving = false; if (e.persisted) run(); });
    addEventListener('online', () => { problem = null; run(); });
    const catchUp = () => { try { adopt(); } catch (e) { console.error(e); problem = 'app'; } show(); };
    addEventListener('storage', e => { // another tab of this app. A hidden tab waits until it's looked at again
      if (e.key !== ME && e.key !== TOKEN) return;
      if (e.newValue && problem === 401) { problem = null; run(); } else if (document.visibilityState === 'visible' && !running) catchUp();
    });
    setInterval(() => { const c = conf(); if (c && !timer && !running && document.visibilityState === 'visible' && dirty()) changed(); }, 15e3); // catches a save that forgot to call changed()
    const s = document.createElement('style'); s.textContent = CSS; document.head.prepend(s);
    show(); run();
    return { changed, syncNow: () => { problem = null; return run(); }, get connected() { return !!conf(); } };
  }

  root.GistSync = { start, merge, same };
  if (typeof module === 'object' && module.exports) module.exports = root.GistSync;
})(typeof window === 'object' ? window : globalThis);
