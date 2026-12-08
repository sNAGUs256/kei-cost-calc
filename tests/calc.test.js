// 計算ロジックのテスト（Node.js 標準のテスト機能）
// 実行：node --test tests/
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const C = require('../js/calc.js');
const rates = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'rates.json'), 'utf8'));

const ym = (y, m) => ({ y, m });
const day = (y, m) => new Date(y, m - 1, 15);

function input(over) {
  return Object.assign({
    usage: 'passenger', firstYear: 2020, firstMonth: 4, eco: 'unknown',
    annualKm: 8000, fuelEconomy: 18, gasPrice: 170, parkingMonthly: 0,
    shakenService: 40000, oilCost: 3500, oilIntervalKm: 5000,
    tireCost: 40000, tireIntervalKm: 30000,
  }, over);
}

// ---------- 軽自動車税 ----------

test('軽自動車税：旧税率と新税率の境目（2015年3月／4月）', () => {
  assert.equal(C.keiTaxAmount('passenger', ym(2015, 3), 2026, rates), 7200);
  assert.equal(C.keiTaxAmount('passenger', ym(2015, 4), 2026, rates), 10800);
  assert.equal(C.keiTaxAmount('cargo', ym(2015, 3), 2026, rates), 4000);
  assert.equal(C.keiTaxAmount('cargo', ym(2015, 4), 2026, rates), 5000);
});

test('軽自動車税：令和8年度は初度検査2013年3月以前が重課（広島市の表と一致）', () => {
  assert.equal(C.keiTaxCategory(ym(2013, 3), 2026, rates), 'surcharge');
  assert.equal(C.keiTaxCategory(ym(2013, 4), 2026, rates), 'old');
  // 2013年4月〜2014年3月の車は翌年度（令和9年度）から重課
  assert.equal(C.keiTaxCategory(ym(2013, 4), 2027, rates), 'surcharge');
  assert.equal(C.keiTaxCategory(ym(2014, 3), 2027, rates), 'surcharge');
  assert.equal(C.keiTaxCategory(ym(2014, 4), 2027, rates), 'old');
});

test('軽自動車税：重課の税額（乗用12,900円・貨物6,000円）', () => {
  assert.equal(C.keiTaxAmount('passenger', ym(2006, 4), 2026, rates), 12900);
  assert.equal(C.keiTaxAmount('cargo', ym(2006, 4), 2026, rates), 6000);
});

test('軽自動車税：新車は新税率', () => {
  assert.equal(C.keiTaxAmount('passenger', ym(2026, 6), 2026, rates), 10800);
  assert.equal(C.keiTaxAmount('cargo', ym(2026, 6), 2026, rates), 5000);
});

// ---------- 車検の時期 ----------

test('車検間隔：乗用は初回3年・以降2年、貨物は2年ごと', () => {
  // 乗用 2025年5月登録 → 初回は2028年5月、期間3年
  assert.deepEqual(C.nextInspection('passenger', ym(2025, 5), ym(2026, 12)), ym(2028, 5));
  assert.equal(C.currentCycleYears('passenger', ym(2025, 5), ym(2026, 12)), 3);
  // 乗用 2020年4月登録 → 2023年4月, 2025年4月, 次は2027年4月、期間2年
  assert.deepEqual(C.nextInspection('passenger', ym(2020, 4), ym(2026, 12)), ym(2027, 4));
  assert.equal(C.currentCycleYears('passenger', ym(2020, 4), ym(2026, 12)), 2);
  // 貨物 2025年5月登録 → 初回は2027年5月、期間2年
  assert.deepEqual(C.nextInspection('cargo', ym(2025, 5), ym(2026, 12)), ym(2027, 5));
  assert.equal(C.currentCycleYears('cargo', ym(2025, 5), ym(2026, 12)), 2);
});

// ---------- 重量税 ----------

test('重量税：13年経過は初度検査年＋13年の11月から（軽）', () => {
  // 国交省の例：2012年初度検査 → 2025年11月1日以後の検査から13年経過
  assert.equal(C.weightTaxCategory(ym(2012, 6), ym(2025, 10), rates), 'normal');
  assert.equal(C.weightTaxCategory(ym(2012, 6), ym(2025, 11), rates), 'over13');
  // 月は関係ない（1月登録でも12月登録でも同じ）
  assert.equal(C.weightTaxCategory(ym(2012, 1), ym(2025, 11), rates), 'over13');
  assert.equal(C.weightTaxCategory(ym(2012, 12), ym(2025, 11), rates), 'over13');
});

