/** صوت رفيق: متحدث واحد في التطبيق كله. الجمل الثابتة ملفات جاهزة، وما سواها يُنطق على خادم نَيْسَب ولا يُحفظ فيه. */
import { api } from './cloud.ts';
import { isDemo, pref } from './store.ts';
import { spoken } from './spell.ts';
import { getLang } from './util.ts';
let ax: AudioContext | null = null, out: GainNode | null = null, an: AnalyserNode | null = null, cur: AudioBufferSourceNode | null = null, turn = 0;
function dev(): AudioContext | null { if (ax) return ax; try { ax = new AudioContext(); } catch { return null; } out = ax.createGain(); out.gain.value = 1; an = ax.createAnalyser(); an.fftSize = 256; /* لمسة دفء خفيفة، وضغط يمنع القفزات */ const w = ax.createBiquadFilter(); w.type = 'lowshelf'; w.frequency.value = 220; w.gain.value = 2; const c = ax.createDynamicsCompressor(); c.threshold.value = -20; c.ratio.value = 2.4; out.connect(w).connect(c).connect(an).connect(ax.destination); return ax; }
/** المتصفح لا يسمح بالصوت إلا بعد لمسة: نفتحه معها */
import { toast } from './ui.ts';
import { L } from './util.ts';
export const wakeVoice = (): void => { const a = dev(); if (a && a.state !== 'running') void a.resume(); };
export const voiceOn = (): boolean => pref().snd !== false && pref().vox !== false;
/** قوة الصوت الآن من 0 إلى 1، لتتحرك معه صورة رفيق */
export function loud(): number { if (!an || !cur) return 0; const d = new Uint8Array(an.fftSize); an.getByteTimeDomainData(d); let s = 0; for (const x of d) s += (x - 128) ** 2; return Math.min(1, Math.sqrt(s / d.length) / 34); }
export const speaking = (): boolean => !!cur;
export function hush(): void { turn++; try { cur?.stop(); } catch { /* */ } cur = null; }
const mem = new Map<string, Promise<AudioBuffer | null>>();
const C = 'mh-voice';
async function bytes(k: string, get: () => Promise<Response>): Promise<ArrayBuffer | null> { try { const c = await caches.open(C), had = await c.match(k); if (had) return await had.arrayBuffer(); const r = await get(); if (!r.ok || !/audio/.test(r.headers.get('content-type') || '')) return null; void c.put(k, r.clone()).then(async () => { const ks = await c.keys(); if (ks.length > 160) for (const q of ks.slice(0, 40)) await c.delete(q); }).catch(() => {}); return await r.arrayBuffer(); } catch { try { const r = await get(); return r.ok ? await r.arrayBuffer() : null; } catch { return null; } } }
const hash = (s: string): string => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { a = (a * 33) ^ s.charCodeAt(i); b = (b * 31) ^ s.charCodeAt(i); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/** الصوت يبقى على الجهاز وحده، فالجملة نفسها لا تُطلب مرتين */
function load(t: string): Promise<AudioBuffer | null> { const k = hash(getLang() + t), had = mem.get(k); if (had) return had; const p = bytes(`/v/${k}`, () => api('/api/voice', JSON.stringify({ t, lang: getLang() }), 'application/json')).then(async b => (b && dev() ? await ax!.decodeAudioData(b) : null)).catch(() => null); mem.set(k, p); if (mem.size > 24) mem.delete(mem.keys().next().value!); void p.then(x => { if (!x) mem.delete(k); }); return p; }
const clip = (id: string): Promise<AudioBuffer | null> => { const k = `/voice/${getLang()}-${id}.mp3`, had = mem.get(k); if (had) return had; const p = bytes(k, () => fetch(k)).then(async b => (b && dev() ? await ax!.decodeAudioData(b) : null)).catch(() => null); mem.set(k, p); return p; };
const play = (b: AudioBuffer, me: number): Promise<void> => new Promise(ok => { if (me !== turn || !ax) return ok(); const s = ax.createBufferSource(); s.buffer = b; s.connect(out!); cur = s; s.onended = () => { if (cur === s) cur = null; ok(); }; s.start(); });
/** جمل قصيرة تُطلب الواحدة والتالية معها، فيبدأ الكلام سريعاً ولا ينقطع */
const cut = (t: string): string[] => { const out: string[] = []; for (const s of t.split(/(?<=[.؟!?])\s+/)) { if (!/[\p{L}\d]/u.test(s)) continue; if (out.length && (out[out.length - 1] + s).length < 46) out[out.length - 1] += ' ' + s; else if (s.length > 190) out.push(...(s.match(/.{1,180}(?:[،,]|\s|$)/g) || [s])); else out.push(s); } return out.slice(0, 7); };
/** يقول الكلام. يعود false إن تعذر الصوت، فيكفي المكتوب */
export async function speak(text: string, began: () => void = () => {}): Promise<boolean> { const t = spoken(text); if (!t || isDemo() || !dev()) return false; hush(); const me = turn, xs = cut(t); let any = false; if (ax!.state !== 'running') { await Promise.race([ax!.resume(), new Promise(r => setTimeout(r, 400))]); if (ax!.state as string !== 'running') return false; } for (let i = 0; i < xs.length; i++) { const p = load(xs[i]); if (xs[i + 1]) void p.then(() => { if (me === turn) void load(xs[i + 1]); }); const b = await p; if (me !== turn) return any; if (!b) return any; if (!any) { any = true; began(); } await play(b, me); } return any; }
/** جملة جاهزة بصوته: tools/voice.py */
/** زر «اسمع»: يقرأ، والضغط ثانية يوقفه */
export function sayIt(b: HTMLElement, text: string): void { if (cur) { hush(); return; } wakeVoice(); b.classList.add('on'); void speak(text).then(ok => { b.classList.remove('on'); if (!ok) toast(L('الصوت يحتاج إلى إنترنت وحسابك', 'Voice needs a connection and your account')); }); }
export async function cue(id: string): Promise<boolean> { if (!voiceOn() || document.hidden || !dev()) return false; if (ax!.state !== 'running') { await Promise.race([ax!.resume(), new Promise(r => setTimeout(r, 300))]); if (ax!.state as string !== 'running') return false; } const b = await clip(id); if (!b) return false; hush(); await play(b, turn); return true; }
/** يوقظ الخادم قبل أول كلمة */
let warm = 0; export const warmUp = (): void => { if (isDemo() || Date.now() - warm < 2e5) return; warm = Date.now(); void fetch('/api/hear').catch(() => {}); void fetch('/api/voice').catch(() => {}); };
