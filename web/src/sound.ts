/** أصوات نَيْسَب: نغمات دافئة هادئة تُولَّد على الجهاز، خافتة وقصيرة. تُطفأ من الإعدادات. */
import { pref } from './store.ts';
export type Snd = 'tap' | 'nav' | 'open' | 'close' | 'tick' | 'pop' | 'add' | 'done' | 'day' | 'rec' | 'recoff' | 'star' | 'err';
let tape: MediaStreamAudioDestinationNode | null = null;
/** مسار الصوت نفسه لتسجيل القصة فيديو */
export const soundTrack = (): MediaStreamTrack[] => { if (pref().snd === false || !dev()) return []; tape ??= ax!.createMediaStreamDestination(); lpf?.connect(tape); return tape.stream.getAudioTracks(); };
let lpf: BiquadFilterNode | null = null, ax: AudioContext | null = null, out: GainNode | null = null, last = 0;
function dev(): AudioContext | null {
  if (ax) return ax; try { ax = new AudioContext(); } catch { return null; } out = ax.createGain(); out.gain.value = 0.42; const lp = ax.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; const d = ax.createDelay(0.5), fb = ax.createGain(), wet = ax.createGain(); d.delayTime.value = 0.11; fb.gain.value = 0.34; wet.gain.value = 0.3; out.connect(lp).connect(ax.destination); lpf = lp; lp.connect(d); d.connect(fb).connect(d); d.connect(wet).connect(ax.destination); return ax;
}
/** ضربة كاليمبا: أساس مع توافقي سريع الخفوت */
function note(f: number, at: number, v: number, len = 0.42): void { const a = ax!, t = a.currentTime + at; for (const [m, g, l] of [[1, 1, len * 1.25], [2, 0.12, len * 0.7], [0.5, 0.18, len]]) { const o = a.createOscillator(), k = a.createGain(); o.type = 'sine'; o.frequency.value = f * m; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(v * g, t + 0.02); k.gain.exponentialRampToValueAtTime(0.0006, t + l); o.connect(k).connect(out!); o.start(t); o.stop(t + l + 0.03); } }
function air(at: number, v: number, a0: number, a1: number, len: number): void { const a = ax!, t = a.currentTime + at, n = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / d.length); const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = n; b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(a0, t); b.frequency.exponentialRampToValueAtTime(a1, t + len); g.gain.value = v; s.connect(b).connect(g).connect(out!); s.start(t); }
// سلّم خماسي على ري: لا نغمتين فيه تتنافران
const P5 = [293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
export function play(s: Snd, i = 0): void {
  if (pref().snd === false || document.hidden) return; const n = performance.now(); if ((s === 'tap' || s === 'nav') && n - last < 60) return; last = n; if (!dev()) return; void ax!.resume(); ring_(s, i, 0);
}
/** أصوات القصة كلها دفعة واحدة، بلا انتظار تشغيلها */
export async function mixdown(cues: Array<[number, Snd]>, dur: number): Promise<AudioBuffer | null> {
  if (pref().snd === false || typeof OfflineAudioContext === 'undefined') return null; const keep = [ax, out] as const, o = new OfflineAudioContext(1, Math.ceil(48000 * dur), 48000); try { ax = o as unknown as AudioContext; out = o.createGain(); out.gain.value = 0.7; out.connect(o.destination); for (const [t, s] of cues) ring_(s, 0, t); } finally { [ax, out] = keep; } return o.startRendering();
}
function ring_(s: Snd, i: number, at: number): void {
  const N_ = (f: number, t: number, v: number, l?: number): void => note(f, at + t, v, l), A_ = (t: number, v: number, a: number, b: number, l: number): void => air(at + t, v, a, b, l);
  if (s === 'tap') N_(P5[1], 0, 0.045, 0.09); else if (s === 'nav') N_(P5[(i % 5) + 1], 0, 0.07, 0.2); else if (s === 'open') { A_(0, 0.05, 500, 1500, 0.16); N_(P5[3], 0.02, 0.035, 0.18); } else if (s === 'close') A_(0, 0.04, 1300, 420, 0.14);
  else if (s === 'tick') N_(P5[4], 0, 0.05, 0.08); else if (s === 'pop') N_(P5[6], 0, 0.08, 0.2); else if (s === 'add') { N_(P5[2], 0, 0.09, 0.26); N_(P5[4], 0.07, 0.09, 0.32); } else if (s === 'done') { N_(P5[4], 0, 0.12, 0.34); N_(P5[7], 0.085, 0.11, 0.55); }
  else if (s === 'day') [2, 4, 5, 7].forEach((k, j) => N_(P5[k], j * 0.1, 0.11, 0.8)); else if (s === 'star') { N_(P5[7] * 1.5, 0, 0.05, 0.7); N_(P5[7] * 2, 0.12, 0.035, 0.9); } else if (s === 'rec') { N_(P5[3], 0, 0.1, 0.18); N_(P5[6], 0.09, 0.1, 0.3); } else if (s === 'recoff') { N_(P5[6], 0, 0.09, 0.18); N_(P5[3], 0.09, 0.09, 0.3); } else N_(P5[0] * 0.75, 0, 0.09, 0.22);
}
