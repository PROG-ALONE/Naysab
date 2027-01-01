// يكتب معرفة رفيق الرسمية لمساعد صَرح: node tools/know.mjs
import { writeFileSync } from 'node:fs';
import { KB } from '../src/know.ts';
import { setLang } from '../src/util.ts';
const ar = KB(); setLang('en'); const en = KB();
writeFileSync('public/rafiq.json', JSON.stringify({ app: 'naysab', name: { ar: 'نَيْسَب', en: 'Naysab' }, url: 'https://naysab.vercel.app', v: 1, note: 'أجوبة رسمية عن طريقة العمل فقط. لا بيانات مستخدمين.', qa: ar.map((x, i) => ({ k: x[0], ar: { t: x[1], a: x[2] }, en: { t: en[i][1], a: en[i][2] } })) }, null, 1));
console.log(ar.length, 'جواباً');
