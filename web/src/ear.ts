/** أذن رفيق: يسجل حتى تسكت، ثم يرسل الصوت إلى خادم نَيْسَب فيعود نصاً، ولا يُحفظ منه شيء. يعمل حيث لا يعمل تعرّف المتصفح، كالتطبيق المثبّت على الآيفون. */
import { api } from './cloud.ts';
import { L } from './util.ts';
import type { Ear } from './voice.ts';
export const canRecord = (): boolean => !!navigator.mediaDevices?.getUserMedia && 'AudioContext' in window;
/** أخطاء سمع شائعة في آخر الفعل: «صلية» هي «صليت» */
const fix = (t: string): string => t.replace(/(^|\s)(صلي|مشي|قرأ|قرا|شرب|أنجز|انجز|خلص|كمل|سوي|نم|درس|اشتري|حفظ|أكمل|اكمل|سجل|رح|شفت?)ة(?=\s|$)/g, '$1$2ت').replace(/\s+/g, ' ').trim();
export function record16(o: { live: (t: string) => void; level?: (v: number) => void; think?: () => void; done: (t: string) => void; fail: (why: string) => void }): Ear {
  let dead = false, stop = (): void => {}, kill = (): void => {};
  void (async () => {
    let st: MediaStream; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch { if (!dead) { dead = true; o.fail(L('الميكروفون غير مسموح. فعّله لنَيْسَب من إعدادات الهاتف، أو اكتب.', 'Microphone is blocked. Allow it in settings, or type.')); } return; }
    if (dead) return st.getTracks().forEach(t => t.stop());
    const ax = new AudioContext(), src = ax.createMediaStreamSource(st), pr = ax.createScriptProcessor(4096, 1, 1), mute = ax.createGain(), R = ax.sampleRate / 16000, buf: Int16Array[] = []; mute.gain.value = 0; await ax.resume().catch(() => {});
    let n = 0, floor = 0.006, heard = 0, quiet = 0, t0 = performance.now(), pos = 0; o.live(L('أسمعك، تكلّم', 'Listening, go ahead'));
    const close = (): void => { pr.onaudioprocess = null; try { src.disconnect(); pr.disconnect(); mute.disconnect(); } catch { /* */ } st.getTracks().forEach(t => t.stop()); void ax.close().catch(() => {}); };
    kill = close;
    const end = async (): Promise<void> => { if (dead) return; dead = true; close(); if (!heard) return o.fail(L('لم أسمع شيئاً. حاول ثانية.', 'I heard nothing. Try again.')); o.think?.(); const all = new Int16Array(n); let k = 0; for (const b of buf) { all.set(b, k); k += b.length; } try { const r = await api('/api/hear', all.buffer as ArrayBuffer, 'application/octet-stream'); if (!r.ok) throw new Error(String(r.status)); const t = fix(((await r.json()) as { t: string }).t || ''); if (t) o.done(t); else o.fail(L('لم أفهم ما سمعت. أعد الكلام قريباً من الهاتف.', 'I could not make that out. Try again closer.')); } catch { o.fail(navigator.onLine ? L('تعذّر فهم الصوت الآن. حاول ثانية أو اكتب.', 'Could not process speech now. Try again or type.') : L('تحويل الصوت يحتاج إلى إنترنت.', 'Speech needs a connection.')); } };
    stop = () => void end();
    pr.onaudioprocess = e => { if (dead) return; const x = e.inputBuffer.getChannelData(0), m = Math.floor((x.length - pos) / R), b = new Int16Array(Math.max(0, m)); let s = 0; for (let i = 0; i < m; i++) { const a = pos + i * R, j = Math.floor(a), z = Math.min(x.length, Math.floor(a + R)); let v = 0; for (let q = j; q < z; q++) v += x[q]; v /= Math.max(1, z - j); s += v * v; b[i] = Math.max(-1, Math.min(1, v)) * 32767; } pos = Math.max(0, pos + m * R - x.length); buf.push(b); n += b.length; const rms = Math.sqrt(s / Math.max(1, m)), now = performance.now(), dt = (x.length / ax.sampleRate) * 1000; o.level?.(Math.min(1, rms * 9));
      if (now - t0 < 260) floor = Math.max(0.004, Math.min(0.02, rms)); const loud = rms > Math.max(0.011, floor * 2.4); if (loud) { heard += dt; quiet = 0; } else { quiet += dt; floor = floor * 0.97 + rms * 0.03; }
      if (heard > 120 && quiet > 1250) void end(); else if (!heard && now - t0 > 7500) void end(); else if (n > 16000 * 28) void end(); else if (!heard && n > 16000 * 1.5) { while (buf.length > 4) n -= buf.shift()!.length; } };
    src.connect(pr); pr.connect(mute).connect(ax.destination);
  })();
  return { stop: () => stop(), cancel: () => { dead = true; kill(); } };
}
