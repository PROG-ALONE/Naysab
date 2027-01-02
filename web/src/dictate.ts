/** ميكروفون صغير في خانات الكتابة الطويلة: يُضيف ما تقوله إلى ما كتبت. */
import { canListen, listen, type Ear } from './voice.ts';
import { hush, wakeVoice, warmUp } from './speak.ts';
import { ic, snd, toast } from './ui.ts';
import { L } from './util.ts';
const WHERE = '#memo,#tn,#sc-m,#gs,textarea[data-q]';
let ear: Ear | null = null, on: HTMLElement | null = null;
const off = (): void => { ear = null; on?.classList.remove('on', 'wait'); on?.style.removeProperty('--lv'); on = null; };
export function micFor(root: ParentNode): void { if (!canListen()) return; root.querySelectorAll<HTMLTextAreaElement>(WHERE).forEach(t => { if (t.dataset.dk || t.readOnly || t.tagName !== 'TEXTAREA') return; t.dataset.dk = '1'; const w = document.createElement('span'); w.className = 'dk'; t.replaceWith(w); const b = document.createElement('button'); b.type = 'button'; b.className = 'dkb'; b.setAttribute('aria-label', L('اكتب بصوتك', 'Dictate')); b.innerHTML = ic('mic'); w.append(t, b);
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (ear && on === b) { ear.stop(); return; } ear?.cancel(); off(); hush(); wakeVoice(); warmUp(); on = b; b.classList.add('on'); snd.play('rec'); const had = t.value.trim(), put = (x: string): void => { t.value = (had ? had + ' ' : '') + x; t.dispatchEvent(new Event('input', { bubbles: true })); }; let real = false; ear = listen({ live: x => { if (x && !/^(أسمعك|Listening)/.test(x)) { real = true; put(x); } }, level: v => b.style.setProperty('--lv', v.toFixed(2)), think: () => b.classList.add('wait'), done: x => { put(x); t.dispatchEvent(new Event('change', { bubbles: true })); snd.play('recoff'); off(); }, fail: m => { if (!real) toast(m); off(); } }); if (!ear) off(); }); }); }
export function watchMic(): void { let q = 0; new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length) && !q) q = requestAnimationFrame(() => { q = 0; micFor(document); }); }).observe(document.body, { childList: true, subtree: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) { ear?.cancel(); off(); } }); }
