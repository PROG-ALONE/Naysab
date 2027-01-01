/** ما الجديد: كل تحديث يُشرح مرة واحدة بمشاهد صغيرة تتحرك، لا بنص طويل. */
import { isDemo, pref, setPref } from './store.ts';
import { VER } from './cloud.ts';
import { L } from './util.ts';
import { ic, ring, sheet, snd } from './ui.ts';
import { rafiq } from './rafiq.ts';
type Slide = [string, string, string];
const row = (c: string, t: string, x = ''): string => `<div class="nw-r" style="--c:${c}"><i>${ic('check')}</i><b>${t}</b>${x}</div>`;
const S8 = (): Slide[] => [
  [L('المهام صارت بيدك', 'Tasks, in your hands'), L('اسحب المقبض لتضع مهمة فوق أختها، فيتغير وقتها. وخطوة واحدة في اليوم تكفي للمهمة الممتدة.', 'Drag a task above another and its time follows. For long tasks, one step a day is enough.'), `<div class="nw-a drag">${row('#3E8BD8', L('أراجع التقرير', 'Review the report'))}${row('#E8912D', L('أتصل بالطبيب', 'Call the doctor'), ic('grip'))}<u class="hnd"></u></div>`],
  [L('ارفع يدك عن الأزرار', 'Hold to add'), L('زرّا الإضافة ذهبا. اضغط رفيق مطولاً، واختر: مهمة أو عادة أو هدف، بصوتك أو كتابة.', 'The add buttons are gone. Hold Rafiq and pick what to add, by voice or text.'), `<div class="nw-a hold"><div class="nw-m"><span>${ic('task')}${L('مهمة', 'Task')}</span><span>${ic('habit')}${L('عادة', 'Habit')}</span><span>${ic('vision')}${L('هدف', 'Goal')}</span></div><div class="nw-f">${rafiq(64)}</div><u class="hnd"></u></div>`],
  [L('تحدي المراحل', 'The stages'), L('من الصلوات الخمس إلى يوم كامل، عشر مراحل. تبدأ من حيث أنت، وكل مرحلة سبعة أيام.', 'From the five prayers to a full day, ten stages. Start where you are.'), `<div class="nw-a nwg3">${['🌱', '🌿', '🌳'].map((e, i) => `<div style="--i:${i}">${ring(1, [62, 78, 96][i], 7, e, i === 2 ? 'var(--gold)' : 'var(--ac)')}</div>`).join('')}</div>`],
  [L('الصدارة للجميع، وخصوصيتك لك', 'Everyone is on the board'), L('تظهر باسم مستعار ونقاطك فقط. وإن أعجبك مسار أحد خذه كله أو محطة منه، ويصله أنك سرت على خطاه.', 'You appear with an alias and points only. Like someone’s road? Take it, or one stop.'), `<div class="nw-a brd"><div class="nw-p"><em>س</em><b>${L('سائر 4821', 'Walker 4821')}</b><strong>240</strong></div><div class="nw-s">${row('#2FA777', L('قراءة 20 صفحة', 'Read 20 pages'), `<span class="tk0">${L('خذها', 'Take')}</span>`)}</div></div>`],
  [L('إن تأخرت، نسألك مرة', 'If you were late, we ask once'), L('متى أنجزتها ولماذا تأخرت؟ ومن أجوبتك يعرف المختبر أفضل أوقاتك ويقترح ترتيب يومك.', 'When, and why? The lab learns your best hours and suggests a better day.'), `<div class="nw-a hrs">${[3, 5, 8, 6, 4, 7, 9, 5, 3, 2].map((h, i) => `<i style="--h:${h * 10}%;--i:${i}" class="${h > 7 ? 'top' : ''}"></i>`).join('')}</div>`],
  [L('قارن سنة بسنة', 'Compare any two periods'), L('في المختبر: يوم بيوم، شهر بشهر، سنة بسنة، مع قراءة لما تغيّر وما يُتوقع بعده.', 'In the lab: day, month or year against another, with a reading and a forecast.'), `<div class="nw-a cmp"><div><i style="--h:46%"></i><small>${L('قبل', 'Before')}</small></div><div><i style="--h:82%" class="b"></i><small>${L('الآن', 'Now')}</small></div><em>+36</em></div>`],
  [L('رأيك يصل بمكانه', 'Point at it'), L('من الإعدادات: امشِ في التطبيق، والمس الزر الذي تقصده، واكتب. وما نأخذ به تصلك عليه نقاط.', 'In settings: browse, touch the exact button, write. Ideas we use earn points.'), `<div class="nw-a pnt"><div class="nw-b"><span></span><span class="sel"></span><span></span></div><u class="hnd"></u></div>`],
];
export const newsDue = (): boolean => !isDemo() && pref().news !== VER;
/** force: فتحها المستخدم من الإعدادات */
export function news(force = false): boolean {
  if (!force && !newsDue()) return false; const S = S8(); let i = 0; if (!force) setPref({ news: VER });
  const body = (): string => `<div class="nw" data-i="${i}">${S[i][2]}<h2>${S[i][0]}</h2><p>${S[i][1]}</p></div><div class="nw-d" role="group" aria-label="${L('الصفحات', 'Pages')}">${S.map((_, k) => `<button type="button" data-a="go" data-v="${k}" aria-pressed="${k === i}" aria-label="${k + 1}"></button>`).join('')}</div><div class="row2">${i < S.length - 1 ? `<button type="button" class="btn ghost" data-a="end">${L('يكفي', 'Enough')}</button><button type="button" class="btn" data-a="next">${L('التالي', 'Next')}</button>` : `<button type="button" class="btn" data-a="end">${L('إلى يومي', 'To my day')}</button>`}</div>`;
  const s = sheet({ title: L('ما الجديد', 'What is new'), cls: 'nws', html: body(), on: (a, b) => { if (a === 'end') return s.close(); i = a === 'go' ? +b.dataset.v! : i + 1; snd.play('nav', i); s.render(body()); } });
  let x0 = 0; s.el.addEventListener('pointerdown', e => { x0 = e.clientX; }); s.el.addEventListener('pointerup', e => { const d = (e.clientX - x0) * (document.dir === 'rtl' ? 1 : -1); if (Math.abs(d) < 60) return; const n = i + (d > 0 ? 1 : -1); if (n >= 0 && n < S.length) { i = n; snd.play('nav', i); s.render(body()); } }); return true;
}
