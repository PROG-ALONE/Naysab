/** صاحب الحساب كما عرّفه الخادم آخر مرة، ليقرأه من يحتاجه بلا دوران بين الملفات */
import type { Me } from './cloud.ts';
import { L } from './util.ts';
let me: Me | null = null;
export const setMe = (m: Me | null): void => { me = m; };
export const getMe = (): Me | null => me;
export const bonus = (): number => me?.bonus || 0;
/** الاسم الأول الذي نناديه به. ما أُخذ من بريد لا يصلح نداءً */
export const first = (): string => { const n = (me?.name || '').trim().split(/\s+/)[0]; return n && !/[\d@._-]/.test(n) ? n : ''; };
export const you = (): string => first() || L('صديق الطريق', 'friend');
