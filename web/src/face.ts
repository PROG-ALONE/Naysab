/** الصورة الشخصية: تُقصّ مربعة وتُصغَّر على الجهاز، ولا تظهر في الصدارة إلا بإذن صاحبها. */
import { pref, setPref } from './store.ts';
import { esc, L } from './util.ts';
import { ic, toast } from './ui.ts';
const OK = /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
export const safePic = (x: unknown): string => (typeof x === 'string' && x.length < 16000 && OK.test(x) ? x : '');
/** صورة أو أول حرف من الاسم */
export const face = (name: string, pic: unknown, c: string): string => { const p = safePic(pic); return p ? `<em class="fac"><img src="${p}" alt=""></em>` : `<em style="--c:${c}">${esc([...name.replace(/^(سائر|Walker)\s*/, '')][0] || '؟')}</em>`; };
const draw = (b: ImageBitmap | HTMLImageElement, n: number, q: number): string => { const c = document.createElement('canvas'), w = b.width, h = b.height, s = Math.min(w, h); c.width = c.height = n; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(b, (w - s) / 2, Math.max(0, (h - s) * 0.32), s, s, 0, 0, n, n); let u = c.toDataURL('image/webp', q); if (!u.startsWith('data:image/webp')) u = c.toDataURL('image/jpeg', q); return u; };
export async function setPhoto(f: File): Promise<boolean> {
  if (!/^image\//.test(f.type) && !/\.(heic|jpe?g|png|webp)$/i.test(f.name)) { toast(L('اختر صورة', 'Choose a photo')); return false; }
  const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); let n = 176, q = 0.8, p = draw(i, n, q); while (p.length > 11000 && q > 0.35) { q -= 0.12; if (q < 0.5) n = 144; p = draw(i, n, q); } let pc = draw(i, 48, 0.7); if (pc.length > 2500) pc = draw(i, 40, 0.5); if (p.length > 11900 || pc.length > 2600) throw new Error('big'); return setPref({ pic: p, pc }); } catch { toast(L('تعذّر فتح هذه الصورة. جرّب غيرها.', 'Could not open that photo. Try another.')); return false; } finally { URL.revokeObjectURL(u); }
}
/** يفتح استوديو الهاتف أو الكاميرا */
export function pickPhoto(done: () => void): void { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; document.body.append(i); i.addEventListener('change', () => { const f = i.files?.[0]; i.remove(); if (f) void setPhoto(f).then(ok => { if (ok) done(); }); }); i.addEventListener('cancel', () => i.remove()); i.click(); }
export const photoRow = (): string => { const p = safePic(pref().pic); return `<div class="fc phr"><button type="button" class="rw" data-a="pic">${p ? `<img src="${p}" alt="">` : ic('person')}<span>${L('صورتك', 'Your photo')}<small class="mut" style="display:block">${L('من استوديو الهاتف أو الكاميرا. تظهر في الصدارة إن سمحت.', 'From your photos or camera. On the board only if you allow.')}</small></span><b>${p ? L('تغيير', 'Change') : L('اختر', 'Choose')}</b></button>${p ? `<button type="button" class="link" data-a="picx">${L('احذف الصورة', 'Remove photo')}</button>` : ''}</div>`; };
