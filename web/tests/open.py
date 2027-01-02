"""فتح فوري: مستخدم داخل بحسابه، والخادم لا يجيب. يحتاج tests/serve.sh"""
from playwright.sync_api import sync_playwright as P
U='http://127.0.0.1:4180/'
with P() as p:
    b=p.chromium.launch(channel='chrome'); c=b.new_context(viewport={'width':390,'height':844},locale='ar'); c.add_init_script("localStorage.mh_morn='9999'"); g=c.new_page(); g.goto(U); g.fill('[name=m]','open@t.io'); g.click('[type=submit]'); g.fill('[name=c]','123456'); g.click('[type=submit]'); g.wait_for_selector('.sh h2'); g.fill('#wa0','25'); g.click('[data-a=who]'); g.click('[data-a=next]'); g.click('[data-a=done]'); g.wait_for_timeout(3000)
    c.route('**/rest/v1/**',lambda r:None); c.route('**/auth/v1/**',lambda r:None); g.goto(U,wait_until='commit'); g.wait_for_selector('#nav',timeout=5000); t=g.evaluate('performance.now()|0'); print('PASS' if t<1500 else 'FAIL','يفتح والخادم صامت',t,'ms')
    c.unroute('**/rest/v1/**'); c.unroute('**/auth/v1/**'); c.route('**/auth/v1/**',lambda r:r.abort()); c.route('**/rest/v1/**',lambda r:r.abort())
    g.evaluate("(()=>{const a=JSON.parse(localStorage.mh_auth);a.expires_at=1;localStorage.mh_auth=JSON.stringify(a)})()"); g.goto(U,wait_until='commit'); g.wait_for_timeout(4000); print('PASS' if g.locator('#nav').count() and not g.locator('.au').count() else 'FAIL','جلسة منتهية بلا شبكة لا تُخرج صاحبها')
    c.unroute('**/auth/v1/**'); c.unroute('**/rest/v1/**'); c.set_offline(True); g.goto(U,wait_until='commit'); g.wait_for_selector('#nav',timeout=5000); print('PASS بلا إنترنت يفتح')
