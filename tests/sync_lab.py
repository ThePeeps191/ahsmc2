"""Test an app's sync without GitHub or a real token.

Lab(folder) serves the folder on localhost, runs a stand-in for api.github.com (gists only, with GitHub's
documented cross-origin headers), and gives you separate browser profiles that act as separate computers.

    from sync_lab import Lab
    with Lab('path/to/built/site', app='my-app', page='index.html') as lab:
        a = lab.computer(); lab.connect(a)          # first computer: creates the gist
        a.click('#something'); lab.synced(a)
        b = lab.computer(); lab.connect(b)          # second computer: finds it
        lab.check('b has it', b.inner_text('#x') == 'y')

Tokens the stand-in accepts: 'tok1', 'tok2' (the owner), 'other' (a different person), 'nogist' (owner, but
without permission to save gists), 'blind' (owner, but listing gists returns nothing).
Needs: pip install playwright, Chrome or Chromium, and openssl.
"""
import functools, http.server, json, os, re, shutil, ssl, subprocess, tempfile, threading, time
from playwright.sync_api import sync_playwright

OWNER = 'owner'
ALLOWED = 'Authorization, Content-Type, If-Match, If-Modified-Since, If-None-Match, If-Unmodified-Since, X-Requested-With'


class Lab:
    def __init__(self, folder, app, page='index.html', status='#sync-status', headless=True):
        self.folder, self.app, self.page, self.status, self.headless = os.path.abspath(folder), app, page, status, headless
        self.file = f'{app}.sync.json'
        self.tokens = {'tok1': OWNER, 'tok2': OWNER, 'nogist': OWNER, 'blind': OWNER, 'other': 'stranger'}
        self.gists, self.log, self.dead, self.down, self.errors, self.fails = {}, [], set(), False, [], 0

    # ---------- servers ----------
    def __enter__(self):
        lab = self
        class Files(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        class GitHub(http.server.BaseHTTPRequestHandler):
            protocol_version = 'HTTP/1.1'
            def log_message(self, *a): pass
            def reply(self, code, obj=None):
                body = b'' if obj is None else json.dumps(obj).encode()
                self.send_response(code)
                for k, v in {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': ALLOWED, 'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE', 'Content-Type': 'application/json', 'Content-Length': str(len(body))}.items(): self.send_header(k, v)
                self.end_headers(); self.wfile.write(body)
            def do_OPTIONS(self): self.reply(204)
            def handle_api(self):
                n = int(self.headers.get('Content-Length') or 0); body = json.loads(self.rfile.read(n)) if n else None
                tok = (self.headers.get('Authorization') or '').replace('Bearer ', ''); path = self.path.split('?')[0]
                lab.log.append((self.command, path))
                if lab.down: return self.reply(503, {})
                user = lab.tokens.get(tok)
                if not user or tok in lab.dead: return self.reply(401, {'message': 'Bad credentials'})
                m = re.fullmatch(r'/gists/(\w+)', path)
                if path == '/gists' and self.command == 'GET':
                    return self.reply(200, [] if tok == 'blind' else [{**g, 'files': {f: {'filename': f} for f in g['files']}} for g in lab.gists.values() if g['owner']['login'] == user])
                if path == '/gists' and self.command == 'POST':
                    if tok == 'nogist': return self.reply(403, {})
                    i = f'{0xabc0 + len(lab.gists):032x}'
                    lab.gists[i] = {'id': i, 'public': body['public'], 'owner': {'login': user}, 'created_at': f'2026-01-01T00:00:{len(lab.gists):02d}Z', 'files': body['files']}
                    return self.reply(201, lab.gists[i])
                g = lab.gists.get(m[1]) if m else None
                if not g: return self.reply(404, {})
                if self.command == 'PATCH':
                    if g['owner']['login'] != user or tok == 'nogist': return self.reply(404, {})
                    g['files'].update(body['files'])
                self.reply(200, g)
            do_GET = do_POST = do_PATCH = handle_api
        self.tmp = tempfile.mkdtemp()
        key, crt = f'{self.tmp}/k.pem', f'{self.tmp}/c.pem'
        subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', crt, '-days', '2', '-subj', '/CN=api.github.com'], check=True, capture_output=True)
        self.web = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Files, directory=self.folder))
        self.hub = http.server.ThreadingHTTPServer(('127.0.0.1', 0), GitHub)
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); ctx.load_cert_chain(crt, key); self.hub.socket = ctx.wrap_socket(self.hub.socket, server_side=True)
        for s in (self.web, self.hub): s.handle_error = lambda *a: None; threading.Thread(target=s.serve_forever, daemon=True).start()
        self.url = f'http://localhost:{self.web.server_port}/'
        self.pw = sync_playwright().start()
        exe = next((p for n in ('google-chrome', 'chromium', 'chromium-browser') if (p := shutil.which(n))), None)
        self.browser = self.pw.chromium.launch(executable_path=exe, headless=self.headless, args=['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', f'--host-resolver-rules=MAP api.github.com 127.0.0.1:{self.hub.server_port}'])
        return self

    def __exit__(self, kind, *a):
        self.browser.close(); self.pw.stop(); self.web.shutdown(); self.hub.shutdown(); shutil.rmtree(self.tmp)
        if not kind:
            self.check('no script errors', not self.errors, self.errors)
            print(f'{self.fails} failed.' if self.fails else 'All passed.')
            if self.fails: raise SystemExit(1)

    # ---------- computers ----------
    def computer(self, page=None):
        """A new browser profile with nothing saved in it. Dialogs are accepted."""
        return self.tab(self.browser.new_context(viewport={'width': 1100, 'height': 900}), page)

    def tab(self, ctx, page=None):
        p = ctx.new_page(); p.on('pageerror', lambda e: self.errors.append(str(e))); p.on('dialog', lambda d: d.accept())
        p.goto(self.url + (page or self.page)); return p

    def connect(self, p, token='tok1', page=None, first=None):
        """Fill in the setup panel. On the first computer this also presses "start syncing from here"."""
        if page: p.goto(self.url + page)
        p.fill('form[data-gs=token] input[type=password]', token); p.click('form[data-gs=token] button')
        if first if first is not None else not self.gists: p.click('button[data-gs=first]')
        p.wait_for_selector('button[data-gs=now]', timeout=15000); p.wait_for_timeout(700); self.synced(p)

    def synced(self, p, timeout=40):
        """Wait until this computer has nothing left to send (a write can wait up to 15 s)."""
        p.wait_for_function('s => document.querySelector(s).textContent === "Synced"', arg=self.status, timeout=timeout * 1000)

    def hide(self, p):
        """What the browser does when a tab is switched away from or closed."""
        p.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); p.wait_for_timeout(500)

    def show(self, p):
        p.evaluate("delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))"); p.wait_for_timeout(500)

    def local(self, p, key): return p.evaluate('k => JSON.parse(localStorage.getItem(k) || "null")', key)

    def remote(self):
        """The data now stored in the gist."""
        return json.loads(next(g for g in self.gists.values() if self.file in g['files'])['files'][self.file]['content'])

    def wait(self, test, seconds=25):
        end = time.time() + seconds
        while time.time() < end:
            if test(): return True
            next(iter(self.browser.contexts)).pages[0].wait_for_timeout(200)
        return False

    def check(self, name, ok, info=''):
        self.fails += not ok; print(('PASS  ' if ok else 'FAIL  ') + name, '' if ok else info)
