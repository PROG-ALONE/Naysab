"""صور شرح التطبيق في README من التطبيق نفسه: python tools/readme.py (يحتاج vite dev على 4300). الناتج ../docs/naysab/*.webp"""
from playwright.sync_api import sync_playwright as P
import os,subprocess,base64
O='../docs/naysab'; os.makedirs(O,exist_ok=True); T='/tmp/rd'; os.makedirs(T,exist_ok=True)
with P() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--hide-scrollbars'])
    def page(scene=False,at='2026-12-26T15:45:00+03:00'):
        g=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='ar',service_workers='block',timezone_id='Asia/Baghdad').new_page(); g.on('pageerror',lambda e:print('ERR',e)); g.clock.set_fixed_time(at); g.goto('http://127.0.0.1:4300/'+('' if scene else '?noscene')); g.wait_for_timeout(1500); g.click('[data-a=demo]'); g.wait_for_timeout(9000 if scene else 1500); g.add_style_tag(content='.dm-b{display:none!important}'); return g
    def s(g,n): g.wait_for_timeout(500); g.screenshot(path=f'{T}/{n}.png')
    def tab(g,t): g.click(f'#nav [data-v={t}]'); g.wait_for_timeout(900)
    def esc(g):
        while g.locator('.sh').count(): g.keyboard.press('Escape'); g.wait_for_timeout(450)
    g=page(True); s(g,'road'); g=page(True,'2026-12-26T18:50:00+03:00'); s(g,'night')
    g=page(); tab(g,'tasks'); s(g,'tasks'); g.click('#fab',button='right'); g.click('#hold [data-a=h-text][data-v=task]'); g.wait_for_timeout(500); g.fill('#ci2','اتصل بالطبيب باجر خمسة ونص العصر عاجل'); s(g,'compose'); esc(g); g.click('#fab',button='right'); s(g,'hold'); g.keyboard.press('Escape')
    tab(g,'habits'); s(g,'habits'); tab(g,'vision'); s(g,'vision'); g.evaluate("document.querySelector('.gm1').scrollIntoView({block:'start'});scrollBy(0,-84)"); s(g,'month')
    tab(g,'board'); s(g,'board'); g.click('[data-a=bt][data-v=fam]'); s(g,'family'); g.click('[data-a=bt][data-v=board]'); g.wait_for_timeout(300); g.evaluate("document.querySelector('[data-a=bd-p]').click()"); g.wait_for_timeout(900); s(g,'profile'); esc(g)
    g.click('#fab'); g.wait_for_timeout(500)
    for q in ('هل خلصت اجتماع الفريق؟','ملخص هذا الشهر'): g.fill('#ci',q); g.keyboard.press('Enter'); g.wait_for_timeout(500)
    g.evaluate("(()=>{const l=document.querySelector('.chat-l'),m=l.lastElementChild;l.scrollTop=m.offsetTop-l.offsetTop-130})()"); s(g,'rafiq'); esc(g)
    g.evaluate("import('/src/lab.ts').then(m=>m.lab())"); g.wait_for_timeout(2500); s(g,'lab')
    for i,k in enumerate(('cover','days','habits','pray')): open(f'{T}/c-{k}.png','wb').write(base64.b64decode(g.evaluate(f"document.querySelector('[data-card={k}]').toDataURL('image/png')").split(',')[1]))
    esc(g); g.evaluate("import('/src/lab.ts').then(m=>m.lab(undefined,'cmp'))"); g.wait_for_timeout(900); s(g,'cmp'); g.evaluate("document.querySelector('.frc').scrollIntoView({block:'center'})"); s(g,'fore'); esc(g); tab(g,'board'); g.click('[data-a=bt][data-v=chal]'); g.wait_for_timeout(300); g.click('[data-a=ch-pick]'); g.wait_for_timeout(400); g.click('.chp [data-v=raw]'); g.wait_for_timeout(4200); s(g,'stage'); g.click('[data-a=settings]'); g.wait_for_timeout(500); g.click('.sh [data-a=sec][data-v=look]'); s(g,'styles'); esc(g); g.evaluate("import('/src/who.ts').then(m=>m.whoSheet(()=>{}))"); g.wait_for_timeout(5000); s(g,'who')
    img=lambda n:'data:image/png;base64,'+base64.b64encode(open(f'{T}/{n}.png','rb').read()).decode()
    font=open([os.path.join(r,f) for r,_,fs in os.walk('node_modules/@fontsource-variable/readex-pro') for f in fs if 'arabic-wght' in f and f.endswith('woff2')][0],'rb').read()
    def card(n,title,text,shots,W=1600,H=1000,bg='#0f5f6c,#06212b'):
        c=b.new_page(viewport={'width':W,'height':H}); phones=''.join(f'<div class="p" style="--i:{i}"><img src="{img(x)}"></div>' for i,x in enumerate(shots)); logo=open('public/icon.svg').read()
        c.set_content(f'''<style>@font-face{{font-family:R;src:url(data:font/woff2;base64,{base64.b64encode(font).decode()}) format("woff2");font-weight:160 700}}*{{box-sizing:border-box}}body{{margin:0;font-family:R,sans-serif;direction:rtl}}main{{width:{W}px;height:{H}px;background:radial-gradient(1100px 800px at 85% 0,rgba(240,169,43,.22),transparent 60%),linear-gradient(200deg,{bg});color:#fff;display:flex;align-items:center;gap:60px;padding:0 90px;overflow:hidden;border-radius:44px}}.t{{flex:1;min-width:0}}.t svg{{width:84px;height:84px;border-radius:22px}}h1{{font-size:74px;margin:26px 0 18px;line-height:1.25}}p{{font-size:31px;line-height:1.85;margin:0;color:rgba(255,255,255,.86)}}.s{{display:flex;align-items:flex-start;gap:30px;align-self:flex-start;padding-top:84px}}.p{{width:{370 if len(shots)>1 else 420}px;border-radius:52px;border:10px solid #04131a;overflow:hidden;box-shadow:0 50px 90px -30px rgba(0,0,0,.65);margin-top:calc(var(--i)*70px)}}.p img{{width:100%;display:block}}</style><main><div class="t">{logo}<h1>{title}</h1><p>{text}</p></div><div class="s">{phones}</div></main>'''); c.wait_for_timeout(500); c.screenshot(path=f'{T}/_{n}.png',omit_background=True); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{T}/_{n}.png','-q:v','84',f'{O}/{n}.webp'],check=True); c.close()
    card('01-road','يومك طريق','من الفجر إلى النوم، كل صلاة ومهمة وعادة محطة في وقتها. السماء تتبع ساعتك ومدينتك، والشخصية تمشي معك.',['road','night'])
    card('02-tasks','اكتبها كما تقولها','«اتصل بالطبيب باجر خمسة ونص العصر عاجل»: يفهم اليوم والساعة والأولوية بلهجتك، ويعرضها عليك قبل الحفظ.',['tasks','compose'],bg='#134e5e,#0a1f2e')
    card('03-add','تعرف أين يذهب ما تضيفه','ضغطة مطولة على رفيق: مهمة أو عادة أو هدف أو مشتريات أو اشتراك أو يومياتك، بالصوت أو بالكتابة.',['hold','habits'],bg='#5b4312,#1a1408')
    card('04-vision','هدف السنة، يوماً بعد يوم','لكل شهر أقسام تحددها أنت، ولكل يوم مهامه. كل يوم تنجز فيه يضيء باسم ما أنجزت، ثم يصير فيديو.',['vision','month'],bg='#1f3a5f,#0b1526')
    card('05-rafiq','اسأل رفيق','ماذا بقي لي؟ هل أنجزتها؟ ماذا فعلت في شهر 11؟ يجيب من بياناتك على جهازك، ببطاقة تُقرأ بنظرة.',['rafiq','lab'],bg='#134e5e,#0a1f2e')
    card('06-people','معاً','الكل في الصدارة باسم مستعار ونقاطه فقط، ولا يظهر أكثر إلا بإذنك. أعجبك مسار أحد؟ خذه كله أو محطة منه.',['profile','family'],bg='#4a2f55,#1a1022')
    card('07-styles','على ذوقك','ثمانية أنماط هادئة، فاتحة وداكنة، واثنتا عشرة شخصية تمشي طريقك.',['styles','who'],bg='#3c4a3a,#131a13')
    card('09-compare','قارن، واعرف إلى أين تمضي','يوم بيوم وشهر بشهر وسنة بسنة، مع قراءة لما تغيّر وتوقع لأربعة أسابيع من أسابيعك الماضية.',['cmp','fore'],bg='#3a3f8f,#14163a')
    card('10-stages','من الصلوات الخمس إلى يوم كامل','عشر مراحل تبدأ من حيث أنت. والمهام بالسحب، وخطواتها داخل البطاقة.',['stage','tasks'],bg='#134e5e,#0a1f2e')
    subprocess.run(['montage']+[f'{T}/c-{k}.png' for k in('pray','habits','days','cover')]+['-tile','4x1','-geometry','540x675+14+14','-background','none',f'{T}/r.png'],check=True); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{T}/r.png','-q:v','84',f'{O}/08-reports.webp'],check=True)
