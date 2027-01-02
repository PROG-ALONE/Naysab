/** عقل المساعد: يحوّل جملة عربية منطوقة أو مكتوبة إلى فعل. يعمل على الجهاز، بلا خادم وبلا ذكاء توليدي. */
import { parseBuy } from './parse.ts';
import { buyItems, digits, isBuy, nz, number, quantity, read, toks, unitOf, type Ctx } from './nlp.ts';
import { add, addMonths, dow, today, weekStart } from './util.ts';
export interface TaskPlan { amt?: number; unit?: string; t: string; d?: string; at?: string; to?: string; u?: string; p: number; note?: string; sub?: string[]; rem?: number; rep?: 'd' | 'w' | 'm' }
export interface HabitPlan { t: string; goal: number; unit?: string; days?: number; range?: 'am' | 'noon' | 'pm'; wd?: number[]; per?: 'week' | 'month'; at?: string; said?: boolean }
export type Ask = 'day' | 'left' | 'pray' | 'score' | 'streak' | 'goals' | 'subs' | 'buy' | 'plan' | 'help' | 'late' | 'did' | 'when' | 'sum' | 'about' | 'best' | 'count' | 'sleep' | 'hi' | 'thanks';
export interface Span { a: string; b: string; k: 'day' | 'week' | 'month' | 'year' }
export type Intent =
  | { k: 'task'; x: TaskPlan; sure: boolean } | { k: 'buy'; xs: string[]; d?: string; at?: string } | ({ k: 'habit' } & HabitPlan)
  | { k: 'goal'; t: string; val?: number; unit?: string } | { k: 'log'; q: string; n?: number } | { k: 'pray'; p: string } | { k: 'move'; q: string; d?: string; at?: string } | { k: 'ask'; a: Ask; d?: string; p?: string; q?: string; span?: Span } | { k: 'none' };
