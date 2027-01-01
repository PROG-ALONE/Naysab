import '@fontsource-variable/readex-pro/wght.css';
import './style.css';
import { hasGoogle, installed, platform, rpc, sb, type Me } from './cloud.ts';
import { canWrite, get, isDemo, onChange, onFull, onLocked, onSync, open, openDemo, pref, reader, setPref, setWrite, state, sync } from './store.ts';
import { $, $$, closeAll, ic, sheet, sheetOpen, swipes, toast } from './ui.ts';
import { add, clamp, getLang, L, setWeekStart, today } from './util.ts';
import { dayEnd } from './night.ts';
import { record, type Into } from './say.ts';
import { askNow, doHash } from './askme.ts';
import { calSheet, cruise, endTour, follow, free, playDay, paintSky, pathDraw, pathHTML, step, tick, toNow, walkTo, type Per } from './path.ts';
import { compose } from './compose.ts';
import { setView, pullLate, moreTap, subDone, taskDel, taskSheet, taskTomorrow, tasksHTML } from './tasks.ts';
import { habitForm, habitFull, habitNew, habitQuick, habitReset, habitSheet, habitsHTML, habitSkip, orderSheet, ready, setMonth, shiftMonth, statSheet, type HTab } from './habits.ts';
import { goalForm, moveLate, stepSheet, tickStep } from './vision.ts';
import { daySheet, pickGoal, setMon, startTopic, topicSheet, visionHTML } from './plan.ts';
import { goalNew, goalPad, goalSlide, goalView } from './goals.ts';
import { chat } from './chat.ts';
import { sarhLink } from './sarh.ts';
import { kitStart } from './kit.ts';
import { addShared, cheer, circleSet, invite, joinSheet, newCircle, onTogether, setNick, takeHabit } from './together.ts';
import { moodSheet, repSpan, repStep, setRep, type Rep } from './report.ts';
import { habitScore, habitsOn } from './day.ts';
import { again, buySheet, buyWhen, got, quickBuy, remindHTML, renewed, sendSchedule, setVapid, subOff, subSheet, type RTab, askPush } from './remind.ts';
import { applyTheme, authHTML, checkCode, citySheet, google, googleBack, logo, paywall, sendCode, settings } from './account.ts';
import { habitAdd, habitPad, habitSet, taskDone } from './act.ts';
import { habits } from './day.ts';
import { digits } from './parse.ts';
import { met } from './habit.ts';
import { snap } from './ui.ts';
import { put } from './store.ts';

import { showScene } from './scene.ts';
import { play } from './sound.ts';
import { forgetCounts, live } from './live.ts';
import { snd } from './ui.ts';
import { deenOpen } from './deen.ts';
import { missSheet } from './miss.ts';
import { riseNews, salah, worship, wuduBar, wuduTap } from './worship.ts';
import { boardHTML, joinBoard, leaveBoard, loadBoard, onBoard, profile, ptsSheet, pushSoon, setSpan, showSheet } from './board.ts';
import { familyHTML, familySoon, famTap, inbox, loadFamily, onFamily } from './family.ts';
import { guide, hasGuide } from './guide.ts';
import { lab } from './lab.ts';
import { bindInstall } from './account.ts';
import { forget, watchStars } from './stars.ts';
import { whoAge, whoHTML, whoLive, whoSave, whoStart, whoTap } from './who.ts';

type Tab = 'path' | 'tasks' | 'habits' | 'vision' | 'board' | 'remind';
snd.play = (s, i) => play(s as 'tap', i);
const TABS: Array<[Tab, string, string]> = [['path', 'road', L('المسار', 'Road')], ['tasks', 'task', L('المهام', 'Tasks')], ['habits', 'habit', L('العادات', 'Habits')], ['vision', 'vision', L('الرؤية', 'Vision')], ['board', 'trophy', L('الصدارة', 'Board')]];
/** التذكير داخل المهام: ثلاثة أبواب لشيء واحد، ما تنوي فعله */
const todo = (): string => `<div class="seg todo" role="group">${([['tasks', '', L('المهام', 'Tasks')], ['remind', 'buy', L('المشتريات', 'Shopping')], ['remind', 'sub', L('الاشتراكات', 'Subscriptions')]] as const).map(([t, r, l]) => `<button type="button" data-a="todo" data-v="${t}" data-r="${r}" aria-pressed="${S.tab === t && (t === 'tasks' || S.rtab === r)}">${l}</button>`).join('')}</div>`;
const S = { tab: 'path' as Tab, day: today(), per: 'day' as Per, htab: 'today' as HTab, range: 'any', year: +today().slice(0, 4), rtab: 'buy' as RTab, bt: 'board' as 'board' | 'fam', live: today() };
let me: Me | null = null, mail = '', booted = false;
document.documentElement.lang = getLang(); document.documentElement.dir = getLang() === 'ar' ? 'rtl' : 'ltr';

