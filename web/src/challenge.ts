/** التحدي: مراحل يومك من الصلوات الخمس إلى يوم كامل. كل مرحلة سبعة أيام، وتبدأ من حيث أنت. */
import { all, memo, pref, put, reader, setPref } from './store.ts';
import { habits, points, score, shareOn, tasksOn, suggest } from './day.ts';
import { met } from './habit.ts';
import { did, full5, LV, NEED, prayed, rise, type Lv } from './rise.ts';
import { PRAYERS } from './sky.ts';
import { add, count, esc, L, num, today, uid } from './util.ts';
import { ic, ring, sheet, snd, toast } from './ui.ts';
type St = 'pray' | Lv | 'hab' | 'mix' | 'full';
/** المراحل بالترتيب: اسمها، وما يُطلب في اليوم، ونقاط اليوم التي تملؤها */
const ST = (): Array<[St, string, string, string, number]> => [
  ['pray', 'mosque', L('الصلوات الخمس', 'The five prayers'), L('تصليها كلها وتسجلها', 'Pray and log all five'), 50],
  ['raw', 'mosque', L('السنن الرواتب', 'Regular sunnah'), L('ركعتان على الأقل مع الخمس', 'At least two rak‘ahs with the five'), 60],
  ['dhk', 'sun', L('أذكار الصباح والمساء', 'Morning & evening adhkar'), L('الوردان في يوم واحد', 'Both in a day'), 75],
  ['sl', 'moon', L('أذكار النوم', 'Sleep adhkar'), L('قبل أن تنام', 'Before you sleep'), 85],
  ['duha', 'duha', L('صلاة الضحى', 'Duha prayer'), L('ركعتان بعد ارتفاع الشمس', 'Two rak‘ahs after sunrise'), 100],
  ['witr', 'moon', L('الشفع والوتر', 'Shaf‘ and witr'), L('بعد العشاء', 'After Isha'), 115],
  ['qiyam', 'star', L('قيام الليل والتهجد', 'Night prayer'), L('ما تيسر قبل الفجر', 'What you can before Fajr'), 130],
  ['hab', 'habit', L('عاداتك كلها', 'All your habits'), L('عادتان على الأقل، وتكملها في يومها', 'At least two, all met'), 155],
  ['mix', 'task', L('ثلاث مهام مع عاداتك', 'Three tasks and your habits'), L('يوم فيه عمل وعبادة', 'Work and worship in one day'), 185],
  ['full', 'trophy', L('يوم كامل', 'A full day'), L('100% في كل ما في يومك', '100% of everything in your day'), 220]];
