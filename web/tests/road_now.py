"""بعد أول دخول يقف الطريق عند الآن: python tests/road_now.py (يحتاج tests/serve.sh)"""
from playwright.sync_api import sync_playwright as P
import sys,time
with P() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_context(viewport={'width':390,'height':844},locale='ar-IQ',timezone_id='Asia/Baghdad',service_workers='block',has_touch=True).new_page(); pass
    g.goto('http://127.0.0.1:4180/'); g.fill('[name=m]',f's{time.time():.0f}@example.com'); g.click('.au form [type=submit]'); g.fill('[name=c]','123456'); g.click('.au form [type=submit]')
    g.wait_for_selector('.sh [data-a=who]'); g.wait_for_timeout(1200)
    g.fill('#wa0','25'); g.click('.sh [data-a=who]'); g.click('.sh [data-a=next]'); g.wait_for_timeout(600); g.click('.sh [data-a=done]'); g.wait_for_timeout(5000); ok=g.evaluate("document.querySelector('#tonow').hidden"); print('PASS' if ok else 'FAIL','الطريق عند الآن بعد إغلاق نافذة البداية'); sys.exit(not ok)
