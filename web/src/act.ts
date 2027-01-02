/** أفعال المستخدم على البيانات، كل فعل مع تراجع. */
import { all, del, get, log, logId, patch, pref, put, reader, setLog, setPref, snapshot } from './store.ts';
import type { Habit, Renew, Task } from './model.ts';
import { met, periodStart } from './habit.ts';
import { add, addMonths, dow, L, mins, num, today, uid } from './util.ts';
import { confetti, fx, keypad, memoSheet, toast, vibe } from './ui.ts';
import { habitScore, lateBy, score, SLACK, slotOn } from './day.ts';
import { askLate } from './late.ts';
import { cue } from './speak.ts';
fx.snd = () => pref().snd !== false; fx.fun = () => pref().fun !== false; fx.pre = u => pref().pre?.[u] || [];
fx.keep = (u, n) => { const p = { ...pref().pre }; p[u] = [...(p[u] || []), n].sort((a, b) => a - b).slice(-6); setPref({ pre: p }); };
const party = (before: number | null, d: string): void => { if (d === today() && (before ?? 0) < 1 && score(d) === 1) { confetti(); toast(L('أكملت يومك كله', 'Your whole day is done')); setTimeout(() => void cue('day'), 700); } };

export function taskDone(id: string): void { if (id.includes('~')) return;
  const t = get('task', id); if (!t) return; if (t.amt && !t.done && (t.val || 0) < t.amt) return amtPad(id); const was = score(today()), ids = [id], nid = uid(); if (t.rep) ids.push(nid); if (t.goal) ids.push(t.goal); const back = snapshot(ids);
  if (t.done) { if (patch('task', id, { done: undefined, on: undefined, why: undefined })) mark(id, t, false); return; }
  if (!patch('task', id, { done: Date.now(), sub: t.sub?.map(s => ({ ...s, x: s.x || Date.now() })) })) return; mark(id, t, true); vibe();
  // المتكررة: ننشئ الموعد التالي، ونتجاوز ما فات منه
  if (t.rep && t.d) { const wd = t.rep === 'w' && t.wd?.length ? t.wd : null, nx = (x: string): string => { if (wd) { let y = add(x, 1); for (let i = 0; i < 7 && !wd.includes(dow(y)); i++) y = add(y, 1); return y; } return t.rep === 'd' ? add(x, 1) : t.rep === 'w' ? add(x, 7) : addMonths(x, 1, t.day || +t.d!.slice(8)); }; let n = nx(t.d); while (n < today()) n = nx(n); put('task', nid, { ...t, u: undefined, d: n, day: t.day || +t.d.slice(8), done: undefined, on: undefined, why: undefined, sub: t.sub?.map(s => ({ t: s.t })) }); }
  toast(L('أُنجزت', 'Done'), back); party(was, t.d || ''); const l = lateBy(get('task', id)!); if (l !== null && l > SLACK) askLate('task', id, t.d!);
}
/** القسم يكتمل حين تكتمل كل دروسه، أو حين تكون هذه المهمة هي القسم نفسه */
function mark(id: string, t: Task, on: boolean): void { const g = t.goal && get('goal', t.goal), s = g && g.steps.find(x => x.i === t.step); if (!g || !s) return; const sib = all('task').filter(x => x.d.goal === t.goal && x.d.step === t.step), full = s.task === id || (sib.length > 1 && sib.every(x => x.d.done)); if (on ? full && !s.x : !!s.x) patch('goal', t.goal!, { steps: g.steps.map(x => (x.i === t.step ? { ...x, x: on ? Date.now() : undefined } : x)) }); }
export function subDone(id: string, i: number): void { const t = get('task', id); if (!t?.sub) return; const sub = t.sub.map((s, k) => (k === i ? { ...s, x: s.x ? undefined : Date.now() } : s)); if (patch('task', id, { sub }) && !t.done && sub.every(s => s.x)) taskDone(id); }
export function stepDone(gid: string, sid: string): void { const g = get('goal', gid), s = g?.steps.find(x => x.i === sid); if (!g || !s) return; const on = !s.x, t = s.task && get('task', s.task); if (!patch('goal', gid, { steps: g.steps.map(x => (x.i === sid ? { ...x, x: on ? Date.now() : undefined } : x)) })) return; if (t) patch('task', s.task!, { done: on ? Date.now() : undefined }); if (on) { vibe(); if (g.steps.every(x => x.i === sid || x.x)) { confetti(); toast(L(`وصلت إلى هدفك: ${g.t}`, `Goal reached: ${g.t}`)); setTimeout(() => void cue('goal'), 700); } } }

