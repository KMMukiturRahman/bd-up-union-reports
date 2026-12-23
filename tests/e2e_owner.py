import re, sys
from playwright.sync_api import sync_playwright
BASE='http://localhost:8899'; W='/home/claude/work/r3/w/'; KEY='testkey12345'
errs=[]
def watch(pg,tag):
    pg.on('console',lambda m: errs.append((tag+' console.'+m.type,m.text)) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append((tag+' pageerror',str(e))))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); watch(pg,'d')
    pg.goto(BASE+'/'); pg.wait_for_selector('.gate', timeout=8000)
    print('gate shown:', pg.query_selector('.gate') is not None)
    pg.screenshot(path=W+'o_gate.png')
    pg.fill('#gk','wrongkey'); pg.click('#gf button'); pg.wait_for_selector('.gate .msg.err'); print('wrong key:',pg.inner_text('.gate .msg.err'))
    pg.fill('#gk',KEY); pg.click('#gf button'); pg.wait_for_selector('#tb tr.lk')
    print('stats:',pg.inner_text('#stats').replace('\n',' '))
    print('wins:',pg.inner_text('#wins').replace('\n',' '))
    print('count:',pg.inner_text('#cnt'))
    pg.screenshot(path=W+'o_home.png',full_page=False)
    pg.fill('#fq','পাঁচুপুর'); print('after search:',pg.inner_text('#cnt'))
    pg.click('#tb tr.lk a'); pg.wait_for_selector('#partybars svg'); pg.wait_for_selector('#detail:not([hidden]) #tbl tbody tr'); pg.wait_for_selector('#mapwrap svg')
    print('union:',pg.inner_text('#title'),'|',pg.inner_text('#sub')); print('rows:',len(pg.query_selector_all('#tbl tbody tr')),'| map svgs:',len(pg.query_selector_all('#mapwrap svg')))
    pg.screenshot(path=W+'o_union.png',full_page=True)
    # sibling link
    print('siblings:',pg.inner_text('#sibs').replace('\n',' ')[:80])
    pg.goto(BASE+'/sample.html'); pg.wait_for_selector('#tbl tbody tr'); pg.screenshot(path=W+'o_sample.png')
    pg.goto(BASE+'/admin.html'); pg.wait_for_selector('#pend'); pg.click('#st'); pg.wait_for_selector('#stmsg .msg'); print('selftest:',pg.inner_text('#stmsg')[:120]); pg.screenshot(path=W+'o_admin.png')
    pg.goto(BASE+'/u.html?id=zzzz'); pg.wait_for_selector('.msg.err'); print('bad id:',pg.inner_text('.msg.err'))
    # mobile
    m=b.new_context(viewport={'width':390,'height':800},is_mobile=True,device_scale_factor=2); mp=m.new_page(); watch(mp,'m')
    mp.goto(BASE+'/'); mp.evaluate(f"localStorage.setItem('ur_key','{KEY}')"); mp.goto(BASE+'/'); mp.wait_for_selector('#tb tr.lk')
    print('home m scrollW:',mp.evaluate('document.documentElement.scrollWidth')); mp.screenshot(path=W+'o_home_m.png')
    href=mp.get_attribute('#tb tr.lk a','href'); mp.goto(BASE+href); mp.wait_for_selector('#detail:not([hidden]) #tbl tbody tr'); mp.wait_for_selector('#mapwrap svg')
    print('union m scrollW:',mp.evaluate('document.documentElement.scrollWidth')); mp.screenshot(path=W+'o_union_m.png',full_page=True)
    mp.click('.menu-btn') if mp.query_selector('.menu-btn') and mp.is_visible('.menu-btn') else None
    b.close()
print('ERRORS:',errs)