const HTML = (): string => (S.tab === 'path' ? pathHTML(S.per, S.day) + (S.per === 'day' && S.day === today() ? wuduBar() : '') : S.tab === 'tasks' ? todo() + tasksHTML(S.day) : S.tab === 'habits' ? habitsHTML(S.day, S.htab, S.range) : S.tab === 'vision' ? visionHTML(S.year) : S.tab === 'board' ? `<div class="seg todo" role="group">${([['board', L('الصدارة', 'Leaderboard')], ['fam', L('أهلي', 'My people')]] as const).map(([k, l]) => `<button type="button" data-a="bt" data-v="${k}" aria-pressed="${S.bt === k}">${l}${k === 'fam' && inbox() ? `<i>${inbox()}</i>` : ''}</button>`).join('')}</div>${S.bt === 'fam' ? familyHTML() : boardHTML()}` : todo() + remindHTML(S.rtab));
const dot = (): void => { const y = $('#sync'); if (!y) return; y.dataset.s = state; y.title = { ok: L('كل شيء محفوظ', 'All saved'), wait: L('جارٍ الحفظ', 'Saving'), off: L('بلا إنترنت، وسيُرفع لاحقاً', 'Offline, will sync later'), err: L('تعذّر الرفع، وسأعيد المحاولة', 'Sync failed, retrying'), demo: L('عرض تجريبي', 'Demo') }[state]; y.setAttribute('aria-label', y.title); };
onSync(dot);
let raf = 0;
function draw(): void {
  if (S.tab !== 'path') { endTour(); showScene(null); }
  const v = $('#v'); if (!v) return; paintSky(); applyTheme(document.body.dataset.ph || 'day'); document.body.dataset.tab = S.tab; document.body.dataset.per = S.per; const cy = $('.ck0 small'); if (cy) cy.textContent = pref().city || L('بغداد', 'Baghdad');
  const q = $<HTMLInputElement>('.quick input', v), keep = q && document.activeElement === q ? q.value : null, ms = $('.gr')?.scrollLeft, gl = $('.gl')?.scrollLeft; v.innerHTML = HTML();
  if (keep !== null) { const n = $<HTMLInputElement>('.quick input', v); if (n) { n.value = keep; n.focus({ preventScroll: true }); } } if (gl) $('.gl')?.scrollTo(gl, 0);
  if (S.tab === 'path') pathDraw(S.per, S.day); if (S.tab === 'vision' && ms) $('.gr')?.scrollTo(ms, 0);
  badge(); $$('#nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === S.tab || (b.dataset.v === 'tasks' && S.tab === 'remind') ? 'page' : 'false')); dot();
}
/** عدد العادات الباقية على أيقونة التطبيق المثبّت */
function badge(): void { const n = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> }; if (!n.setAppBadge) return; const t = today(), k = pref().badge && (habitScore(t) ?? 1) < 1 ? habitsOn(t).filter(h => !met(h.d, reader(h.id), t) && !reader(h.id)(t)?.skip).length : 0; void (k ? n.setAppBadge(k) : n.clearAppBadge?.())?.catch(() => {}); }
/** لا نعيد الرسم والمستخدم يسحب شريطاً أو فتح أزراره */
let hold = 0;
const redraw = (): void => { clearTimeout(hold); if ($('.bar.drag,.bar.open')) { hold = window.setTimeout(redraw, 400); return; } cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
function go(t: Tab, top = true): void { closeHold(); if (S.tab !== t) { forgetCounts(); play('nav', TABS.findIndex(x => x[0] === t)); if (t === 'board') { void loadBoard(); void loadFamily(); } if (t === 'vision') { S.year = +today().slice(0, 4); setMon(+today().slice(5, 7) - 1); } setMonth(S.day); S.tab = t; history.replaceState(null, '', t === 'path' ? '/' : '/#' + t); } draw(); if (top && t !== 'path') scrollTo(0, 0); $('#v')!.classList.remove('in'); void $('#v')!.offsetWidth; $('#v')!.classList.add('in'); }

function shell(): void {
  document.body.className = ''; document.body.innerHTML = `<a class="skip-l" href="#v">${L('إلى المحتوى', 'Skip to content')}</a><header id="hdr"><span class="lg0">${logo(30)}<b>${L('نَيْسَب', 'Naysab')}</b></span><button type="button" class="ck0" data-a="place" aria-label="${L('الموقع والوقت', 'Place and time')}"><b id="jt"></b><small></small></button><i id="sync" role="img"></i>${hasGuide ? `<button type="button" class="rb" data-a="guide" aria-label="${L('دليل نَيْسَب', 'Guide')}">${ic('help')}</button>` : ''}<button type="button" class="rb" data-a="settings" aria-label="${L('الإعدادات', 'Settings')}">${ic('gear')}</button></header>${isDemo() ? `<div class="dm-b">${L('عرض ببيانات تجريبية، لا يُحفظ شيء', 'Sample data, nothing is saved')}<button type="button" class="link" data-a="leave">${L('ادخل بحسابك', 'Sign in')}</button></div>` : ''}<main id="v" tabindex="-1"></main><div id="dock"><nav id="nav" aria-label="${L('الأقسام', 'Sections')}">${TABS.map(([k, i, t]) => `<button type="button" data-a="tab" data-v="${k}">${ic(i)}<span>${t}</span></button>`).join('')}</nav><button type="button" id="fab" data-a="chat" aria-haspopup="menu" aria-label="${L('المساعد رفيق. اضغط مطولاً للإضافة بالصوت أو الكتابة', 'Rafiq, your assistant. Hold to add by voice or text')}"><i class="rf" aria-hidden="true"><u></u><u></u></i><span>${L('رفيق', 'Rafiq')}</span></button></div>`; holdFab();
  swipes(document.body, '#v .bar[data-r]', { quick: id => (S.tab === 'vision' ? (redraw(), goalPad(id)) : S.tab === 'habits' ? (S.day > today() ? (redraw(), toast(L('هذا اليوم لم يأتِ بعد', 'That day has not come yet'))) : habitQuick(id, S.day)) : get('task', id)?.done ? redraw() : taskDone(id)), slow: (id, r) => { if (S.tab === 'vision') { goalSlide(id, r); return redraw(); } const h = get('habit', id); if (h) habitSet(id, S.day, snap(r * h.goal, h.goal)); redraw(); }, tap: id => (S.tab === 'vision' ? goalView(id) : S.tab === 'habits' ? habitSheet(id, S.day) : taskSheet(id)) });
}
onBoard(() => { if (booted && S.tab === 'board') redraw(); });
const famRe = (): void => { if (booted && S.tab === 'board') redraw(); }; onTogether(famRe); onFamily(famRe);
setInterval(() => { if (booted && !document.hidden && S.tab === 'board' && S.bt === 'fam') void loadFamily(); }, 30000);
/** رابط الدعوة قد يُفتح قبل الدخول، فنحفظ كوده حتى يكتمل */
const JOIN = /^#join=([A-Za-z0-9-]{8,12})$/; { const j = location.hash.match(JOIN); if (j) { try { sessionStorage.setItem('mh_join', j[1]); } catch { /* */ } history.replaceState(null, '', location.pathname + location.search); } }
function pendingJoin(): void { let c = ''; try { c = sessionStorage.getItem('mh_join') || ''; if (c) sessionStorage.removeItem('mh_join'); } catch { /* */ } if (c && !isDemo()) { S.bt = 'fam'; go('board'); joinSheet(c); } }
/* ---------- زر رفيق: نقرة تفتح المساعد، وضغطة طويلة تسأل: بالصوت أم بالكتابة؟ ---------- */
let held = false;
const closeHold = (): void => { $('#hold')?.remove(); $('#fab')?.classList.remove('on'); };
const KINDS = (): Array<[Into, string, string, string]> => [['task', 'task', L('مهمة', 'Task'), L('في المهام والمسار', 'Tasks and road')], ['habit', 'habit', L('عادة', 'Habit'), L('في العادات كل يوم', 'Habits, daily')], ['goal', 'vision', L('هدف', 'Goal'), L('في الرؤية لهذه السنة', 'Vision, this year')], ['buy', 'cart', L('مشتريات', 'Shopping'), L('في قائمة المشتريات', 'Shopping list')], ['sub', 'renew', L('اشتراك', 'Subscription'), L('في الاشتراكات', 'Subscriptions')], ['day', 'memo', L('عن يومي', 'My day'), L('في مزاج اليوم وملاحظته', 'Mood and note')]];
const hereKind = (): Into => (S.tab === 'habits' ? 'habit' : S.tab === 'vision' ? 'goal' : S.tab === 'remind' ? (S.rtab === 'sub' ? 'sub' : 'buy') : 'task');
/** تختار أولاً أين يذهب ما تضيفه، ثم بالكتابة أو بالميكروفون */
function openHold(): void { if ($('#hold')) return; held = true; play('open'); try { navigator.vibrate?.(14); } catch { /* */ } const e = document.createElement('div'), h = hereKind(); e.id = 'hold'; e.setAttribute('role', 'menu'); e.innerHTML = `<p>${L('ماذا تضيف؟', 'What are you adding?')}</p>${KINDS().sort((a, b) => +(b[0] === h) - +(a[0] === h)).map(([k, i, t, w]) => `<div class="${k === h ? 'cur' : ''}"><button type="button" role="menuitem" data-a="h-text" data-v="${k}">${ic(i)}<span><b>${t}</b><small>${w}</small></span></button><button type="button" role="menuitem" class="hm" data-a="h-voice" data-v="${k}" aria-label="${L(`${t} بالصوت`, `${t} by voice`)}">${ic('mic')}</button></div>`).join('')}`; $('#dock')!.append(e); $('#fab')!.classList.add('on'); $('button', e)!.focus({ preventScroll: true }); try { localStorage.setItem('mh_held', '1'); } catch { /* */ } }
function holdFab(): void { const f = $('#fab')!; let t = 0; f.addEventListener('pointerdown', () => { held = false; clearTimeout(t); t = window.setTimeout(openHold, 420); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) f.addEventListener(k, () => clearTimeout(t)); f.addEventListener('contextmenu', e => { e.preventDefault(); openHold(); }); f.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ContextMenu') { e.preventDefault(); openHold(); } }); }
document.addEventListener('pointerdown', e => { if (!(e.target as Element).closest('#hold,#fab')) closeHold(); }); addEventListener('keydown', e => { if (e.key === 'Escape' && $('#hold')) { closeHold(); $('#fab')?.focus(); } });
const write = (k: Into = hereKind()): void => { if (k === 'habit') habitNew(); else if (k === 'goal') goalNew(S.tab === 'vision' ? S.year : +today().slice(0, 4)); else if (k === 'sub') subSheet(null); else if (k === 'buy') { S.rtab = 'buy'; go('remind'); $<HTMLInputElement>('.quick input')?.focus(); } else if (k === 'day') moodSheet(today()); else compose(S.tab === 'path' || S.tab === 'tasks' ? (S.day < today() ? today() : S.day) : today()); };
function startApp(): void { closeAll(); setWeekStart(pref().ws ?? 6); const h = location.hash.slice(1); if (h === 'remind' || TABS.some(t => t[0] === h)) S.tab = h as Tab; if (S.tab === 'board') { void loadBoard(); void loadFamily(); } shell(); go(S.tab); forget(); watchStars(+today().slice(0, 4)); if (!isDemo() && !pref().city && !habits(true).length && !habits().length && canWrite()) welcome(); else if (!sarhLink(() => void refresh())) { pendingJoin(); if (!isDemo() && !sheetOpen() && canWrite() && !doHash() && !askNow() && !riseNews()) void askPush(); } setNick(me?.name || ''); }

/* ---------- أول مرة ---------- */
function welcome(): void {
  const on = new Set(['0:0', '0:1', '1:0']); let k = 0; whoStart(); const H: Array<[number, number]> = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [0, 4], [0, 5], [3, 2]];
  const body = (): string => (k === 0 ? `<p>${L('من يمشي في مسارك؟', 'Who walks your road?')}</p>${whoHTML()}<button type="button" class="btn" data-a="who">${L('التالي', 'Next')}</button>` : k === 1 ? `<p>${L('نَيْسَب يرسم يومك طريقاً: صلاتك ومواعيدك وعاداتك محطات عليه.', 'Naysab draws your day as a road: prayers, plans and habits are its stops.')}</p><button type="button" class="rw box" data-a="city">${ic('pin')}<span>${L('مدينتك', 'Your city')}</span><b>${pref().city || L('بغداد', 'Baghdad')}</b></button><div class="row2"><label class="f"><span>${ic('sun')} ${L('أستيقظ', 'I wake at')}</span><input type="time" id="w1" value="${pref().wake || '06:30'}"></label><label class="f"><span>${ic('moon')} ${L('أنام', 'I sleep at')}</span><input type="time" id="w2" value="${pref().bed || '23:00'}"></label></div><button type="button" class="btn" data-a="next">${L('التالي', 'Next')}</button>` : `<p>${L('اختر ما تبدأ به. ثلاث عادات تكفي.', 'Pick a few to start. Three is enough.')}</p><div class="chips big">${H.map(([c, i]) => { const h = ready(c, i); return `<button type="button" data-a="h" data-v="${c}:${i}" aria-pressed="${on.has(`${c}:${i}`)}">${h.e} ${h.t}</button>`; }).join('')}</div><button type="button" class="btn" data-a="done">${L('ابدأ يومي', 'Start my day')}</button>`);
  const s = sheet({ title: L('أهلاً بك في نَيْسَب', 'Welcome to Naysab'), html: body(), input: e => { const t = e.target as HTMLInputElement; if (t.id === 'wa') { whoAge(t.value); if (e.type === 'change') { s.render(body()); whoLive(); } } }, on: (a, b) => { if (a === 'who') { whoSave(); k = 1; return s.render(body()); } if (whoTap(a, b.dataset.v || '')) { s.render(body()); return whoLive(); } if (a === 'city') return citySheet(() => s.render(body())); if (a === 'next') { setPref({ wake: $<HTMLInputElement>('#w1', s.el)!.value || '06:30', bed: $<HTMLInputElement>('#w2', s.el)!.value || '23:00', city: pref().city || L('بغداد', 'Baghdad') }); k = 2; } else if (a === 'h') { const v = b.dataset.v!; on.has(v) ? on.delete(v) : on.add(v); } else if (a === 'done') { [...on].forEach((v, i) => { const [c, n] = v.split(':').map(Number); put('habit', `h${Date.now().toString(36)}${i}`, { ...ready(c, n), o: i }); }); s.close(); if (sarhLink(() => void refresh())) return; pendingJoin(); setTimeout(() => { if (!sheetOpen()) void askPush(); }, 5200); return; } s.render(body()); } }); whoLive();
}

/** أزرار رفيق: تفتح المكان الذي يتكلم عنه */
document.addEventListener('ny-go', e => { const [k, a, b] = String((e as CustomEvent).detail).split(':'); if (k === 'lab') return lab(a ? { a, b } : undefined); if (k === 'set') return settings(me, mail, a); if (k === 'day') { S.day = a; S.per = 'day'; return S.tab === 'path' ? draw() : go('path'); } if (k === 'buy' || k === 'sub') { S.rtab = k; return S.tab === 'remind' ? draw() : go('remind'); } if (k === 'fam' || k === 'board') { S.bt = k; return S.tab === 'board' ? draw() : go('board'); } go(k as Tab); });

/* ---------- الأحداث ---------- */
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('[data-a]'); if (!b || b.closest('.sh') || b.closest('#adm')) return; const a = b.dataset.a!, v = b.dataset.v || '', id = b.dataset.id || '', k = b.dataset.k || '';
  if (auth(a)) return; if (!['tab', 'tick', 't-done', 'h-done', 'h-add', 'v-tick', 'b-got', 'chat', 'day'].includes(a)) play('tap'); b.closest('.bar.open')?.classList.remove('open');
  switch (a) {
    case 'tab': if (S.tab !== v) return go(v as Tab); if (v !== 'path') return scrollTo({ top: 0, behavior: 'smooth' }); if (S.day !== today() || S.per !== 'day') { S.day = today(); S.per = 'day'; draw(); } return toNow();
    case 'settings': return settings(me, mail); case 'chat': if (held) { held = false; return; } closeHold(); if (!localStorage.getItem('mh_held')) { localStorage.setItem('mh_held', '1'); toast(L('اضغط «رفيق» مطولاً لتضيف بالصوت أو بالكتابة', 'Hold “Rafiq” to add by voice or text')); } return chat(false, '', () => openHold()); case 'h-voice': closeHold(); return record(v as Into); case 'h-text': closeHold(); return write(v as Into); case 'guide': return guide(); case 'pts': return ptsSheet(); case 'cal': return calSheet(p => { S.per = p; draw(); }, () => { S.day = today(); draw(); toNow(); }, S.day); case 'worship': return worship(); case 'miss': return missSheet((x, y) => { if (x === 'pray') salah(today(), y); else if (x === 'task') taskSheet(y); else if (x === 'habit') habitSheet(y, today()); else { S.rtab = x as RTab; go('remind'); } }); case 'tonow': return toNow(); case 'wdu': return wuduTap(k, +v);
    case 'todo': if (b.dataset.r) S.rtab = b.dataset.r as RTab; return S.tab === v ? draw() : go(v as Tab); case 'bt': S.bt = v as 'board'; draw(); if (v === 'fam') void loadFamily(); return scrollTo(0, 0); case 'bd-p': return void profile(v); case 'bd-show': return showSheet(); case 'fm-c': case 'fm-m': case 'fm-k': case 'fm-yes': case 'fm-no': case 'fm-send': return void famTap(a, v, b.dataset.c || ''); case 'bd-span': return setSpan(v); case 'bd-re': return void loadBoard(); case 'bd-join': return joinBoard(); case 'bd-out': return void leaveBoard();
    case 'tg-new': return newCircle(); case 'tg-join': return joinSheet(); case 'tg-inv': return void invite(b.dataset.c!); case 'tg-set': return circleSet(b.dataset.c!); case 'tg-add': return addShared(b.dataset.c!); case 'tg-take': return takeHabit(b.dataset.c!, id); case 'tg-ch': return void cheer(b.dataset.c!, id, v); case 'leave': location.replace('/'); return;
    case 'tour': return playDay(); case 'place': return citySheet(() => draw()); case 'per': endTour(); S.per = v as Per; return draw(); case 'mv': endTour(); S.day = step(S.per, S.day, +v); return draw(); case 'now': S.day = today(); return draw();
    case 'day': S.day = v; S.per = 'day'; return draw(); case 'month': S.day = v; S.per = 'month'; draw(); return scrollTo(0, 0);
    case 'tick': if (k === 'habit') { const h = get('habit', id); if (h && met(h, reader(id), S.day)) return habitSheet(id, S.day); } return tick(k, id, S.day);
    case 'stop': return walkTo(b, () => (k === 'pray' ? salah(S.day, id) : k === 'deen' ? deenOpen(id, S.day) : k === 'task' ? taskSheet(id) : k === 'habit' ? habitSheet(id, S.day) : dayEnd(S.day, k === 'wake')));
    case 'pickday': S.day = v; return draw(); case 'wk': S.day = add(S.day, +v); return draw();
    case 't-done': return taskDone(id); case 't-sub': return subDone(id, +v); case 't-more': moreTap(id); return draw(); case 'tv': setView(v); return draw(); case 't-new': return compose(S.day < today() ? today() : S.day); case 't-say': return record('task'); case 't-open': return taskSheet(id); case 't-pull': return pullLate(); case 't-tom': return taskTomorrow(id); case 't-del': return taskDel(id);
    case 'h-new': return habitNew(); case 'h-done': { const h = get('habit', id); return h && met(h, reader(id), S.day) ? habitSheet(id, S.day) : habitFull(id, S.day); }
    case 'h-add': { const h = get('habit', id); return h && h.goal > 1 && h.gest === 'pad' ? habitPad(id, S.day) : habitAdd(id, S.day, h?.gest === 'add' ? h.add : 1); }
    case 'h-skip': return habitSkip(id, S.day); case 'h-reset': return habitReset(id, S.day); case 'h-open': return habitSheet(id, today()); case 'h-stat': return statSheet(id); case 'h-order': return orderSheet();
    case 'htab': S.htab = v as HTab; setMonth(S.day); draw(); return scrollTo(0, 0); case 'hrange': S.range = v; return draw(); case 'tip': return void setPref({ hello: true }); case 'cm': shiftMonth(+v); return draw(); case 'hday': S.day = v; S.htab = 'today'; return draw(); case 'cell': return habitSheet(id, v); case 'mood': return moodSheet(v); case 'rep': setRep(v as Rep); return draw(); case 'rstep': S.day = repStep(S.day, +v); return draw(); case 'rshare': return lab(repSpan(S.day));
    case 'v-story': return void import('./story.ts').then(x => x.story({ year: +v })); case 'g-story': $('#nst')?.remove(); return void import('./story.ts').then(x => x.story({ goal: id })); case 'v-mon': setMon(+v); return draw(); case 'v-pick': pickGoal(id); return draw(); case 'v-day': return daySheet(v); case 'v-start': return startTopic(id, b.dataset.s!); case 'v-topic': return topicSheet(id, b.dataset.s!); case 'v-goal': return goalView(id); case 'g-add': return goalPad(id); case 'g-edit': return goalForm(S.year, id); case 'v-year': S.year = clamp(S.year + +v, 2020, 2100); return draw(); case 'v-new': return goalNew(S.year);  case 'v-tick': return tickStep(id, b.dataset.s!); case 'v-add': return stepSheet(S.year, id || null, null, +v); case 'v-move': return moveLate(S.year);
    case 'rtab': S.rtab = v as RTab; return draw(); case 'b-got': b.classList.add('on'); setTimeout(() => got(id), 160); return; case 'b-back': return again(id); case 'b-edit': return buySheet(id); case 'b-when': return buyWhen(); case 's-new': return subSheet(null); case 's-edit': return subSheet(id); case 's-ok': return renewed(id); case 's-off': return subOff(id);
  }
}, true); // قبل اللوحات: إعادة رسمها تفصل الزر عن أصله فيختلط علينا مكانه
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target as HTMLFormElement, k = f.dataset.f; if (k === 'mail' || k === 'code') return void authSubmit(f, k); const i = $<HTMLInputElement>('input', f)!; if (k === 'buy') { const v = i.value; i.value = ''; if (!quickBuy(v)) i.value = v; } });
document.addEventListener('click', e => { if (e.detail) return; const b = (e.target as Element).closest('.bar-t')?.closest<HTMLElement>('.bar[data-id][data-r]'); if (b) { if (S.tab === 'vision') goalView(b.dataset.id!); else if (S.tab === 'habits') habitSheet(b.dataset.id!, S.day); else taskSheet(b.dataset.id!); } });
addEventListener('scroll', () => { document.body.classList.toggle('scr', scrollY > 24); if (S.tab === 'path') follow(); }, { passive: true });
for (const e of ['wheel', 'touchstart'] as const) addEventListener(e, x => { if (!(x.target as Element).closest?.('#stopt')) { endTour(); free(); } }, { passive: true });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = window.setTimeout(() => { if (S.tab === 'path' && $('#road')) pathDraw(S.per, S.day); }, 120); });
onChange(() => { if (!booted) return; redraw(); clearTimeout(wT); wT = window.setTimeout(() => watchStars(+today().slice(0, 4)), 60); pushSoon(); familySoon(); $$('.sh').forEach(x => (x as HTMLElement & { refresh?: () => void }).refresh?.()); clearTimeout(sT); sT = window.setTimeout(() => void sendSchedule(), 2500); }); let sT = 0, wT = 0;
onLocked(() => paywall(me)); onFull(() => toast(L('ذاكرة الجهاز ممتلئة. بياناتك في حسابك، احذف ما لا تحتاجه من المتصفح.', 'Device storage is full.')));
/** كل دقيقة: السماء والماشي، ومنتصف الليل ينقلك إلى اليوم الجديد */
setInterval(() => { if (!booted || document.hidden) return; const t = today(); if (t !== S.live) { if (S.day === S.live) S.day = t; S.live = t; redraw(); } else if (S.tab === 'path' && !sheetOpen()) redraw(); askNow(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!booted || document.hidden) return; const t = today(); if (t !== S.live) { if (S.day === S.live) S.day = t; S.live = t; } redraw(); if (!isDemo()) { void refresh(); void sync(); if (!sheetOpen() && canWrite() && !doHash() && !askNow()) riseNews(); } });
addEventListener('hashchange', () => { if (booted) doHash(); });

