/** التعرف على الكلام من المتصفح نفسه. نَيْسَب لا يستلم الصوت ولا يحفظه. */
import { pref } from './store.ts';
import { canRecord, record16 } from './ear.ts';
import { isDemo } from './store.ts';
import { getLang, L } from './util.ts';
export const DIA: Array<[string, string, string]> = [['ar-IQ', 'العراق', 'Iraq'], ['ar-SA', 'السعودية', 'Saudi Arabia'], ['ar-AE', 'الإمارات', 'UAE'], ['ar-KW', 'الكويت', 'Kuwait'], ['ar-QA', 'قطر', 'Qatar'], ['ar-BH', 'البحرين', 'Bahrain'], ['ar-OM', 'عُمان', 'Oman'], ['ar-YE', 'اليمن', 'Yemen'], ['ar-JO', 'الأردن', 'Jordan'], ['ar-SY', 'سوريا', 'Syria'], ['ar-LB', 'لبنان', 'Lebanon'], ['ar-PS', 'فلسطين', 'Palestine'], ['ar-EG', 'مصر', 'Egypt'], ['ar-LY', 'ليبيا', 'Libya'], ['ar-TN', 'تونس', 'Tunisia'], ['ar-DZ', 'الجزائر', 'Algeria'], ['ar-MA', 'المغرب', 'Morocco'], ['ar-SD', 'السودان', 'Sudan']];
interface SR extends EventTarget { lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
const Rec = (): (new () => SR) | undefined => (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition;
/** على أجهزة Apple لا يُعتمد على تعرّف المتصفح داخل التطبيق المثبّت، فأذن رفيق أولاً */
const apple = (): boolean => /iPhone|iPad|Macintosh/.test(navigator.userAgent);
const own = (): boolean => canRecord() && !isDemo() && navigator.onLine;
export const canListen = (): boolean => !!Rec() || own();
export interface Ear { stop: () => void; cancel: () => void }
export interface Hear { live: (t: string) => void; level?: (v: number) => void; think?: () => void; done: (t: string) => void; fail: (why: string) => void }
export function listen(o: Hear): Ear | null {
  const R = Rec(); if (own() && (apple() || !R)) return record16(o); if (!R) { o.fail(L('متصفحك لا يحوّل الصوت إلى نص. اضغط ميكروفون لوحة المفاتيح وتكلم، وسأفهم المكتوب.', 'This browser cannot turn speech into text. Use the keyboard microphone instead.')); return null; }
  const r = new R(); let text = '', live = '', dead = false, idle = 0; const quiet = (ms: number): void => { clearTimeout(idle); idle = window.setTimeout(() => { try { r.stop(); } catch { /* */ } }, ms); };
  r.lang = getLang() === 'ar' ? pref().dia || 'ar-IQ' : 'en-US'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
  r.onresult = e => { text = ''; live = ''; for (let i = 0; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) text += ' ' + x[0].transcript; else live += ' ' + x[0].transcript; } o.live((text + live).replace(/\s+/g, ' ').trim()); quiet(2200); };
  let alt: Ear | null = null; r.onerror = e => { if (dead || e.error === 'aborted') return; dead = true; clearTimeout(idle); if (own() && !text && !live && /network|service-not-allowed|language-not-supported/.test(e.error)) { alt = record16(o); return; } o.fail(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? L('الميكروفون غير مسموح. فعّله لنَيْسَب من إعدادات المتصفح، أو اكتب.', 'Microphone is blocked. Allow it in the browser settings, or type.') : e.error === 'no-speech' ? L('لم أسمع شيئاً. حاول ثانية.', 'I heard nothing. Try again.') : e.error === 'network' ? L('تحويل الصوت يحتاج إلى إنترنت.', 'Speech needs a connection.') : L('تعذّر سماعك. حاول ثانية أو اكتب.', 'Could not hear you. Try again or type.')); };
  r.onend = () => { clearTimeout(idle); if (dead) return; dead = true; const t = (text + live).replace(/\s+/g, ' ').trim(); if (t) o.done(t); else o.fail(L('لم أسمع شيئاً. حاول ثانية.', 'I heard nothing. Try again.')); };
  try { r.start(); quiet(8000); } catch { o.fail(L('تعذّر فتح الميكروفون.', 'Could not open the microphone.')); return null; }
  return { stop: () => { if (alt) return alt.stop(); try { r.stop(); } catch { /* */ } }, cancel: () => { dead = true; clearTimeout(idle); alt?.cancel(); try { r.abort(); } catch { /* */ } } };
}
