/** المختبر: تقارير مصورة لأي مدة وأي قسم، ونمط أيامك، وبياناتك الخام. */
import { all, exportAll, fileName, pref, setPref } from './store.ts';
import { points, prayed, score, sleepLen, sleepOf, dueOn, habits } from './day.ts';
import { adopt, morning, rhythmHTML } from './rhythm.ts';
import { PRAYERS } from './sky.ts';
import { met } from './habit.ts';
import { reader } from './store.ts';
import { facts } from './facts.ts';
import { CH, CW, drawCard, has, label, pdf, SECS, words, type Sec } from './cards.ts';
import { add, addMonths, diff, esc, L, monthDays, today, weekStart } from './util.ts';
import { $, $$, chips, ic, sheet, snd, toast } from './ui.ts';
type Per = 'w' | 'm' | 'q' | 'y' | 'x';
let per: Per = 'm', a0 = '', b0 = '', tab: 'rep' | 'way' | 'raw' = 'rep', off = new Set<Sec>(), len = 365; void len;
const span = (d: string, k: Per): [string, string] => { if (k === 'w') { const a = weekStart(d); return [a, add(a, 6)]; } const y = +d.slice(0, 4), m = +d.slice(5, 7) - 1; if (k === 'm') return [`${d.slice(0, 7)}-01`, `${d.slice(0, 7)}-${monthDays(y, m)}`]; if (k === 'q') { const a = addMonths(`${d.slice(0, 7)}-01`, -2); return [a, `${d.slice(0, 7)}-${monthDays(y, m)}`]; } return [`${y}-01-01`, `${y}-12-31`]; };
const move = (n: number): void => { if (per === 'x') { const k = diff(a0, b0) + 1; a0 = add(a0, n * k); b0 = add(b0, n * k); return; } const x = per === 'w' ? add(a0, 7 * n) : addMonths(per === 'q' ? b0.slice(0, 8) + '01' : a0, per === 'm' ? n : per === 'q' ? 3 * n : 12 * n); [a0, b0] = span(x, per); };
interface R { d: string; s: number | null; p: number; pr: number; sl: number | null; nap: number; t: number; tn: number }
const rows = (): R[] => Array.from({ length: 365 }, (_, i) => add(today(), i - 364)).map(d => ({ d, s: score(d), p: points(d).all, pr: PRAYERS.filter(k => prayed(d)[k]).length, sl: sleepLen(sleepOf(d)), nap: sleepOf(d)?.nap || 0, t: dueOn(d).filter(x => x.d.done).length, tn: dueOn(d).length }));
const secs = (): Array<[Sec, string]> => SECS().filter(s => has(s[0], facts(a0, b0)));
function body(): string {
  if (!a0) [a0, b0] = span(today(), per); const head = `<div class="seg" role="group">${([['rep', L('تقاريرك', 'Reports')], ['way', L('نمطك', 'Your rhythm')], ['raw', L('بياناتك', 'Your data')]] as const).map(([k, l]) => `<button type="button" data-a="lt" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>`;
  if (tab === 'way') return head + rhythmHTML();
  if (tab === 'raw') return `${head}<p class="mut">${L('ملفات للحفظ أو للعمل عليها في برنامج آخر. بياناتك لك، وتخرج متى شئت.', 'Files to keep or use elsewhere. Your data is yours.')}</p><div class="fc">${([['csv', 'down2', L('أيامي في سنة، لبرنامج Excel', 'My year of days, for Excel')], ['csv2', 'down2', L('مهامي وعاداتي، لبرنامج Excel', 'Tasks and habits, for Excel')], ['json', 'copy', L('نسخة كاملة أسترجعها لاحقاً', 'Full copy to restore later')]] as const).map(([k, i, t]) => `<button type="button" class="rw" data-a="x-${k}">${ic(i)}<span>${t}</span>${ic('fwd', 'dir')}</button>`).join('')}</div>`;
  const S = secs(), on = S.filter(s => !off.has(s[0]));
  return `${head}${chips('lp', [['w', L('أسبوع', 'Week')], ['m', L('شهر', 'Month')], ['q', L('3 أشهر', '3 months')], ['y', L('سنة', 'Year')], ['x', L('مدة أختارها', 'Custom')]], per, 'scroll')}${per === 'x' ? `<div class="row2 t2"><label><small>${L('من', 'From')}</small><input type="date" id="la" max="${today()}" value="${a0}"></label><label><small>${L('إلى', 'To')}</small><input type="date" id="lb" max="${today()}" value="${b0}"></label></div>` : ''}
  <div class="mv2 rp"><button type="button" class="rb sm" data-a="lm" data-v="-1" aria-label="${L('السابق', 'Previous')}">${ic('back', 'dir')}</button><b>${label(a0, b0)}</b><button type="button" class="rb sm" data-a="lm" data-v="1" ${b0 >= today() ? 'disabled' : ''} aria-label="${L('التالي', 'Next')}">${ic('fwd', 'dir')}</button></div>
  <div class="chips ls" role="group" aria-label="${L('أقسام التقرير', 'Report sections')}">${S.map(([k, l]) => `<button type="button" data-a="ls" data-v="${k}" aria-pressed="${!off.has(k)}">${l}</button>`).join('')}</div>
  <div class="lcs">${on.map(([k, l]) => `<figure><canvas data-card="${k}" width="${CW}" height="${CH}" role="img" aria-label="${esc(l)}"></canvas><button type="button" class="one" data-a="one" data-v="${k}" aria-label="${L(`حفظ بطاقة ${l}`, `Save ${l}`)}">${ic('down2')} ${l}</button></figure>`).join('')}</div><p class="sr">${words(facts(a0, b0)).map(esc).join(' ')}</p>
  <div class="lx"><button type="button" class="btn" data-a="pdf">${ic('memo')} ${L('ملف PDF', 'PDF file')}</button><button type="button" class="btn ghost" data-a="png">${ic('send')} ${L('شارك الصور', 'Share images')}</button></div>`;
}
const down = (b: Blob, n: string): void => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(L('حُفظ الملف', 'File saved')); };
/** Excel يقرأ العربية من CSV إذا بدأ بعلامة UTF-8. وما يبدأ بـ = أو + قد يُنفَّذ كمعادلة، فنعطله */
export const csv = (h: string[], xs: Array<Array<string | number>>): string => '\ufeff' + [h, ...xs].map(r => r.map(c => { let s = String(c ?? ''); if (typeof c === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
function out(k: string): void {
  const t = today(); if (k === 'json') return down(new Blob([exportAll()], { type: 'application/json' }), fileName());
  if (k === 'csv') return down(new Blob([csv([L('التاريخ', 'Date'), L('النسبة', 'Percent'), L('النقاط', 'Points'), L('الصلوات', 'Prayers'), L('المهام المنجزة', 'Tasks done'), L('كل المهام', 'Tasks'), L('النوم بالدقائق', 'Sleep min'), L('القيلولة بالدقائق', 'Nap min')], rows().map(x => [x.d, x.s === null ? '' : Math.round(x.s * 100), x.p, x.pr, x.t, x.tn, x.sl ?? '', x.nap]))], { type: 'text/csv;charset=utf-8' }), `naysab-days-${t}.csv`);
  if (k === 'csv2') return down(new Blob([csv([L('النوع', 'Type'), L('الاسم', 'Name'), L('التاريخ', 'Date'), L('الوقت', 'Time'), L('الحالة', 'Status'), L('القيمة', 'Value'), L('الوحدة', 'Unit')], [...all('task').map(x => [L('مهمة', 'Task'), x.d.t, x.d.d || '', x.d.at || '', x.d.done ? L('منجزة', 'Done') : L('باقية', 'Open'), '', ''] as Array<string | number>), ...habits().flatMap(h => { const v = reader(h.id); return all('log').filter(l => l.d.h === h.id && !l.d.skip).map(l => [L('عادة', 'Habit'), h.d.t, l.d.d, '', met(h.d, v, l.d.d) ? L('منجزة', 'Done') : L('جزء', 'Partial'), l.d.v, h.d.unit] as Array<string | number>); })])], { type: 'text/csv;charset=utf-8' }), `naysab-items-${t}.csv`);
}
const share = async (fs: File[], name: string): Promise<void> => { if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: fs })) { try { await navigator.share({ files: fs }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } } fs.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); }, i * 350)); toast(fs.length > 1 ? L('حُفظت البطاقات', 'Cards saved') : L('حُفظ', 'Saved')); void name; };
const blob = (c: HTMLCanvasElement): Promise<Blob> => new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(Error('png'))), 'image/png'));
export function lab(d?: { a: string; b: string }): void {
  if (d) { tab = 'rep'; a0 = d.a; b0 = d.b; const k = (['w', 'm', 'y'] as Per[]).find(p => span(d.a, p).join() === `${d.a},${d.b}`); per = k || 'x'; }
  const paint = (): void => { void document.fonts.ready.then(() => { const f = facts(a0, b0); $$<HTMLCanvasElement>('[data-card]', s.el).forEach((c, i) => setTimeout(() => { if (c.isConnected) { drawCard(c, c.dataset.card as Sec, f, pref().board || ''); c.classList.add('ok'); } }, i * 40)); }); };
  const re = (): void => { s.render(body()); paint(); }, cs = (): HTMLCanvasElement[] => $$<HTMLCanvasElement>('[data-card]', s.el), nm = (): string => `naysab-${a0}-${b0}`;
  const s = sheet({ title: L('المختبر', 'Lab'), full: true, cls: 'set labs', html: body(), input: e => { const t = e.target as HTMLInputElement; if (e.type !== 'change' || !t.value) return; if (t.id === 'la') a0 = t.value; if (t.id === 'lb') b0 = t.value; if (a0 > b0) [a0, b0] = [b0, a0]; if (t.id === 'la' || t.id === 'lb') re(); }, on: async (a, b) => { const v = b.dataset.v || '';
    if (a === 'lt') { tab = v as 'rep'; return re(); } if (a === 'lp') { per = v as Per; if (per === 'x') { a0 = add(today(), -13); b0 = today(); } else [a0, b0] = span(b0 > today() ? today() : b0, per); return re(); } if (a === 'lm') { move(+v); return re(); } if (a === 'ls') { off.has(v as Sec) ? off.delete(v as Sec) : off.add(v as Sec); if (!secs().some(x => !off.has(x[0]))) off.delete(v as Sec); return re(); }
    if (a === 'adopt') { adopt(); return re(); } if (a === 'morn') return morning(re); if (a.startsWith('x-')) return out(a.slice(2));
    try { if (a === 'one') { const c = $<HTMLCanvasElement>(`[data-card="${v}"]`, s.el)!; await share([new File([await blob(c)], `${nm()}-${v}.png`, { type: 'image/png' })], v); } else if (a === 'png') await share(await Promise.all(cs().map(async (c, i) => new File([await blob(c)], `${nm()}-${i + 1}.png`, { type: 'image/png' }))), ''); else if (a === 'pdf') await share([new File([await pdf(cs())], `${nm()}.pdf`, { type: 'application/pdf' })], ''); snd.play('done'); } catch { toast(L('تعذّر الحفظ. حاول ثانية.', 'Could not save.')); } } }); paint(); void $; void setPref;
}
