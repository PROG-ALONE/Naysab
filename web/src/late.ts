/** أُنجز بعد وقته: متى كان ذلك حقاً، ولماذا؟ من هذين الجوابين نعرف أفضل أوقاتك ونقترح ترتيب يومك. */
import { get, log, patch, pref, setLog, setPref } from './store.ts';
import { esc, fromMins, L, mins, near, t12, today } from './util.ts';
import { $, ic, sheet, sheetOpen, snd } from './ui.ts';
export const WHY = (): Array<[string, string, string]> => [['busy', '🏃', L('انشغلت بغيره', 'Busy with something')], ['forgot', '💭', L('نسيت', 'I forgot')], ['tired', '😴', L('كنت متعباً', 'I was tired')], ['event', '🚪', L('ظرف طارئ', 'Something came up')], ['time', '🕰️', L('وقته لا يناسبني', 'The time does not suit me')], ['mood', '🌧️', L('لم أكن راغباً', 'Not in the mood')]];
export const whyName = (k: string): string => WHY().find(w => w[0] === k)?.[2] || k;
let t = 0;
export function askLate(k: 'task' | 'habit', id: string, d: string): void {
  if (pref().late === false) return; clearTimeout(t); t = window.setTimeout(() => { if (sheetOpen()) return; open_(k, id, d); }, 900);
}
function open_(k: 'task' | 'habit', id: string, d: string): void {
  const x = k === 'task' ? get('task', id) : get('habit', id); if (!x || (k === 'task' && !get('task', id)?.done)) return; const at = x.at!, n = new Date(), now = fromMins(n.getHours() * 60 + n.getMinutes()); let step = 0, v = '';
  const save = (m: number | null, why?: string): void => { if (k === 'task') patch('task', id, { on: m === null ? undefined : new Date(`${m < 0 ? today() : d}T${fromMins(Math.abs(m))}`).getTime(), why }); else if (log(id, d)) setLog(id, d, { tm: m === null ? undefined : Math.abs(m), why }); };
  const body = (): string => (step === 0 ? `<p class="lt-q">${L(`كان موعده ${near(d)} ${t12(at)}. متى أنجزته حقاً؟`, `It was set for ${near(d)}, ${t12(at)}. When did you really do it?`)}</p><div class="lt-o"><button type="button" data-a="on"><i>${ic('check')}</i><b>${L('في وقته', 'On time')}</b><small>${t12(at)}</small></button><button type="button" data-a="now"><i>${ic('late')}</i><b>${L('الآن', 'Just now')}</b><small>${t12(now)}</small></button></div><label class="cp-t"><span>${L('أو في ساعة أخرى', 'Or at another time')}</span><input type="time" id="ltm" aria-label="${L('وقت الإنجاز', 'Time done')}"></label><button type="button" class="btn ghost" data-a="set">${L('هذه الساعة', 'Use this time')}</button>` : `<p class="lt-q">${L('وما الذي أخّره؟', 'What held it back?')}</p><div class="lt-w">${WHY().map(([a, e, l]) => `<button type="button" data-a="w" data-v="${a}"><em>${e}</em>${l}</button>`).join('')}</div>`) + `<button type="button" class="link" data-a="never">${L('لا تسألني عن التأخير', 'Stop asking about late items')}</button>`;
  const s = sheet({ title: esc(x.t), cls: 'lts', html: body(), on: (a, b) => {
    if (a === 'never') { setPref({ late: false }); return s.close(); } if (a === 'on') { save(mins(at)); snd.play('pop'); return s.close(); }
    if (a === 'w') { save(v ? mins(v) : -mins(now), b.dataset.v); snd.play('pop'); return s.close(); }
    if (a === 'set') { v = $<HTMLInputElement>('#ltm', s.el)!.value; if (!v) return $<HTMLInputElement>('#ltm', s.el)!.focus(); if (Math.abs(mins(v) - mins(at)) <= 30) { save(mins(v)); return s.close(); } save(mins(v)); } else { v = ''; save(-mins(now)); } step = 1; s.render(body()); } });
}
