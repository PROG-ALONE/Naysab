"""صور الإشعارات وشارتها: python tools/push_art.py (تحتاج vite على 4300)"""
from playwright.sync_api import sync_playwright as P
import io
from PIL import Image
A={'pray':('#0f5a4d','#0a2a33','mosque'),'task':('#1c5f9c','#0b2440','task'),'habit':('#a5483a','#3a1420','habit'),'day':('#15616c','#0a2f38','road')}
with P() as p:
    b=p.chromium.launch(channel='chrome'); g=b.new_page(viewport={'width':720,'height':360}); g.goto('http://127.0.0.1:4300/?noscene'); g.wait_for_timeout(1200)
    for k,(a,z,i) in A.items():
        g.evaluate("""async([a,z,i])=>{const u=await import('/src/ui.ts'),q=await import('/src/account.ts');document.body.className='';document.body.innerHTML=`<div style="position:fixed;inset:0;background:radial-gradient(90% 130% at 78% 10%,${a},${z});display:flex;align-items:center;justify-content:center;gap:46px;color:#fff"><svg style="position:absolute;inset:0" viewBox="0 0 720 360"><path d="M-20 330C160 250 250 350 400 280S620 170 760 210" fill="none" stroke="#f0a92b" stroke-width="34" opacity=".9" stroke-linecap="round"/><path d="M-20 330C160 250 250 350 400 280S620 170 760 210" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="14 20" opacity=".8"/></svg><span id="i" style="position:relative;width:150px;height:150px;border-radius:50px;background:rgba(255,255,255,.14);display:grid;place-items:center;margin-top:-70px">${u.ic(i)}</span></div>`;document.querySelector('#i svg').style.cssText='width:92px;height:92px;stroke-width:1.5'}""",[a,z,i]); g.wait_for_timeout(300)
        Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(f'public/n-{k}.jpg',quality=82)
    g.set_viewport_size({'width':96,'height':96}); g.evaluate("async()=>{const q=await import('/src/account.ts');document.documentElement.style.background='transparent';document.body.style.background='transparent';document.body.innerHTML=`<div style=\"position:fixed;inset:0;display:grid;place-items:center\">${q.logo(84)}</div>`;document.querySelectorAll('svg *').forEach(e=>{const f=getComputedStyle(e);if(f.fill!=='none')e.style.fill='#fff';if(f.stroke!=='none')e.style.stroke='#fff'})}"); g.wait_for_timeout(300); g.screenshot(path='public/badge.png',omit_background=True)