/** للمقارنة فقط: بلا تشكيل ولا همزات ولا «ال» */
/** تنظيف ناتج تحويل الكلام قبل فهمه: يحذف تكرار الكلمة الملتصقة وكلمة تردّد في البداية. للصوت فقط. */
export const fromSpeech = (s: string): string => { const w = s.replace(/\s+/g, ' ').trim().split(' '), o: string[] = []; for (const x of w) { if (o.length && o[o.length - 1] === x && x.length > 1) continue; o.push(x); } return o.join(' ').replace(/^(?:يعني|طيب|اها|اه+|امم+|ام+|همم+|اوك(?:ي)?|okay|ok|um+|uh+|erm)\s+/i, '').trim(); };
export const norm = (s: string): string => digits(s).toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[؟?!.،,:«»"]/g, ' ').replace(/(^|\s)(?:وال|بال|لل|ال)(?=\S{2})/g, '$1').replace(/\s+/g, ' ').trim();
const STOP = new Set('من في على الي عن مع ان هذا هذه لي يا انا قد اليوم'.split(' '));
const stem = (w: string): string => w.replace(/^(?:و|ب|ل|ف)(?=\S{3})/, '').replace(/(?:ات|ين|ون|ها|هم|ي|ه)$/, '').slice(0, 4);
/** تشابه جملتين من 0 إلى 1 */
export function like(q: string, title: string): number { const a = norm(q).split(' ').filter(w => w.length > 1 && !STOP.has(w)), b = norm(title).split(' ').filter(w => w.length > 1 && !STOP.has(w)); if (!a.length || !b.length) return 0; const B = b.map(stem), hit = a.filter(w => { const s = stem(w); return B.some(x => x === s || (s.length > 2 && x.length > 2 && (x.startsWith(s) || s.startsWith(x)))); }).length; return hit / Math.max(1, Math.min(a.length, b.length)) * (0.7 + 0.3 * (hit / Math.max(a.length, b.length))); }
export function best<T>(q: string, xs: T[], f: (x: T) => string): T | null { let m = 0.5, r: T | null = null; for (const x of xs) { const s = like(q, f(x)); if (s > m) { m = s; r = x; } } return r; }

export type { Ctx };
const PR: Array<[RegExp, string]> = [[/^(?:و|ب|ل)?(?:ال)?(?:فجر|صبح)$/, 'f'], [/^(?:و|ب|ل)?(?:ال)?[ظض]هر$/, 'd'], [/^(?:و|ب|ل)?(?:ال)?عصر$/, 'a'], [/^(?:و|ب|ل)?(?:ال)?مغرب$/, 'm'], [/^(?:و|ب|ل)?(?:ال)?(?:عشاء|عشا)$/, 'i']];
export const prayerIn = (s: string): string | undefined => { for (const t of toks(s)) { const p = PR.find(x => x[0].test(t.n)); if (p) return p[1]; } return undefined; };
const C0 = (c: Ctx): Ctx & { base: string } => ({ ...c, base: c.base || today() });
/** يستخرج المهمة وتفاصيلها ووقتها */
/** «أمشي 7500 خطوة»: كمية تُنجَز بالتدريج. المدد قبل كلمة بعد أو قبل ليست كمية */
export function amtOf(t: string): { amt?: number; unit?: string } { const m = digits(t).replace(/(\d),(?=\d{3})/g, '$1').match(/(?:^|\s)(\d+(?:\.\d+)?)\s*(خطو[ةه]|خطوات|صفح[ةه]|صفحات|كم|كيلو ?متر|متر|دقيق[ةه]|دقائق|آي[ةه]|آيات|كوب|أكواب|سؤال(?:اً)?|أسئلة|صفح|steps?|pages?|km|minutes?|min|reps)(?=\s|$|[،.])/i); if (!m || +m[1] < 2 || /(?:بعد|قبل|كل)\s+$/.test(t.slice(0, t.indexOf(m[1])))) return {}; return { amt: +m[1], unit: m[2] }; }
export function taskFrom(raw: string, c: Ctx = {}): TaskPlan {
  const r = read(raw, { now: new Date().getHours() * 60 + new Date().getMinutes(), ...C0(c) });
  return { t: r.t || raw.trim(), ...amtOf(r.t || raw), d: r.d, at: r.at, ...(r.to ? { to: r.to } : {}), ...(r.u ? { u: r.u } : {}), p: r.p, ...(r.note ? { note: r.note } : {}), ...(r.sub?.length ? { sub: r.sub } : {}), ...(r.rem !== undefined ? { rem: r.rem } : {}), ...(r.rep ? { rep: r.rep } : {}) };
}
const NAMES: Array<[RegExp, string]> = [[/^(?:ال)?(?:مشي|امشي|تمشي|نمشي|اتمشي|مشيه)$/, 'المشي'], [/^(?:ال)?(?:جري|ركض|اركض|اجري|هروله|اهرول)$/, 'الجري'], [/^(?:اقرا|اقره|قراءه|قرايه|اقري|القراءه|القرايه|مطالعه|اطالع)$/, 'القراءة'], [/^(?:ادرس|دراسه|الدراسه|اذاكر|مذاكره)$/, 'الدراسة'], [/^(?:اتمرن|تمرين|التمرين|اتدرب|رياضه|الرياضه)$/, 'الرياضة'], [/^(?:اشرب|شرب)(?: (?:ال)?(?:ماء|مي|ماي|مويه|ميه|مويا|مايه|الميه))?$/, 'شرب الماء'], [/^(?:ال)?(?:استغفار|استغفر)(?: الله)?$/, 'الاستغفار'], [/^(?:تامل|اتامل|التامل)$/, 'التأمل']];
/** «المشي 8500»: الوحدة تُفهم من العادة نفسها */
const inferUnit = (n: string, v: number): string => (/مشي|خطو/.test(n) ? (v >= 300 ? 'خطوة' : 'دقيقة') : /شرب|ماء|ماي|مويه|ميه/.test(n) ? 'كوب' : /قرا|قره|مطالع|كتاب/.test(n) ? 'صفحة' : /جري|ركض|هرول/.test(n) ? (v > 15 ? 'دقيقة' : 'كم') : /درس|دراس|ذاكر|رياض|تمرين|تمرن|تامل|سباح|نوم/.test(n) ? 'دقيقة' : /حفظ|تلاو|قران/.test(n) ? 'آية' : 'مرة');
export function habitFrom(raw: string, c: Ctx = {}): HabitPlan {
  const r = read(raw, C0(c), 'habit'); let t = r.t.replace(/\s(?:يومياً|يوميا|مرة|مره)$/, '').trim(); const n = toks(t).map(x => x.n).join(' '), nm = NAMES.find(x => x[0].test(n)); if (nm) t = nm[1];
  const q = r.qty, goal = q ? q.v : 1, unit = q ? q.unit || inferUnit(n, q.v) : undefined, wd = r.wd && r.wd.length < 7 ? r.wd : undefined;
  return { t: t || raw.trim(), goal, unit, days: r.days && r.days < 7 ? r.days : undefined, range: r.at && !r.soft ? r.range : r.range, ...(wd ? { wd } : {}), ...(r.per ? { per: r.per } : {}), ...(r.at && !r.soft ? { at: r.at } : {}), ...(q ? { said: true } : {}) };
}
export function goalFrom(raw: string): { t: string; val?: number; unit?: string } {
  const T = toks(raw); let i = 0; while (i < T.length - 1 && /^(?:اضف|اضيف|ضيف|سجل|اريد|ابي|بدي|عايز|هدف|هدفي|هدفا|جديد|جديدا|السنه|سنوي|سنويا|لهذه|هذه|لهالسنه|اني|ان|هو|هاي|:|,)$/.test(T[i].n)) i++;
  const X = T.slice(i); for (let k = 0; k < X.length; k++) { const q = quantity(X, k); if (q) return { t: X.map(x => x.w).join(' '), val: q.v, unit: q.unit }; const v = number(X, k); if (v && v.v > 1 && v.v !== +today().slice(0, 4) && !/^20\d\d$/.test(X[k].n) && X[v.j]) { const u = X[v.j].w; if (/^(?:سنه|عام|شهر|اشهر|سنوات|%)$/.test(X[v.j].n)) continue; return { t: X.map(x => x.w).join(' '), val: v.v, unit: u.slice(0, 20) }; } }
  return { t: X.map(x => x.w).join(' ') };
}
const MN: Array<[RegExp, number]> = [[/يناير|كانون الثاني/, 1], [/شباط|فبراير/, 2], [/اذار|مارس/, 3], [/نيسان|ابريل/, 4], [/ايار|مايو/, 5], [/حزيران|يونيو|يونيه/, 6], [/تموز|يوليو|يوليه/, 7], [/اغسطس|(?:شهر|في) اب(?:\s|$)/, 8], [/ايلول|سبتمبر/, 9], [/اكتوبر|تشرين الاول/, 10], [/نوفمبر|تشرين الثاني/, 11], [/ديسمبر|كانون الاول/, 12]];
/** المدة التي يسأل عنها: أمس، الأسبوع الماضي، شهر 3، سنة 2026 */
export function spanOf(raw: string, base: string): Span | undefined {
  const n = toks(raw).map(x => x.n).join(' '), y = +base.slice(0, 4), PAST = /ماضي|ماضيه|فات|فاتت|سابق|الي راح|اللي راح|الراح|راح|last/, mo = (Y: number, M: number): Span => { const a = `${Y}-${String(M).padStart(2, '0')}-01`; return { a, b: add(addMonths(a, 1), -1), k: 'month' }; };
  if (/(?:^| )(?:اول امس|اول البارحه|قبل امس|اولت امس|اول مبارح)/.test(n)) { const d = add(base, -2); return { a: d, b: d, k: 'day' }; } if (/(?:^| )(?:امس|البارحه|مبارح|امبارح|البارح|yesterday)(?: |$)/.test(n)) { const d = add(base, -1); return { a: d, b: d, k: 'day' }; }
  const Y4 = n.match(/(?:^| )(20\d\d)(?: |$)/); const m = MN.find(x => x[0].test(n)); if (m) { const Y = Y4 ? +Y4[1] : m[1] > +base.slice(5, 7) ? y - 1 : y; return mo(Y, m[1]); } const sm = n.match(/شهر (\d{1,2})(?: |$)/); if (sm && +sm[1] >= 1 && +sm[1] <= 12) return mo(Y4 ? +Y4[1] : +sm[1] > +base.slice(5, 7) ? y - 1 : y, +sm[1]);
  if (Y4) return { a: `${Y4[1]}-01-01`, b: `${Y4[1]}-12-31`, k: 'year' }; if (/(?:سنه|عام|year)/.test(n) && !/اهداف|هدف/.test(n)) { const Y = PAST.test(n) ? y - 1 : y; return { a: `${Y}-01-01`, b: `${Y}-12-31`, k: 'year' }; }
  if (/شهر|month/.test(n)) return PAST.test(n) ? mo(+addMonths(base, -1).slice(0, 4), +addMonths(base, -1).slice(5, 7)) : mo(y, +base.slice(5, 7)); if (/اسبوع|سبوع|week/.test(n)) { const w = weekStart(base), a = PAST.test(n) ? add(w, -7) : w; return { a, b: add(a, 6), k: 'week' }; }
  return undefined;
}
const Q0 = /^(?:ماذا|ما|شنو|شنهو|شكو|شنسوي|ايش|اش|وش|شو|ايه|متي|شوكت|شوقت|امتي|ايمتي|كم|شكد|قديش|اديش|كيف|شلون|ازاي|كيفاش|هل|اين|وين|فين|اعرض|ارني|ورني|وريني|شوفني|راويني|قل|قلي|كلي|اعطني|اعطيني|انطيني|هات|لماذا|ليش|ليه|من|اي|ملخص|لخص|تقرير|احصائيات|احصاء|what|when|how|did|show|why|where)$/;
const HOWTO = /^(?:كيف|شلون|ازاي|كيفاش|وين|اين|فين|ما|شنو|وش|ايش|شو|ايه|ليش|لماذا|ليه|how|where|what|why)$/;
const DONE: Array<[RegExp, string]> = [[/^(?:خلصت|انجزت|اكملت|كملت|انهيت|انتهيت|سويت|عملت|تم|تمت|خلصنا|درت|done|finished)$/, ''], [/^شربت$/, 'شرب'], [/^(?:قرات|قريت|طالعت)$/, 'قراءة'], [/^(?:مشيت|تمشيت)$/, 'المشي'], [/^(?:جريت|ركضت|هرولت)$/, 'الجري'], [/^(?:تمرنت|لعبت)$/, 'تمرين رياضة'], [/^(?:درست|ذاكرت)$/, 'دراسة'], [/^حفظت$/, 'حفظ'], [/^(?:نظفت|رتبت)$/, 'تنظيف'], [/^تصدقت$/, 'صدقة'], [/^(?:راجعت)$/, 'مراجعة'], [/^(?:اتصلت|كلمت)$/, 'اتصل'], [/^(?:دفعت)$/, 'دفع'], [/^(?:اشتريت|جبت)$/, 'اشتري']];
export function understand(raw: string, c: Ctx = {}): Intent {
  const cc = C0(c), s = digits(raw).replace(/\s+/g, ' ').trim(), T = toks(s), n = T.map(x => x.n).join(' '), a = T[0]?.n || '', mark = /[؟?]\s*$/.test(raw.trim());
  if (!n) return { k: 'none' }; const day = (): string | undefined => read(s.replace(/[؟?]/g, ' '), { ...cc, now: undefined }).d;
  if (/^(?:السلام عليكم|سلام|مرحبا|هلا|هلو|اهلا|صباح الخير|مساء الخير|شلونك|كيفك|كيف حالك|شخبارك|ازيك|hi|hello)(?: |$)/.test(n) && T.length <= 4) return { k: 'ask', a: 'hi' }; if (/^(?:شكرا|تسلم|مشكور|يسلمو|جزاك|عاشت|thanks|thank)/.test(n)) return { k: 'ask', a: 'thanks' };
  if (/^(?:مساعده|ساعدني|help|ماذا تستطيع|ماذا تفعل|شنو تسوي|شتسوي|شتكدر|شنو تكدر|كيف استخدمك|كيف استعملك|شو بتعمل|وش تسوي|بتعمل ايه)/.test(n)) return { k: 'ask', a: 'help' };
  if (/(?:رتب|نظم|خطط|جدول)(?:لي)?(?: لي)? (?:يومي|ليومي|مهامي|اليوم)|plan my day/.test(n)) return { k: 'ask', a: 'plan', d: day() };
  // «خلصت التقرير؟» سؤال، و«خلصت التقرير» خبر
  const hal = /^(?:هل|did)$/.test(a), D = DONE.find(d => d[0].test(hal ? T[1]?.n || '' : a)); if ((hal || mark) && (D || /^(?:صليت|صمت|نمت)$/.test(hal ? T[1]?.n || '' : a))) { const v = hal ? T[1].n : a, sp = spanOf(s, cc.base); if (v === 'صليت') return { k: 'ask', a: 'did', p: prayerIn(s), q: 'صلاة', span: sp }; const rest = T.slice(hal ? 2 : 1).filter(x => !/^(?:اليوم|امس|البارحه|مبارح|امبارح|هل|من|الاسبوع|الشهر|السنه|الماضي|الماضيه|هذا|هذه|في|كل|بعد|لا|او|لو|لو لا)$/.test(x.n)).map(x => x.w).join(' '); return { k: 'ask', a: 'did', q: `${D?.[1] || ''} ${rest}`.replace(/[؟?]/g, '').trim(), span: sp }; }
  if (/^(?:متي|شوكت|امتي|ايمتي|when)$/.test(a) && /(?:اخر مره|اخر|خلصت|انجزت|اكملت|كملت|سويت|عملت|اشتريت|دفعت|راجعت|اتصلت|زرت)/.test(n) && !/اذان|صلاه (?:ال)/.test(n)) return { k: 'ask', a: 'when', q: T.slice(1).filter(x => !/^(?:كانت|كان|اخر|مره|فيها)$/.test(x.n)).map(x => DONE.find(z => z[0].test(x.n))?.[1] ?? x.w).join(' ').replace(/[؟?]/g, '').replace(/\s+/g, ' ').trim() };
  const q = mark || Q0.test(a) || hal;
  if (q || /^(?:مهامي|عاداتي|اهدافي|جدولي|يومي|صلاه|مواقيت|انجازي|نسبتي|سلسلتي|مشترياتي|اشتراكاتي|نومي|نقاطي|ملخص|تقرير|احصائياتي)/.test(n)) {
    const p = prayerIn(s), sp = spanOf(s, cc.base), how = HOWTO.test(a) && /(?:اضيف|اضف|اسوي|اسجل|احذف|امسح|اعدل|اغير|اغيره|ابدل|ادعو|ادعي|اشارك|اصدر|انزل|احمل|افعل|اشغل|اوقف|اثبت|استخدم|استعمل|اربط|ارتب|تعني|معني|يعني|فائده|فايده|الفرق|يشتغل|يعمل|تشتغل|تعمل|تحسب|احسب|اشوف|القي|الكي|الاقي|فين|زر|تبويب|صفحه|قسم|ميزه|اعمل|اجيب|احفظ|ارجع|استرجع|احدد|اختار|ادخل|اخفي|اظهر)/.test(n);
    if (how && !/صلاه (?:ال)?(?:فجر|ظهر|عصر|مغرب|عشا)/.test(n) && !/^(?:كيف|شلون) (?:انجازي|ادائي|يومي|نومي|اهدافي)/.test(n)) return { k: 'ask', a: 'about', q: s };
    if (/^(?:ما|شنو|شو|ايش|وش|ايه|what) (?:هو |هي |هذا |هاي |معني |فائده |فايده )?(?:ال)?(?:نيسب|تطبيق|لوحه الشرف|صداره|مسار|رؤيه|رويه|مختبر|رفيق|نقاط|عبادتي|وضوء|تقارير|سلسله|الطريق)(?: |$)/.test(n) && !/كم/.test(n)) return { k: 'ask', a: 'about', q: s };
    if (sp && /ملخص|لخص|انجز|انجاز|سويت|عملت|تقرير|تفاصيل|احصا|كيف كان|شلون كان|شلون جان|كيف|شلون|شكد|كم|ماذا|شنو|وش|شو|ايش|ورني|راويني|عرض|حصاد/.test(n) && !/متاخر|سلسل|اشتراك|صلا/.test(n)) { if (/نمت|نوم|نومي/.test(n)) return { k: 'ask', a: 'sleep', span: sp }; const hit = n.match(/^(?:كم|شكد|قديش|اديش) (?:مره |يوم |كوب |صفحه |خطوه |ساعه |ركعه )?(.+)$/); if (hit && /(?:مشيت|شربت|قرات|قريت|درست|تمرنت|جريت|ركضت|حفظت|صليت|خطوه|كوب|صفحه)/.test(n)) { const w = T.find(x => DONE.some(d => d[1] && d[0].test(x.n))), r0 = w ? DONE.find(d => d[1] && d[0].test(w.n))![1] : ''; return { k: 'ask', a: 'count', q: `${/خطوه/.test(n) ? '' : r0} ${/خطوه/.test(n) ? 'المشي' : /كوب/.test(n) ? 'الماء' : /صفحه/.test(n) && !r0 ? 'القراءة' : ''}`.trim(), span: sp }; } return { k: 'ask', a: 'sum', span: sp }; }
    if (/نمت|نومي|النوم/.test(n) && !p) return { k: 'ask', a: 'sleep', span: sp };
    if (/صلا|اذان|موقيت|مواقيت|ياذن/.test(n) || (p && /^(?:متي|شوكت|امتي|ايمتي|كم)/.test(n))) return { k: 'ask', a: 'pray', p, d: day() };
    if (/سلسل|streak/.test(n)) return { k: 'ask', a: 'streak' }; if (/هدف|اهداف|goal/.test(n)) return { k: 'ask', a: 'goals' }; if (/اشتراك|يتجدد|تجديد/.test(n)) return { k: 'ask', a: 'subs' }; if (/اشتري|مشتريات|تسوق|شراء|ناقص/.test(n)) return { k: 'ask', a: 'buy' };
    if (/افضل|احسن|اقوي|اكثر عاده|best/.test(n)) return { k: 'ask', a: 'best', span: sp };
    if (/متاخر|فات|فاتني|ناسي|نسيت/.test(n)) return { k: 'ask', a: 'late' }; if (/انجز|انجاز|نسب|تقدم|اداء|نقاط|شلوني|score/.test(n)) return { k: 'ask', a: 'score' }; if (/بقي|باقي|تبقي|متبقي|بقه|ظل|ضل|left/.test(n)) return { k: 'ask', a: 'left' }; if (/عند|مهام|جدول|يوم|غد|باجر|بكر|علي|مواعيد|موعد|ورا|عادات|عاداتي|today|tomorrow/.test(n)) return { k: 'ask', a: 'day', d: day() }; if (q) return { k: 'none' };
  }
  if (/^(?:صليت|اديت|صلينا)$/.test(a)) { const p = prayerIn(s); if (p) return { k: 'pray', p }; }
  let m = s.replace(/\sلل(?=ساع)/, ' إلى ال').match(/^(?:أجل|اجل|أجّل|اجّل|أجلي|اجلي|أخر|اخر|أخّر|انقل|انقلي|حوّل|حول|حولي|غير موعد|غيّر موعد|خلي)\s+(?:مهمة |مهمه |موعد )?(.+?)\s+(?:إلى|الى|لـ|ل|على|بدل)\s?(.+)$/); if (m) { const r = read(`x ${m[2].replace(/^(?:يوم|ال?ى)\s/, '')}`, cc), dd = /[\u0621-\u064a\d]/.test(m[2]) && read(`x ${m[2]}`, { ...cc, now: undefined }); if (dd && (dd.d || dd.at)) { const only = !!dd.at && !/غد|باجر|باچر|بكر|يوم|احد|أحد|اثنين|إثنين|ثلاثاء|اربعاء|أربعاء|خميس|جمعة|سبت|اسبوع|أسبوع|شهر|\//.test(m[2]); return { k: 'move', q: m[1], d: only ? undefined : r.d || dd.d, at: dd.soft ? undefined : dd.at }; } }
  // عادة بالاسم، أو كلام يومي بكمية: «أمشي 8500 خطوة كل يوم»
  const word = T.findIndex(x => /^(?:عاده|العاده)$/.test(x.n)); if (word >= 0 && word < 4 && T.length > word + 1) return { k: 'habit', ...habitFrom(T.slice(word + 1).map(x => x.w).join(' ').replace(/^(?:جديدة|جديده|اسمها|باسم)\s+/, ''), cc) };
  const gw = T.findIndex(x => /^(?:هدف|هدفا|هدفي|الهدف)$/.test(x.n)); if (gw >= 0 && gw < 3 && T.length > gw + 1) return { k: 'goal', ...goalFrom(T.slice(gw).map(x => x.w).join(' ')) };
  const x = taskFrom(s, c);
  if (isBuy(x.t) || isBuy(s)) { const hard = !!x.at || !!x.d, xs = buyItems(x.t); if (xs.length) return { k: 'buy', xs, ...(hard ? { d: x.d, at: x.at } : {}) }; }
  if (D) { const X = T.slice(1); let k: number | undefined, rest = ''; for (let i = 0; i < X.length; i++) { const u = quantity(X, i); if (u) { k = u.v; X.splice(i, u.j - i); break; } const v = number(X, i); if (v) { k = v.v; X.splice(i, v.j - i); break; } if (/^(?:كوب|ساعه|صفحه|كلاص)$/.test(X[i].n)) { k = X[i].n === 'ساعه' ? 60 : 1; X.splice(i, 1); break; } } rest = X.filter(y => !/^(?:من|مهمه|عاده|اليوم|كل|كلها|كله|هسه|توي)$/.test(y.n)).map(y => y.w).join(' '); return { k: 'log', q: `${D[1]} ${rest}`.replace(/\s+/g, ' ').trim(), n: k }; }
  const h = read(s, cc, 'habit'); if (!/^(?:ذكرني|فكرني|نبهني|عندي|مهمه)$/.test(a) && ((h.qty && (h.rep === 'd' || h.days || h.per || (h.wd && h.wd.length > 1))) || (h.days && h.days < 7) || (h.wd && h.wd.length > 1))) return { k: 'habit', ...habitFrom(s, cc) };
  if (x.t.length < 2) return { k: 'none' }; const sure = /^(?:اضف|اضيف|ضيف|ضيفلي|ضف|سجل|سجلي|ذكرني|فكرني|نبهني|مهمه|عندي|لازم|حط|حطلي|اكتب|اكتبلي|لا|اريد|بدي|ابي|ابغي|عايز|عاوز|ودي|سوي|سويلي|add|remind)$/.test(a);
  return { k: 'task', x, sure: sure || !!x.d || !!x.at };
}
/** «أضف كذا، وأيضاً ذكرني بكذا»: أكثر من طلب في جملة */
export const split = (raw: string): string[] => raw.split(/\n|\s+(?:وأيضاً|وأيضا|وايضا|وايضاً|أيضاً|وكمان|وكذلك|وبعدين أضف|وبعدين ضيف|ثم أضف|ثم ذكرني|وضيف|وذكرني(?!\s+قبل)|وذكّرني(?!\s+قبل))\s+/).map(x => x.trim()).filter(Boolean).slice(0, 8);
export { nz, parseBuy, unitOf, dow };
