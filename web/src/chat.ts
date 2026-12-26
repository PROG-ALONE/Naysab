/** مساعد نَيْسَب: محادثة قصيرة وزر صوت. يجيب من بياناتك على الجهاز، ويضيف بعد أن تراجع ما فهمه. */
import { all, get, patch, pref, put, reader, snapshot } from './store.ts';
import type { Habit } from './model.ts';
import { best, split, understand, type Ctx, type HabitPlan, type Intent, type TaskPlan } from './assist.ts';
import { habitAdd, habitFull, taskDone } from './act.ts';
import { pray } from './worship.ts';
import { avg, habits, habitsOn, late, score, stops, sunOf, tasksOn } from './day.ts';
import { met, stats } from './habit.ts';
import { goalAmount, goalRate, goals, pace } from './goals.ts';
import { goalForm } from './vision.ts';
import { guess, habitForm, ruleText } from './habits.ts';
import { buys, quickBuy, subsList } from './remind.ts';
import { PC, PN, spanT, taskSheet } from './tasks.ts';
import { pname, PRAYERS } from './sky.ts';
import { add, count, daysN, diff, dow, esc, fromMins, L, mins, near, num, t12, today, uid, weekStart } from './util.ts';
import { $, ic, sheet, snd, toast, vibe } from './ui.ts';
import { about, answer, HELP } from './ask.ts';
import { canListen, listen, type Ear } from './voice.ts';
type Card = { k: 'task'; x: TaskPlan } | { k: 'buy'; xs: string[]; rem?: string } | { k: 'habit'; h: Habit } | { k: 'goal'; t: string; val?: number; unit?: string } | { k: 'plan'; xs: Array<{ id: string; at: string }> };
interface Msg { me?: boolean; h: string; go?: Array<[string, string]>; card?: Card; used?: string }
const log: Msg[] = [];
export const ctx = (): Ctx => { const s = sunOf(today()), n = new Date(); return { base: today(), now: n.getHours() * 60 + n.getMinutes(), pray: { f: s.f, d: s.d, a: s.a, m: s.m, i: s.i }, bed: mins(pref().bed || '23:00') }; };
/** من خطة العادة المفهومة إلى سجل عادة: الكمية المذكورة هي هدف اليوم */
export function toHabit(p: HabitPlan): Habit { const g = guess(p.t), said = p.said || p.goal > 1; return { ...g, t: p.t.slice(0, 60), goal: said ? p.goal : g.goal, unit: said ? p.unit || g.unit : g.unit, per: p.per || 'day', range: p.range || g.range, at: p.at || g.at, days: p.wd ? { k: 'wd', v: p.wd } : p.days ? { k: 'nw', n: p.days } : g.days, gest: said ? (p.goal >= 12 ? 'pad' : p.goal > 1 ? 'add' : 'done') : g.gest, add: said ? (p.goal >= 1000 ? 500 : p.goal >= 100 ? 10 : p.goal >= 20 ? 5 : 1) : g.add }; }
export const habitChips = (h: Habit): string => `${chip(h.goal > 1 || h.unit !== L('مرة', 'time') ? L(`الهدف ${num(h.goal)} ${esc(h.unit)}`, `Goal ${num(h.goal)} ${esc(h.unit)}`) : L('مرة واحدة', 'Once'))}${chip(ruleText(h))}${h.at ? chip(t12(h.at)) : h.range !== 'any' ? chip({ am: L('الصباح', 'Morning'), noon: L('النهار', 'Afternoon'), pm: L('المساء', 'Evening') }[h.range]) : ''}`;
const li = (xs: string[]): string => `<ul>${xs.map(x => `<li>${x}</li>`).join('')}</ul>`;
function planDay(): Msg {
  const t = today(), n = new Date(), now = n.getHours() * 60 + n.getMinutes(), end = Math.max(now + 30, (b => (b < 720 ? b + 1440 : b))(mins(pref().bed || '23:00')) - 30), busy = stops(t).filter(s => s.k !== 'habit').map(s => [s.m - 10, s.m + (s.k === 'pray' ? 25 : 60)]), todo = [...late(), ...tasksOn(t)].filter(x => !x.d.done && !(x.d.at && x.d.d === t)).sort((a, b) => b.d.p - a.d.p), xs: Array<{ id: string; at: string }> = [];
  let m = Math.ceil((now + 10) / 15) * 15; for (const x of todo.slice(0, 8)) { while (m + 45 <= end) { const c = busy.find(b => m < b[1] && m + 45 > b[0]); if (!c) break; m = Math.ceil(c[1] / 15) * 15; } if (m + 45 > end || m >= 1440 - 15) break; xs.push({ id: x.id, at: fromMins(m) }); m += 60; }
  if (!todo.length) return { h: L('كل مهام اليوم لها وقت، ولا شيء ينتظر الترتيب.', 'Everything today already has a time.') }; if (!xs.length) return { h: L('لم يبق في يومك وقت فارغ يكفي. الأفضل أن تنقل الباقي إلى الغد.', 'No free time left today. Better move the rest to tomorrow.') };
  return { h: L('هذه أوقات فارغة بين صلواتك ومواعيدك، والأهم أولاً:', 'Free slots between your prayers and plans, most important first:'), card: { k: 'plan', xs } };
}
function reply(raw: string): Msg[] {
  return split(raw).map((s): Msg => {
    const i = understand(s, ctx()), t = today();
    if (i.k === 'ask') return i.a === 'plan' ? planDay() : answer(i, s);
    if (i.k === 'task') return { h: i.sure ? L('هذا ما فهمته. أضيفها؟', 'Here is what I understood. Add it?') : L('هل أضيفها مهمة؟', 'Add this as a task?'), card: { k: 'task', x: i.x } };
    if (i.k === 'buy') return { h: L('إلى قائمة المشتريات:', 'To the shopping list:'), card: { k: 'buy', xs: i.xs, rem: i.d || i.at ? `${i.d || t}T${i.at || '17:00'}` : undefined } };
    if (i.k === 'habit') return { h: L('عادة جديدة:', 'New habit:'), card: { k: 'habit', h: toHabit(i) } };
    if (i.k === 'goal') return { h: L('أفتح لك الهدف لتكمله؟', 'Open this goal to finish it?'), card: { k: 'goal', t: i.t, val: i.val, unit: i.unit } };
    if (i.k === 'pray') { if (stops(t).some(x => x.k === 'pray' && x.id === i.p && x.done)) return { h: L(`${pname(i.p)} مسجلة من قبل.`, `${pname(i.p)} is already marked.`) }; pray(t, i.p); return { h: L(`سجّلت ${pname(i.p, dow(t) === 5)}. تقبّل الله.`, `Marked ${pname(i.p)}.`) }; }
    if (i.k === 'log') {
      const H = habitsOn(t).map(h => ({ id: h.id, t: h.d.t, h: h.d as Habit | null })), T = [...tasksOn(t), ...late(), ...all('task').filter(x => !x.d.d)].filter(x => !x.d.done).map(x => ({ id: x.id, t: x.d.t, h: null })), b = best(i.q, [...H, ...T], x => x.t);
      if (!b) return { h: L(`لم أجد «${esc(i.q || s)}» في مهام اليوم وعاداته. اكتب اسمها كما هي عندك.`, `I could not find “${esc(i.q || s)}”.`) };
      if (!b.h) { taskDone(b.id); return { h: L(`أنجزت «${esc(b.t)}».`, `Done: “${esc(b.t)}”.`) }; }
      if (i.n && b.h.goal > 1) habitAdd(b.id, t, i.n); else habitFull(b.id, t); const l = reader(b.id)(t)?.v || 0; return { h: `${b.h.e} ${esc(b.t)}: <b>${num(l)}${b.h.goal > 1 ? `/${num(b.h.goal)} ${esc(b.h.unit)}` : ''}</b>${met(b.h, reader(b.id), t) ? L('، اكتملت', ', complete') : ''}` };
    }
    if (i.k === 'move') { const b = best(i.q, all('task').filter(x => !x.d.done), x => x.d.t); if (!b) return { h: L(`لم أجد مهمة باسم «${esc(i.q)}».`, `No task called “${esc(i.q)}”.`) }; const back = snapshot([b.id]), d = i.d || b.d.d || t; if (patch('task', b.id, { d, at: i.at || b.d.at })) toast(L('نُقلت', 'Moved'), back); return { h: L(`نقلت «${esc(b.d.t)}» إلى ${near(d)}${i.at ? ` ${t12(i.at)}` : ''}.`, `Moved “${esc(b.d.t)}” to ${near(d)}.`) }; }
    const kb = about(s, 1.5); if (kb) return kb;
    return { h: `${L('لم أفهم هذا. أنا مساعد لنَيْسَب فقط، ولا أجيب عن أسئلة عامة.', 'I did not get that. I only help with Naysab.')} ${HELP()}` };
  });
}
const chip = (x: string, c = ''): string => `<span ${c ? `style="--c:${c}" class="pc"` : ''}>${x}</span>`;
function cardHTML(c: Card, i: number, used?: string): string {
  const b = (a: string, t: string, k = ''): string => `<button type="button" class="btn sm ${k}" data-a="${a}" data-v="${i}">${t}</button>`;
  const body = c.k === 'task' ? `<b>${esc(c.x.t)}</b><p class="cc">${chip(c.x.d ? near(c.x.d) : L('بلا موعد', 'No date'))}${c.x.at ? chip(c.x.to ? spanT(c.x.at, c.x.to) : t12(c.x.at)) : ''}${c.x.u ? chip(L(`حتى ${near(c.x.u)}`, `until ${near(c.x.u)}`)) : ''}${c.x.p ? chip(PN()[c.x.p], PC[c.x.p]) : ''}${c.x.rep ? chip({ d: L('كل يوم', 'Daily'), w: L('كل أسبوع', 'Weekly'), m: L('كل شهر', 'Monthly') }[c.x.rep]) : ''}${c.x.rem !== undefined ? chip(c.x.rem ? L(`تذكير قبل ${c.x.rem >= 1440 ? daysN(c.x.rem / 1440) : `${num(c.x.rem)} دقيقة`}`, `Remind ${c.x.rem} min before`) : L('تذكير في الموعد', 'Reminder on time')) : ''}</p>${c.x.sub ? li(c.x.sub.map(esc)) : ''}${c.x.note ? `<p class="mut">${esc(c.x.note)}</p>` : ''}` : c.k === 'buy' ? li(c.xs.map(esc)) + (c.rem ? `<p class="cc">${chip(L(`تذكير ${near(c.rem.slice(0, 10))} ${t12(c.rem.slice(11))}`, `Remind ${near(c.rem.slice(0, 10))} ${t12(c.rem.slice(11))}`))}</p>` : '') : c.k === 'habit' ? `<b>${c.h.e} ${esc(c.h.t)}</b><p class="cc">${habitChips(c.h)}</p>` : c.k === 'goal' ? `<b>${esc(c.t)}</b>` : li(c.xs.map(x => `<b>${t12(x.at)}</b> ${esc(get('task', x.id)?.t || '')}`));
  return `<div class="cd2">${body}${used ? `<p class="mut">${used}</p>` : `<div class="cb2">${b('c-ok', c.k === 'goal' ? L('افتح الهدف', 'Open') : c.k === 'plan' ? L('اعتمدها', 'Use these') : L('أضف', 'Add'))}${c.k === 'task' || c.k === 'habit' ? b('c-edit', L('تعديل', 'Edit'), 'ghost') : ''}${b('c-no', L('إلغاء', 'Cancel'), 'ghost')}</div>`}</div>`;
}
export function chat(voice = false, first = '', write?: () => void): void {
  if (!log.length) log.push({ h: L('أنا رفيق، مساعدك في نَيْسَب. اضغط الميكروفون وقل ما تريد، أو اكتبه.', 'I am Rafiq, your Naysab assistant. Tap the mic and speak, or type.') });
  let ear: Ear | null = null;
  const SUG = [L('ماذا بقي لي اليوم؟', 'What is left today?'), L('رتب يومي', 'Plan my day'), L('كم نسبة إنجازي؟', 'How am I doing?'), L('ملخص هذا الشهر', 'Summary of this month'), L('كيف كان نومي؟', 'How did I sleep?'), L('ما أفضل أيامي؟', 'My best day?'), L('متى الصلاة القادمة؟', 'When is the next prayer?')];
  const list = (): string => log.map((m, i) => `<div class="ms1 ${m.me ? 'me' : ''} ${m.h.includes('class="qvz"') ? 'wide' : ''}">${m.h}${m.card ? cardHTML(m.card, i, m.used) : ''}${m.go ? `<div class="cb2">${m.go.map(g => `<button type="button" class="btn sm ghost" data-a="goto" data-v="${g[0]}">${g[1]}${ic('fwd', 'dir')}</button>`).join('')}</div>` : ''}</div>`).join('');
  const s = sheet({ title: L('رفيق', 'Rafiq'), cls: 'chat', left: write ? `<button type="button" class="rb" data-a="wr" aria-label="${L('إضافة بالكتابة', 'Add by typing')}">${ic('plus')}</button>` : '', html: `<div class="chat-l" role="log" aria-live="polite"></div><div class="chips scroll sg">${SUG.map(x => `<button type="button" data-a="sg">${x}</button>`).join('')}</div><p class="hear" aria-live="polite" hidden></p><form class="chat-f"><input id="ci" maxlength="400" autocomplete="off" placeholder="${L('اكتب أو تكلم', 'Type or speak')}" aria-label="${L('رسالة إلى المساعد', 'Message')}"><button type="submit" class="rb" aria-label="${L('إرسال', 'Send')}">${ic('send')}</button><button type="button" class="mic" data-a="mic" aria-label="${L('تكلم', 'Speak')}" aria-pressed="false">${ic('mic')}</button></form>`, closed: () => { ear?.cancel(); ear = null; }, on: (a, b) => {
    if (a === 'wr') { s.close(); return write!(); } if (a === 'goto') { s.close(); document.dispatchEvent(new CustomEvent('ny-go', { detail: b.dataset.v })); return; } if (a === 'mic') return ear ? ear.stop() : hear(); if (a === 'sg') return say(b.textContent!); const i = +b.dataset.v!, m = log[i], c = m?.card; if (!c || m.used) return;
    if (a === 'c-no') m.used = L('لم تُضف', 'Not added');
    else if (c.k === 'task') { const x = c.x, d = { t: x.t.slice(0, 160), d: x.d, at: x.at, to: x.to, u: x.rep ? undefined : x.u, p: x.p, note: x.note, sub: x.sub?.map(t => ({ t: t.slice(0, 120) })), rem: x.rem ?? (x.at ? 0 : undefined), rep: x.d ? x.rep : undefined, day: x.d ? +x.d.slice(8) : undefined, o: Date.now() }; if (a === 'c-edit') { m.used = L('فُتحت للتعديل', 'Opened to edit'); draw(); s.close(); return taskSheet(null, d); } if (put('task', uid(), d)) m.used = L('أُضيفت إلى مهامك', 'Added to your tasks'); }
    else if (c.k === 'habit') { if (a === 'c-edit') { m.used = L('فُتحت للتعديل', 'Opened to edit'); s.close(); return habitForm(null, c.h); } if (put('habit', uid(), { ...c.h, o: Date.now() })) m.used = L('أُضيفت إلى عاداتك', 'Added to your habits'); }
    else if (c.k === 'buy') { if (quickBuy(c.xs, c.rem)) m.used = L('في قائمة المشتريات', 'On the shopping list'); }
    else if (c.k === 'goal') { m.used = L('فُتح الهدف', 'Opened'); s.close(); const y = +today().slice(0, 4), t = today(); return goalForm(y, null, { y, t: c.t.slice(0, 70), e: '🎯', c: '#F0B23C', val: c.val, unit: c.unit, a: +t.slice(5, 7) - 1, b: 11, steps: [], o: Date.now() }); }
    else { const back = snapshot(c.xs.map(x => x.id)); c.xs.forEach(x => patch('task', x.id, { d: today(), at: x.at })); m.used = L('صارت على مسارك', 'On your road'); toast(L('رُتّب يومك', 'Day planned'), back); }
    if (m.used && a === 'c-ok') vibe(); draw(); } });
  const box = $('.chat-l', s.el)!, hr = $('.hear', s.el)!, mic = $<HTMLButtonElement>('.mic', s.el)!, inp = $<HTMLInputElement>('#ci', s.el)!;
  const draw = (): void => { box.innerHTML = list(); box.scrollTop = box.scrollHeight; };
  const say = (t: string): void => { const x = t.trim(); if (!x) return; log.push({ me: true, h: esc(x) }, ...reply(x)); if (log.length > 60) log.splice(1, log.length - 60); draw(); };
  const idle = (): void => { if (ear) snd.play('recoff'); ear = null; mic.setAttribute('aria-pressed', 'false'); hr.hidden = true; };
  const hear = (): void => { snd.play('rec'); hr.hidden = false; hr.textContent = L('أسمعك…', 'Listening…'); mic.setAttribute('aria-pressed', 'true'); ear = listen({ live: t => { hr.textContent = t; }, done: t => { idle(); say(t); }, fail: w => { idle(); log.push({ h: w }); draw(); if (!canListen()) inp.focus(); } }); if (!ear) idle(); };
  $('form', s.el)!.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const v = inp.value; inp.value = ''; say(v); }); draw(); if (first) say(first); else if (voice) hear();
}
