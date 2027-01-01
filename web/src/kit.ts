/** عدّة صَرح داخل نَيْسَب: تفعيل يصل بالبريد نفسه، ورأي يُحدَّد مكانه على الشاشة، وبطاقة صَرح، ووضع العرض داخل موقع صَرح. */
import { rpc, sb, type Me } from './cloud.ts';
import { isDemo } from './store.ts';
import { $ } from './ui.ts';
import { L } from './util.ts';
type Kit = { voice(): void; about(): void; redeem(c: string): Promise<{ ok: boolean; why?: string }> };
export const kit = (): Kit | undefined => (window as unknown as { SarhKit?: Kit }).SarhKit;
let me: () => Me | null = () => null, asked = '';
/** قاعدة نَيْسَب تسأل صَرح بنفسها عن هذا الحساب، ثم تفتحه أو توقفه */
export async function syncLicence(): Promise<string> { const r = await rpc<{ status: string }>('mh_sarh_sync'); dispatchEvent(new Event('mh-me')); return r.status; }
export function kitStart(get: () => Me | null, ask: (q: string) => void, go: (v: string) => void): void {
  if (document.getElementById('sarh-js')) return; me = get; const demo = isDemo();
  (window as unknown as Record<string, unknown>).SARH_APP = {
    ownPush: true, product: 'mihwer', name: 'نَيْسَب', accent: '#0f7480', get demo() { return isDemo(); },
    token: async () => { const s = (await sb?.auth.getSession())?.data.session; return s ? { token: s.access_token, key: import.meta.env.VITE_SUPABASE_KEY, name: me()?.name || '' } : null; },
    view: () => $('.sh header h2')?.textContent || $('#nav [aria-current=page]')?.textContent?.trim() || L('المسار', 'Road'), ask, go,
    trial: () => { const m = me(); return m ? { plan: m.plan === 'paid' ? 'paid' : m.plan === 'stopped' ? 'stopped' : m.write ? 'trial' : 'ended', trial_end: m.plan === 'trial' ? m.until || undefined : undefined } : {}; },
    onAccess: (st: string) => { const paid = me()?.plan === 'paid'; if (asked !== st && ((st === 'active' && !paid) || (st === 'revoked' && paid))) { asked = st; void syncLicence().catch(() => { /* تُعاد في الفتح القادم */ }); } },
  };
  const s = document.createElement('script'); s.id = 'sarh-js'; s.src = '/sarh-kit.js'; s.onload = () => { if (demo) dispatchEvent(new Event('sarh-app:ready')); }; document.head.append(s);
}