test('重量税：18年経過の境目', () => {
  assert.equal(C.weightTaxCategory(ym(2008, 3), ym(2026, 10), rates), 'over13');
  assert.equal(C.weightTaxCategory(ym(2008, 3), ym(2026, 11), rates), 'over18');
});

test('重量税：1回あたりの税額（2年・3年、エコカー）', () => {
  const f = C.weightTaxPerInspection;
  assert.equal(f(ym(2020, 4), ym(2027, 4), 2, 'unknown', rates), 6600);
  assert.equal(f(ym(2020, 4), ym(2027, 4), 2, 'no', rates), 6600);
  assert.equal(f(ym(2020, 4), ym(2027, 4), 2, 'yes', rates), 5000);
  assert.equal(f(ym(2012, 6), ym(2026, 6), 2, 'unknown', rates), 8200);
  // 13年経過するとエコカーでも重課
  assert.equal(f(ym(2012, 6), ym(2026, 6), 2, 'yes', rates), 8200);
  assert.equal(f(ym(2006, 4), ym(2027, 4), 2, 'unknown', rates), 8800);
  assert.equal(f(ym(2025, 5), ym(2028, 5), 3, 'unknown', rates), 9900);
  assert.equal(f(ym(2025, 5), ym(2028, 5), 3, 'yes', rates), 7500);
});

// ---------- まとめて計算 ----------

test('計算：入力が足りないとエラー', () => {
  const r = C.calculate(input({ firstYear: '' }), rates, day(2026, 12));
  assert.equal(r.ok, false);
  const r2 = C.calculate(input({ firstYear: 2027, firstMonth: 1 }), rates, day(2026, 12));
  assert.equal(r2.ok, false);
});

test('計算：7年目の乗用車（2年ごと・通常税率）の内訳', () => {
  const r = C.calculate(input(), rates, day(2026, 12));
  assert.equal(r.ok, true);
  assert.equal(r.cycleYears, 2);
  assert.equal(r.items.keiTax, 10800);
  assert.equal(r.items.weightTax, 3300);          // 6,600 ÷ 2
  assert.equal(r.items.jibaiseki, 9330);          // 18,660 ÷ 2
  assert.equal(r.items.shakenService, 20000);     // 40,000 ÷ 2
  assert.equal(r.items.fuel, Math.round(8000 / 18 * 170)); // 75,556
  assert.equal(r.items.oil, 5600);                // 8000/5000 × 3,500
  assert.equal(r.items.tire, Math.round(8000 / 30000 * 40000)); // 10,667
  assert.equal(r.items.parking, 0);
  const sum = Object.values(r.items).reduce((a, b) => a + b, 0);
  assert.equal(r.total, sum);
  assert.equal(r.monthly, Math.round(sum / 12));
});

test('計算：新車（3年未満の乗用）は3年分を3で割る', () => {
  const r = C.calculate(input({ firstYear: 2025, firstMonth: 5 }), rates, day(2026, 12));
  assert.equal(r.cycleYears, 3);
  assert.equal(r.weightTaxCategory, 'newCar');
  assert.equal(r.items.weightTax, 3300);   // 9,900 ÷ 3
  assert.equal(r.items.jibaiseki, Math.round(24830 / 3));
  assert.equal(r.items.shakenService, Math.round(40000 / 3));
});

test('計算：2006年式の軽バン（DA64V）＝貨物・重課・18年経過', () => {
  const r = C.calculate(input({ usage: 'cargo', firstYear: 2006, firstMonth: 4 }), rates, day(2026, 12));
  assert.equal(r.items.keiTax, 6000);
  assert.equal(r.weightTaxCategory, 'over18');
  assert.equal(r.items.weightTax, 4400);  // 8,800 ÷ 2
  assert.equal(r.cycleYears, 2);
});

test('計算：用途区分で税額が変わる', () => {
  const p = C.calculate(input({ firstYear: 2010, firstMonth: 1 }), rates, day(2026, 12));
  const c = C.calculate(input({ usage: 'cargo', firstYear: 2010, firstMonth: 1 }), rates, day(2026, 12));
  assert.equal(p.items.keiTax, 12900);
  assert.equal(c.items.keiTax, 6000);
});

// ---------- 重課のお知らせ ----------

test('お知らせ：重課まで2年超なら出さない', () => {
  const r = C.calculate(input({ firstYear: 2020, firstMonth: 4 }), rates, day(2026, 12));
  assert.equal(r.notice.show, false);
  // 次の重課は軽自動車税（2034年4月）か重量税（2033年11月）の早い方
  assert.equal(r.notice.next.key, 'weight13');
  assert.deepEqual(r.notice.next.start, ym(2033, 11));
});

