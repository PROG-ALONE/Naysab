/** فهم الكلام: الأرقام والكميات والأوقات والأيام كما تُقال في العراق والخليج والشام ومصر والمغرب، وبالفصحى.
 *  يعمل على كلمات مُوحَّدة الرسم، ويعيد العنوان بكلمات صاحبه كما قالها. */
import { add, addMonths, dow } from './util.ts';
export interface Tok { w: string; n: string }
export interface Ctx { base?: string; now?: number; pray?: Record<string, number>; bed?: number }
export interface Qty { v: number; unit: string }
export interface Found { t: string; d?: string; at?: string; to?: string; u?: string; p: number; rem?: number; rep?: 'd' | 'w' | 'm'; days?: number; wd?: number[]; per?: 'week' | 'month'; range?: 'am' | 'noon' | 'pm'; note?: string; sub?: string[]; qty?: Qty; told: boolean; soft?: boolean }
const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
export const digits = (s: string): string => s.replace(/[٠-٩]/g, c => String(AR.indexOf(c))).replace(/[۰-۹]/g, c => String(FA.indexOf(c))).replace(/(\d)[٬,](?=\d{3}(?!\d))/g, '$1').replace(/٫/g, '.');
export const nz = (s: string): string => digits(s).toLowerCase().replace(/[\u064b-\u0652\u0670\u0640\u200e\u200f]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[ىئ](?=$|\s)/g, 'ي').replace(/ة/g, 'ه').replace(/چ/g, 'ج').replace(/[گڭ]/g, 'ك').replace(/پ/g, 'ب').replace(/ڤ/g, 'ف').replace(/ؤ/g, 'و').replace(/[^\p{L}\p{N}:/.\-]/gu, '').replace(/^[.\-:/]+|[.\-:/]+$/g, '');
export const toks = (s: string): Tok[] => digits(s).replace(/(\d)(am|pm|ص|م)(?=\s|$)/gi, '$1 $2').replace(/(\d)([\u0621-\u064a]{2,})/g, '$1 $2').replace(/(^|\s)و\s+(?=\S)/g, '$1و').replace(/([،,؛])/g, ' $1 ').split(/\s+/).filter(Boolean).map(w => ({ w, n: /^[،,؛]$/.test(w) ? ',' : nz(w) })).filter(t => t.n);

