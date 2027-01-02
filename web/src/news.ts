/** ما الجديد: كل تحديث يُشرح مرة واحدة بمشاهد صغيرة تتحرك، لا بنص طويل. */
import { isDemo, pref, setPref } from './store.ts';
import { VER } from './cloud.ts';
import { L } from './util.ts';
import { ic, pcol, ring, sheet, snd } from './ui.ts';
import { rafiq } from './rafiq.ts';
type Slide = [string, string, string];
const row = (c: string, t: string, x = ''): string => `<div class="nw-r" style="--c:${c}"><i>${ic('check')}</i><b>${t}</b>${x}</div>`;
const S9 = (): Slide[] => [
  [L('رفيق يسمعك ويكلمك', 'Rafiq listens and talks'), L('افتح رفيق واضغط الميكروفون الذهبي. قل ما تريد بلهجتك، ويجيبك بصوته. وفي المسار زر يقرأ لك يومك.', 'Open Rafiq, tap the gold mic, and speak. He answers aloud. A button on the road reads your day.'), `<div class="nw-a vce">${rafiq(92)}<div class="nw-v">${Array.from({ length: 13 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div></div>`],
  [L('نصف الطريق محسوب', 'Half counts'), L('مشيت 6000 من 7500؟ تُحسب 80% بلونها، ولا تُعد فائتة. والنصف وما فوقه إنجاز.', 'Walked 6,000 of 7,500? That is 80%, with its own colour, and it is not missed.'), `<div class="nw-a nwg3">${[0.35, 0.8, 1].map((v, i) => `<div style="--i:${i}">${ring(v, 88, 8, `<b>${v * 100}%</b>`, pcol(v))}</div>`).join('')}</div>`],
  [L('ما عليك وما أنجزت', 'Required and done'), L('في «عبادتي»: الفروض والسنن المتفق عليها والرواتب، من اليوم إلى السنة، وبجانبها ما صليته ونسبته.', 'In worship: required prayers and sunnah, from day to year, beside what you prayed.'), `<div class="nw-a cmp"><div><i style="--h:88%"></i><small>${L('عليك', 'Due')}</small></div><div><i style="--h:80%" class="b"></i><small>${L('أنجزت', 'Done')}</small></div><em>91%</em></div>`],
  [L('يومك فيديو', 'Your day as a film'), L('من التقويم أعلى المسار: يوم أو أسبوع أو شهر أو سنة، يُصنع على هاتفك وتنزّله.', 'From the calendar above the road: a day, week, month or year, made on your phone.'), `<div class="nw-a hrs">${[4, 6, 5, 8, 7, 9, 6, 8, 9, 10].map((h, i) => `<i style="--h:${h * 10}%;--i:${i}" class="${h > 8 ? 'top' : ''}"></i>`).join('')}</div>`],
  [L('طريق غيرك حيّ', 'Visit another road'), L('في الصدارة: افتح من سمح لك، وامش في طريقه كما يمشيه. وبجانبها سجل لكل يوم.', 'On the board, open someone who allows it and walk their road. Each day has a log.'), `<div class="nw-a brd"><div class="nw-p"><em>س</em><b>${L('سائر 4821', 'Walker 4821')}</b><strong>240</strong></div><div class="nw-s">${row('#2FA777', L('الفجر', 'Fajr'))}${row('#E8912D', L('المشي', 'Walking'))}</div></div>`],
  [L('نومك ليس كل يوم سواء', 'Days differ'), L('من الإعدادات اختر ساعات أخرى لأيام عطلتك، فيتحرك الضحى وما بعده معك.', 'Set different hours for your days off and the day moves with you.'), `<div class="nw-a drag">${row('#3E8BD8', L('السبت: 10 ص', 'Saturday: 10 am'))}${row('#E8912D', L('الأحد: 6 ص', 'Sunday: 6 am'))}</div>`],
];
export const newsDue = (): boolean => !isDemo() && pref().news !== VER;
/** force: فتحها المستخدم من الإعدادات */
export function news(force = false): boolean {
  if (!force && !newsDue()) return false; const S = S9(); let i = 0; if (!force) setPref({ news: VER });
  const body = (): string => `<div class="nw" data-i="${i}">${S[i][2]}<h2>${S[i][0]}</h2><p>${S[i][1]}</p></div><div class="nw-d" role="group" aria-label="${L('الصفحات', 'Pages')}">${S.map((_, k) => `<button type="button" data-a="go" data-v="${k}" aria-pressed="${k === i}" aria-label="${k + 1}"></button>`).join('')}</div><div class="row2">${i < S.length - 1 ? `<button type="button" class="btn ghost" data-a="end">${L('يكفي', 'Enough')}</button><button type="button" class="btn" data-a="next">${L('التالي', 'Next')}</button>` : `<button type="button" class="btn" data-a="end">${L('إلى يومي', 'To my day')}</button>`}</div>`;
  const s = sheet({ title: L('ما الجديد', 'What is new'), cls: 'nws', html: body(), on: (a, b) => { if (a === 'end') return s.close(); i = a === 'go' ? +b.dataset.v! : i + 1; snd.play('nav', i); s.render(body()); } });
  let x0 = 0; s.el.addEventListener('pointerdown', e => { x0 = e.clientX; }); s.el.addEventListener('pointerup', e => { const d = (e.clientX - x0) * (document.dir === 'rtl' ? 1 : -1); if (Math.abs(d) < 60) return; const n = i + (d > 0 ? 1 : -1); if (n >= 0 && n < S.length) { i = n; snd.play('nav', i); s.render(body()); } }); return true;
}