test('お知らせ：重課まで2年以内なら出す（境目：ちょうど24か月）', () => {
  // 2014年1月登録：重量税13年は2027年11月、軽自動車税重課は2027年度（2027年4月）
  const r = C.calculate(input({ firstYear: 2014, firstMonth: 1 }), rates, day(2025, 4));
  const kei = r.surchargeEvents.find(e => e.key === 'keiTax');
  assert.equal(kei.monthsUntil, 24);
  assert.equal(r.notice.show, true);
  assert.equal(r.notice.soon[0].key, 'keiTax');
  // 25か月前はまだ出ない
  const r2 = C.calculate(input({ firstYear: 2014, firstMonth: 1 }), rates, day(2025, 3));
  assert.equal(r2.surchargeEvents.find(e => e.key === 'keiTax').monthsUntil, 25);
  assert.equal(r2.notice.show, false);
});

test('お知らせ：すでに重課なら出して、増えた額を示す', () => {
  const r = C.calculate(input({ firstYear: 2012, firstMonth: 6 }), rates, day(2026, 12));
  assert.equal(r.notice.show, true);
  const kei = r.surchargeEvents.find(e => e.key === 'keiTax');
  const w13 = r.surchargeEvents.find(e => e.key === 'weight13');
  assert.equal(kei.already, true);
  assert.equal(kei.annualIncrease, 12900 - 7200); // 旧税率からの増加
  assert.equal(w13.already, true);
  assert.equal(w13.annualIncrease, (8200 - 6600) / 2);
});

test('お知らせ：あと何年何か月', () => {
  const r = C.calculate(input({ firstYear: 2020, firstMonth: 4 }), rates, day(2026, 12));
  // 2026年12月 → 2033年11月 = 83か月 = 6年11か月
  assert.deepEqual(r.notice.next.until, { years: 6, months: 11 });
});

// ---------- rates.json の点検 ----------

