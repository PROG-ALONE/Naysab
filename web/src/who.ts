/** من يمشي في مسارك: الجنس والعمر واللباس، بمعاينة حية. */
import { pref, setPref } from './store.ts';
import { ageOf, CLOTH, colOf, drawHero, heroReady, SKINS, stageOf, type Who } from './hero.ts';
import { L } from './util.ts';
import { $, calm, chips, ic, sheet } from './ui.ts';
export const who = (): Who => pref().who || { g: 'm' };
let W: Who = { g: 'm' };
const yr = new Date().getFullYear();
/** شخصيات جاهزة تختار منها، ثم تعدّل اللون والعمر إن أردت */
export const FOLK = (): Array<[string, string, Who]> => { const y = (n: number): number => yr - n; return [['a1', L('شاب', 'Young man'), { g: 'm', y: y(28), fit: 'a', col: CLOTH[1], sk: 1 }], ['a2', L('شابة', 'Young woman'), { g: 'f', y: y(27), fit: 'a', col: CLOTH[2], sk: 1 }], ['a3', L('بالدشداشة', 'In a thobe'), { g: 'm', y: y(40), fit: 'b', col: CLOTH[6], sk: 2 }], ['a4', L('بالعباءة', 'In an abaya'), { g: 'f', y: y(38), fit: 'b', col: CLOTH[7], sk: 1 }], ['a5', L('طالب', 'Student boy'), { g: 'm', y: y(15), col: CLOTH[0], sk: 0 }], ['a6', L('طالبة', 'Student girl'), { g: 'f', y: y(15), col: CLOTH[3], sk: 0 }], ['a7', L('ولد', 'Boy'), { g: 'm', y: y(8), fit: 'a', col: CLOTH[4], sk: 1 }], ['a8', L('بنت', 'Girl'), { g: 'f', y: y(8), col: CLOTH[3], sk: 1 }], ['a9', L('جدّ', 'Grandfather'), { g: 'm', y: y(68), col: CLOTH[6], sk: 2 }], ['b1', L('جدّة', 'Grandmother'), { g: 'f', y: y(66), col: CLOTH[7], sk: 2 }], ['b2', L('موظف', 'Office man'), { g: 'm', y: y(35), fit: 'a', col: CLOTH[7], sk: 2 }], ['b3', L('موظفة', 'Office woman'), { g: 'f', y: y(33), fit: 'a', col: CLOTH[0], sk: 2 }]]; };
const same = (a: Who, b: Who): boolean => a.g === b.g && stageOf(ageOf(a)) === stageOf(ageOf(b)) && (a.fit ?? 'a') === (b.fit ?? 'a') && colOf(a) === colOf(b);
let more = false;
function paintFolk(): void { document.querySelectorAll<HTMLCanvasElement>('.whg canvas').forEach(c => { const w = FOLK().find(x => x[0] === c.dataset.f)![2], k = Math.min(2, devicePixelRatio || 1); c.width = 78 * k; c.height = 96 * k; void heroReady(w).then(() => { if (!c.isConnected) return; const g = c.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0); drawHero(g, 39, 90, 78, w, { ph: 0.9, sp: 1, dir: document.dir === 'rtl' ? -1 : 1, cheer: 0, night: 0, t: 0 }); }); }); }
export function whoHTML(): string {
  requestAnimationFrame(paintFolk); const top = `<div class="whg" role="group" aria-label="${L('اختر شخصيتك', 'Pick your character')}">${FOLK().map(([k, n, w]) => `<button type="button" data-a="w-k" data-v="${k}" aria-pressed="${same(W, w)}"><canvas data-f="${k}" aria-hidden="true"></canvas>${n}</button>`).join('')}</div>`;
  return `${top}<button type="button" class="link" data-a="w-m">${more ? L('أخفِ التعديل', 'Hide editing') : L('عدّل العمر واللون والبشرة', 'Edit age, colour and skin')}</button>${more ? whoMore() : ''}`;
}
function whoMore(): string {
  const a = ageOf(W), s = stageOf(a), fit = W.fit ?? 'a';
  return `<div class="wp"><canvas id="wpv" aria-hidden="true"></canvas></div>${chips('w-g', [['m', L('ذكر', 'Male')], ['f', L('أنثى', 'Female')]], W.g, 'two')}
  <label class="f"><span>${L('العمر', 'Age')}</span><input id="wa" type="number" inputmode="numeric" min="3" max="100" value="${W.y ? a : ''}" placeholder="30"></label>
  ${s === 'adult' || (s === 'kid' && W.g === 'm') ? `<div class="f"><span>${L('اللباس', 'Clothing')}</span>${chips('w-f', W.g === 'm' ? [['a', L('قميص', 'Shirt')], ['b', L('دشداشة', 'Thobe')]] : [['a', L('ثوب طويل', 'Long dress')], ['b', L('عباءة', 'Abaya')]], fit)}</div>` : ''}
  <div class="f"><span>${L('لون اللباس', 'Clothing colour')}</span><div class="wc">${CLOTH.map(c => `<button type="button" data-a="w-c" data-v="${c}" style="--c:${c}" aria-pressed="${colOf(W) === c}" aria-label="${c}">${ic('check')}</button>`).join('')}</div></div>
  <div class="f"><span>${L('لون البشرة', 'Skin tone')}</span><div class="wc">${SKINS.map((c, i) => `<button type="button" data-a="w-s" data-v="${i}" style="--c:${c}" aria-pressed="${(W.sk ?? 1) === i}" aria-label="${i + 1}">${ic('check')}</button>`).join('')}</div></div>`;
}
/** يقرأ ما كُتب في خانة العمر */
export function whoAge(v: string): void { const n = Math.round(+v); W.y = n >= 3 && n <= 100 ? yr - n : undefined; }
export function whoTap(a: string, v: string): boolean { if (a === 'w-k') W = { ...FOLK().find(x => x[0] === v)![2] }; else if (a === 'w-m') more = !more; else if (a === 'w-g') { W = { g: v as 'm', y: W.y, sk: W.sk }; } else if (a === 'w-f') { W.fit = v as 'a'; W.col = undefined; } else if (a === 'w-c') W.col = v; else if (a === 'w-s') W.sk = +v; else return false; return true; }
export const whoStart = (): void => { W = { ...who() }; };
export const whoSave = (): void => { setPref({ who: { ...W } }); };
export function whoLive(): void {
  const c = $<HTMLCanvasElement>('#wpv'); if (!c) return; const g = c.getContext('2d')!, k = Math.min(2, devicePixelRatio || 1), w = 150, h = 150; c.width = w * k; c.height = h * k; const t0 = performance.now();
  const f = (n: number): void => { if (!c.isConnected) return; const t = (n - t0) / 1000; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); drawHero(g, w / 2, h - 12, 122, W, { ph: t * 5.4, sp: calm() ? 0 : 1, dir: document.dir === 'rtl' ? -1 : 1, cheer: 0, night: 0, t }); if (!calm()) requestAnimationFrame(f); }; f(t0); if (calm()) c.addEventListener('redraw', () => f(performance.now()));
}
export function whoSheet(done: () => void): void { whoStart(); const s = sheet({ title: L('شخصيتك على المسار', 'Your walker'), html: whoHTML() + `<button type="button" class="btn" data-a="ok">${L('حفظ', 'Save')}</button>`, input: e => { const t = e.target as HTMLInputElement; if (t.id === 'wa') { whoAge(t.value); if (e.type === 'change') re(); } }, on: (a, b) => { if (a === 'ok') { whoSave(); s.close(); done(); } else if (whoTap(a, b.dataset.v || '')) re(); return undefined; } }); const re = (): void => { s.render(whoHTML() + `<button type="button" class="btn" data-a="ok">${L('حفظ', 'Save')}</button>`); whoLive(); }; whoLive(); }