/* ---------- الأرقام ---------- */
const N: Record<string, number> = {}; const put = (v: number, s: string): void => s.split(' ').forEach(x => { N[x] = v; });
put(1, 'واحد واحده وحده'); put(2, 'اثنين اثنان ثنين اتنين تنين ثنتين تنتين اثنتين اثنتان اثنا اثني جوج'); put(3, 'ثلاث ثلاثه تلات تلاته ثلاته تلت'); put(4, 'اربع اربعه'); put(5, 'خمس خمسه'); put(6, 'ست سته'); put(7, 'سبع سبعه'); put(8, 'ثمان ثماني ثمانيه تمان تماني تمانيه ثمنيه تمنيه ثمانه'); put(9, 'تسع تسعه'); put(10, 'عشر عشره');
put(11, 'احدعش احداشر حداشر حداعش حدعش احدعشر دعش اداعش'); put(12, 'اثنعش اطنعش اثناعش اتناشر اطناشر طنعش اثنعشر اثناعشر اطنعشر تناعش طناش اثنطعش'); put(13, 'ثلطعش تلتاشر تلطعش ثلثطعش ثلاثطعش تلتطعش ثلتعش تلاتاشر'); put(14, 'اربعطعش اربعتاشر ارباطعش اربعتعش'); put(15, 'خمسطعش خمستاشر خمستعش خمسطاشر'); put(16, 'ستطعش سطعش ستاشر ستعش سطاشر'); put(17, 'سبعطعش سبعتاشر سبعتعش'); put(18, 'ثمنطعش ثمانطعش تمنتاشر تمنطعش تمانتاشر ثمنتعش'); put(19, 'تسعطعش تسعتاشر تسعتعش');
put(20, 'عشرين عشرون'); put(30, 'ثلاثين ثلاثون تلاتين ثلثين'); put(40, 'اربعين اربعون'); put(50, 'خمسين خمسون'); put(60, 'ستين ستون'); put(70, 'سبعين سبعون'); put(80, 'ثمانين ثمانون تمانين'); put(90, 'تسعين تسعون'); put(100, 'ميه مئه مائه مايه'); put(200, 'ميتين مئتين مئتان مائتين مائتان ميتان'); put(1000, 'الف'); put(2000, 'الفين الفان'); put(1e6, 'مليون');
const PF: Record<string, number> = { ثلث: 3, ثلاث: 3, تلت: 3, تلات: 3, اربع: 4, ربع: 4, خمس: 5, ست: 6, سبع: 7, ثمن: 8, ثمان: 8, ثماني: 8, تمن: 8, تمان: 8, تسع: 9, عشر: 10 }, PR = Object.keys(PF).join('|');
const one = (n: string, next = ''): number | undefined => {
  if (/^\d+(\.\d+)?$/.test(n)) return +n; if (N[n] !== undefined) return N[n];
  let m = n.match(new RegExp(`^(${PR})(?:ميه|مئه|مائه|مايه|ميت|ميات)$`)); if (m) return PF[m[1]] * 100; m = n.match(new RegExp(`^(${PR})(?:ت?الاف|تلاف|تالاف|طلاف)$`)); if (m) return PF[m[1]] * 1000;
  if (PF[n] && (/^(?:ت?الاف|تلاف|ميه|مئه|تيام|كيلو|كيلوات|كغم|كارتون)$/.test(next) || unitOf(next))) return PF[n]; return undefined;
};
const mult = (n: string): number => (/^(?:الاف|الف|الفا|تالاف|تلاف|k)$/.test(n) ? 1000 : /^(?:ميه|مئه|مائه|مايه)$/.test(n) ? 100 : /^(?:مليون|ملايين)$/.test(n) ? 1e6 : 0);
/** يقرأ عدداً يبدأ عند i. يعيد القيمة وموضع ما بعده */
export function number(T: Tok[], i: number): { v: number; j: number } | null {
  let j = i, sum = 0, cur = one(T[i]?.n || '', T[i + 1]?.n); if (cur === undefined || (T[i].n === 'ميه' && i > 0 && (/شرب/.test(T[i - 1].n) || !!unitOf(T[i - 1].n)))) return null; j++;
  if (cur < 10 && /^عشره?$/.test(T[j]?.n || '')) { cur += 10; j++; } else if (/^(?:احد|احدي)$/.test(T[i].n)) return null;
  let room = cur >= 1000 ? 1000 : cur >= 100 && cur % 100 === 0 ? 100 : cur >= 20 && cur % 10 === 0 ? 0 : cur < 10 ? -10 : 0;
  for (; j < T.length; ) { const x = T[j].n, k = mult(x);
    if (k && cur && cur < k) { cur *= k; sum += cur; cur = 0; room = k; j++; continue; }
    if (x.length > 1 && x[0] === 'و') { const y = x.slice(1), v = one(y, T[j + 1]?.n), kk = mult(T[j + 1]?.n || '');
      if (/^(?:نص|نصف)$/.test(y) && (sum >= 1000 && !cur || cur >= 1000 || cur === 100 || sum === 100)) { const b = sum && !cur ? room : cur >= 1e6 ? 1e6 : cur >= 1000 ? 1000 : 100; sum += cur + b / 2; cur = 0; j++; break; }
      if (v !== undefined && v > 0) {
        if (room === -10 && cur && cur < 10 && v >= 20 && v < 100 && v % 10 === 0) { cur += v; room = 0; j++; continue; }
        if (room > 0 && (v < room || (kk && v * kk < room))) { sum += cur; cur = v; j++; if (kk && v < kk) { cur = v * kk; j++; } else if (v < 10 && /^عشره?$/.test(T[j]?.n || '')) { cur += 10; j++; } room = cur >= 100 && cur % 100 === 0 ? 100 : cur < 10 ? -10 : 0; continue; } } }
    break; }
  return { v: sum + cur, j };
}
/* ---------- الكميات ---------- */
const U: Array<[RegExp, string]> = [[/^خطو(?:ه|ات|تين)?$|^steps?$/, 'خطوة'], [/^صفح(?:ه|ات|تين)$|^وجوه?$|^اوجه$|^pages?$/, 'صفحة'], [/^(?:اكواب|كوب|كوبين|كوبايه|كوبايات|كوبايتين|كبايه|كبايات|كبايتين|كباية|كاس|كاسه|كاسات|كؤوس|كووس|كاسين|كلاص|كلاصات|كلاصين|كلاس|كلاسات|قلاص|قلاصات|glass(?:es)?|cups?)$/, 'كوب'], [/^(?:دقيقه|دقايق|دقائق|دقيقتين|دقيقتان|min(?:utes?)?)$/, 'دقيقة'], [/^(?:ساعه|ساعات|ساعتين|ساعتان|سوايع|hours?)$/, 'ساعة'], [/^(?:كم|كيلومتر|كيلومترات|كيلوات|km)$/, 'كم'], [/^(?:مره|مرات|مرتين|مرتان|نوبه|نوبات|times?)$/, 'مرة'], [/^(?:لتر|لترات|لترين|ليتر|ليترات|ليترين)$/, 'لتر'], [/^(?:كتاب|كتب|كتابا|كتابين|books?)$/, 'كتاب'], [/^(?:ايه|ايات|ايتين)$/, 'آية'], [/^(?:سوره|سور|سورتين)$/, 'سورة'], [/^(?:جزء|جزو|اجزاء|جزئين|جزاين|جزين)$/, 'جزء'], [/^(?:حزب|احزاب|حزبين)$/, 'حزب'], [/^(?:ركعه|ركعات|ركعتين|ركع)$/, 'ركعة'], [/^(?:درس|دروس|درسين)$/, 'درس'], [/^(?:كلمه|كلمات|كلمتين)$/, 'كلمة'], [/^(?:تمرين|تمارين|تمرينين)$/, 'تمرين'], [/^(?:ضغطه|ضغطات|عده|عدات|تكرار|تكرارات)$/, 'مرة'], [/^(?:سعره|سعرات|كالوري)$/, 'سعرة'], [/^(?:غرام|غم|جرام)$/, 'غرام'], [/^(?:يوم|ايام|تيام|يومين|days?)$/, 'يوم'], [/^(?:حديث|احاديث|حديثين)$/, 'حديث'], [/^(?:بيت|ابيات)$/, 'بيت'], [/^(?:فصل|فصول|فصلين)$/, 'فصل'], [/^(?:حصه|حصص|حصتين)$/, 'حصة'], [/^(?:وجبه|وجبات|وجبتين)$/, 'وجبة'], [/^(?:دينار|دنانير|دولار|ريال|الف دينار)$/, 'دينار'], [/^(?:حبه|حبات|حبتين)$/, 'حبة']];
export const unitOf = (x: string): string | undefined => { const n = nz(x).replace(/^ال(?=.{3})/, ''); return U.find(u => u[0].test(n))?.[1]; };
const dual = (n: string): boolean => /(?:تين|تان)$|^(?:كوبين|كاسين|كلاصين|لترين|ليترين|كتابين|حزبين|درسين|فصلين|يومين|جزئين|جزاين|جزين|حديثين|كيلوين|تمرينين)$/.test(n) && !N[n];
const FR: Record<string, number> = { نص: .5, نصف: .5, ربع: .25, ثلث: 1 / 3 };
/** كمية تبدأ عند i: «8500 خطوة» و«ساعتين ونص» و«نص ساعة» و«ثلاثة أرباع» */
export function quantity(T: Tok[], i: number): { v: number; unit: string; j: number } | null {
  const a = T[i]?.n || ''; let v: number, j: number, u: string | undefined;
  if (FR[a] !== undefined && (u = unitOf(T[i + 1]?.n || ''))) { v = FR[a]; j = i + 2; if (u === 'ساعة') return { v: Math.round(v * 60), unit: 'دقيقة', j }; return { v, unit: u, j }; }
  const x = number(T, i);
  if (x) { v = x.v; j = x.j; let half = 0; if (/^ونصف?$/.test(T[j]?.n || '') && unitOf(T[j + 1]?.n || '')) { half = .5; j++; } u = unitOf(T[j]?.n || ''); if (!u) { if (/^كيلو$/.test(T[j]?.n || '')) u = 'كم'; else return null; } v += half; j++; }
  else if (dual(a) && (u = unitOf(a) || (/^كيلوين$/.test(a) ? 'كم' : undefined))) { v = 2; j = i + 1; }
  else if (/^(?:ساعه|كوب|صفحه|دقيقه|مره|كيلو|لتر|جزء)$/.test(a) && /^و(?:نص|نصف|ربع|ثلث)$/.test(T[i + 1]?.n || '')) { v = 1; u = unitOf(a) || 'كم'; j = i + 1; }
  else return null;
  const f = T[j]?.n || ''; if (f[0] === 'و' && FR[f.slice(1)] !== undefined) { v += FR[f.slice(1)]; j++; }
  if (u === 'ساعة' && v % 1) return { v: Math.round(v * 60), unit: 'دقيقة', j }; return { v: Math.round(v * 100) / 100, unit: u!, j };
}
/* ---------- الوقت ---------- */
type Part = 'fajr' | 'am' | 'duha' | 'noon' | 'asr' | 'maghrib' | 'pm' | 'isha' | 'night';
const DP: Record<string, Part> = {}; const dp = (p: Part, s: string): void => s.split(' ').forEach(x => { DP[x] = p; });
dp('fajr', 'الفجر فجر فجرا الفجريه السحر السحور'); dp('am', 'صباحا الصبح صبح الصباح صباح ص am الصبحيه صبحا بكير الغبشه morning'); dp('duha', 'الضحي ضحي الضحا'); dp('noon', 'الظهر ظهرا ظهر الضهر ضهر الظهريه ظهريه القايله الدهر noon'); dp('asr', 'العصر عصر عصرا عصريه العصريه العصاري عصاري afternoon'); dp('maghrib', 'المغرب مغرب المغربيه المغارب مغربا'); dp('pm', 'مساء المساء المسا مسا م pm العشيه عشيه مساءا evening'); dp('isha', 'العشاء العشا عشاء عشا'); dp('night', 'الليل ليلا ليل بليل باليل night');
const bare = (n: string): string => n.replace(/^(?:ب|ع|و|ف)(?=ال)/, '').replace(/^لل/, 'ال');
const partAt = (T: Tok[], i: number): { p: Part; j: number } | null => { let k = i; if (/^(?:ديال|تاع|متاع|بتاع|بتاعت)$/.test(T[k]?.n || '')) k++; const a = T[k]?.n || ''; if (/^(?:في|من|ب|بعد|وقت|علي|ويه)$/.test(a)) { if (a === 'بعد' && !/^ال[ظض]هر$/.test(T[k + 1]?.n || '')) return null; if (a === 'بعد') return { p: 'asr', j: k + 2 }; k++; } const p = DP[bare(T[k]?.n || '')]; return p ? { p, j: k + 1 } : /^(?:نص|نصف|منتصف)$/.test(bare(T[k]?.n || '')) && /^(?:ال)?ليل$/.test(T[k + 1]?.n || '') ? { p: 'night', j: k + 2 } : null; };
const ORD: Record<string, number> = { الواحده: 1, الوحده: 1, الاولي: 1, الثانيه: 2, التانيه: 2, الثنتين: 2, الثالثه: 3, التالته: 3, الرابعه: 4, الخامسه: 5, السادسه: 6, السابعه: 7, الثامنه: 8, التامنه: 8, التاسعه: 9, العاشره: 10, الحاديه: 11 };
const hourOf = (T: Tok[], i: number): { h: number; m: number; j: number; def: boolean } | null => {
  let n = T[i]?.n || '', def = false; const c = n.match(/^(\d{1,2})[:.](\d{2})$/); if (c) return +c[1] <= 24 && +c[2] < 60 ? { h: +c[1] % 24, m: +c[2], j: i + 1, def: true } : null;
  const pre = n.match(/^(?:عال|بال|لل|ال|هال|عل|ع|ب)(?=.{2})/); if (pre && !N[n]) { const o = 'ال' + n.slice(pre[0].length); if (ORD[o]) { let h = ORD[o], j = i + 1; if (/^عشره?$/.test(T[j]?.n || '')) { h = h === 11 ? 11 : h + 10; j++; } return h <= 12 ? { h, m: 0, j, def: true } : null; } if (SURE.test(n)) return null; const v = one(n.slice(pre[0].length)); if (v !== undefined) { n = n.slice(pre[0].length); def = true; const T2 = [...T]; T2[i] = { ...T[i], n }; const x = number(T2, i); return x && x.v <= 24 && x.v % 1 === 0 ? { h: x.v % 24, m: 0, j: v < 10 && x.v > 12 ? i + 1 : x.j, def } : null; } return null; }
  // «خمسة وعشرة» خمس وعشر دقائق لا خمسة عشر
  const v = one(n); if (v === undefined || v > 24 || v % 1) return null; let j = i + 1, h = v; if (v < 10 && /^عشره?$/.test(T[j]?.n || '')) { h += 10; j++; } return h <= 24 ? { h: h % 24, m: 0, j, def } : null;
};
const minsAt = (T: Tok[], i: number): { m: number; j: number } => {
  let m = 0, j = i; const f = (x: string): number | undefined => ({ نص: 30, نصف: 30, النصف: 30, ربع: 15, الربع: 15, ثلث: 20, تلت: 20, الثلث: 20 }[x] ?? (one(x) !== undefined && one(x)! < 60 ? one(x) : undefined));
  for (let k = 0; k < 2; k++) { const a = T[j]?.n || '', b = T[j + 1]?.n || ''; if (/^(?:الا|غير)$/.test(a) && f(b) !== undefined) { m -= f(b)!; j += 2; } else if (a.length > 1 && a[0] === 'و' && f(a.slice(1)) !== undefined) { m += f(a.slice(1))!; j++; } else break; if (/^(?:دقيقه|دقايق|دقائق)$/.test(T[j]?.n || '')) j++; }
  return { m, j };
};
const TRIG = /^(?:ال|بال|عال|لل|ع|ب)?ساعه$|^at$|^الساعه$/;
interface Clock { m: number; j: number; part?: Part; sure: boolean }
/** وقت يبدأ عند i. loose: داخل «من … إلى …» يكفي الرقم وحده */
function clock(T: Tok[], i: number, loose = false): Clock | null {
  let k = i, trig = false; if (/^(?:في|علي|ع|ب|حوالي|تقريبا|تمام|بحدود|يم|مع)$/.test(T[k]?.n || '') && (TRIG.test(T[k + 1]?.n || '') || hourOf(T, k + 1)?.def)) k++;
  if (TRIG.test(T[k]?.n || '')) { trig = true; k++; if (/^(?:ب|تمام|حوالي)$/.test(T[k]?.n || '')) k++; }
  const h = hourOf(T, k); if (!h) return null; const colon = /[:.]/.test(T[k].n), mm = colon ? { m: 0, j: h.j } : minsAt(T, h.j); let p = partAt(T, mm.j); let j = p ? p.j : mm.j; if (!p && /^(?:تماما|تمام|بالضبط|بالزبط)$/.test(T[j]?.n || '')) { j++; p = partAt(T, j); if (p) j = p.j; }
  // «ساعة واحدة» مدة لا وقت، و«8 أكواب الصبح» كمية
  if (trig && T[k - 1].n === 'ساعه' && /^(?:واحده|وحده)$/.test(T[k].n) && !p) return null; if (unitOf(T[h.j]?.n || '') && !trig && !p) return null; if (unitOf(T[h.j]?.n || '') && mm.j === h.j && T[h.j].n !== 'يوم') return null;
  const isH = trig || !!p || colon || mm.j > h.j; if (!isH && !loose && !(h.def && (j >= T.length || /^(?:ال|بال|عال|لل|ع)/.test(T[k].n)))) return null; if (!trig && !p && !loose && !colon && !h.def && !(mm.j > h.j && !/كيلو|^الف|^ميه/.test(T[mm.j]?.n || '') && !unitOf(T[mm.j]?.n || '') && (mm.j >= T.length || !!dateAt(T, mm.j, '2026-01-01') || /^(?:و|,|لمده|مع|ويا|ويه)/.test(T[mm.j].n)))) return null;
  // «البيت الثاني»، «الخمسة الأوائل»: معرّف بلا قرينة وليس آخر الكلام
  if (!trig && !p && !loose && !colon && h.def && /^ال/.test(T[k].n) && j < T.length && !dateAt(T, j, '2026-01-01') && !/^(?:و|,|لمده|مده)/.test(T[j].n)) return null;
  if (!trig && !p && !colon && ORD[T[k].n] && !loose) return null;
  return { m: h.h * 60 + h.m + mm.m, j, part: p?.p, sure: trig || !!p || colon || h.def };
}
const EVE = /عشاء|عشا\b|سهره|مباراه|فيلم|مسلسل|تراويح|نوم|انام/, MOR = /فطور|ريوق|دوام|مدرسه|جامعه|صف|طابور|افطر/;
/** يحسم الصباح والمساء من القرينة، ثم من الساعة الآن، ثم من العادة. night: بعد منتصف الليل */
function settle(c: Clock, o: { title: string; now?: number; soon: boolean }): { m: number; next: boolean } {
  let m = ((c.m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), P = c.part; if (h > 12 || (h === 0 && c.m < 720 && !P)) return { m, next: false };
  const pm = (): number => (m < 720 ? m + 720 : m), am = (): number => (m >= 720 ? m - 720 : m);
  if (P === 'fajr' || P === 'am' || P === 'duha') return { m: am(), next: false }; if (P === 'noon') return { m: h >= 10 && h < 12 ? m : pm(), next: false }; if (P === 'asr' || P === 'maghrib' || P === 'pm' || P === 'isha') return { m: pm(), next: false };
  if (P === 'night') return h === 12 || h < 5 ? { m: am(), next: true } : { m: pm(), next: false };
  if (EVE.test(o.title) && h !== 12) return { m: h >= 5 ? pm() : pm(), next: false }; if (MOR.test(o.title) && h >= 5 && h < 12) return { m: am(), next: false };
  if (o.soon && o.now !== undefined) { const a = am(), b = pm(), ok = (x: number): boolean => x > o.now! && x >= 330; if (ok(a) && a >= 420) return { m: a, next: false }; if (ok(b)) return { m: b, next: false }; }
  return { m: h === 12 || h <= 6 ? pm() : am(), next: false };
}
/* ---------- اليوم ---------- */
const WD: Array<[RegExp, number]> = [[/^(?:ال|ل)?احد$|^sunday$/, 0], [/^(?:ال)?(?:اثنين|اتنين|تنين|اثنينات)$|^monday$/, 1], [/^(?:ال)?(?:ثلاثاء|ثلاثا|تلاتاء|تلات|ثلاثه|تلاتا)$|^tuesday$/, 2], [/^(?:ال)?(?:اربعاء|اربعا|اربعه|ربوع)$|^wednesday$/, 3], [/^(?:ال)?خميس$|^thursday$/, 4], [/^(?:ال)?جمعه$|^friday$/, 5], [/^(?:ال)?سبت$|^saturday$/, 6]];
const SURE = /^(?:ال|ل)(?:احد|اثنين|اتنين|ثلاثاء|ثلاثا|تلات|تلاتا|اربعاء|اربعا|خميس|جمعه|سبت)$|day$/;
const wdOf = (n: string, sure = true): number | undefined => (sure && !SURE.test(n) ? undefined : WD.find(w => w[0].test(n))?.[1]);
const MON: Array<[RegExp, number]> = [[/^يناير$/, 1], [/^(?:شباط|فبراير)$/, 2], [/^(?:اذار|مارس)$/, 3], [/^(?:نيسان|ابريل|افريل)$/, 4], [/^(?:ايار|مايو|ماي)$/, 5], [/^(?:حزيران|يونيو|يونيه|جوان)$/, 6], [/^(?:تموز|يوليو|يوليه|جويليه)$/, 7], [/^(?:اب|اغسطس|اوت|غشت)$/, 8], [/^(?:ايلول|سبتمبر|شتنبر)$/, 9], [/^(?:اكتوبر)$/, 10], [/^(?:نوفمبر|نونبر)$/, 11], [/^(?:ديسمبر|دجنبر)$/, 12]];
const monthAt = (T: Tok[], i: number): { m: number; j: number } | null => { const a = T[i]?.n || '', b = T[i + 1]?.n || ''; if (/^كانون$/.test(a)) return { m: /اول/.test(b) ? 12 : 1, j: i + 2 }; if (/^تشرين$/.test(a)) return { m: /اول/.test(b) ? 10 : 11, j: i + 2 }; const x = MON.find(q => q[0].test(a)); if (x) return { m: x[1], j: i + 1 }; if (/^شهر$/.test(a) && +b >= 1 && +b <= 12) return { m: +b, j: i + 2 }; return null; };
const NEXT = /^(?:ال)?(?:جاي|جايه|جي|قادم|قادمه|مقبل|مقبله|ياي|يايه|next)$/;
const ymd = (y: number, m: number, d: number): string => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const last = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();
const dayMonth = (base: string, d: number, m?: number): string | null => { const y = +base.slice(0, 4), bm = +base.slice(5, 7); if (d < 1 || d > 31) return null; if (m) { if (m > 12 || d > last(y, m)) return null; const x = ymd(y, m, d); return x < base ? ymd(y + 1, m, Math.min(d, last(y + 1, m))) : x; } let yy = y, mm = bm; if (d < +base.slice(8)) { mm++; if (mm > 12) { mm = 1; yy++; } } return d <= last(yy, mm) ? ymd(yy, mm, d) : null; };
/** يوم يبدأ عند i */
function dateAt(T: Tok[], i: number, base: string): { d: string; j: number } | null {
  let k = i; const n = T[k]?.n || '', b = T[k + 1]?.n || ''; const day = (x: number, j: number): { d: string; j: number } => ({ d: add(base, x), j });
  const tom = /^(?:ل|من|ب)?(?:غدا|غد|الغد|باجر|باكر|بكره|بكرا|بكري|غدوه|غدوا|تومورو|tomorrow)$/;
  if (/^(?:بعد|عقب|ورا|وراء)$/.test(n) && tom.test(b)) return day(2, k + 2); if (/^(?:بعدغد|بعدبكره|عقبباجر)$/.test(n)) return day(2, k + 1); if (tom.test(n)) return day(1, k + 1);
  if (/^(?:اليوم|today|الليله|هالليله|هاليوم|اليله|الليلادي|انهارده|النهارده|النهارد|الليوم|ليوم|اليوما)$/.test(n)) return day(0, k + 1);
  if (/^(?:الاسبوع|اسبوع|week)$/.test(n) && NEXT.test(b)) return day(7, k + 2); if (n === 'next' && b === 'week') return day(7, k + 2); if (/^(?:الشهر)$/.test(n) && NEXT.test(b)) return { d: addMonths(base, 1), j: k + 2 }; if (n === 'next' && b === 'month') return { d: addMonths(base, 1), j: k + 2 };
  if (/^(?:اخر|نهايه)$/.test(n) && /^الشهر$/.test(b)) { const y = +base.slice(0, 4), m = +base.slice(5, 7); return { d: ymd(y, m, last(y, m)), j: k + 2 }; } if (/^(?:اول|بدايه|راس)$/.test(n) && /^الشهر$/.test(b)) { const x = addMonths(base, 1); return { d: x.slice(0, 8) + '01', j: NEXT.test(T[k + 2]?.n || '') ? k + 3 : k + 2 }; }
  if (/^(?:نهايه|اخر)$/.test(n) && /^الاسبوع$/.test(b)) return day((5 - dow(base) + 7) % 7 || 7, k + 2); if (/^(?:الويكند|الويك)$/.test(n)) return day((5 - dow(base) + 7) % 7 || 7, k + 1);
  const y = /^(?:ب|ل|في)?يوم$/.test(n); if (y || n === 'on') k++; const w = wdOf(T[k]?.n || '', !y); if (w !== undefined) { const wk = /^(?:الاسبوع)$/.test(T[k + 1]?.n || '') && NEXT.test(T[k + 2]?.n || ''); const x = (w - dow(base) + 7) % 7 || 7; return day(x, wk ? k + 3 : NEXT.test(T[k + 1]?.n || '') ? k + 2 : k + 1); }
  const sl = (T[k]?.n || '').match(/^(\d{1,2})[/\-](\d{1,2})(?:[/\-](\d{4}))?$/); if (sl) { if (sl[3] && +sl[2] <= 12 && +sl[1] <= 31) return { d: ymd(+sl[3], +sl[2], +sl[1]), j: k + 1 }; const x = dayMonth(base, +sl[1], +sl[2]); if (x) return { d: x, j: k + 1 }; }
  const v = number(T, k); if (v && v.v >= 1 && v.v <= 31 && v.v % 1 === 0) { const m = monthAt(T, v.j); if (m) { const x = dayMonth(base, v.v, m.m); if (x) return { d: x, j: m.j }; } if (/^(?:بالشهر|الشهر|من)$/.test(T[v.j]?.n || '') && (T[v.j].n !== 'من' || /^(?:الشهر|هالشهر)$/.test(T[v.j + 1]?.n || ''))) { const x = dayMonth(base, v.v); if (x) return { d: x, j: T[v.j].n === 'من' ? v.j + 2 : v.j + 1 }; } if (y && !partAt(T, v.j)) { const x = dayMonth(base, v.v); if (x) return { d: x, j: v.j }; } }
  return null;
}
/* ---------- الجملة كاملة ---------- */
const LEAD = new RegExp('^(?:' + 'من فضلك|لو سمحت|رجاء|بليز|ممكن|يا?|يا رفيق|رفيق|نيسب|هاي|هلا|اي|طيب|خلص|خلاص|يعني|' +
  'اريد|اريدك|اريدج|بدي|بدنا|ابي|ابيك|ابغي|ابغا|ابا|ودي|اود|احب|حاب|حابب|حابه|عايز|عايزه|عاوز|عاوزه|بغيت|نبي|نبغي|نحب|ناوي|ناويه|نويت|نفسي|لازم|لازمني|يجب|علي|عندي|عندنا|محتاج|محتاجه|احتاج|خاصني|خصني|' +
  'ذكرني|ذكريني|ذكرلي|فكرني|فكريني|نبهني|نبهيني|لا تنسيني|لا تنساني|لا تخليني انسي|خليني|خلي|لا انسي|remind me to|remind me|' +
  'اضف|اضيف|ضيف|ضيفلي|ضيفيلي|ضف|ضفلي|سجل|سجلي|سجللي|سجلو|اسجل|اكتب|اكتبلي|اكتبيلي|دون|انشئ|انشي|حط|حطلي|حطيلي|حطي|سوي|سويلي|سوييلي|اعمل|اعملي|اعمللي|زيد|زيدلي|دير|ديرلي|add|please|' +
  'لي|الي|عليه|ان|اني|انو|انه|انا|انني|باني|بان|بانو|حتي|عشان|علشان|مشان|انه ' + ')$');
const NOUN = /^(?:ال)?(?:مهمه|مهام|موعد|موعدا|مواعيد|تذكير|تذكيرا|تنبيه|task|عاده|عادات|هدف|هدفا|اهداف)$/, NEW = /^(?:جديد|جديده|جديدا|باسم|بعنوان|اسمه|اسمها|بأسم|السنه|سنوي|سنويه|لهذه|هذه|هاي|لهالسنه|لسنه|يومي|يوميه|:)$/;
const TOLD = /^(?:و?ذكرني|ذكريني|ذكرلي|و?فكرني|فكريني|و?نبهني|نبهيني|remind)$/;
const TAIL = /^(?:في|علي|عند|و|يوم|الساعه|ان|من|الي|حتي|ب|ع|مال|تمام|on|at|to|,|بعد|كل)$/;
const VERB = /^(?:صلاه|اصلي|صلاتي|صليت|اذان|سنه|راتبه|سوره|اذكار|ورد|خطبه|غسل|دعاء|قيام|ساعه|وقت|فرض|جماعه|وجبه|مدرسه)$/;
const PRY: Record<string, string> = { الفجر: 'f', الصبح: 'f', الظهر: 'd', الضهر: 'd', العصر: 'a', المغرب: 'm', العشاء: 'i', العشا: 'i' };
const hhmm = (n: number): string => { const x = ((Math.round(n) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const durAt = (T: Tok[], i: number): { m: number; j: number } | null => { const n = T[i]?.n || ''; const q = quantity(T, i); if (q && (q.unit === 'ساعة' || q.unit === 'دقيقة')) return { m: q.unit === 'ساعة' ? q.v * 60 : q.v, j: q.j }; if (/^(?:ساعه|hour)$/.test(n) && !hourOf(T, i + 1)?.def) { const f = T[i + 1]?.n || ''; return /^و(?:نص|نصف)$/.test(f) ? { m: 90, j: i + 2 } : /^وربع$/.test(f) ? { m: 75, j: i + 2 } : /^الا$/.test(f) && /^ربع$/.test(T[i + 2]?.n || '') ? { m: 45, j: i + 3 } : { m: 60, j: i + 1 }; } if (/^(?:شوي|شويه|شوية|قليل)$/.test(n)) return { m: 30, j: i + 1 }; if (n === 'an' && T[i + 1]?.n === 'hour') return { m: 60, j: i + 2 }; return null; };
const DUTY: Record<Part, number> = { fajr: 330, am: 480, duha: 600, noon: 750, asr: 960, maghrib: 1080, pm: 1140, isha: 1200, night: 1260 };
/** habit: لا تجعل جزء اليوم موعداً بل فترة. keep: أبقِ الأرقام في العنوان */
export function read(raw: string, c: Ctx & { base: string }, mode: 'task' | 'habit' | 'buy' = 'task'): Found {
  const r: Found = { t: '', p: 0, told: false }; let s = ` ${raw.replace(/\s+/g, ' ').trim()} `;
  s = s.replace(/\s(?:و?خطواتها|و?الخطوات|بخطوات|و?خطواته)[:،]?\s(.+?)(?=\s(?:و?(?:ال)?تفاصيل|و?ملاحظة)|\s*$)/, (_, x: string) => { r.sub = x.split(/\s*(?:،|,|\sثم\s|\sوبعدها\s|\sوبعدين\s)\s*/).flatMap((y, _i, A) => (A.length === 1 ? y.split(/\sو(?=\S{3})/) : [y])).map(y => y.replace(/^و(?=ا)/, '').trim()).filter(Boolean).slice(0, 20); return ' '; });
  s = s.replace(/\s(?:و?(?:ال)?تفاصيلها|و?(?:ال)?تفاصيل|و?ملاحظة|و?الملاحظة|و?ملاحظه|details?)[:،]?\s(.+)$/, (_, x: string) => { r.note = x.trim(); return ' '; });
  s = s.replace(/\s!!!(?=\s)/, ' عاجل ').replace(/\s!!(?=\s)/, ' ضروري ');
  let T = toks(s), cl: Clock | null = null, cl2: Clock | null = null, d: string | undefined, rel: number | undefined, len = 0, softM: number | undefined; const cut = (i: number, j: number): void => { T.splice(i, j - i); };
  // المقدمات: «ضيفلي مهمة»، «بدي»، «لازم»
  for (let g = 0; g < 9 && T.length > 1; g++) { const a = T[0].n, ab = `${a} ${T[1].n}`, abc = `${ab} ${T[2]?.n || ''}`; if (TOLD.test(a)) r.told = true; if (/^(?:لا تخليني انسي|remind me to)$/.test(abc)) { r.told = true; cut(0, 3); } else if (/^(?:لا تنسيني|لا تنساني|من فضلك|لو سمحت|يا رفيق|علي ان|remind me|لا انسي)$/.test(ab)) { if (/نس|remind/.test(ab)) r.told = true; cut(0, 2); } else if (a === 'علي' && !/^ان$/.test(T[1].n)) break; else if (/^(?:عندي|عندنا)$/.test(a) && T.length < 2) break; else if (LEAD.test(a) || a === ',') cut(0, 1); else if ((NOUN.test(a) && !/^(?:مع|في|الي)$/.test(T[1].n))) { if (/^(?:ال)?موعد/.test(a) && !NEW.test(T[1].n)) break; cut(0, 1); while (T.length > 1 && NEW.test(T[0].n)) cut(0, 1); } else break; }
  // التذكير قبل الموعد
  for (let i = 0; i < T.length; i++) if (/^و?(?:ذكرني|فكرني|نبهني|ذكرلي)$/.test(T[i].n) || (r.told && /^قبلها?$|^قبله$/.test(T[i].n))) { let k = /^قبل/.test(T[i].n) ? i : i + 1; if (/^قبلها?$|^قبله$|^قبل$/.test(T[k]?.n || '')) k++; else if (!/^ب/.test(T[k]?.n || '')) continue; const X = [...T]; if (X[k]) X[k] = { ...X[k], n: X[k].n.replace(/^ب(?=ساع|نص|ربع|يوم|دق|\d|عشر|خمس)/, '') }; const q = durAt(X, k), dd = X[k]?.n === 'يوم' ? { m: 1440, j: k + 1 } : (z => (z && z.unit === 'يوم' ? { m: z.v * 1440, j: z.j } : null))(quantity(X, k)), y = dd || q; if (y) { r.rem = y.m; cut(i, y.j); break; } }
  // التكرار
  for (let i = 0; i < T.length; i++) { const a = T[i].n, b = T[i + 1]?.n || '';
    const q = quantity(T, i); if (q && (q.unit === 'مرة' || q.unit === 'يوم') && /^(?:بالاسبوع|اسبوعيا|بالسبوع|weekly)$/.test(T[q.j]?.n || '')) { r.days = Math.min(7, Math.max(1, q.v)); cut(i, q.j + 1); break; } if (q && (q.unit === 'مرة' || q.unit === 'يوم') && /^(?:في|كل|ب)$/.test(T[q.j]?.n || '') && /^(?:ال)?اسبوع$/.test(T[q.j + 1]?.n || '')) { r.days = Math.min(7, Math.max(1, q.v)); cut(i, q.j + 2); break; }
    if (/^(?:يوميا|يومي|باليوم|daily)$/.test(a) || (a === 'every' && b === 'day')) { r.rep = 'd'; cut(i, a === 'every' ? i + 2 : i + 1); break; } if (a === 'في' && b === 'اليوم' && mode === 'habit') { r.rep = 'd'; cut(i, i + 2); break; }
    if (/^(?:اسبوعيا|weekly)$/.test(a)) { r.rep = 'w'; if (mode === 'habit') r.per = 'week'; cut(i, i + 1); break; } if (/^(?:شهريا|monthly)$/.test(a)) { r.rep = 'm'; if (mode === 'habit') r.per = 'month'; cut(i, i + 1); break; } if (mode === 'habit' && /^بالاسبوع$/.test(a)) { r.per = 'week'; cut(i, i + 1); break; } if (mode === 'habit' && /^بالشهر$/.test(a)) { r.per = 'month'; cut(i, i + 1); break; }
    if (/^(?:كل|ايام|every)$/.test(a)) { if (a === 'كل' && /^(?:يوم|يومين)$/.test(b) && wdOf(T[i + 2]?.n || '', false) === undefined) { r.rep = 'd'; cut(i, i + 2); break; } if (/^(?:اسبوع|week)$/.test(b)) { r.rep = 'w'; if (mode === 'habit') r.per = 'week'; cut(i, i + 2); break; } if (/^(?:شهر|month)$/.test(b)) { r.rep = 'm'; if (mode === 'habit') r.per = 'month'; cut(i, i + 2); break; }
      if (a === 'كل' && DP['ال' + b] || (a === 'كل' && /^(?:ليله|مسا|مساء)$/.test(b))) { r.rep = 'd'; const w = /^ليله$/.test(b) ? 'الليل' : DP['ال' + b] ? 'ال' + b : 'المساء'; T.splice(i, 2, { w, n: nz(w) }); break; }
      let k = b === 'يوم' ? i + 2 : i + 1; const W: number[] = []; for (; k < T.length; k++) { const w = wdOf(T[k].n.replace(/^و(?=.{3})/, ''), false); if (w === undefined) break; W.push(w); } if (W.length) { r.rep = 'w'; r.wd = [...new Set(W)].sort(); const x = W.map(w => (w - dow(c.base) + 7) % 7).sort((m, n) => m - n)[0]; d = add(c.base, x); cut(i, k); break; } } }
  // نسبياً من الآن: «بعد نص ساعة»، «كمان ساعتين»، «ورا يومين»
  for (let i = 0; i < T.length && rel === undefined; i++) { if (/^(?:هسه|هسع|الان|الحين|هلا|هلق|دحين|دلوقتي|دلوقت|توا|now)$/.test(T[i].n)) { rel = 0; cut(i, i + 1); break; } if (!/^(?:بعد|ورا|عقب|كمان|خلال|in|after)$/.test(T[i].n)) continue; const y = durAt(T, i + 1); if (y) { rel = y.m; cut(i, y.j); break; } const b = T[i + 1]?.n || '', q = quantity(T, i + 1); if (q?.unit === 'يوم') { d = add(c.base, q.v); cut(i, q.j); break; } if (/^اسبوع$/.test(b)) { d = add(c.base, 7); cut(i, i + 2); break; } if (/^اسبوعين$/.test(b)) { d = add(c.base, 14); cut(i, i + 2); break; } if (/^شهر$/.test(b)) { d = addMonths(c.base, 1); cut(i, i + 2); break; } if (/^شهرين$/.test(b)) { d = addMonths(c.base, 2); cut(i, i + 2); break; } const v = number(T, i + 1); if (v && /^(?:اسابيع|اسبوع)$/.test(T[v.j]?.n || '')) { d = add(c.base, 7 * v.v); cut(i, v.j + 1); break; } if (v && /^(?:اشهر|شهور|شهر)$/.test(T[v.j]?.n || '')) { d = addMonths(c.base, v.v); cut(i, v.j + 1); break; } }
  const title = T.map(t => t.n).join(' ');
  // «من 4 إلى 6 العصر»
  if (rel === undefined && !/صفح|ايه|ايات|سوره|جزء|فصل|(?:^| )(?:ال)?درس |كيلو|رقم/.test(title)) for (let i = 0; i < T.length; i++) { if (!/^(?:من|بين|from)$/.test(T[i].n)) continue; const a = clock(T, i + 1, true); if (!a) continue; let k = a.j, X = T; const g = T[k]?.n || ''; if (/^(?:الي|لحد|لغايه|حتي|لين|ل|-|to)$/.test(g)) k++; else if (/^(?:لل|ل)/.test(g)) { X = [...T]; X[k] = { ...T[k], n: g.replace(/^لل/, 'ال').replace(/^ل(?=\d|[^ا])/, '') }; } else if (T[i].n === 'بين' && g[0] === 'و') { X = [...T]; X[k] = { ...T[k], n: g.slice(1) }; } else continue; const b = clock(X, k, true); if (b && (b.sure || a.sure || (a.m <= 720 && b.m <= 720)) && !unitOf(T[b.j]?.n || '')) { cl = a; cl2 = b; cut(i, b.j); break; } }
  // المواعيد المربوطة بالصلاة
  if (!cl && rel === undefined && c.pray) for (let i = 0; i < T.length; i++) { const a = T[i].n; if (!/^(?:و?بعد|قبل|عند|وقت|عقب|ورا|ويه|مع|before|after)$/.test(a)) continue; let k = i + 1; if (/^(?:صلاه|اذان|الاذان|صلاه)$/.test(T[k]?.n || '')) k++; const p = PRY[T[k]?.n || '']; if (p && c.pray[p] !== undefined) { cl = { m: Math.round((c.pray[p] + (/^(?:و?بعد|عقب|ورا|after)$/.test(a) ? 20 : /^(?:قبل|before)$/.test(a) ? -30 : 0)) / 5) * 5, j: k + 1, sure: true }; softM = cl.m; if (mode !== 'habit') cut(i, k + 1); else { r.range = p === 'f' ? 'am' : p === 'd' || p === 'a' ? 'noon' : 'pm'; cut(i, k + 1); } break; } if (/^النوم$/.test(T[k]?.n || '') && a === 'قبل') { softM = (c.bed ?? 1380) - 30; cl = { m: softM, j: k + 1, sure: true }; cut(i, k + 1); break; } }
  // ساعة صريحة
  if (!cl && rel === undefined) for (let i = 0; i < T.length; i++) { if (i && /^(?:ب|ل|في)?يوم$/.test(T[i - 1].n)) continue; const x = clock(T, i); if (x) { cl = x; cut(i, x.j); break; } }
  // حتى الخميس
  for (let i = 0; i < T.length; i++) if (/^(?:حتي|لغايه|لحد|لين|until|الي)$/.test(T[i].n)) { const x = dateAt(T, i + 1, c.base); if (x && (T[i].n !== 'الي' || T[i + 1].n === 'يوم')) { r.u = x.d; cut(i, x.j); break; } }
  // اليوم
  if (!d) for (let i = 0; i < T.length; i++) { if (i && VERB.test(T[i - 1].n) && !/^(?:غد|باجر|بكر|اليوم)/.test(T[i].n)) continue; const x = dateAt(T, i, c.base); if (x) { d = x.d; if (/ليل/.test(T[i].n) && !cl && rel === undefined) softM = DUTY.night; const from = i && /^(?:في|ب|من|علي)$/.test(T[i - 1].n) ? i - 1 : i; cut(from, x.j); break; } }
  // ساعة بقيت بعد حذف اليوم: «السته» في الآخر
  if (!cl && rel === undefined) for (let i = 0; i < T.length; i++) { if (i && /^(?:ب|ل|في)?يوم$/.test(T[i - 1].n)) continue; const x = clock(T, i); if (x) { cl = x; cut(i, x.j); break; } }
  // المدة
  for (let i = 0; i < T.length; i++) { const lead = /^(?:لمده|مده|طول|for)$/.test(T[i].n), y = durAt(T, lead ? i + 1 : i); if (y && (lead || (mode === 'habit' && !r.qty && i > 0 && /^ساعه$/.test(T[i].n) && FR[T[i - 1].n] === undefined) || (cl && mode === 'task' && !/^(?:قبل|بعد|كل)$/.test(T[i - 1]?.n || '')))) { if (lead && !cl && mode === 'task') { cut(i, i + 1); break; } len = y.m; if (mode === 'habit') r.qty = y.m >= 60 && y.m % 60 === 0 ? { v: y.m / 60, unit: 'ساعة' } : { v: y.m, unit: 'دقيقة' }; cut(i, y.j); break; } }
  // جزء من اليوم وحده: «العصر»، «بالليل»
  if (!cl && rel === undefined) for (let i = 0; i < T.length; i++) { const n = bare(T[i].n), p = DP[n]; if (!p || (n === T[i].n && !/^ال|[اءه]$/.test(n)) || /^(?:ص|م|عشا|عشاء|ظهر|فجر|عصر|ليل|صبح|صباح)$/.test(n) || (i && VERB.test(T[i - 1].n)) || (i && /^(?:بعد|قبل)$/.test(T[i - 1].n) && !/^الظهر|^الضهر/.test(n)) || (!i && T.length === 1)) continue; const after = i && T[i - 1].n === 'بعد'; if (mode === 'habit') r.range = p === 'fajr' || p === 'am' || p === 'duha' ? 'am' : p === 'noon' || p === 'asr' ? 'noon' : 'pm'; else { const pk = p === 'asr' ? 'a' : p === 'maghrib' ? 'm' : p === 'isha' ? 'i' : p === 'noon' ? 'd' : ''; softM = after ? DUTY.asr : pk && c.pray?.[pk] !== undefined ? Math.ceil((c.pray[pk] + 10) / 15) * 15 : DUTY[p]; } cut(after || (i && /^(?:في|من|ب)$/.test(T[i - 1].n)) ? i - 1 : i, i + 1); break; }
  // الأهمية
  for (let i = 0; i < T.length; i++) { const a = T[i].n, b = T[i + 1]?.n || '', x = /^(?:جدا|كلش|جدآ|اوي|مره|وايد)$/.test(b); if (/^(?:عاجل|عاجله|مستعجل|مستعجله|فوري|urgent)$/.test(a) || (/^(?:مهم|ضروري|ضروريه)$/.test(a) && x)) { r.p = 3; cut(i, x ? i + 2 : i + 1); break; } if (/^(?:مهم|ضروري|ضروريه|important)$/.test(a)) { r.p = 2; cut(i, i + 1); break; } if (/^غير$/.test(a) && /^(?:مستعجل|ضروري|مهم)$/.test(b)) { r.p = 1; cut(i, i + 2); break; } if (/^يمكن$/.test(a) && b === 'تاجيلها') { r.p = 1; cut(i, i + 2); break; } }
  if (mode === 'habit' && !r.qty) for (let i = 0; i < T.length; i++) { const q = quantity(T, i); if (q) { r.qty = { v: q.v, unit: q.unit }; let z = q.j; if (/^(?:باليوم|يوميا)$/.test(T[z]?.n || '')) z++; cut(i, z); break; } }
  if (mode === 'habit' && !r.qty) for (let i = 1; i < T.length; i++) if (/^(?:جزء|صفحه|حزب|كوب|ايه|حديث|لتر)$/.test(T[i].n) && (i === T.length - 1 || /^(?:من|واحد|واحده|,)$/.test(T[i + 1].n))) { r.qty = { v: 1, unit: unitOf(T[i].n)! }; cut(i, i + (/^واحد/.test(T[i + 1]?.n || '') ? 2 : 1)); break; }
  if (mode === 'habit' && !r.qty) for (let i = 0; i < T.length; i++) { const q = number(T, i); if (q && q.v > 1) { r.qty = { v: q.v, unit: '' }; cut(i, q.j); break; } }
  // تجميع الموعد
  const all = T.map(t => t.n).join(' '), now = c.now, soon = (!d || d === c.base) && !r.rep; let m: number | undefined, plus = false;
  if (rel !== undefined && now !== undefined) { m = now + rel; d = add(c.base, Math.floor(m / 1440)); r.at = hhmm(m); } else if (rel !== undefined) d = d || c.base;
  else if (cl) { if (softM !== undefined) m = softM; else { const x = settle(cl2 && !cl.part && cl2.part ? { ...cl, part: undefined } : cl, { title: all, now, soon }); m = x.m; plus = x.next;
      if (cl2) { const e = settle(cl2, { title: all, now, soon }).m; let a = cl.m; if (!cl.part && a < 780) { const A = a % 720, cand = [A, A + 720].filter(z => z < e); a = cand.length ? cand[cand.length - 1] : A; if (e - a > 600 && a + 720 < e) a += 720; } else a = m; if (!cl2.part && !cl.part && cl2.m < 720 && cl.m >= 420 && cl.m < 720 && cl2.m <= cl.m) { m = cl.m; r.to = hhmm(cl2.m + 720); } else { m = a; r.to = hhmm(!cl2.part && cl.part && e < a ? e + 720 : e); } plus = false; } }
    r.at = hhmm(m); if (len && !r.to) r.to = hhmm(m + len);
    if (r.at === r.to) r.to = undefined; if (!d) d = r.u ? c.base : now !== undefined && !r.rep && m <= now && !plus ? add(c.base, 1) : c.base; else if (d === c.base && now !== undefined && m <= now && !plus && !r.rep && !/اليوم|هسه/.test(nz(raw))) d = add(c.base, 1); if (plus && (now === undefined || now > 240 || d !== c.base)) d = add(d, 1); }
  else if (softM !== undefined) { r.at = hhmm(softM); r.soft = true; if (!d) d = now !== undefined && softM <= now && !r.rep ? add(c.base, 1) : c.base; }
  if (r.rep && !d) d = c.base; if (r.u && !d) d = c.base; if (r.u && d && r.u <= d) r.u = undefined; if (r.told && r.at && r.rem === undefined) r.rem = 0; if (!r.at) delete r.rem; r.d = d;
  while (T.length > 1 && (TAIL.test(T[T.length - 1].n) || T[T.length - 1].n === ',')) T.pop(); while (T.length > 1 && /^(?:ان|في|علي|,|و|ب|اني|انو|انه|at|on|to|بان|حتي|عشان)$/.test(T[0].n)) T.shift(); T = T.filter((t, i) => !(t.n === ',' && (!i || T[i - 1]?.n === ',')));
  let t = T.map(x => x.w).join(' ').replace(/ ([،,؛])/g, '$1').replace(/\s+/g, ' ').trim(); if (r.told) t = t.replace(/^ب(?=ال|\S{4})/, m0 => (/^ب(?:ال|زيا|دوا|موع|اتص|اجت|شرا)/.test(nz(t)) ? '' : m0)); if (/^(?:و)(?=[\u0621-\u064a]{4})/.test(t) && T.length && raw.trim()[0] === 'و') t = t.slice(1); r.t = t; return r;
}

/* ---------- المشتريات ---------- */
const PACK = /^(?:كيلو|كيلوين|كيلوات|كغ|كغم|kg|غم|غرام|جرام|لتر|لترين|ليتر|علبه|علب|علبتين|كيس|اكياس|كيسين|حبه|حبات|حبتين|قطعه|قطع|قطعتين|طبقه|طبق|طبقتين|باكيت|باكيتات|باكيتين|بكيت|كارتون|كارتونه|كراتين|درزن|دزينه|شده|شدتين|ربطه|ربطات|ضمه|بطل|بطاله|قنينه|قناني|قزازه|جالون|سطل|صندوق|صناديق|صندوقين|رغيف|ارغفه|شريط|شرايط|شريطين|كوم|كومه|g|l)$/;
const WW = /^و(?:رق|رقه|رقي|رود|ردي|سائد|ساده|سادات|قود|لاعه|لاعات|صل|صله|اي|اير|ايت|ايتكس|جبه|جبات|زن|يفر|يسكي|شاح|رده|رد|صفه|اقي|يندكس)$/;
export const BUY = /^(?:و?(?:اشتري|اشترلي|اشتريلي|اشتريلنا|نشتري|تشتري|يشتري|اشتر|شتري|شراء|اشري|نشري|شري|تسوق|اتسوق|جيب|جيبلي|جيبيلي|جيبي|جبلي|اجيب|نجيب|تجيب|تجيبلي|اجيبلي|ناخذ|هات|هاتلي|جبولي|اقضي|buy|get))$/;
const PEOPLE = /^(?:ال)?(?:ولد|ولدي|اولاد|اولادي|الاولاد|بنت|بنتي|بناتي|البنات|اطفال|جهال|جهالي|ابني|ابوي|ابويه|امي|اختي|اخوي|اخوانه|زوجتي|مرتي|زوجي|اهلي|اهل|جدتي|جدي|صديقي|درجه|درجات|علامه|شهاده|معدل)$/;
export function buyItems(t: string): string[] {
  let T = toks(t); while (T.length > 1 && (BUY.test(T[0].n) || /^(?:لي|لنا|للبيت|البيت|ناقصنا|ناقصني|محتاجين|نحتاج|يحتاج|اغراض|غراض|:|,|ان)$/.test(T[0].n))) T.shift();
  T = T.filter((x, i) => !(/^(?:للبيت|بالسوق)$/.test(x.n)) && !(/^(?:من|الي|في)$/.test(x.n) && /^(?:ال)?(?:سوق|سوبرماركت|صيدليه|بقاله|دكان|محل|مول|اسواق|مخبز|فرن|قصاب|بيت|قائمه|مشتريات|تسوق)$/.test(T[i + 1]?.n || '')) && !(/^(?:ال)?(?:سوق|سوبرماركت|صيدليه|بقاله|دكان|محل|مول|اسواق|مخبز|فرن|قصاب|بيت|قائمه|مشتريات|تسوق)$/.test(x.n) && /^(?:من|الي|في|قائمه)$/.test(T[i - 1]?.n || '')) && !/^(?:للمشتريات|بالمشتريات|لقائمه)$/.test(x.n));
  const out: Tok[][] = [[]]; for (const x of T) { if (x.n === ',') { out.push([]); continue; } if (x.n[0] === 'و' && x.n.length > 2 && !WW.test(x.n) && out[out.length - 1].length && !(/^و(?:نص|نصف|ربع|ثلث)$/.test(x.n) && !PACK.test(T[T.indexOf(x) + 1]?.n || ''))) { out.push([{ w: x.w.replace(/^و/, ''), n: x.n.slice(1) }]); continue; } out[out.length - 1].push(x); }
  return out.filter(x => x.length).map(x => { const y = item(x); return [y.q, y.t].filter(Boolean).join(' '); }).filter(Boolean).slice(0, 30);
}
const HALF: Record<string, string> = { نص: 'نصف', نصف: 'نصف', ربع: 'ربع' };
/** غرض واحد وكميته */
export function item(T: Tok[]): { t: string; q?: string } {
  const at = (i: number): { q: string; j: number } | null => { const a = T[i]?.n || ''; if (HALF[a] && PACK.test(T[i + 1]?.n || '')) return { q: `${HALF[a]} ${T[i + 1].w}`, j: i + 2 }; const n = number(T, i); let q = n ? String(n.v) : '', j = n ? n.j : i; if (PACK.test(T[j]?.n || '')) { const d = /ين$/.test(T[j].n); q = n ? `${q} ${T[j].w}` : d ? `2 ${T[j].w.replace(/ين$/, '').replace(/ت$/, 'ة')}` : T[j].w; j++; if (/^و(?:نص|نصف|ربع)$/.test(T[j]?.n || '')) { q += ` ${T[j].w}`; j++; } return { q, j }; } return n ? { q, j } : null; };
  const a = at(0); if (a && a.j < T.length) return { t: T.slice(a.j).map(x => x.w).join(' '), q: a.q }; for (let i = 1; i < T.length; i++) { const b = at(i); if (b && b.j === T.length) return { t: T.slice(0, i).map(x => x.w).join(' '), q: b.q }; } return { t: T.map(x => x.w).join(' ') };
}
export const isBuy = (t: string): boolean => { const T = toks(t); return !!T[0] && ((BUY.test(T[0].n) && !(/جيب|جب|هات|get|اقضي|ناخذ/.test(T[0].n) && (PEOPLE.test((T[1]?.n || '').replace(/^ل(?=ل)/, '')) || (T.length < 2)))) || /^(?:ناقصنا|ناقصني)$/.test(T[0].n) || /(?:الي|في|ل|ب|علي) ?(?:قائمه )?(?:ال|ل)?(?:مشتريات|تسوق)$/.test(T.map(x => x.n).join(' '))); };
