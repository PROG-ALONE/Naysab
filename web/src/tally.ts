/** حساب العبادة: ما فُرض وما سُنّ في اليوم، يصعد إلى الأسبوع والشهر والسنة، وبجانبه ما أنجزته.
 * الفرض 17 ركعة، والجمعة ركعتان مكان الظهر. والمتفق عليها عشر: حديث ابن عمر في صحيح البخاري. والرواتب اثنتا عشرة: صحيح مسلم 728. */
import { pref } from './store.ts';
import { fard, fardAll, jumua, prayed, raw, since } from './rise.ts';
import { sunOf } from './day.ts';
import { PRAYERS } from './sky.ts';
import { add, L, monthDays, num, today, weekStart } from './util.ts';
import { ic, pcol, ring } from './ui.ts';
import { speak } from './speak.ts';
export type TSpan = 'd' | 'w' | 'm' | 'y';
export interface Line { k: string; t: string; u: string; c: string; /** المطلوب في المدة كلها، وحتى الآن، وما أُنجز */ all: number; due: number; got: number }
const ten = (d: string): { v: number; of: number } => { const x = prayed(d), c = (k: string): number => Math.min(2, x[k] || 0); return jumua(d) ? { v: c('r1') + c('r6') + c('r4') + c('r5'), of: 8 } : { v: c('r1') + c('r2') + c('r3') + c('r4') + c('r5'), of: 10 }; };
export const spanOf = (k: TSpan, d = today()): [string, string] => (k === 'd' ? [d, d] : k === 'w' ? [weekStart(d), add(weekStart(d), 6)] : k === 'm' ? [`${d.slice(0, 7)}-01`, `${d.slice(0, 7)}-${monthDays(+d.slice(0, 4), +d.slice(5, 7) - 1)}`] : [`${d.slice(0, 4)}-01-01`, `${d.slice(0, 4)}-12-31`]);
/** ما مضى يُحسب من أول يوم سجّلت فيه، فلا يُطالَب أحد بما قبل بدايته. وأيام العذر لا تُحسب */
export function tally(a: string, b: string): Line[] {
  const t = today(), s0 = since(), n = new Date(), now = n.getHours() * 60 + n.getMinutes(), z = { s: [0, 0, 0], r: [0, 0, 0], t: [0, 0, 0], w: [0, 0, 0], v: [0, 0, 0] };
  for (let d = a; d <= b; d = add(d, 1)) {
    const x = prayed(d), ex = !!x.ex, past = d < t, on = d >= s0 && d <= t && !ex, T = ten(d), W = raw(d), S = d === t ? sunOf(d) : null, open = PRAYERS.filter(k => past || (S && (S[k] <= now || x[k])));
    if (!ex) { z.s[0] += 5; z.r[0] += PRAYERS.reduce((q, k) => q + fard(k, d), 0); z.t[0] += T.of; z.w[0] += W.of; z.v[0]++; }
    if (!on) continue; z.s[1] += open.length; z.r[1] += open.reduce((q, k) => q + fard(k, d), 0); const part = open.length / 5; z.t[1] += past ? T.of : Math.round(T.of * part); z.w[1] += past ? W.of : Math.round(W.of * part); if (past || open.length === 5) z.v[1]++;
    z.s[2] += PRAYERS.filter(k => x[k]).length; z.r[2] += fardAll(d); z.t[2] += T.v; z.w[2] += W.v; z.v[2] += x.witr ? 1 : 0;
  }
  const o = (k: keyof typeof z, t_: string, u: string, c: string): Line => ({ k, t: t_, u, c, all: z[k][0], due: Math.max(z[k][1], z[k][2] && !z[k][1] ? z[k][2] : z[k][1]), got: z[k][2] });
  return [o('s', L('الصلوات المفروضة', 'Obligatory prayers'), L('صلاة', 'prayers'), '#2F9C78'), o('r', L('ركعات الفرض', 'Fard rak‘ahs'), L('ركعة', 'rak‘ahs'), '#3E8BD8'), o('t', L('السنن المتفق عليها', 'Agreed-upon sunnah'), L('ركعة', 'rak‘ahs'), '#D98A2B'), o('w', L('السنن الرواتب', 'Regular sunnah'), L('ركعة', 'rak‘ahs'), '#9A6BD0'), o('v', L('الوتر', 'Witr'), L('ليلة', 'nights'), '#4C6FC9')];
}
const U: Record<string, [string, string]> = { s: ['صلوات', 'صلاة'], r: ['ركعات', 'ركعة'], t: ['ركعات', 'ركعة'], w: ['ركعات', 'ركعة'], v: ['ليالٍ', 'ليلة'] };
const unit = (x: Line, n: number): string => { const q = n % 100; return L(U[x.k][q >= 3 && q <= 10 ? 0 : 1], x.u); };
const pc = (x: Line): number => (x.due ? Math.min(1, x.got / x.due) : 0);
export function tallyHTML(k: TSpan): string {
  if (pref().pray === false) return ''; const [a, b] = spanOf(k), X = tally(a, b), full = b > today();
  return `<div class="card tly"><div class="tly-h"><h2>${L('ما عليك وما أنجزت', 'Required and done')}</h2><button type="button" class="rd" data-a="tly-say" aria-label="${L('اسمع الحساب', 'Listen')}">${ic('sound')}</button></div><div class="seg sm" role="group">${([['d', L('اليوم', 'Day')], ['w', L('الأسبوع', 'Week')], ['m', L('الشهر', 'Month')], ['y', L('السنة', 'Year')]] as const).map(([q, t]) => `<button type="button" data-a="tly" data-v="${q}" aria-pressed="${q === k}">${t}</button>`).join('')}</div>
  ${X.map(x => { const p = pc(x), y = x.all ? x.got / x.all : 0; return `<div class="tl1" style="--c:${x.c}">${ring(p, 58, 6, x.due ? `<b>${Math.round(p * 100)}%</b>` : '<b>—</b>', p >= 1 ? pcol(1) : x.c)}<div><b>${x.t}</b><p>${!x.due ? L('لم يدخل وقته بعد', 'Not due yet') : `<strong>${num(x.got)}</strong> ${L('من', 'of')} ${num(x.due)} ${unit(x, x.due)}`}${full && x.due ? ` <small>${L('حتى الآن', 'so far')}</small>` : ''}</p><u><i style="width:${Math.min(100, y * 100)}%"></i><q style="inset-inline-start:${x.all ? Math.min(100, (x.due / x.all) * 100) : 0}%"></q></u>${full ? `<small>${{ d: L('اليوم كاملاً', 'Whole day'), w: L('الأسبوع كاملاً', 'Whole week'), m: L('الشهر كاملاً', 'Whole month'), y: L('السنة كاملة', 'Whole year') }[k]}: ${num(x.all)} ${unit(x, x.all)}، ${L(`بلغت منها ${(y * 100).toFixed(y < 0.1 ? 1 : 0)}%`, `${(y * 100).toFixed(y < 0.1 ? 1 : 0)}% reached`)}</small>` : ''}</div></div>`; }).join('')}
  <details><summary>${L('كيف يُحسب؟', 'How it is counted')}${ic('down')}</summary><p>${L('الفرض خمس صلوات في اليوم، وهي 17 ركعة، ويوم الجمعة 15 لمن صلى الجمعة. والقصر في السفر يُحسب كما سجلته.', 'Five prayers a day, 17 rak‘ahs, 15 on Friday for those who pray Jumu‘ah.')}</p><p>${L('المتفق عليها عشر ركعات: اثنتان قبل الظهر واثنتان بعدها، واثنتان بعد المغرب، واثنتان بعد العشاء، واثنتان قبل الفجر. رواها ابن عمر، في صحيح البخاري.', 'Ten agreed-upon rak‘ahs, from Ibn Umar in Sahih al-Bukhari.')}</p><p>${L('والرواتب اثنتا عشرة: تزيد ركعتين قبل الظهر. «من صلى اثنتي عشرة ركعة في يوم وليلة بني له بهن بيت في الجنة»، صحيح مسلم 728، وتفصيلها في سنن الترمذي 415. وكلها سنن غير مفروضة.', 'Twelve regular: two more before Dhuhr. Sahih Muslim 728; detailed in Tirmidhi 415. They are sunnah, not obligatory.')}</p><p>${L('يبدأ حسابك من أول يوم سجلت فيه صلاة، وأيام العذر لا تدخل فيه.', 'Counting starts on your first logged day; excused days are left out.')}</p></details></div>`;
}
export function tallySay(k: TSpan): Promise<boolean> { const [a, b] = spanOf(k), [s, , t, w] = tally(a, b), N = { d: 'اليَوم', w: 'هَذا الأُسْبُوع', m: 'هَذا الشَّهْر', y: 'هَذِهِ السَّنَة' }[k]; return speak(L(`${N}، صَلَّيْت ${s.got} من ${s.due} صَلاة حَتّى الآن، أَيْ ${Math.round(pc(s) * 100)}%. ومِنَ السُّنَنِ المُتَّفَقِ عَلَيْها ${t.got} من ${t.due} ركعة. ومِنَ الرَّواتِب ${w.got} من ${w.due} ركعة.`, `You prayed ${s.got} of ${s.due} so far, ${Math.round(pc(s) * 100)} percent. Agreed sunnah: ${t.got} of ${t.due}. Regular sunnah: ${w.got} of ${w.due}.`)); }
