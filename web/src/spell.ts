/** من المكتوب إلى المنطوق: الأرقام والساعات والنسب تُقال كلمات، والبطاقة تُختصر إلى جملة. */
import { getLang } from './util.ts';
const ONE = ['صِفْر', 'وَاحِد', 'اِثْنَان', 'ثَلاث', 'أَرْبَع', 'خَمْس', 'سِتّ', 'سَبْع', 'ثَمَان', 'تِسْع', 'عَشْر'], TEN = ['', '', 'عِشْرُون', 'ثَلاثُون', 'أَرْبَعُون', 'خَمْسُون', 'سِتُّون', 'سَبْعُون', 'ثَمَانُون', 'تِسْعُون'], HUN = ['', 'مِئَة', 'مِئَتَان', 'ثَلاثُمِئَة', 'أَرْبَعُمِئَة', 'خَمْسُمِئَة', 'سِتُّمِئَة', 'سَبْعُمِئَة', 'ثَمَانُمِئَة', 'تِسْعُمِئَة'];
/** f: المعدود مؤنث، فيبقى العدد بلا تاء */
export function words(n: number, f = false): string {
  if (n < 0) return 'ناقِص ' + words(-n, f); if (!Number.isInteger(n)) { const [a, b] = String(Math.round(n * 10) / 10).split('.'); return b === '5' ? `${words(+a, f)} ونِصْف` : b ? `${words(+a, f)} فاصِلة ${words(+b)}` : words(+a, f); }
  if (n <= 10) return n < 3 ? (n === 1 && f ? 'وَاحِدَة' : n === 2 && f ? 'اِثْنَتَان' : ONE[n]) : ONE[n] + (f ? '' : n === 8 ? 'ِيَة' : 'َة');
  if (n < 20) return n === 11 ? (f ? 'إِحْدَى عَشْرَة' : 'أَحَدَ عَشَر') : n === 12 ? (f ? 'اِثْنَتَا عَشْرَة' : 'اِثْنَا عَشَر') : f ? `${ONE[n - 10]} عَشْرَة` : `${words(n - 10)} عَشَر`;
  if (n < 100) return (n % 10 ? `${words(n % 10, f)} وَ` : '') + TEN[Math.floor(n / 10)];
  if (n < 1000) return HUN[Math.floor(n / 100)] + (n % 100 ? ` وَ${words(n % 100, f)}` : '');
  if (n < 1e6) { const k = Math.floor(n / 1000), r = n % 1000; return (k === 1 ? 'أَلْف' : k === 2 ? 'أَلْفَان' : k <= 10 ? `${words(k)} آلاف` : `${words(k)} أَلْف`) + (r ? ` وَ${words(r, f)}` : ''); }
  return String(n);
}
const HR = ['', 'الواحِدَة', 'الثّانِيَة', 'الثّالِثَة', 'الرّابِعَة', 'الخامِسَة', 'السّادِسَة', 'السّابِعَة', 'الثّامِنَة', 'التّاسِعَة', 'العاشِرَة', 'الحادِيَةَ عَشْرَة', 'الثّانِيَةَ عَشْرَة'];
const clock = (h: number, m: number, ap: string): string => { const x = ((h + 11) % 12) + 1, q = m === 15 ? ' والرُّبْع' : m === 30 ? ' والنِّصْف' : m === 20 ? ' والثُّلْث' : m === 45 ? ' إِلّا رُبْعاً' : m === 40 ? ' إِلّا ثُلْثاً' : m ? ` و${words(m, true)} دَقِيقَة` : ''; return `${HR[m === 45 || m === 40 ? (x % 12) + 1 : x]}${q}${ap ? (/ص/.test(ap) ? ' صَباحاً' : ' مَساءً') : ''}`; };
const FEM = /^(مهام|مهمة|عادات|عادة|صلوات|صلاة|ساعات|ساعة|دقائق|دقيقة|نقاط|نقطة|خطوات|خطوة|صفحات|صفحة|مرات|مرة|سنوات|سنة|ركعات|ركعة|أشياء|ليالي|آيات|آية|محطات|محطة|درجات|درجة)/;
export function spoken(t: string): string {
  let s = t.replace(/[\p{Extended_Pictographic}\u200d\ufe0f≈·•«»"“”]/gu, ' ').replace(/(\d),(?=\d{3})/g, '$1'); if (getLang() !== 'ar') return s.replace(/\s+/g, ' ').trim();
  s = s.replace(/(\d{1,2}):(\d\d)\s*([صم])?(?![\u0621-\u064a])/g, (_, h, m, a) => clock(+h, +m, a || '')).replace(/الساعة (\d{1,2})\s*([صم])?(?![\d\u0621-\u064a])/g, (_, h, a) => `الساعَة ${clock(+h, 0, a || '')}`).replace(/(\d{1,2})\s+([صم])(?![\u0621-\u064a])/g, (_, h, a) => clock(+h, 0, a)).replace(/(\d+)\s*\/\s*(\d+)/g, '$1 من $2').replace(/(\d+(?:\.\d+)?)\s*[%٪]/g, (_, n) => `${words(+n)} بِالمِئَة`).replace(/(\d+(?:\.\d+)?)(\s+)?([\u0621-\u064a]+)?/g, (_, n, sp, w) => `${+n < 1e6 ? words(+n, !!w && FEM.test(w)) : n}${sp || (w ? ' ' : '')}${w || ''}`);
  return s.replace(/\s+([،.؟!:])/g, '$1').replace(/\s+/g, ' ').trim();
}
/** جواب المحادثة كما يُقال: جملته الأولى وما في رأس بطاقته، بلا جداول */
export function gist(html: string): string { const d = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html').body.firstElementChild as HTMLElement, z = d.querySelector('.qvz'), out: string[] = []; const own = [...d.childNodes].filter(n => n !== z && !(n as Element).matches?.('ul')).map(n => n.textContent || '').join(' ').trim(); if (own) out.push(own); if (z) { const q = z.querySelector('.qvq'), n = z.querySelector('.qvn'); if (q) { const r = q.querySelector('text')?.textContent; out.push(`${r && r !== '—' ? r + '، ' : ''}${q.querySelector('b')?.textContent || ''}. ${q.querySelector('p')?.textContent || ''}`); } if (n) out.push(n.textContent || ''); z.querySelectorAll(':scope > p').forEach(p => out.push(p.textContent || '')); if (!q && !n) { const rows = [...z.querySelectorAll('.qvl span,.qvb span')].slice(0, 3).map(x => x.textContent || ''); if (rows.length) out.push(rows.join('، ')); } } d.querySelectorAll(':scope > ul li').forEach((l, i) => { if (i < 3) out.push(l.textContent || ''); }); return out.map(x => x.trim().replace(/[.،]?$/, '.')).join(' ').slice(0, 420); }