const after = (h: Habit, id: string, d: string, wasMet: boolean, was: number | null): void => {
  const ok = met(h, reader(id), d); if (ok && !wasMet) { vibe([10, 40, 14]); const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), l = log(id, d)!; if (l.tm === undefined && d === today()) setLog(id, d, { tm: m }); if (h.memo) setTimeout(() => memoFor(id, d, true), 350); else if (h.at && h.type === 'build' && l.tm === undefined && (d < today() || m - mins(h.at) > SLACK)) askLate('habit', id, d); }
  if (d === today() && (was ?? 0) < 1 && habitScore(d) === 1 && ok && !wasMet) confetti();
};
export function habitSet(id: string, d: string, v: number, note = true): void {
  const h = get('habit', id); if (!h) return; if (d > today()) return toast(L('هذا اليوم لم يأتِ بعد', 'That day has not come yet'));
  const was = habitScore(d), m = met(h, reader(id), d), back = snapshot([logId(id, d)]); if (!setLog(id, d, { v: Math.max(0, Math.round(v * 100) / 100), skip: undefined })) return; if (note) toast(L('سُجّلت', 'Logged'), back); after(h, id, d, m, was);
}
export const habitAdd = (id: string, d: string, n: number): void => habitSet(id, d, (log(id, d)?.v || 0) + n);
/** يكمل ما بقي من هدف الفترة. عادة الترك: يسجل أنه التزم. */
export function habitFull(id: string, d: string): void { const h = get('habit', id); if (!h) return; if (h.type === 'quit') return habitSet(id, d, log(id, d)?.v || 0); let before = 0; if (h.per !== 'day') for (let x = periodStart(h, d); x < d; x = add(x, 1)) before += log(id, x)?.v || 0; habitSet(id, d, Math.max(log(id, d)?.v || 0, h.goal - before)); }
export function habitQuick(id: string, d: string): void { const h = get('habit', id); if (!h) return; if (h.type === 'quit' || h.gest === 'done') habitFull(id, d); else if (h.gest === 'pad') habitPad(id, d); else habitAdd(id, d, h.add || 1); }
export function habitPad(id: string, d: string): void { const h = get('habit', id); if (h) keypad(h.t, h.unit, '', n => { if (n > 0) habitAdd(id, d, n); }, h.c); }
export function habitSkip(id: string, d: string): void { const back = snapshot([logId(id, d)]); if (setLog(id, d, { skip: true, v: 0 })) toast(L('تخطّيتها اليوم، وسلسلتك محفوظة', 'Skipped today; your streak is safe'), back); }
export function habitReset(id: string, d: string): void { const back = snapshot([logId(id, d)]); if (del('log', logId(id, d))) toast(L('أُعيدت إلى الصفر', 'Reset'), back); }
export function memoFor(id: string, d: string, auto = false): void { const h = get('habit', id), l = log(id, d); if (!h) return; memoSheet(`${h.e} ${h.t}`, l?.memo || '', l?.mood || '', (t, m) => { if (t === ' never') { patch('habit', id, { memo: false }); return; } if (t !== (l?.memo || '') || m !== (l?.mood || '')) setLog(id, d, { memo: t || undefined, mood: m || undefined }); }, h.c, auto ? `<button type="button" class="link" data-a="never">${L('لا تسألني بعد الإنجاز في هذه العادة', 'Do not ask again for this habit')}</button>` : ''); }

export function sleepMark(d: string, k: 'bed' | 'wake', at: number | undefined): void { const id = 's:' + d; put('sleep', id, { ...get('sleep', id), d, [k]: at }); }
export const nextDate = (s: Renew, from = s.next): string => (s.k === 'w' ? add(from, 7 * s.n) : addMonths(from, (s.k === 'y' ? 12 : 1) * s.n, s.day));
export function renewed(id: string): void { const s = get('sub', id); if (!s) return; const back = snapshot([id]); let n = nextDate(s); while (n <= today()) n = nextDate(s, n); if (patch('sub', id, { next: n })) { vibe(); toast(L('جُدّد، وسأذكّرك بالموعد القادم', 'Renewed. I will remind you next time'), back); } }
/** موعد بعينه من مواعيد العادة: يضيء وحده */
export function habitSlot(key: string, d: string): void { const [id, k] = key.split('~'), i = +k, h = get('habit', id), l = log(id, d); if (!h) return; const n = h.ats?.length || 1, one = h.goal / n, on = Array.from({ length: n }, (_, j) => j).filter(j => slotOn(l, j)), sl = on.includes(i) ? on.filter(j => j !== i) : [...on, i].sort(); habitSet(id, d, sl.length * one, false); setLog(id, d, { sl }); if (!on.includes(i)) vibe(); }
/** كم أُنجز من مهمة لها كمية. اكتمالها ينجزها، وما دونه يُحسب بنسبته */
export function taskAmt(id: string, n: number): void { const t = get('task', id); if (!t?.amt) return; const back = snapshot([id]), v = Math.max(0, Math.round(n * 100) / 100); if (v >= t.amt) { patch('task', id, { val: v }); if (!t.done) taskDone(id); return; } if (patch('task', id, { val: v, done: undefined, on: undefined })) { vibe(); toast(L(`سُجّل ${num(v)} من ${num(t.amt)} ${t.unit || ''}`, `${num(v)} of ${num(t.amt)} ${t.unit || ''}`), back); } }
export function amtPad(id: string): void { const t = get('task', id); if (t?.amt) keypad(t.t, t.unit || '', t.val || '', n => taskAmt(id, n), '#E8912D', [Math.round(t.amt / 2), t.amt]); }