const KEYS: St[] = ['pray', ...LV, 'hab', 'mix', 'full'], EX: St[] = ['hab', 'mix', 'full'];
const habOk = (d: string): boolean => { const xs = habits().filter(h => h.d.type === 'build' && h.d.per === 'day' && h.d.from <= d); return xs.length >= 2 && xs.every(h => met(h.d, reader(h.id), d)); };
const ok = (k: St, d: string): boolean => (k === 'pray' ? full5(d) : k === 'hab' ? habOk(d) : k === 'mix' ? habOk(d) && tasksOn(d).filter(t => shareOn(t.d, d) === 1).length >= 3 : k === 'full' ? score(d) === 1 : full5(d) && did(k, d));
/** أين أنت الآن: مراحل العبادة من rise.ts، وما بعدها يُعد هنا بالطريقة نفسها */
export const stage = (): { i: number; n: number } => memo('stage', () => {
  const r = rise(), ch = pref().ch, pray = pref().pray !== false; if (pray && r.at !== 'done') return { i: KEYS.indexOf(r.at), n: r.n };
  const on = ch && EX.includes(ch.at as St) ? ch.on : Object.values(r.count).sort().pop() || ch?.on || today(); let i = ch ? Math.max(0, EX.indexOf(ch.at as St)) : 0, n = 0;
  for (let d = on; d <= today() && i < 3; d = add(d, 1)) if (ok(EX[i], d) && ++n >= NEED) { n = 0; i++; }
  return { i: KEYS.indexOf('hab') + i, n };
});
/** هل أُتم شرط المرحلة في هذا اليوم؟ تُحسب من يوم دخول التحدي، فلا تتغير نقاط أيام سبقته */
export const stageMet = (d: string): boolean => { const c = pref().ch; if (!c || d < c.on) return false; const k = KEYS[stage().i] || 'full'; return k !== 'full' && ok(k, d); };
export const chalHTML = (): string => {
  const S = ST(), { i, n } = stage(), cur = S[i], t = today(), p = points(t).all, goal = cur ? cur[4] : 240, r = Math.min(1, p / goal), in_ = !!pref().ch, x = prayed(t);
  if (!in_) return `<section class="ch0"><div class="ch-a" aria-hidden="true">${[0.35, 0.7, 1].map((v, j) => ring(v, [58, 74, 92][j], 7, ['🌱', '🌿', '🌳'][j], j === 2 ? 'var(--gold)' : 'var(--ac)')).join('')}</div><h2>${L('تحدي المراحل', 'The stages challenge')}</h2><p>${L('عشر مراحل تبدأ بالصلوات الخمس، ثم السنن والأذكار والضحى والوتر والقيام، ثم عاداتك ومهامك حتى يكتمل يومك. سبعة أيام لكل مرحلة، ولا تحتاج أن تكون متتالية.', 'Ten stages from the five prayers to a full day. Seven days each, not necessarily in a row.')}</p><button type="button" class="btn" data-a="ch-pick">${L('اختر من أين تبدأ', 'Choose where to start')}</button></section>${ladder(S, i, n, false)}`;
  const list: Array<[boolean, string]> = !cur ? [] : cur[0] === 'pray' ? PRAYERS.map(k => [!!x[k], { f: L('الفجر', 'Fajr'), d: L('الظهر', 'Dhuhr'), a: L('العصر', 'Asr'), m: L('المغرب', 'Maghrib'), i: L('العشاء', 'Isha') }[k as 'f']]) : cur[0] === 'hab' || cur[0] === 'mix' ? [...habits().filter(h => h.d.type === 'build' && h.d.per === 'day').slice(0, 8).map(h => [met(h.d, reader(h.id), t), `${h.d.e} ${h.d.t}`] as [boolean, string]), ...(cur[0] === 'mix' ? tasksOn(t).slice(0, 6).map(k => [shareOn(k.d, t) === 1, k.d.t] as [boolean, string]) : [])] : cur[0] === 'full' ? [[score(t) === 1, `${Math.round((score(t) || 0) * 100)}%`]] : [[full5(t), L('الصلوات الخمس', 'Five prayers')], [did(cur[0] as Lv, t), cur[2]]];
  return `<section class="ch1">${ring(r, 132, 12, `<b>${num(p)}</b><small>${L(`من ${num(goal)}`, `of ${num(goal)}`)}</small>`, r >= 1 ? 'var(--gold)' : 'var(--ac)')}<div><small>${cur ? L(`المرحلة ${num(i + 1)} من 10`, `Stage ${i + 1} of 10`) : L('أتممت المراحل كلها', 'All stages done')}</small><h2>${cur ? cur[2] : L('يومك عامر', 'Your days are full')}</h2><p>${cur ? cur[3] : L('ابقَ على ما أنت عليه، والنقاط مستمرة.', 'Keep going; points continue.')}</p></div></section>
  ${cur ? `<section class="card chd"><h2>${L('شرط اليوم', 'Today')}<small>${ok(cur[0], t) ? L('تم، وأخذت 15 نقطة', 'Done, +15') : L('+15 نقطة عند إتمامه', '+15 when done')}</small></h2><div>${list.map(([o, l]) => `<span class="${o ? 'on' : ''}">${ic('check')}${esc(l)}</span>`).join('') || `<p class="mut">${L('أضف عادتين لتبدأ هذه المرحلة', 'Add two habits to begin')}</p>`}</div><u class="wk7">${Array.from({ length: NEED }, (_, j) => `<i class="${j < n ? 'on' : ''}"></i>`).join('')}</u><p class="mut">${L(`بقي ${count(NEED - n, 'يوم', 'يومان', 'أيام', 'يوماً', '')} لتنتقل`, `${NEED - n} more days to move up`)}</p></section>` : ''}
  ${r < 1 ? fillHTML(goal - p) : ''}${ladder(S, i, n, true)}<button type="button" class="btn ghost" data-a="ch-pick">${L('غيّر المرحلة', 'Change stage')}</button>`;
};
/** ما يملأ بقية اليوم: عادات جاهزة ليست عندك، بنقاطها */
const IDEAS = (): Array<['task' | 'habit', string, string, number]> => [['habit', '📖', L('قراءة كتاب', 'Read a book'), 20], ['habit', '🚶', L('المشي', 'Walk'), 20], ['habit', '💧', L('شرب الماء', 'Drink water'), 8], ['habit', '📞', L('صلة الرحم', 'Call family'), 1], ['task', '🧹', L('أرتب مكتبي عشر دقائق', 'Tidy my desk for ten minutes'), 0], ['task', '📝', L('أكتب ثلاثة أشياء لغد', 'Write three things for tomorrow'), 0], ['task', '🤲', L('أدعو لوالديّ', 'Pray for my parents'), 0], ['task', '🌳', L('أمشي خارج البيت ربع ساعة', 'Walk outside for a quarter hour'), 0]];
function fillHTML(left: number): string { const have = new Set([...habits().map(h => h.d.t), ...tasksOn(today()).map(t => t.d.t)]), xs = IDEAS().filter(x => !have.has(x[2])).slice(0, 4); return xs.length ? `<section class="card chf"><h2>${L(`املأ ما بقي: ${num(left)} نقطة`, `Fill the gap: ${num(left)} points`)}</h2><div>${xs.map(([k, e, t]) => `<button type="button" data-a="ch-add" data-v="${esc(t)}" data-k="${k}"><em>${e}</em><span><b>${esc(t)}</b><small>${k === 'habit' ? L('عادة، 10 نقاط', 'Habit, 10 pts') : L('مهمة اليوم، 13 نقطة', 'Task, 13 pts')}</small></span>${ic('plus')}</button>`).join('')}</div></section>` : ''; }
const ladder = (S: ReturnType<typeof ST>, i: number, n: number, on: boolean): string => `<section class="card chl"><h2>${L('طريق المراحل', 'The stages')}</h2><ol>${S.map(([, ico, t, w, g], j) => `<li class="${on && j < i ? 'on' : on && j === i ? 'cur' : ''}"><i>${on && j < i ? ic('check') : ic(ico)}</i><div><b>${t}</b><small>${w}</small>${on && j === i ? `<u class="wk7">${Array.from({ length: NEED }, (_, q) => `<i class="${q < n ? 'on' : ''}"></i>`).join('')}</u>` : ''}</div><em>${num(g)}</em></li>`).join('')}</ol></section>`;
export function chalTap(a: string, v: string, k: string, mk: (t: string) => Parameters<typeof put>[2] | null): void {
  if (a === 'ch-add') { if (k === 'habit') { const h = mk(v); if (h) put('habit', uid(), h as never); } else put('task', uid(), { t: v, d: today(), at: suggest(today()), p: 0, o: Date.now() }); snd.play('add'); return toast(L('صارت في يومك', 'Added to your day')); }
  const S = ST(); const s = sheet({ title: L('من أين تبدأ؟', 'Where do you start?'), cls: 'chp', html: `<p class="mut">${L('اختر أول ما لا تداوم عليه بعد. ما قبله يُحسب في يومك من الآن.', 'Pick the first thing you do not keep yet. Everything before it counts from today.')}</p><div class="opts">${S.filter(x => pref().pray !== false || EX.includes(x[0])).map(x => `<button type="button" data-a="s" data-v="${x[0]}" aria-pressed="${pref().ch?.at === x[0]}">${ic(x[1])}<span>${x[2]}<small>${x[3]}</small></span><i>${ic('check')}</i></button>`).join('')}</div>`, on: (_, b) => { const at = b.dataset.v as St, t = today(), i = LV.indexOf(at as Lv), up: Record<string, string> = {}; if (at !== 'pray') LV.slice(0, i < 0 ? LV.length : i).forEach(x => { up[x] = pref().up?.[x] || t; }); setPref({ ch: { at, on: t }, up: at === 'pray' ? {} : up }); s.close(); snd.play('day'); toast(L('بدأ التحدي. يومك الأول الآن.', 'Challenge on. Day one is now.')); } }); void all;
}
