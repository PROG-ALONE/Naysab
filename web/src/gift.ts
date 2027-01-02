/** بطاقة هدية من الإدارة: تظهر مرة واحدة حين يُفعَّل الحساب بلا مقابل، وفيها رسالتها. */
import { rpc } from './cloud.ts';
import { ic, sheet } from './ui.ts';
import { L, num } from './util.ts';
import { play } from './sound.ts';

export function giftSpan(days: number | null): string {
  if (days === null) return L('مدى الحياة', 'for life');
  if (days % 365 === 0) { const y = days / 365; return L(y === 1 ? 'سنة كاملة' : `${num(y)} سنوات`, `${y} year${y > 1 ? 's' : ''}`); }
  if (days % 30 === 0) { const m = days / 30; return L(m === 1 ? 'شهراً كاملاً' : `${num(m)} أشهر`, `${m} month${m > 1 ? 's' : ''}`); }
  if (days % 7 === 0) { const w = days / 7; return L(w === 1 ? 'أسبوعاً' : `${num(w)} أسابيع`, `${w} week${w > 1 ? 's' : ''}`); }
  return L(`${num(days)} يوماً`, `${days} days`);
}

export function giftCard(g: { msg?: string; days: number | null }): void {
  const ribbon = `<svg viewBox="0 0 120 96" class="gift-r" aria-hidden="true"><rect x="16" y="40" width="88" height="48" rx="8" fill="var(--gold)"/><rect x="16" y="40" width="88" height="14" rx="6" fill="#f0b840"/><rect x="52" y="40" width="16" height="48" fill="#d94a3d"/><path d="M60 40c-6-12-26-16-26-28a10 10 0 0 1 26 6 10 10 0 0 1 26-6c0 12-20 16-26 28Z" fill="#e8564a"/></svg>`;
  const s = sheet({ title: '', cls: 'giftc', html: `<div class="gift-b">${ribbon}<small>${L('هدية من إدارة صَرح', 'A gift from Sarh')}</small><h2>${giftSpan(g.days)}</h2><p>${esc(g.msg) || L('أحبّتكم الإدارة فأهدتكم نَيْسَب، دون مقابل. ولا نسألكم إلا الدعاء.', 'The team gifted you Naysab, free. We ask only for your prayers.')}</p><button type="button" class="btn" data-a="ok">${ic('heart')} ${L('آمين، شكراً لكم', 'Amen, thank you')}</button></div>`, on: () => s.close() });
  play('star');
}
const esc = (x?: string): string => (x || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const markGiftSeen = (): void => { void rpc('mh_gift_seen').catch(() => {}); };
