/** «اسمع يومك»: موجز قصير بصوت رفيق لما مضى وما بقي. */
import { pref } from './store.ts';
import { late, points, prayed, score, stops, tasksOn } from './day.ts';
import { missed } from './miss.ts';
import { PRAYERS } from './sky.ts';
import { hush, speak, speaking, wakeVoice } from './speak.ts';
import { add, L, t12, today } from './util.ts';
import { toast } from './ui.ts';
export function briefText(d = today()): string {
  const t = today(), h = new Date(), now = h.getHours() * 60 + h.getMinutes(), xs = stops(d), sc = Math.round((score(d) || 0) * 100), T = tasksOn(d), left = T.filter(x => !x.d.done).length, pr = pref().pray === false ? -1 : PRAYERS.filter(k => prayed(d)[k]).length;
  if (d < t) return L(`في هَذا اليَوْم أَنْجَزْت ${sc}%، وجَمَعْت ${points(d).all} نقطة. ${T.length ? `أَتْمَمْت ${T.length - left} من ${T.length} مهام.` : ''} ${pr >= 0 ? `وصَلَّيْت ${pr} من 5 صلوات.` : ''}`, `That day you reached ${sc} percent, with ${points(d).all} points and ${T.length - left} of ${T.length} tasks.`);
  const nx = xs.filter(x => !x.done && x.m > now && x.k !== 'bed' && x.k !== 'wake').slice(0, 3), ms = d === t ? missed().length : 0, hi = now < 720 ? 'صَباحُ الخَيْر' : now < 1020 ? 'نَهارُك سَعِيد' : 'مَساءُ الخَيْر';
  return L(`${d === t ? hi + '. ' : ''}${sc ? `أَنْجَزْت حَتّى الآن ${sc}%.` : 'يَوْمُك في أَوَّلِه.'} ${left ? `بَقِيَ لَك ${left} مهام.` : T.length ? 'أَنْهَيْت مَهامَّك كُلَّها.' : ''} ${nx.length ? `القادِم: ${nx.map(x => `${x.t}${x.time ? ` الساعة ${t12(x.time)}` : ''}`).join('، ثُمَّ ')}.` : ''} ${ms ? `وفاتَك ${ms} أشياء يُمْكِنُ تَدارُكُها.` : ''}`, `${sc} percent done so far. ${left ? `${left} tasks left.` : ''} ${nx.length ? `Next: ${nx.map(x => `${x.t}${x.time ? ` at ${t12(x.time)}` : ''}`).join(', then ')}.` : ''} ${ms ? `${ms} things missed.` : ''}`).replace(/\s+/g, ' ');
}
export function brief(d = today(), b?: HTMLElement): void { if (speaking()) return hush(); wakeVoice(); b?.classList.add('on'); void speak(briefText(d)).then(ok => { b?.classList.remove('on'); if (!ok) toast(L('الصوت يحتاج إلى إنترنت وحسابك', 'Voice needs a connection and your account')); }); void late; void add; }