/* ---------- الدخول ---------- */
let tries = 0;
function authView(step: 'mail' | 'code' = 'mail'): void { booted = false; const cv = $('#scene'); document.body.className = `auth${cv ? ' scn' : ''}`; document.body.innerHTML = authHTML(step, mail); if (cv) document.body.prepend(cv); bindInstall(); if (step === 'mail') void hasGoogle().then(y => { $$('.gg,.gg0').forEach(b => { b.hidden = !y; }); }); cruise(); document.documentElement.dataset.theme = 'light'; if (step === 'code') $<HTMLInputElement>('[name=c]')?.focus(); }
const err = (t: string): void => { const e = $('.au .err'); if (e) e.textContent = t; };
function auth(a: string): boolean {
  if (!document.body.classList.contains('auth')) return false; if (a === 'demo') { openDemo(demoSeed()); booted = true; startApp(); } else if (a === 'guide') guide(); else if (a === 'how') guide('login'); else if (a === 'inst') return false; else if (a === 'back') authView(); else if (a === 'google') void google().then(err); else if (a === 'again') void sendCode(mail).then(x => err(x || L('أُرسل رمز جديد.', 'A new code was sent.'))); return true;
}
import { demo as demoSeed } from './demo.ts';
async function authSubmit(f: HTMLFormElement, k: string): Promise<void> { const b = $<HTMLButtonElement>('[type=submit]', f)!; if (b.disabled) return; b.disabled = true; err(''); if (k === 'mail') { mail = $<HTMLInputElement>('[name=m]', f)!.value.trim().toLowerCase(); const x = await sendCode(mail); if (x) err(x); else return authView('code'); } else { tries++; const x = await checkCode(mail, digits($<HTMLInputElement>('[name=c]', f)!.value).replace(/\D/g, '')); if (x) err(x); } b.disabled = false; }
async function refresh(): Promise<void> { try { const m = await rpc<Me>('mh_me', { p_platform: platform(), p_installed: installed() }); me = m; setWrite(m.write); setVapid(m.vapid); try { localStorage.setItem('mh_me', JSON.stringify(m)); } catch { /* */ } } catch { /* بلا إنترنت: آخر حالة معروفة */ } }
addEventListener('mh-me', () => void refresh().then(() => { redraw(); void sync(); }));
let entering = '';
async function enter(uid: string, email: string): Promise<void> {
  if (entering === uid) return; entering = uid; mail = email; let m: Me | null = known(uid); const quick = !!m; if (!m) try { m = await rpc<Me>('mh_me', { p_platform: platform(), p_installed: installed() }); } catch (e) { if ((e as { code?: string }).code === '42501') { entering = ''; await sb!.auth.signOut({ scope: 'local' }); return authView(); } try { m = JSON.parse(localStorage.getItem('mh_me') || 'null') as Me | null; } catch { /* */ } }
  if (m?.admin && localStorage.getItem('mh_as') !== 'app') { const { adminStart } = await import('./admin.ts'); return adminStart(); }
  if (m) try { localStorage.setItem('mh_me', JSON.stringify(m)); localStorage.setItem('mh_uid', uid); } catch { /* */ } me = m; setVapid(m?.vapid || null); open(uid, m ? m.write : true); const first = !pref().city; if (first) await Promise.race([sync(), new Promise(r => setTimeout(r, quick ? 800 : 5000))]); else void sync(); booted = true; startApp(); kitStart(() => me, q => chat(false, q), () => {}); void sendSchedule();
  if (quick) void verify(uid);
}
/** فتح فوري لمن دخل من قبل على هذا الجهاز: آخر حالة معروفة له، ثم نسأل الخادم خلف الشاشة وجوابه هو الذي يبقى */
function known(uid: string): Me | null { try { return localStorage.getItem('mh_uid') === uid ? JSON.parse(localStorage.getItem('mh_me') || 'null') as Me | null : null; } catch { return null; } }
function stored(): { id: string; email: string } | null { try { const v = JSON.parse(localStorage.getItem('mh_auth') || 'null'); return v?.refresh_token && v.user?.id ? { id: v.user.id, email: v.user.email || '' } : null; } catch { return null; } }
async function verify(uid: string): Promise<void> {
  const s = await session(); if (!s || s.id !== uid) { localStorage.removeItem('mh_uid'); await sb!.auth.signOut({ scope: 'local' }).catch(() => {}); return location.replace('/'); }
  const was = JSON.stringify(me); await refresh(); if (me?.admin && localStorage.getItem('mh_as') !== 'app') return location.reload(); if (JSON.stringify(me) !== was) redraw();
}
/** الجلسة تُجدَّد كل ساعة. شبكة ضعيفة لحظة الفتح كانت تُحسب خروجاً، فنعيد المحاولة ثم نفتح بالجلسة المحفوظة ويكمل التجديد في الخلفية. */
async function session(): Promise<{ id: string; email: string } | null> {
  for (let i = 0; i < 3; i++) { const { data, error } = await sb!.auth.getSession(); if (!error) return data.session ? { id: data.session.user.id, email: data.session.user.email || '' } : null; const st = (error as { status?: number }).status || 0; if (st >= 400 && st < 500 && st !== 408 && st !== 429) return null; if (i < 2) await new Promise(r => setTimeout(r, 400 + i * 900)); }
  return stored();
}
async function boot(): Promise<void> {
  if ('serviceWorker' in navigator && import.meta.env.PROD) void navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (location.hash === '#demo') { openDemo(demoSeed()); booted = true; history.replaceState(null, '', '/'); startApp(); return kitStart(() => null, q => { closeAll(); chat(false, q); }, v => { closeAll(); document.dispatchEvent(new CustomEvent('ny-go', { detail: v })); }); }
  if (!sb) return authView(); const gb = await googleBack(); const q = stored(), was = q && known(q.id) ? q : await session(); if (was) await enter(was.id, was.email); else authView();
  sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_IN' && s) setTimeout(() => void enter(s.user.id, s.user.email || ''), 0); if (ev === 'SIGNED_OUT' && booted && !isDemo()) location.replace('/'); });
  if (gb) err(gb);
  if (new URLSearchParams(location.search).has('error')) { history.replaceState(null, '', '/'); err(L('لم يكتمل الدخول. حاول ثانية.', 'Sign-in did not finish. Try again.')); }
}
live(); void tries; void habitForm; void boot();
