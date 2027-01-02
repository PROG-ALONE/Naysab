/** عند وصول وقت محطة على المسار (صلاة، مهمة، عادة، ذكر): يُنطق اسمها ويظهر شريط جميل، مرة واحدة لكل محطة.
 * الإشعار على الهاتف يأتي من الخادم (remind.ts + sw.js). هذا للنطق داخل التطبيق حين يكون مفتوحاً. */
import { isDemo } from './store.ts';
import { type Stop, stops } from './day.ts';
import { nowM } from './path.ts';
import { speak, speaking, voiceOn, wakeVoice, warmUp } from './speak.ts';
import { ic, snd, vibe } from './ui.ts';
import { L, t12, today } from './util.ts';

const KEY = (d: string): string => 'mh_said:' + d;
const said = (d: string): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(KEY(d)) || '[]') as string[]); } catch { return new Set(); } };
const keep = (d: string, s: Set<string>): void => { try { localStorage.setItem(KEY(d), JSON.stringify([...s].slice(-80))); for (const k of Object.keys(localStorage)) if (k.startsWith('mh_said:') && k !== KEY(d)) localStorage.removeItem(k); } catch { /* */ } };
const SAY: Record<string, [string, string]> = { pray: ['حانَ وَقتُ', 'Time for'], deen: ['حانَ وَقتُ', 'Time for'], wake: ['', ''], bed: ['', ''] };

let banner: HTMLElement | null = null, hideT = 0;
function show(x: Stop): void {
  banner?.remove(); const e = document.createElement('div'); e.className = 'arv'; e.style.setProperty('--c', x.c || '#2F9C78'); e.setAttribute('role', 'alert');
  const emoji = !!x.e && !/^[a-z0-9-]+$/i.test(x.e), glyph = emoji ? `<span class="arv-e">${x.e}</span>` : ic(x.e && /^[a-z0-9-]+$/i.test(x.e) ? x.e : 'flag');
  e.innerHTML = `<span class="arv-i">${glyph}</span><div class="arv-t"><b>${x.time ? t12(x.time) : L('الآن', 'Now')}</b><span>${x.t}</span></div>${x.k === 'bed' || x.k === 'wake' ? '' : `<button type="button" class="arv-go" data-a="tick" data-k="${x.k}" data-id="${x.id}">${L('سجّلها', 'Log it')}</button>`}<button type="button" class="arv-x" data-a="arv-x" aria-label="${L('إغلاق', 'Close')}">${ic('x')}</button>`;
  document.body.append(e); banner = e; requestAnimationFrame(() => e.classList.add('on'));
  const close = (): void => { e.classList.remove('on'); setTimeout(() => { if (banner === e) banner = null; e.remove(); }, 400); };
  e.addEventListener('click', () => { clearTimeout(hideT); setTimeout(close, 60); });
  clearTimeout(hideT); hideT = window.setTimeout(close, 9000);
  snd.play('open'); vibe([60, 40, 60]);
  if (voiceOn() && !speaking()) { wakeVoice(); warmUp(); const [a, en] = SAY[x.k] || ['حانَ وَقتُ', 'Time for']; void speak(L(`${a} ${x.t}`.trim(), `${en} ${x.t}`.trim())); }
}

/** تُستدعى كل دقيقة وعند العودة للتطبيق: تنطق ما وصل وقته للتو، وتسجّل ما مضى بصمت */
export function checkArrivals(): void {
  if (isDemo()) return; const d = today(), now = nowM(), s = said(d); let changed = false, fire: Stop | null = null;
  for (const x of stops(d)) { if (!x.time || x.done || x.m > now) continue; const key = x.k + ':' + x.id; if (s.has(key)) continue; s.add(key); changed = true; if (now - x.m <= 2 && !fire) fire = x; }
  if (changed) keep(d, s); if (fire && !document.hidden) show(fire);
}
export const closeArrival = (): void => { banner?.querySelector<HTMLElement>('.arv-x')?.click(); };
