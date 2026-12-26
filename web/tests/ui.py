"""فحص الواجهة كاملة: دخول، مهام، عادات، رؤية، تذكير، جهازان، أدمن، إنجليزي. يحتاج DAY=2026-12-25 bash tests/serve.sh"""
import re,json,urllib.request
from datetime import datetime
from playwright.sync_api import sync_playwright as P
U='http://127.0.0.1:4180/'; R=[]
def ok(n,c,x=''): R.append((bool(c),n)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
def ctx(b,W=390,h=844,t='2026-12-25T14:20:00+03:00',loc='ar-IQ'):
    c=b.new_context(viewport={'width':W,'height':h},timezone_id='Asia/Baghdad',locale=loc,has_touch=W<700,service_workers='block'); c.add_init_script("localStorage.mh_morn=window.__m||'9999'"); g=c.new_page(); g.errs=[]
    g.on('pageerror',lambda e:g.errs.append(str(e))); g.clock.install(time=datetime.fromisoformat(t)); return g
def login(g,m):
    g.goto(U+'?noscene'); g.fill('[name=m]',m); g.click('[type=submit]'); g.wait_for_selector('[name=c]'); g.fill('[name=c]','١٢٣٤٥٦' if m.startswith('ar') else '123456'); g.click('[type=submit]')
def go(g,t):
    if t=='remind': g.click('#nav [data-v=tasks]'); g.click('.todo [data-r=buy]')
    else: g.click(f'#nav [data-v={t}]')
    g.clock.run_for(400)
def plus(g): g.click('#fab',button='right'); g.click('#hold [data-a=h-text]')
def tap(g,q,i=0): g.evaluate('([q,i])=>{const e=[...document.querySelectorAll(q)];e.at(i).click()}',[q,i]); g.clock.run_for(100)
def sec(g,k): g.click(f'.sh [data-a=sec][data-v={k}]'); g.clock.run_for(100)
def swipe(g,sel,dx,ms=80,steps=6):
    x=g.locator(sel).first; x.scroll_into_view_if_needed(); b=x.bounding_box(); X=b['x']+b['width']/2; Y=b['y']+b['height']/2; g.mouse.move(X,Y); g.mouse.down()
    for i in range(1,steps+1): g.mouse.move(X+dx*i/steps,Y); g.clock.run_for(ms//steps); 
    g.mouse.up(); g.clock.run_for(500)
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    g=ctx(b); g.goto(U); ok('شاشة الدخول',g.locator('.au h1').inner_text()=='نَيْسَب'); ok('زر التثبيت',g.locator('#inst0').count()==1); g.click('[data-a=how]'); ok('الدليل يفتح بلا دخول',g.locator('#guide video').count()==1); g.click('#guide .sty-x'); g.screenshot(path='/tmp/auth.png')
    g.fill('[name=m]','x@limit.io'); g.click('[type=submit]'); g.wait_for_timeout(1200); ok('حد الإرسال يظهر',"انتظر" in g.locator('.err').inner_text())
    login(g,'ar1@t.io'); g.wait_for_selector('.sh h2'); ok('ترحيب أول مرة','أهلاً' in g.locator('.sh h2').inner_text()); g.clock.run_for(400); g.screenshot(path='/tmp/wel.png')
    ok('معرض الشخصيات',g.locator('.sh [data-a=w-k]').count()==12); g.click('.sh [data-a=w-k] >> nth=1'); g.click('.sh [data-a=who]'); g.clock.run_for(200)
    g.click('[data-a=city]'); g.clock.run_for(400); g.fill('#cq','الرم'); g.click('.sh:last-of-type .opts button'); g.clock.run_for(400); g.click('[data-a=next]'); g.clock.run_for(100); g.screenshot(path='/tmp/wel2.png'); g.click('[data-a=done]'); g.clock.run_for(600)
    ok('التاريخان معاً','25 كانون الأول' in g.inner_text('.dt-t') and '16 رجب 1448' in g.inner_text('.dt-t'),g.inner_text('.dt-t')); ok('البداية بالصلوات وحدها',g.locator('.st.deen').count()==0 and g.locator('.st.pray').count()==5); ok('الشاشة خفيفة',g.locator('.hero button').count()<=5,g.locator('.hero button').count()); ok('المسار ظاهر',g.locator('#road li').count()==10,g.locator('#road li').count())
    ok('ساعة المشهد والمدينة',re.search(r'\d:\d\d',g.inner_text('.ck0')) and 'الرمادي' in g.inner_text('.ck0'),g.inner_text('.ck0'))
    # صلاة
    ok('كل العادات على المسار بوقت',g.locator('.st.habit').count()==3 and all(re.search(r'\d:\d\d',x) for x in g.locator('.st.habit small').all_inner_texts()),g.locator('.st.habit small').all_inner_texts())
    tap(g,'.st.pray .dot',0); g.clock.run_for(300); ok('تسجيل صلاة بركعاتها',g.locator('.st.pray.done').count()==1 and 'ركعتان' in g.locator('.st.pray .lb').first.inner_text(),g.locator('.st.pray .lb').first.inner_text())
    g.click('#toast button'); g.clock.run_for(300); ok('تراجع',g.locator('.st.pray.done').count()==0)
    # الدرجات: يبدأ بالصلوات، ومن يواظب على غيرها يضيفها بنفسه
    tap(g,'.st.pray .dot',0); g.clock.run_for(300); g.click('[data-a=worship]'); g.clock.run_for(500); ok('سبع درجات والأولى جارية',g.locator('.ldr li').count()==7 and g.locator('.ldr .now').count()==1 and 'الصلوات الخمس' in g.inner_text('.ldr .now'))
    for k in ('raw','dhk','witr','qiyam'): g.click(f'.ldr [data-a=up][data-v={k}]'); g.clock.run_for(100)
    ok('ما يواظب عليه يُحسب',g.locator('.ldr .on').count()==4,g.locator('.ldr .on').count()); g.keyboard.press('Escape'); g.clock.run_for(600); ok('الأذكار والليل على المسار',g.locator('.st.deen').count()==3,g.locator('.st.deen').count())
    tap(g,'.st.pray .dot',1); g.clock.run_for(1200); ok('بعد الفرض تظهر السنن','4 ركعات' in g.inner_text('.frd') and g.locator('.sn').count()==2 and 'صحيح البخاري 1182' in g.inner_text('.slh')); g.click('.slh [data-k=r2][data-v="4"]'); g.click('.slh [data-k=r3][data-v="2"]'); g.clock.run_for(200); ok('الرواتب تُجمع','6 من 12' in g.inner_text('.tot'),g.inner_text('.tot')); g.click('.slh [data-a=qs]'); g.clock.run_for(100); ok('القصر في السفر ركعتان','ركعتان' in g.inner_text('.frd')); g.click('.slh [data-a=qs]'); g.click('.slh [data-a=ok]'); g.clock.run_for(500); ok('السنة تظهر في المحطة','4 فرض و6 سنة' in g.locator('.st.pray .lb').nth(1).inner_text(),g.locator('.st.pray .lb').nth(1).inner_text())
    # نقاط وأذكار وقيام
    P0=lambda: int(g.inner_text('.pl0[data-a=pts] b').replace(',','')); n0=P0(); q0=g.inner_text('.sts .ring b'); tap(g,'.st.deen .dot',0); g.clock.run_for(1500); ok('الأذكار نقاط ونسبة',P0()==n0+5 and g.locator('.st.deen.done').count()==1 and g.inner_text('.sts .ring b')!=q0,(n0,P0(),q0,g.inner_text('.sts')))
    tap(g,'.st.deen .lb',-1); g.clock.run_for(1500); g.click('.sh [data-v=shaf]'); g.clock.run_for(100); ok('الشفع والوتر والقيام',g.locator('.sh .pl li').count()==3 and g.locator('.sh .pl .on').count()==1); g.click('.sh [data-v=witr]'); g.clock.run_for(100); g.click('.sh .pl [data-v=qiyam]'); g.clock.run_for(100); g.click('.sh .rks [data-v="8"]'); g.clock.run_for(100); g.keyboard.press('Escape'); g.clock.run_for(400); ok('الليل يضيء المحطة',g.locator('.st.deen.done').count()==2)
    tap(g,'.st.deen .lb',1); g.clock.run_for(4000); g.wait_for_selector('.dk'); ok('الأذكار بمصادرها',g.locator('.dk').count()==9 and g.locator('.dk .src').count()==9 and 'صحيح مسلم 2723' in g.inner_text('.sh'),g.locator('.dk').count()); g.click('.dk >> nth=5'); ok('عدّاد الذكر',g.locator('.dk em').nth(5).inner_text()=='2'); g.click('.dk-f .btn'); g.clock.run_for(400); ok('أذكار المساء سُجلت',g.locator('.st.deen.done').count()==3)
    g.click('[data-a=worship]'); g.clock.run_for(1500); x=g.inner_text('.wsp'); ok('إحصاء الركعات','6' in x and '17' in x,x); g.keyboard.press('Escape'); g.clock.run_for(400)
    # النوم من محطة الاستيقاظ
    tap(g,'.st.wake .lb'); g.clock.run_for(1500); g.fill('#sc-b','08:00'); g.fill('#sc-w','06:45'); g.click('.sh [data-a=sc-ok]'); g.clock.run_for(200); ok('وقت مقلوب لا يُقبل',g.locator('#sc-b').count()==1); g.fill('#sc-b','23:15'); g.click('[data-a=sc-n][data-v="20"]'); g.click('.sh [data-a=sc-ok]'); g.clock.run_for(600); ok('النوم على الطريق',g.locator('.st.wake.done').count()==1)
    # مهام: ورقة الإضافة الذكية، والأبواب الأربعة
    def add(txt,x=None):
        x=x or g; x.click('[data-a=t-new] >> nth=0'); x.clock.run_for(400); x.fill('#ci2',txt); x.clock.run_for(150); r=x.inner_text('.cmp0'); x.click('.cmp0 [data-a=ok], .sh [data-a=ok]'); x.clock.run_for(500); x.keyboard.press('Escape') if x.locator('.sh').count() else 0; x.clock.run_for(400); return r
    go(g,'tasks'); r=add('راجع الطبيب غداً 5 م'); ok('الإضافة تفهم اليوم والوقت','غداً' in r and '5:00' in r,r); r=add('تسليم التقرير الساعة 4 العصر عاجل'); ok('والأولوية','4:00' in r,r); ok('مهمة اليوم',g.locator('#v .bar:has-text("تسليم التقرير"), .tnx:has-text("تسليم التقرير")').count()>=1)
    r=add('دراسة من 8 إلى 10 المساء'); ok('المدة من وإلى','10:00' in r,r)
    g.click('[data-a=tv][data-v=soon]'); g.clock.run_for(200); ok('القادم في بابه',g.locator('.bar:has-text("راجع الطبيب")').count()==1); g.click('[data-a=tv][data-v=day]'); g.clock.run_for(200)
    swipe(g,'.bar[data-id]:has-text("تسليم التقرير")',-180) if g.locator('.bar:has-text("تسليم التقرير")').count() else g.click('.tnx [data-a=t-done]'); g.clock.run_for(400); go(g,'path'); ok('المهمة على المسار منجزة',g.locator('.st.task.done').count()==1); ok('المدة على المسار','10:00' in g.inner_text('.st.task:has-text("دراسة")')); go(g,'tasks')
    g.click('[data-a=t-open], .bar.tk .bar-t >> nth=0'); g.clock.run_for(400); g.fill('#tn','<b>كتاب</b>') if g.locator('#tn').is_visible() else 0
    for x in ('الفصل الأول','الفصل الثاني'): g.fill('#ns',x) ; g.press('#ns','Enter'); g.clock.run_for(60)
    g.click('.sh [data-a=ok]'); g.clock.run_for(500); ok('الخطوات بلا حقن',g.locator('[data-a=t-sub]').count()==2 and g.locator('#v b:text-is("كتاب")').count()==0,g.locator('[data-a=t-sub]').count())

    # عادات
    go(g,'habits'); n=g.locator('.bar.h').count(); ok('عادات البداية',n==3,n)
    w='.bar.h:has-text("شرب الماء")'; swipe(g,w,-150); ok('سحب يضيف كوباً','1/8' in g.locator(w).inner_text(),g.locator(w).inner_text())
    swipe(g,w,-180,1200,12); t=g.locator(w).inner_text(); m=int(re.search(r'(\d+)/8',t)[1]); ok('سحب بطيء يحدد الكمية',m in(4,5,6),t)
    g.click(w+' .bar-t'); g.clock.run_for(400); g.click('.sh [data-a=full]'); g.clock.run_for(600); ok('حلقة 8/8',g.locator('.hv').inner_text()=='8'); g.click('.sh [data-a=memo]'); g.clock.run_for(400); g.fill('#memo','بعد الرياضة <b>'); g.click('.moods button >> nth=3'); g.click('.sh:last-of-type [data-a=ok]'); g.clock.run_for(400); ok('الملاحظة محفوظة ومؤمّنة','بعد الرياضة <b>' in g.locator('.mm').inner_text()); g.screenshot(path='/tmp/hab2.png')
    g.click('.sh [data-a=stat]'); g.clock.run_for(400); g.screenshot(path='/tmp/stat2.png'); g.keyboard.press('Escape'); g.clock.run_for(400); g.keyboard.press('Escape'); g.clock.run_for(400); ok('Escape يغلق',g.locator('.sh').count()==0)
    # عادة خاصة
    plus(g); g.clock.run_for(400); g.click('[data-a=own]'); g.clock.run_for(400); g.fill('#hn','حفظ قصيدة'); g.click('[data-a=goal]'); g.clock.run_for(400); g.click('.sh:last-of-type [data-a=n]'); g.clock.run_for(400)
    for k in '15': g.click(f'.keys [data-v="{k}"]')
    g.click('.keys .ok'); g.clock.run_for(400); g.click('.sh:last-of-type .chips [data-v="صفحة"]'); g.click('.sh:last-of-type [data-a=ok]'); g.clock.run_for(400); g.click('[data-a=days]'); g.clock.run_for(400); g.click('.sh:last-of-type [data-v=nw]'); g.clock.run_for(50); g.click('.sh:last-of-type [data-a=ok]'); g.clock.run_for(400); g.click('[data-a=rem]'); g.clock.run_for(100); g.screenshot(path='/tmp/form2.png'); g.click('.sh.form > section [data-a=ok]'); g.clock.run_for(500); ok('عادة خاصة',g.locator('.bar.h:has-text("حفظ قصيدة")').count()==1 and '/15 صفحة' in g.locator('.bar.h:has-text("حفظ قصيدة")').inner_text())
    # رؤية: هدف، أقسام الأشهر، يوم يضيء
    go(g,'vision'); g.click('[data-a=v-new] >> nth=0'); g.clock.run_for(400); g.click('.sh [data-a=own]'); g.clock.run_for(500); g.fill('#gn','أتعلم الإنجليزية'); g.click('.mg [data-v="0"]'); g.click('.mg [data-v="11"]'); g.fill('#gs','الأصوات\nألف كلمة\nمحادثة\nاختبار'); g.click('[data-a=spread]'); g.clock.run_for(100); ok('التوزيع على الأشهر',g.eval_on_selector_all('select[data-m]','e=>e.map(x=>x.value)')==['0','3','6','9']); g.click('.sh [data-a=ok]'); g.clock.run_for(500); ok('الهدف في الرؤية','أتعلم الإنجليزية' in g.inner_text('#v') and g.locator('[data-a=v-day]').count()==31,g.locator('[data-a=v-day]').count())
    g.click('[data-a=v-add] >> nth=0'); g.clock.run_for(400); g.fill('#sn','القواعد'); g.click('.sh [data-a=ok]'); g.clock.run_for(500); ok('قسم جديد لهذا الشهر','القواعد' in g.inner_text('#v'))
    g.click('[data-a=v-start] >> nth=0'); g.clock.run_for(400); g.fill('#tl','الماضي\nالحاضر'); g.click('.sh [data-a=go], .sh [data-a=ok]') if g.locator('.sh').count() else 0; g.clock.run_for(600); go(g,'tasks'); L0=g.locator('#v').inner_text(); ok('ابدأ يصنع مهاماً مرتبطة',any(k in L0 for k in ('الماضي','الحاضر','القواعد')),L0[:200])
    b0=g.locator('.bar:has-text("الماضي") .bar-c, .tnx:has-text("الماضي") [data-a=t-done], .bar:has-text("القواعد") .bar-c').first; b0.click(); g.clock.run_for(500); go(g,'vision'); ok('اليوم يضيء',g.locator('[data-a=v-day].on, [data-a=v-day].lit').count()>=1,g.locator('[data-a=v-day] >> nth=24').get_attribute('class'))
    # مزاج وتقرير ومختبر
    go(g,'habits'); g.click('.top [data-a=mood]'); g.clock.run_for(400); g.click('.moods button >> nth=1'); g.click('.sh [data-a=ok]'); g.clock.run_for(400); g.click('[data-a=htab][data-v=grid]'); g.clock.run_for(100); g.click('[data-a=rep][data-v=m]'); ok('تقرير الشهر',g.locator('.mrow').count()>=3)
    tap(g,'[data-a=rshare]'); g.clock.run_for(500); g.wait_for_timeout(400); g.clock.run_for(1500); n=g.locator('[data-card]').count(); ok('المختبر بطاقات',n>=5 and g.locator('canvas.ok').count()==n and g.locator('.labs table').count()==0,(n,g.locator('canvas.ok').count()))
    with g.expect_download() as dl: g.click('.labs [data-a=pdf]')
    d=open(dl.value.path(),'rb').read(); open('/tmp/ui.pdf','wb').write(d); ok('ملف PDF بعدد البطاقات',d[:5]==b'%PDF-' and d.count(b'/Type/Page/')==n,(len(d),d.count(b'/Type/Page/')))
    with g.expect_download() as dl: g.click('.labs [data-a=one] >> nth=0')
    ok('بطاقة صورة',open(dl.value.path(),'rb').read(4)==b'\x89PNG'); g.click('.labs [data-a=ls] >> nth=1'); g.clock.run_for(400); ok('إخفاء قسم',g.locator('[data-card]').count()==n-1); g.click('.labs [data-a=ls] >> nth=1'); g.click('.labs [data-a=lt][data-v=raw]'); g.clock.run_for(100)
    with g.expect_download() as dl: g.click('.labs [data-a=x-csv]')
    ok('تصدير Excel',open(dl.value.path(),encoding='utf-8').read().startswith('\ufeffالتاريخ,النسبة')); g.keyboard.press('Escape'); g.clock.run_for(500)

    # تذكير
    go(g,'remind'); g.fill('.quick input','حليب 2، خبز، طماطم 1 كغم'); g.press('.quick input','Enter'); g.clock.run_for(300); ok('ثلاثة أغراض في أقسامها',g.locator('.by').count()==3 and g.locator('.shop .card').count()==2); ok('بلا مبالغ',not re.search('سعر|د\\.ع|مبلغ',g.locator('#v').inner_text()))
    g.click('[data-a=b-when]'); g.clock.run_for(400); g.click('.sh .opts button >> nth=0'); g.clock.run_for(500); ok('تذكير القائمة','سأذكّرك اليوم 5:00 م' in g.locator('.note').inner_text(),g.locator('.note').inner_text())
    g.click('.ck >> nth=0'); g.clock.run_for(500); ok('اشتريته',g.locator('.by').count()==2 and g.locator('.again button').count()==1); g.click('.again button'); g.clock.run_for(300); ok('إعادته للقائمة',g.locator('.by').count()==3)
    g.click('[data-r=sub]'); g.clock.run_for(100); g.click('[data-a=s-new]'); g.clock.run_for(400); g.click('.sh [data-a=pre] >> nth=0'); g.fill('#ud','2026-12-27'); g.click('.sh [data-a=ok]'); g.clock.run_for(500); ok('اشتراك قريب',g.locator('.sub.hot').count()==1 and 'يومان' in g.locator('.sub').inner_text()); g.click('[data-a=s-ok]'); g.clock.run_for(300); ok('جدّدته ينقل شهراً','27 كانون الثاني' in g.locator('.sub').inner_text(),g.locator('.sub').inner_text())
    # مزامنة وجهاز ثانٍ وانقطاع
    g.clock.run_for(2500); g.wait_for_timeout(500); g.clock.run_for(500); ok('حُفظ في الخادم',g.get_attribute('#sync','data-s')=='ok',g.get_attribute('#sync','data-s'))
    h=ctx(b,1280,900); login(h,'ar1@t.io'); h.wait_for_selector('#nav'); h.clock.run_for(1500); h.wait_for_timeout(400); ok('جهاز ثانٍ بلا ترحيب',h.locator('.sh').count()==0); go(h,'habits'); ok('البيانات على الجهاز الثاني','8/8' in h.locator(w).inner_text()); go(h,'vision'); ok('الأهداف على الجهاز الثاني','أتعلم الإنجليزية' in h.inner_text('#v')); go(h,'tasks')
    g.reload(); g.clock.run_for(1200); g.wait_for_selector('#nav'); g.context.set_offline(True); g.clock.run_for(100); go(g,'tasks'); add('سقي الحديقة'); g.clock.run_for(1500); ok('حالة بلا إنترنت',g.get_attribute('#sync','data-s')=='off'); g.context.set_offline(False); g.evaluate("dispatchEvent(new Event('online'))"); g.wait_for_timeout(500); g.clock.run_for(1500); g.wait_for_timeout(300); ok('رُفعت بعد العودة',g.get_attribute('#sync','data-s')=='ok'); h.evaluate("dispatchEvent(new Event('online'))"); h.wait_for_timeout(500); h.clock.run_for(800); h.clock.run_for(31000); h.wait_for_timeout(700); h.clock.run_for(500); go(h,'path'); go(h,'tasks'); H=''
    for k in ('day','soon','free','done'): h.click(f'[data-a=tv][data-v={k}]'); h.clock.run_for(200); H+=h.inner_text('#v')
    ok('وصلت للجهاز الثاني','سقي الحديقة' in H,H)

    # إعدادات، كود
    g.click('[data-a=settings]'); g.clock.run_for(400); ok('الإعدادات مرتبة',g.locator('.sh [data-a=sec]').count()==5 and g.locator('.sh [data-a=lab]').count()==1); ok('مدة التجربة','تجربة تنتهي بعد' in g.locator('.pill').first.inner_text(),g.locator('.pill').first.inner_text()); sec(g,'look'); g.click('[data-a=theme][data-v=dark]'); g.clock.run_for(200); g.screenshot(path='/tmp/dark.png'); g.keyboard.press('Escape'); g.clock.run_for(400); go(g,'habits'); g.screenshot(path='/tmp/dark2.png')
    # أدمن
    a=ctx(b,1100,900); login(a,'boss@test.io'); a.wait_for_selector('#adm .ag'); ok('الأدمن لوحة فقط',a.locator('#nav').count()==0 and a.locator('.ak b').first.inner_text()=='1',a.locator('.ak b').first.inner_text()); a.screenshot(path='/tmp/adm1.png'); a.click('#at [data-v=acc]'); a.wait_for_selector('.ac'); a.screenshot(path='/tmp/adm2.png'); a.click('#at [data-v=code]'); a.wait_for_selector('[data-a=new]'); a.click('[data-a=new]'); a.clock.run_for(400); a.fill('#kl','تجربة'); a.click('.sh [data-a=ok]'); a.wait_for_selector('.code'); code=a.locator('.code').inner_text(); a.keyboard.press('Escape'); a.clock.run_for(400); a.screenshot(path='/tmp/adm3.png')
    g.click('[data-a=settings]'); g.clock.run_for(400); sec(g,'data'); g.click('text=لدي كود تفعيل'); g.fill('#cd','AAAA-BBBB'); g.click('.sh [data-a=redeem]'); g.wait_for_timeout(300); ok('كود خطأ','غير صحيح' in g.locator('.sh .err').inner_text()); g.fill('#cd',code.lower()); g.click('.sh [data-a=redeem]'); g.wait_for_timeout(600); g.clock.run_for(500); g.click('[data-a=settings]'); g.clock.run_for(400); ok('تفعيل دائم','مفعّل دائماً' in g.locator('.pill').first.inner_text(),g.locator('.pill').first.inner_text())
    g.click('.sh [data-a=fb]'); g.clock.run_for(400); g.fill('#ft','<img src=x onerror=alert(1)> رائع'); g.click('.sh:last-of-type [data-a=ok]'); g.wait_for_timeout(400); a.click('#at [data-v=note]'); a.wait_for_selector('.nt'); ok('الملاحظة تصل بلا حقن',a.locator('.nt img').count()==0 and 'رائع' in a.locator('.nt').inner_text())
    # إيقاف ثم قراءة فقط
    a.click('#at [data-v=acc]'); a.wait_for_selector('.ac'); a.click('.ac'); a.clock.run_for(400); a.click('.sh [data-v=stopped]'); a.clock.run_for(400); a.click('.sh [data-a=yes]'); a.wait_for_timeout(400); g.keyboard.press('Escape'); g.clock.run_for(400); g.evaluate("dispatchEvent(new Event('mh-me'))"); g.wait_for_timeout(400); g.clock.run_for(400); go(g,'tasks'); g.click('[data-a=t-new] >> nth=0'); g.clock.run_for(400); (g.fill('#ci2','ممنوع'),g.click('.sh [data-a=ok]')) if g.locator('#ci2').count() else 0; g.clock.run_for(500); ok('الموقوف يقرأ فقط','موقوف' in g.locator('.sh h2').last.inner_text() and g.locator('.bar >> text=ممنوع').count()==0,g.locator('.sh h2').all_inner_texts())
    # إنجليزي: كل الأبواب والأوراق بلا كلمة عربية
    e=ctx(b,390,844,loc='en-GB'); e.goto(U); e.evaluate("localStorage.mh_lang='en'"); login(e,'en@t.io'); e.wait_for_selector('.sh h2'); e.clock.run_for(400); e.click('[data-a=who]'); e.click('[data-a=next]'); e.click('[data-a=done]'); e.clock.run_for(600); ok('الإنجليزية من اليسار',e.evaluate('document.documentElement.dir')=='ltr'); A=[]
    def ar(n): A.extend((n,x) for x in re.findall('[\u0621-\u064a][\u0621-\u064a ]+',e.locator('body').inner_text()) if x.strip()!='العربية')
    for t in ('path','tasks','habits','vision','board'): go(e,t); ar(t)
    e.click('[data-a=bt][data-v=fam]'); e.clock.run_for(300); ar('fam'); e.click('#fab',button='right'); e.clock.run_for(200); ar('hold'); e.keyboard.press('Escape'); e.click('[data-a=settings]'); e.clock.run_for(400); ar('set'); e.click('.sh [data-a=lab]'); e.clock.run_for(600); ar('lab'); e.keyboard.press('Escape'); e.clock.run_for(400); e.keyboard.press('Escape'); e.clock.run_for(400); e.click('#fab'); e.clock.run_for(500)
    for t in ('how am I doing?','what is left?','show my goals'): e.fill('#ci',t); e.press('#ci','Enter'); e.clock.run_for(200)
    ar('chat'); ok('لا عربي في الإنجليزية',not A,A[:6]); e.keyboard.press('Escape'); e.clock.run_for(400); e.keyboard.press('Escape'); e.clock.run_for(300); go(e,'habits'); swipe(e,'.bar.h',150); ok('السحب معكوس لليسار','1/8' in e.locator('.bar.h').first.inner_text())
    # القصة
    st=ctx(b); st.goto(U+"?noscene#demo"); st.wait_for_selector('#nav'); st.clock.run_for(600); go(st,'vision'); ok('أيام مضيئة في العرض',st.locator('[data-a=v-day]').count()>=28)
    # الصوت بالقسم ثم المحادثة
    q=ctx(b); q.add_init_script("""window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){setTimeout(()=>{const r=[Object.assign([{transcript:window.__say||'أمشي ثمانية آلاف وخمسمية خطوة كل يوم'}],{isFinal:true})];this.onresult&&this.onresult({resultIndex:0,results:r});setTimeout(()=>this.onend&&this.onend(),900)},200)}stop(){this.onend&&this.onend()}abort(){}}"""); login(q,'voice@t.io'); q.wait_for_selector('.sh h2'); q.click('[data-a=who]'); q.click('[data-a=next]'); q.click('[data-a=done]'); q.clock.run_for(600)
    x=q.locator('#fab').bounding_box(); q.mouse.move(x['x']+30,x['y']+30); q.mouse.down(); q.clock.run_for(500); q.mouse.up(); ok('الضغطة تعرض ستة أنواع وأقسامها',q.locator('#hold [data-a=h-voice]').count()==6 and 'في العادات' in q.inner_text('#hold'),q.inner_text('#hold')); q.click('#hold [data-a=h-voice][data-v=habit]'); q.clock.run_for(2500); x=q.inner_text('.sh'); ok('8500 خطوة تصير هدفاً','8,500' in x and 'خطوة' in x,x); q.click('.say [data-a=ok]'); q.clock.run_for(600); q.keyboard.press('Escape'); q.clock.run_for(500); go(q,'habits'); ok('العادة بهدفها','8,500' in q.inner_text('#v') or '8500' in q.inner_text('#v'),q.inner_text('#v')[:300])
    q.click('#fab'); q.clock.run_for(500)
    def say(t): q.fill('#ci',t); q.press('#ci','Enter'); q.clock.run_for(200); return q.locator('.ms1').last.inner_text()
    x=say('اريد اشتري خبز سته العصر'); ok('شراء بوقته','خبز' in x and '6:00 م' in x and 'سته' not in x,x); q.click('.cd2 [data-a=c-ok]'); q.clock.run_for(300)
    x=say('ذكرني أن أشتري الدواء غداً الساعة خمسة ونص العصر'); ok('الغد والنصف','5:30 م' in x and 'غداً' in x,x); q.click('.cd2 [data-a=c-ok] >> nth=-1'); q.clock.run_for(300)
    ok('المساعد يسجل العادة','3/8' in say('شربت ثلاثة أكواب ماء')); ok('هل أنجزته','لم تكتمل' in say('هل شربت الماء اليوم؟') or '3/8' in q.locator('.ms1').last.inner_text(),q.locator('.ms1').last.inner_text()); ok('ملخص الشهر بطاقة',(say('ملخص هذا الشهر') or 1) and q.locator('.qvz').last.locator('.qvr').count()==1); ok('سؤال عن التطبيق','أهلي' in say('شلون ادعو زوجتي؟')); ok('لا حقن في المحادثة',(say('<img src=x onerror=alert(1)>') or 1) and q.locator('.chat-l img').count()==0); ok('خارج نطاقه يعتذر','لا أجيب' in say('منو رئيس العراق؟'),q.locator('.ms1').last.inner_text()); say('كيف تحسب النقاط؟'); q.click('.ms1:last-child [data-a=goto]'); q.clock.run_for(600); ok('زر الجواب يفتح مكانه',q.evaluate("document.body.dataset.tab")=='board')
    # الصدارة وصفحة الشخص، وأهلي
    q.click('.joinb .btn'); q.clock.run_for(400); q.fill('#bn','a@b.co'); q.click('.sh [data-a=ok]'); q.wait_for_timeout(300); ok('لا بريد في الاسم','بلا بريد' in q.inner_text('.sh .err')); q.fill('#bn','صوت الرافدين'); q.click('.sh [data-a=ok]'); q.wait_for_timeout(700); q.clock.run_for(3500); q.wait_for_timeout(500); ok('ظهر في الصدارة','صوت الرافدين' in q.inner_text('.bl')); q.keyboard.press('Escape'); q.clock.run_for(400)
    w2=ctx(b); login(w2,'wife@t.io'); w2.wait_for_selector('.sh h2'); w2.click('[data-a=who]'); w2.click('[data-a=next]'); w2.click('[data-a=done]'); w2.clock.run_for(600); go(w2,'board'); w2.wait_for_timeout(500); w2.clock.run_for(300); w2.click('[data-a=bd-p] >> nth=0'); w2.wait_for_timeout(500); w2.clock.run_for(500); t=w2.inner_text('body'); ok('صفحة الشخص بلا تفاصيل خاصة','صوت الرافدين' in t and 'voice@' not in t and 'الدواء' not in t,t[:300]); w2.keyboard.press('Escape'); w2.clock.run_for(400)
    q.click('[data-a=bt][data-v=fam]'); q.wait_for_timeout(400); q.clock.run_for(300); q.click('[data-a=tg-new] >> nth=0'); q.clock.run_for(400); q.fill('#gk','علي'); q.click('.sh [data-a=ok]'); q.wait_for_selector('.code'); inv=q.locator('.code').inner_text(); q.keyboard.press('Escape'); q.clock.run_for(400)
    w2.goto(U+"?noscene#join="+inv); w2.clock.run_for(1200); w2.wait_for_selector('#gc'); ok('رابط الدعوة يحمل الكود',w2.input_value('#gc')==inv); w2.fill('#gk','<b>زهراء</b>'); w2.click('.sh [data-a=ok]'); w2.wait_for_timeout(600); w2.clock.run_for(600); w2.wait_for_timeout(300); ok('أهلي يفتح بعد الانضمام',w2.locator('.fam').count()+w2.locator('.fg').count()>0,w2.inner_text('#v')[:200])
    q.click('[data-a=fm-k][data-v=tasks]'); q.wait_for_timeout(500); q.clock.run_for(4000); q.wait_for_timeout(700)
    for k in range(3):
        w2.clock.run_for(31000); w2.wait_for_timeout(700); w2.clock.run_for(300)
    w2.evaluate("document.querySelector('.m-wudu [data-a]')?.click()"); w2.clock.run_for(600)
    w2.click('[data-a=fm-m]:has-text("علي")') if w2.locator('[data-a=fm-m]:has-text("علي")').count() else 0; w2.clock.run_for(300); t=w2.inner_text('#v'); ok('يرى القسم الذي فُتح له وحده','مهام' in t,t[:400]); w2.screenshot(path='/tmp/fam2.png')
    q.click('[data-a=fm-send] >> nth=0') if q.locator('[data-a=fm-send]').count() else 0

    # الربط بصَرح: نافذة يفتحها موقع صَرح
    import http.server,threading,base64
    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(s): s.send_response(200); s.send_header('content-type','text/html'); s.end_headers(); s.wfile.write(b'<button onclick="p=window.open(U,\'m\');setInterval(()=>p.postMessage({type:\'sarh:session\',token:T},\'http://127.0.0.1:4180\'),300)">x</button><script>addEventListener("message",e=>{window.R=e.data});</script>')
        def log_message(s,*a): pass
    hs=http.server.ThreadingHTTPServer(('127.0.0.1',4190),H); threading.Thread(target=hs.serve_forever,daemon=True).start(); j=base64.urlsafe_b64encode(json.dumps({'sub':'22222222-0000-0000-0000-000000000009'}).encode()).decode().rstrip('=')
    o=w2.context.new_page(); o.goto('http://127.0.0.1:4190/'); o.evaluate(f"window.U='http://127.0.0.1:4180/sarh-link.html?x';window.T='h.{j}.good'")
    with o.expect_popup() as pp: o.click('button')
    v=pp.value; v.wait_for_selector('.sh h2'); v.wait_for_timeout(700); v.clock.run_for(500); v.click('.sh [data-a=ok]'); v.wait_for_selector('.sh [data-a=end]'); o.wait_for_timeout(200); ok('ترخيص صَرح يفعّل نيسب','مفعّل لك دائماً' in v.locator('.sh').inner_text() and o.evaluate('R.licence')=='lifetime',v.locator('.sh').inner_text())
    # حذف الحساب
    e.click('[data-a=settings]'); e.clock.run_for(400); sec(e,'data'); e.click('.sh [data-a=kill]'); e.clock.run_for(400); e.click('.sh [data-a=yes]'); e.wait_for_selector('.au'); a.click('#at [data-v=num]'); a.click('[data-a=re]'); a.wait_for_timeout(500); ok('حذف الحساب من الخادم',a.locator('.ak b').first.inner_text()=='3',a.locator('.ak b').first.inner_text())
    for n,x in (('ar',g),('ar2',h),('adm',a),('en',e),('قصة',st),('صوت',q),('معاً',w2)): ok('لا أخطاء '+n,not x.errs,x.errs[:3])
    b.close()
f=[n for c,n in R if not c]; print(len(R)-len(f),'/',len(R),f)
