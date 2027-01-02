/** الاتصال بالخادم: الجلسة والدوال. المفتاح هنا عام بطبيعته، والحماية كلها في القاعدة. */
import { AuthClient } from '@supabase/auth-js';
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined, KEY = import.meta.env.VITE_SUPABASE_KEY as string | undefined;
/** مكتبة الدخول وحدها، والدوال نطلبها بأنفسنا: يُحمَّل ربع ما كان */
export const sb: { auth: InstanceType<typeof AuthClient> } | null = URL_ && KEY ? { auth: new AuthClient({ url: `${URL_}/auth/v1`, headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, storageKey: 'mh_auth', flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }) } : null;
export interface Me { admin: boolean; name: string; plan: 'trial' | 'paid' | 'stopped'; write: boolean; until: string | null; vapid: string | null; sarh?: boolean; by?: string; board?: string | null; bonus?: number; gifts?: Array<{ pts: number; why: string }>; takes?: Array<{ name: string; what: string; at: string }>; codes?: Array<{ c: string; days: number | null }>; gift?: { msg?: string; days: number | null } }
export const VER = '9.0';
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!sb) throw new Error('no_server');
  /* جلسة تعذّر تجديدها بلا إنترنت ليست خروجاً: لا نسأل الخادم باسم مجهول، فنعامله كانقطاع */
  const k = (await sb.auth.getSession()).data.session; if (!k) throw Object.assign(new Error('no_session'), { code: 'no_session' });
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY!, authorization: `Bearer ${k.access_token}`, 'content-type': 'application/json' }, body: JSON.stringify(args) }), t = await r.text(); let data: unknown = null; try { data = t ? JSON.parse(t) : null; } catch { /* ليس JSON */ }
  if (!r.ok) { const e = data as { message?: string; code?: string } | null; throw Object.assign(new Error(e?.message || String(r.status)), { code: e?.code || String(r.status) }); }
  return data as T;
}
/** طلب إلى دوال نَيْسَب نفسها (الصوت) بجلسة صاحبها */
export async function api(path: string, body: string | ArrayBuffer, type: string): Promise<Response> { const k = sb && (await sb.auth.getSession()).data.session; if (!k) throw new Error('no_session'); return fetch(path, { method: 'POST', headers: { authorization: `Bearer ${k.access_token}`, apikey: KEY!, 'content-type': type }, body }); }
export const platform = (): string => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'Other'; };
export const installed = (): boolean => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
/** يُظهر زر Google فقط إن كان مفعّلاً في المشروع */
export async function hasGoogle(): Promise<boolean> { if (!URL_ || !KEY) return false; try { const r = await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: KEY } }); return ((await r.json()) as { external?: { google?: boolean } }).external?.google === true; } catch { return false; } }

/** آخر من دخل على هذا الجهاز، بلا انتظار الشبكة: جلسته محفوظة وحسابه معروف */
export function lastSeen(): { id: string; email: string; me: Me } | null { try { const a = JSON.parse(localStorage.getItem('mh_auth') || 'null') as { user?: { id?: string; email?: string }; refresh_token?: string } | null, m = JSON.parse(localStorage.getItem('mh_me') || 'null') as Me | null; return a?.refresh_token && a.user?.id && m && localStorage.getItem('mh_uid') === a.user.id ? { id: a.user.id, email: a.user.email || '', me: m } : null; } catch { return null; } }
