/** كتابة سريعة: «راجع الطبيب غداً 5 م» و«حليب 2 كغم». */
import { today } from './util.ts';
import { digits, item, nz, read, toks } from './nlp.ts';
export { digits };
const nw = (s: string): string => s.split(' ').map(nz).join(' ');
export function parseTask(raw: string, base = today()): { t: string; d?: string; at?: string; to?: string; u?: string; p: number } { const r = read(raw, { base }), at = r.soft ? undefined : r.at; return { t: r.t || raw.trim(), d: r.d, at, ...(r.to && at ? { to: r.to } : {}), ...(r.u ? { u: r.u } : {}), p: r.p }; }
export const SECS: Array<[string, string, string, string, string]> = [['veg', '🥬', 'خضار وفواكه', 'Produce', 'طماط|بندور|بنادور|قوط|خيار|بصل|ثوم|بطاط|تفاح|موز|برتقال|ليمون|خس|جزر|باذنجان|فلفل|رمان|عنب|تمر|بطيخ|رقي|نعناع|كرفس|فاكه|خضار|خضر'], ['food', '🥫', 'بقالة', 'Grocery', 'رز|تمن|سكر|شاي|قهوة|زيت|طحين|ملح|معكرون|عدس|حمص|فاصول|صلص|معجون|بهار|حليب|لبن|جبن|زبد|بيض|خبز|صمون|عيش|توست|كعك|معمول|نستله|جبس|شيبس|بيبسي|ببسي|كولا|مي|ماي|مويه|دبس|طحينيه|برغل|جريش|شعريه|نودلز|مكسرات|فستق|لوز|جوز|حب|تونه|كيك|بسكت|ماء|عصير|عسل|شوكولا|زبادي|قيمر'], ['meat', '🥩', 'لحوم وأسماك', 'Meat & fish', 'لحم|دجاج|سمك|كباب|نقانق|تونة|روبيان'], ['clean', '🧼', 'منظفات', 'Cleaning', 'صابون|شامبو|مسحوق|كلينكس|مناديل|معقم|قاصر|سائل|منظف|اسفنج|معجون اسنان|معجون أسنان|فرشاة|محارم|حفاض|بامبرز|زاهي|ديتول|فلاش|كلور|ليف'], ['med', '💊', 'صيدلية', 'Pharmacy', 'دواء|دوا|علاج|باراسيتول|بنادول|حبوب|بندول|فيتامين|شراب سعال|ضماد|لاصق|قطرة|مرهم'], ['home', '🏠', 'البيت', 'Home', 'مصباح|لمبة|بطاري|كهرب|مفرش|كرسي|ستار|قدر|صحن|ملعق|شاحن|سلك'], ['wear', '👕', 'ملابس', 'Clothes', 'قميص|بنطال|بنطلون|حذاء|جورب|جاكيت|دشداش|فستان|ملابس'], ['other', '🛍️', 'أخرى', 'Other', '']];
export function parseBuy(raw: string): { t: string; q?: string; s: string } {
  const { t, q } = item(toks(raw.trim()));
  // الأطول أولاً: «معجون أسنان» منظفات و«معجون» بقالة
  let best = '', s = 'other'; const z = ' ' + t.split(' ').map(nz).join(' '); for (const c of SECS) for (const w of c[4].split('|')) if (w && w.length > best.length && z.includes(' ' + nw(w))) { best = w; s = c[0]; } if (s === 'other') for (const c of SECS) for (const w of c[4].split('|')) if (w.length > 2 && w.length > best.length && z.includes('ال' + nw(w))) { best = w; s = c[0]; }
  return { t, q, s };
}
