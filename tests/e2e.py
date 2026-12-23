import re, sys, json, random, string
from playwright.sync_api import sync_playwright
BASE='http://localhost:8899'; W='/home/claude/work/r3/w/'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1000,'height':900}); pg=ctx.new_page()
    pg.on('console',lambda m: errs.append(('console.'+m.type,m.text)) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append(('pageerror',str(e))))
    pg.goto(BASE+'/'); pg.wait_for_selector('#count')
    print('count:',pg.inner_text('#count'))
    pg.fill('#q','পাঁচুপুর'); pg.wait_for_selector('#res a')
    print('results:',pg.inner_text('#res').replace('\n',' | '))
    # dropdown path too
    pg.select_option('#sd','নওগাঁ'); pg.select_option('#su','আত্রাই'); print('unions:',[o.inner_text() for o in pg.query_selector_all('#sn option')][:12])
    pg.screenshot(path=W+'e_index.png')
    pg.click('#res a'); pg.wait_for_selector('#partybars svg'); pg.wait_for_selector('#pay:not([hidden])')
    print('title:',pg.inner_text('#title'),'| price:',pg.inner_text('#price'),'| methods:',pg.inner_text('#methods').replace('\n',' '))
    pg.screenshot(path=W+'e_union.png',full_page=True)
    # invalid then valid order
    pg.fill('[name=phone]','০১৭১২৩৪৫৬৭৮'); pg.select_option('#msel','nagad'); pg.fill('[name=trx]','x'); pg.click('#go'); pg.wait_for_selector('#fmsg .msg.err'); print('err msg:',pg.inner_text('#fmsg'))
    TRX=''.join(random.choices(string.ascii_uppercase+string.digits,k=10)); pg.fill('[name=trx]',TRX); pg.click('#go'); pg.wait_for_selector('#fmsg .msg.ok')
    link=pg.inner_text('#fmsg code'); print('link:',link[:60]+'…')
    pg.goto(link); pg.wait_for_selector('#status .msg'); print('status:',pg.inner_text('#status')[:60])
    assert pg.is_hidden('#rep')
    # admin
    ad=ctx.new_page(); ad.on('pageerror',lambda e: errs.append(('admin pageerror',str(e))))
    ad.on('console',lambda m: errs.append(('admin console.'+m.type,m.text)) if m.type in('error','warning') else None)
    ad.goto(BASE+'/admin.html'); ad.fill('#key','wrong'); ad.click('#enter'); ad.wait_for_selector('#lmsg .msg.err'); print('admin wrong:',ad.inner_text('#lmsg'))
    ad.fill('#key','testkey12345'); ad.click('#enter'); ad.wait_for_selector('#pend tr:nth-child(2)')
    print('pending row:',ad.inner_text('#pend tr:nth-child(2)').replace('\t',' | '))
    ad.screenshot(path=W+'e_admin.png')
    ad.click('#pend tr:nth-child(2) .btn.good'); ad.wait_for_selector('#done tr:nth-child(2)')
    print('done row:',ad.inner_text('#done tr:nth-child(2)').replace('\t',' | '))
    # buyer sees report
    pg.reload(); pg.wait_for_selector('#rep:not([hidden])'); pg.wait_for_selector('#tbl tbody tr')
    print('report title:',pg.inner_text('#title'),'| rows:',len(pg.query_selector_all('#tbl tbody tr')),'| wm:',pg.query_selector('.wm') is not None,'| buyer:',pg.inner_text('#buyer'))
    pg.screenshot(path=W+'e_report.png',full_page=True)
    # mobile views
    m=b.new_context(viewport={'width':400,'height':800},is_mobile=True,device_scale_factor=2).new_page()
    m.on('pageerror',lambda e: errs.append(('m pageerror',str(e))))
    m.goto(link); m.wait_for_selector('#rep:not([hidden])'); m.screenshot(path=W+'e_report_m.png',full_page=True)
    sw=m.evaluate('document.documentElement.scrollWidth'); print('mobile scrollWidth',sw)
    m.goto(pg.url.replace('report.html','u.html') if False else BASE+'/u.html?id='+re.search(r'id=([0-9a-f]{8})',json.dumps(pg.evaluate('location.href')) ).group(1) if False else BASE+'/sample.html'); m.wait_for_selector('#tbl tbody tr'); m.screenshot(path=W+'e_sample_m.png')
    b.close()
print('ERRORS:',errs)
