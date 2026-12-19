#!/usr/bin/env python3
"""Runs the site on several simulated computers against a stand-in for GitHub (no real token needed).
   pip install playwright; needs Chrome or Chromium and openssl.   python3 tests/test_sync.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sync_lab import Lab

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PROG = 'index.html#/progress'

with Lab(SITE, app='ahsmc2', page=PROG) as lab:
    check = lab.check
    data = lambda p: lab.local(p, 'ahsmc2:data') or {}
    probs = lambda p: data(p).get('problems', {})
    def go(p, h): p.goto(lab.url + 'index.html' + h); p.wait_for_timeout(400)
    def mark(p, pid, s):
        go(p, '#/p/' + pid); p.click(f'[data-s={s}]'); p.wait_for_timeout(150)
    def back_to_progress(p): go(p, '#/progress')

    # 1. nothing is sent before connecting
    a = lab.computer(); mark(a, '2025-1', 'solved'); a.click('#star'); a.fill('#notes', 'triples'); a.locator('#notes').blur()
    a.mouse.move(5, 5); a.wait_for_timeout(2600); back_to_progress(a)
    check('nothing is sent before connecting', lab.log == [], lab.log)
    t_a = probs(a)['2025-1'].get('time', 0)
    check('practice time counted', t_a >= 2, probs(a))

    # 2. first computer uploads; second gets it and keeps its own
    lab.connect(a); r = lab.remote()['data']
    check('first computer uploads to one secret gist', r['problems']['2025-1']['status'] == 'solved' and len(lab.gists) == 1 and not next(iter(lab.gists.values()))['public'], r)
    check('the token is not in the data', 'tok1' not in json.dumps(lab.gists) + json.dumps(data(a)))
    b = lab.computer(); mark(b, '2019-3', 'partial'); back_to_progress(b); lab.connect(b, 'tok2')
    pb = probs(b)
    check('second computer gets the data and keeps its own', pb.get('2025-1', {}).get('status') == 'solved' and pb.get('2019-3', {}).get('status') == 'partial' and pb['2025-1'].get('notes') == 'triples', pb)
    check('the progress page shows merged data', b.locator('.heat a.s-solved').count() == 1 and b.locator('.heat a.s-partial').count() == 1)

    # 4. after a merge arrives, the next click is saved and doesn't bring back old data
    lab.synced(a); back_to_progress(a); a.reload(); lab.synced(a)
    mark(a, '2024-5', 'unsolved'); lab.synced(a)
    check('a click after a merge keeps the merged data', probs(a).get('2019-3', {}).get('status') == 'partial' and lab.remote()['data']['problems'].get('2019-3', {}).get('status') == 'partial', lab.remote()['data']['problems'])

    # 5. a change made just before closing the tab arrives
    mark(b, '2018-4', 'solved'); lab.hide(b); b.close()
    check('closing the tab still saves', lab.remote()['data']['problems'].get('2018-4', {}).get('status') == 'solved', lab.remote()['data']['problems'])

    # 3. both change things, one offline; time counters add up; mocks merge as a list
    b = lab.tab(b.context, PROG); lab.synced(b); a.reload(); lab.synced(a)
    a.context.set_offline(True)
    mark(a, '2023-2', 'solved'); a.mouse.move(9, 9); a.wait_for_timeout(2200); go(a, '#/mock'); a.select_option('#m-year', '2016'); a.click('#m-go'); a.wait_for_timeout(300)
    a.click('#r-end'); a.wait_for_timeout(300)
    for i in range(5): a.locator('.grade').nth(i).locator('[data-v=partial]').click()
    a.click('#g-save'); a.wait_for_timeout(300)
    go(b, '#/p/2025-1'); b.mouse.move(7, 7); b.wait_for_timeout(2200); go(b, '#/mock'); b.select_option('#m-year', '2017'); b.click('#m-go'); b.wait_for_timeout(300)
    b.click('#r-end'); b.wait_for_timeout(300)
    for i in range(5): b.locator('.grade').nth(i).locator('[data-v=solved]').click()
    b.click('#g-save'); b.wait_for_timeout(300); back_to_progress(b); lab.synced(b)
    tb = probs(b)['2025-1']['time']
    a.context.set_offline(False); a.evaluate("dispatchEvent(new Event('online'))"); back_to_progress(a); lab.synced(a)
    lab.wait(lambda: len(data(a).get('mocks', [])) == 2); lab.synced(a); b.reload(); lab.synced(b); b.wait_for_timeout(400)
    da, db = data(a), data(b)
    check('offline work and the other computer are both kept', da['problems']['2023-2']['status'] == 'solved' and da['problems']['2017-1']['status'] == 'solved' and da['problems']['2016-1']['status'] == 'partial' and len(da['mocks']) == 2, da)
    check('practice time from both computers adds up', da['problems']['2025-1']['time'] >= tb and da['problems']['2025-1']['time'] > t_a + 1, (t_a, tb, da['problems']['2025-1']))
    check('both computers end up the same', da == db, (da, db))

    # 6. clearing a mark or a star reaches the other computer and doesn't come back
    mark(a, '2025-1', 'solved'); a.click('#star'); a.fill('#notes', ''); a.locator('#notes').blur(); back_to_progress(a); lab.synced(a)
    b.reload(); lab.synced(b); b.wait_for_timeout(300); b.reload(); lab.synced(b)
    pb = probs(b).get('2025-1', {})
    check('clearing reaches the other computer', 'status' not in pb and 'star' not in pb and 'notes' not in pb and pb.get('time', 0) > 0, pb)
    a.reload(); lab.synced(a); check("and doesn't come back", 'status' not in probs(a).get('2025-1', {}), probs(a).get('2025-1'))

    # 7. two tabs on one computer: the older tab must not undo the newer one
    lab.hide(a); t = lab.tab(a.context, PROG); lab.synced(t); mark(t, '2022-1', 'solved'); mark(t, '2023-2', 'solved'); back_to_progress(t)  # 2023-2 was solved, so this click clears it; lab.synced(t)
    lab.hide(t); a.wait_for_timeout(21000); lab.show(a); a.wait_for_timeout(17000); lab.synced(a)
    rp = lab.remote()['data']['problems']
    check('an older tab takes over the newer data', rp.get('2022-1', {}).get('status') == 'solved' and 'status' not in rp.get('2023-2', {}) and probs(a).get('2022-1', {}).get('status') == 'solved', rp)
    t.close()

    # a visitor starts empty and sends nothing
    v = lab.computer(); lab.log.clear(); mark(v, '2026-1', 'solved'); v.wait_for_timeout(500)
    check('a visitor starts empty and sends nothing', list(probs(v)) == ['2026-1'] and lab.log == [])

    # erase
    before = lab.remote()['data']; back_to_progress(b); b.click('button[data-gs=erase]'); b.wait_for_selector('form[data-gs=token]')
    check('erase clears only this computer', probs(b) == {} and lab.local(b, 'gist-sync:github') is None and lab.remote()['data'] == before)
