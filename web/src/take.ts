/** على خطاه: تأخذ مسار شخص كله أو محطات منه، في وقتها نفسه. ويصله أنك أخذت منه. */
import { isDemo, put, snapshot } from './store.ts';
import type { Habit } from './model.ts';
import { rpc } from './cloud.ts';
import { habits, tasksOn } from './day.ts';
import { toHabit } from './chat.ts';
import { add, clamp, count, esc, fromMins, L, t12, today, uid } from './util.ts';
import { $, ic, sheet, snd, toast, vibe } from './ui.ts';
/** محطة يمكن أخذها. h: ما يلزم لبناء العادة كما هي عنده */
export interface Stop1 { k: 't' | 'h'; t: string; m?: number; to?: number; e?: string; c?: string; /** أُنجزت عنده اليوم */ x?: number; h?: { g: number; u: string; p: Habit['per']; d: Habit['days']; s: Habit['gest']; a: number } }
export const pack = (h: Habit): Stop1['h'] => ({ g: h.goal, u: h.unit.slice(0, 20), p: h.per, d: h.days, s: h.gest, a: h.add });
const str = (x: unknown, n: number): string => String(x ?? '').slice(0, n), nn = (x: unknown, a: number, z: number): number | undefined => (Number.isFinite(Number(x)) && x !== null && x !== undefined ? clamp(Number(x), a, z) : undefined);
/** بيانات جاءت من جهاز آخر: لا يدخل منها إلا ما نعرف شكله */
export const tidy = (xs: unknown): Stop1[] => (Array.isArray(xs) ? xs : []).slice(0, 40).flatMap(x => { const t = str(x?.t, 80).trim(); if (!t) return []; const o: Stop1 = { k: x.k === 'h' ? 'h' : 't', t, m: nn(x.m, 0, 1439), to: nn(x.to, 0, 1439), e: str(x.e, 8), c: /^#[0-9a-f]{6}$/i.test(x.c) ? x.c : '#2FA7A0', x: x.x ? 1 : 0 }; if (o.k === 'h' && x.h) { const d = x.h.d, w = (d && ['all', 'wd', 'nw', 'md', 'x', 'nm', 'nx', 'xd'].includes(d.k) && JSON.stringify(d).length < 160 ? d : { k: 'all' }) as Habit['days']; o.h = { g: nn(x.h.g, 0, 1e6) ?? 1, u: str(x.h.u, 20), p: ['week', 'month'].includes(x.h.p) ? x.h.p : 'day', d: w, s: ['pad', 'add'].includes(x.h.s) ? x.h.s : 'done', a: nn(x.h.a, 0, 1e6) ?? 1 }; } return [o]; });
export const stopRow = (x: Stop1): string => `<i style="--c:${x.c || '#2FA7A0'}">${x.k === 'h' ? esc(x.e || '🌟') : ic('task')}</i><span><b>${esc(x.t)}</b><small>${[x.k === 'h' ? L('عادة', 'Habit') : L('مهمة', 'Task'), x.m !== undefined ? t12(fromMins(x.m)) : '', x.h && x.h.g > 1 ? `${x.h.g} ${esc(x.h.u)}` : ''].filter(Boolean).join('، ')}</small></span>`;
/** id: صاحبها، وfrom: من الصدارة أم من الأهل */
export function takeSheet(name: string, id: string, from: 'board' | 'family', xs: Stop1[], only = -1): void {
  const t = today(), have = new Set([...habits().map(h => h.d.t), ...tasksOn(t).map(k => k.d.t)]), on = new Set(xs.map((_, i) => i).filter(i => (only < 0 ? !have.has(xs[i].t) : i === only)));
  const body = (): string => `<p class="mut">${L('تأتي إلى يومك في أوقاتها نفسها، وتعدّلها بعد ذلك كما تشاء.', 'They land in your day at the same times. Change them as you like.')}</p><div class="tkx">${xs.map((x, i) => `<button type="button" data-a="x" data-v="${i}" aria-pressed="${on.has(i)}">${stopRow(x)}${have.has(x.t) ? `<small class="pill">${L('عندك', 'You have it')}</small>` : ''}<u>${ic('check')}</u></button>`).join('')}</div><button type="button" class="btn" data-a="ok" ${on.size ? '' : 'disabled'}>${on.size ? L(`خذ ${count(on.size, 'محطة واحدة', 'محطتين', 'محطات', 'محطة', '')}`, `Take ${on.size}`) : L('اختر محطة', 'Pick a stop')}</button>`;
  const s = sheet({ title: L(`من مسار ${esc(name)}`, `From ${esc(name)}’s road`), cls: 'tks', html: body(), on: (a, b) => {
    if (a === 'x') { const i = +b.dataset.v!; on.has(i) ? on.delete(i) : on.add(i); snd.play('tick'); return s.render(body()); }
    const n = new Date(), now = n.getHours() * 60 + n.getMinutes(), ids: string[] = [], what: string[] = []; let late = 0;
    for (const i of [...on].sort((p, q) => p - q)) { const x = xs[i], k = uid(), at = x.m === undefined ? undefined : fromMins(x.m); if (x.k === 'h') { const g = toHabit({ t: x.t, goal: x.h?.g ?? 1, unit: x.h?.u, said: !!x.h }); if (!put('habit', k, { ...g, e: x.e || g.e, c: x.c || g.c, at, ...(x.h ? { goal: x.h.g, unit: x.h.u || g.unit, per: x.h.p, days: x.h.d, gest: x.h.s, add: x.h.a } : {}), from: t, o: Date.now() + i })) return; } else { const past = x.m !== undefined && x.m < now - 10; if (past) late++; if (!put('task', k, { t: x.t, d: past ? add(t, 1) : t, at, to: x.to !== undefined && x.m !== undefined && x.to > x.m ? fromMins(x.to) : undefined, p: 0, o: Date.now() + i })) return; } ids.push(k); what.push(x.t); }
    s.close(); vibe(); snd.play('add'); void snapshot; toast(late ? L(`أُضيفت. ما فات وقته اليوم صار لغد (${late})`, `Added. ${late} already past, moved to tomorrow`) : L('سارت إلى يومك', 'Added to your day'), undefined, 'road'); if (!isDemo()) void rpc('mh_took', { p_kind: from, p_id: id, p_what: what }).catch(() => {}); } }); void $;
}
