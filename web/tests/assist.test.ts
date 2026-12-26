import test from 'node:test'; import assert from 'node:assert/strict'; import { best, like, split, taskFrom, understand } from '../src/assist.ts';
const C = { base: '2026-12-25', now: 14 * 60, pray: { f: 330, d: 722, a: 885, m: 1025, i: 1115 }, bed: 1380 }; // جمعة، 2:00 م
const T = (s: string) => { const r = taskFrom(s, C); return [r.t, r.d, r.at]; };
test('الأوقات المنطوقة', () => {
  const at = (x: string) => taskFrom('x ' + x, C).at; assert.equal(at('الساعة خمسة ونص العصر'), '17:30'); assert.equal(at('ثلاثة إلا ربع العصر'), '14:45'); assert.equal(at('الساعة العاشرة صباحاً'), '10:00'); assert.equal(at('الساعة 12 الظهر'), '12:00'); assert.equal(at('الساعة 18'), '18:00'); assert.equal(at('ثلاثة كتب'), undefined); assert.equal(at('الساعة ١١ الليل'), '23:00');
});
test('مهمة بالصوت: عنوان ويوم ووقت', () => {
  assert.deepEqual(T('ذكرني أن أتصل بالطبيب غداً الساعة خمسة ونص العصر'), ['أتصل بالطبيب', '2026-12-26', '17:30']); assert.deepEqual(T('أضف مهمة اجتماع مع المدير يوم الأحد الساعة عشرة الصبح'), ['اجتماع مع المدير', '2026-12-27', '10:00']);
  assert.deepEqual(T('عندي موعد أسنان بعد يومين الساعة 4 العصر'), ['موعد أسنان', '2026-12-27', '16:00']); assert.deepEqual(T('ذكرني بعد نصف ساعة أطفئ الفرن'), ['أطفئ الفرن', '2026-12-25', '14:30']); assert.deepEqual(T('زيارة الوالدة بعد صلاة المغرب'), ['زيارة الوالدة', '2026-12-25', '17:25']); assert.deepEqual(T('أراجع الدرس قبل النوم'), ['أراجع الدرس', '2026-12-25', '22:30']);
  assert.deepEqual(T('أرسل البريد الساعة 9 صباحاً'), ['أرسل البريد', '2026-12-26', '09:00']); assert.deepEqual(T('شراء هدية'), ['شراء هدية', undefined, undefined]);
});
test('التفاصيل والخطوات والتذكير والتكرار', () => {
  const r = taskFrom('أضف مهمة تجهيز السفر يوم الخميس الساعة 8 مساءً وذكرني قبل ساعة خطواتها الحقائب، الجوازات، الحجز تفاصيلها الرحلة من بغداد', C); assert.equal(r.t, 'تجهيز السفر'); assert.equal(r.d, '2026-12-31'); assert.equal(r.at, '20:00'); assert.equal(r.rem, 60); assert.deepEqual(r.sub, ['الحقائب', 'الجوازات', 'الحجز']); assert.equal(r.note, 'الرحلة من بغداد');
  const w = taskFrom('ذكرني كل جمعة الساعة 11 صباحاً بزيارة جدي', C); assert.equal(w.rep, 'w'); assert.equal(w.at, '11:00'); assert.equal(w.rem, 0); assert.equal(w.t, 'زيارة جدي'); assert.equal(taskFrom('دفع الإيجار كل شهر', C).rep, 'm'); assert.equal(taskFrom('تسليم التقرير غداً ضروري', C).p, 2);
});
test('ما يريده المستخدم', () => {
  const U = (s: string) => understand(s, C), k = (s: string) => U(s).k; assert.deepEqual(U('ماذا عندي غداً؟'), { k: 'ask', a: 'day', d: '2026-12-26' }); assert.deepEqual(U('متى صلاة المغرب'), { k: 'ask', a: 'pray', p: 'm', d: undefined }); assert.deepEqual(U('ماذا بقي لي اليوم'), { k: 'ask', a: 'left' }); assert.equal((U('كم نسبة إنجازي هذا الأسبوع') as { a: string }).a, 'sum'); assert.equal((U('رتب لي يومي') as { a: string }).a, 'plan'); assert.equal((U('كيف أهدافي') as { a: string }).a, 'goals');
  assert.deepEqual(U('اشتري حليب وخبز وثلاثة بيض'), { k: 'buy', xs: ['حليب', 'خبز', '3 بيض'] }); assert.deepEqual(U('أضف طماطم وخيار إلى المشتريات'), { k: 'buy', xs: ['طماطم', 'خيار'] });
  assert.deepEqual(U('شربت ثلاثة أكواب ماء'), { k: 'log', q: 'شرب ماء', n: 3 }); assert.deepEqual(U('خلصت تسليم التقرير'), { k: 'log', q: 'تسليم التقرير', n: undefined }); assert.deepEqual(U('قرأت 10 صفحات'), { k: 'log', q: 'قراءة', n: 10 }); assert.deepEqual(U('صليت العصر'), { k: 'pray', p: 'a' });
  assert.deepEqual(U('أضف عادة شرب الماء 8 أكواب كل يوم'), { k: 'habit', t: 'شرب الماء', goal: 8, unit: 'كوب', days: undefined, range: undefined, said: true }); assert.deepEqual(U('أريد عادة الجري 3 مرات في الأسبوع صباحاً'), { k: 'habit', t: 'الجري', goal: 1, unit: undefined, days: 3, range: 'am' });
  assert.deepEqual(U('أجل اجتماع الفريق إلى يوم الاثنين'), { k: 'move', q: 'اجتماع الفريق', d: '2026-12-28', at: undefined }); assert.deepEqual(U('هدف جديد أقرأ 20 كتاباً'), { k: 'goal', t: 'أقرأ 20 كتاباً', val: 20, unit: 'كتاب' }); assert.equal(k('كيف حال الطقس؟'), 'none'); assert.equal(k('اتصل بأمي'), 'task'); assert.equal((U('اتصل بأمي') as { sure: boolean }).sure, false);
});
test('مطابقة الأسماء', () => { const X = ['شرب الماء', 'قراءة كتاب', 'تسليم التقرير', 'اجتماع الفريق']; assert.equal(best('ماء', X, x => x), 'شرب الماء'); assert.equal(best('التقرير', X, x => x), 'تسليم التقرير'); assert.equal(best('قراءة', X, x => x), 'قراءة كتاب'); assert.equal(best('السيارة', X, x => x), null); assert.ok(like('اجتماع', 'اجتماع الفريق') > 0.5); assert.equal(split('أضف خبز وأيضاً ذكرني بالدواء').length, 2); });