test('rates.json：税額・保険料の各ブロックに出典と適用開始日がある', () => {
  const blocks = [
    rates.keiTax,
    rates.weightTax.continuing2y,
    rates.weightTax.newCar3y,
    rates.weightTax.elapsedRule,
    rates.jibaiseki,
    rates.defaults.gasolinePrice,
  ];
  for (const b of blocks) {
    assert.match(b.source, /^https:\/\//);
    assert.match(b.effectiveFrom, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('data/rates.js が rates.json と同じ中身（直したら node tools/make-rates-js.js）', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'data', 'rates.js'), 'utf8');
  const sandbox = { window: {} };
  new Function('window', src)(sandbox.window);
  assert.deepEqual(sandbox.window.KEI_RATES, rates);
});

// ---------- 中古車の比較（保有期間の総額） ----------

test('保有総額：2012年4月の乗用を2026年12月に買って5年（車検は自動）', () => {
  const r = C.ownershipCost(input({ firstYear: 2012, firstMonth: 4, price: 250000, years: 5, nextShaken: 'auto' }), rates, day(2026, 12));
  assert.equal(r.ok, true);
  // 4月1日は2027〜2031年の5回、どれも重課
  assert.equal(r.keiByYear.length, 5);
  assert.equal(r.items.keiTax, 12900 * 5);
  // 車検は2027年4月・2029年4月・2031年4月。2031年は18年経過（2030年11月から）
  assert.deepEqual(r.inspections.map((i) => i.ym), [ym(2027, 4), ym(2029, 4), ym(2031, 4)]);
  assert.equal(r.items.weightTax, 8200 + 8200 + 8800);
  assert.equal(r.items.jibaiseki, 18660 * 3);
  assert.equal(r.items.shakenService, 40000 * 3);
  assert.equal(r.items.price, 250000);
  assert.equal(r.items.fuel, Math.round(8000 / 18 * 170 * 5));
  assert.equal(r.total, Object.values(r.items).reduce((a, b) => a + b, 0));
});

test('保有総額：車検2年付き／買ったときに車検', () => {
  const base = { firstYear: 2018, firstMonth: 6, years: 5 };
  const w = C.ownershipCost(input(Object.assign({ nextShaken: 'with2y' }, base)), rates, day(2026, 12));
  assert.deepEqual(w.inspections.map((i) => i.ym), [ym(2028, 12), ym(2030, 12)]);
  const n = C.ownershipCost(input(Object.assign({ nextShaken: 'now' }, base)), rates, day(2026, 12));
  assert.deepEqual(n.inspections.map((i) => i.ym), [ym(2026, 12), ym(2028, 12), ym(2030, 12)]);
});

test('保有総額：4月に買うとその年度の軽自動車税は前の持ち主', () => {
  const r = C.ownershipCost(input({ firstYear: 2018, firstMonth: 6, years: 5 }), rates, day(2027, 4));
  assert.deepEqual(r.keiByYear.map((k) => k.fiscalYear), [2028, 2029, 2030, 2031]);
});

test('保有総額：保有中に旧税率から重課に変わる', () => {
  const r = C.ownershipCost(input({ firstYear: 2014, firstMonth: 6, years: 3 }), rates, day(2026, 12));
  assert.deepEqual(r.keiByYear.map((k) => k.amount), [7200, 12900, 12900]);
  const kei = r.surchargeEvents.find((e) => e.key === 'keiTax');
  assert.equal(kei.duringOwnership, true);
});

test('保有総額：売値は差し引く', () => {
  const a = C.ownershipCost(input({ firstYear: 2018, firstMonth: 6, years: 5, resale: 0 }), rates, day(2026, 12));
  const b = C.ownershipCost(input({ firstYear: 2018, firstMonth: 6, years: 5, resale: 100000 }), rates, day(2026, 12));
  assert.equal(a.total - b.total, 100000);
});

// ---------- 普通車（中古車の比較） ----------

test('自動車税：2019年10月で新旧税率、重課は標準税率×1.15（100円未満切り捨て）', () => {
  assert.equal(C.futsuTax(1500, 'gasoline', ym(2019, 9), 2026, rates).amount, 34500);
  assert.equal(C.futsuTax(1500, 'gasoline', ym(2019, 10), 2026, rates).amount, 30500);
  // 東京都の重課税額表と一致する
  const table = { 1000: 33900, 1500: 39600, 2000: 45400, 2500: 51700, 3000: 58600, 3500: 66700, 4000: 76400, 4500: 87900, 6000: 101200, 7000: 127600 };
  Object.keys(table).forEach((cc) => {
    assert.equal(C.futsuTax(Number(cc), 'gasoline', ym(2010, 4), 2026, rates).amount, table[cc], cc + 'cc');
  });
});

test('自動車税の重課の時期：ガソリン13年・ディーゼル11年・ハイブリッドなし', () => {
  // 令和8年度：ガソリンは2013年3月以前、ディーゼルは2015年3月以前
  assert.equal(C.futsuTax(1500, 'gasoline', ym(2013, 3), 2026, rates).category, 'surcharge');
  assert.equal(C.futsuTax(1500, 'gasoline', ym(2013, 4), 2026, rates).category, 'normal');
  assert.equal(C.futsuTax(1500, 'diesel', ym(2015, 3), 2026, rates).category, 'surcharge');
  assert.equal(C.futsuTax(1500, 'diesel', ym(2015, 4), 2026, rates).category, 'normal');
  assert.equal(C.futsuTax(1500, 'hybrid', ym(2005, 1), 2026, rates).amount, 34500);
});

test('普通車の重量税：初度登録から12年10か月で13年経過（国交省の例：2012年6月→2025年4月）', () => {
  assert.equal(C.futsuWeightCategory(ym(2012, 6), ym(2025, 3), rates), 'normal');
  assert.equal(C.futsuWeightCategory(ym(2012, 6), ym(2025, 4), rates), 'over13');
  assert.equal(C.futsuWeightCategory(ym(2012, 6), ym(2030, 4), rates), 'over18');
});

test('保有総額：普通車（1.5L・1.5t）2014年5月を2026年12月に買って5年', () => {
  const r = C.ownershipCost(input({ carType: 'futsu', usage: '', displacement: 1500, weightTon: 1.5, fuel: 'gasoline',
    firstYear: 2014, firstMonth: 5, years: 5 }), rates, day(2026, 12));
  assert.equal(r.ok, true);
  // 自動車税：2027年度は34,500、2028年度から重課39,600
  assert.deepEqual(r.keiByYear.map((k) => k.amount), [34500, 39600, 39600, 39600, 39600]);
  // 車検：2017年5月から2年ごと→2027年5月・2029年5月・2031年5月。13年経過は2027年3月から、18年経過は2032年3月から
  assert.deepEqual(r.inspections.map((i) => i.ym), [ym(2027, 5), ym(2029, 5), ym(2031, 5)]);
  assert.equal(r.items.weightTax, 34200 * 3);
  assert.equal(r.items.jibaiseki, 18560 * 3);
});

test('保有総額：ハイブリッドの軽は軽自動車税が重課にならない', () => {
  const r = C.ownershipCost(input({ fuel: 'hybrid', firstYear: 2012, firstMonth: 4, years: 2 }), rates, day(2026, 12));
  assert.deepEqual(r.keiByYear.map((k) => k.amount), [7200, 7200]);
});
