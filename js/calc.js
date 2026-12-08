/*
 * 軽自動車 維持費の計算ロジック
 *
 * 画面（app.js）から切り離してあり、ブラウザでもNode.js（テスト）でも動く。
 * 税額・保険料の数字は data/rates.json から受け取る（このファイルには書かない）。
 *
 * 使い方：
 *   const result = KeiCalc.calculate(input, rates, new Date());
 *
 * 年月は { y: 2006, m: 4 } の形で扱う（m は 1〜12）。
 */
(function (root) {
  'use strict';

  // ---------- 年月の小さな道具 ----------

  // 年月を「月の通し番号」にする（引き算で月数の差が出せる）
  function monthIndex(ym) {
    return ym.y * 12 + (ym.m - 1);
  }

  function fromIndex(idx) {
    return { y: Math.floor(idx / 12), m: (idx % 12) + 1 };
  }

  function addMonths(ym, n) {
    return fromIndex(monthIndex(ym) + n);
  }

  // 年度（4月始まり）
  function fiscalYear(ym) {
    return ym.m >= 4 ? ym.y : ym.y - 1;
  }

  function dateToYm(date) {
    return { y: date.getFullYear(), m: date.getMonth() + 1 };
  }

  // ---------- 1. 軽自動車税（種別割） ----------

  // 旧税率（2015年3月以前の初度検査）かどうか
  function isOldKeiRate(first, rates) {
    return monthIndex(first) <= monthIndex(rates.keiTax.oldRateLastInspection);
  }

  // 重課が始まる年度（初度検査の年度＋14）
  function keiSurchargeStartFY(first, rates) {
    return fiscalYear(first) + rates.keiTax.surchargeRule.yearsAfterFirstFiscalYear;
  }

  // ある年度の税区分：'old' | 'new' | 'surcharge'
  function keiTaxCategory(first, fy, rates) {
    if (fy >= keiSurchargeStartFY(first, rates)) return 'surcharge';
    return isOldKeiRate(first, rates) ? 'old' : 'new';
  }

  function keiTaxAmount(usage, first, fy, rates) {
    return rates.keiTax[usage][keiTaxCategory(first, fy, rates)];
  }

  // ---------- 2. 車検の時期 ----------

  // 次の車検（いまの車検証の有効期間が切れる月）
  // 自家用乗用：初回3年・以降2年／自家用貨物：2年ごと
  function nextInspection(usage, first, asOf) {
    const firstPeriod = usage === 'passenger' ? 36 : 24;
    let next = addMonths(first, firstPeriod);
    while (monthIndex(next) < monthIndex(asOf)) {
      next = addMonths(next, 24);
    }
    return next;
  }

  // いまの車検期間の長さ（年）。乗用車で初回車検前なら3年
  function currentCycleYears(usage, first, asOf) {
    if (usage !== 'passenger') return 2;
    const next = nextInspection(usage, first, asOf);
    return monthIndex(next) === monthIndex(addMonths(first, 36)) ? 3 : 2;
  }

  // ---------- 3. 自動車重量税 ----------

  // 13年・18年経過の判定：初度検査年から13年（18年）を経過した年の11月1日以後の検査
  function weightElapsedStart(first, years, rates) {
    return { y: first.y + years, m: rates.weightTax.elapsedRule.monthOfYear };
  }

  // 検査を受ける年月での区分：'normal' | 'over13' | 'over18'
  function weightTaxCategory(first, inspection, rates) {
    const idx = monthIndex(inspection);
    if (idx >= monthIndex(weightElapsedStart(first, 18, rates))) return 'over18';
    if (idx >= monthIndex(weightElapsedStart(first, 13, rates))) return 'over13';
    return 'normal';
  }

  // 1回の車検で払う重量税。eco は 'yes' | 'no' | 'unknown'（unknown は通常税率）
  function weightTaxPerInspection(first, inspection, cycleYears, eco, rates) {
    const isEco = eco === 'yes';
    if (cycleYears === 3) {
      const t = rates.weightTax.newCar3y;
      return isEco ? t.eco : t.normal;
    }
    const t = rates.weightTax.continuing2y;
    const cat = weightTaxCategory(first, inspection, rates);
    if (cat === 'over18') return t.over18;
    if (cat === 'over13') return t.over13;
    return isEco ? t.eco : t.normal;
  }

  // ---------- 4. 自賠責保険 ----------

  function jibaisekiPerInspection(cycleYears, rates) {
    return cycleYears === 3 ? rates.jibaiseki.months36 : rates.jibaiseki.months24;
  }

  // ---------- 5〜7. 走行・駐車の費用 ----------

  function perKm(annualKm, intervalKm, costPerTime) {
    if (!(intervalKm > 0)) return 0;
    return (annualKm / intervalKm) * costPerTime;
  }

  function fuelCost(annualKm, fuelEconomy, gasPrice) {
    if (!(fuelEconomy > 0)) return 0;
    return (annualKm / fuelEconomy) * gasPrice;
  }

  // ---------- 重課のお知らせ ----------

  // 年月の差を「X年Yか月」に分ける
  function splitMonths(months) {
    return { years: Math.floor(months / 12), months: months % 12 };
  }

  function surchargeEvents(input, first, asOf, rates) {
    const usage = input.usage;
    const k = rates.keiTax[usage];
    const w = rates.weightTax.continuing2y;
    const baseKei = isOldKeiRate(first, rates) ? k.old : k.new;
    const baseWeight = input.eco === 'yes' ? w.eco : w.normal;
    const nowIdx = monthIndex(asOf);

    const keiStart = { y: keiSurchargeStartFY(first, rates), m: 4 };
    const w13 = weightElapsedStart(first, 13, rates);
    const w18 = weightElapsedStart(first, 18, rates);

    return [
      {
        key: 'keiTax',
        label: '軽自動車税の重課（13年超）',
        start: keiStart,
        annualIncrease: k.surcharge - baseKei,
      },
      {
        key: 'weight13',
        label: '重量税の重課（13年経過）',
        start: w13,
        // 2年ごとの車検で払う差額を1年あたりに
        annualIncrease: (w.over13 - baseWeight) / 2,
      },
      {
        key: 'weight18',
        label: '重量税の重課（18年経過）',
        start: w18,
        annualIncrease: (w.over18 - w.over13) / 2,
      },
    ].map(function (e) {
      const monthsUntil = monthIndex(e.start) - nowIdx;
      e.already = monthsUntil <= 0;
      e.monthsUntil = Math.max(0, monthsUntil);
      e.until = splitMonths(e.monthsUntil);
      e.annualIncrease = Math.round(e.annualIncrease);
      return e;
    });
  }

  // お知らせを出す条件：すでに重課、または重課まで2年（24か月）以内
  const NOTICE_WITHIN_MONTHS = 24;

  function surchargeNotice(events) {
    const already = events.filter(function (e) { return e.already; });
    const soon = events.filter(function (e) {
      return !e.already && e.monthsUntil <= NOTICE_WITHIN_MONTHS;
    });
    const upcoming = events.filter(function (e) { return !e.already; });
    return {
      show: already.length > 0 || soon.length > 0,
      already: already,
      soon: soon,
      // 次に来る重課（なければ null）
      next: upcoming.length ? upcoming.reduce(function (a, b) {
        return a.monthsUntil <= b.monthsUntil ? a : b;
      }) : null,
      // すでに上乗せされている年額
      alreadyAnnual: already.reduce(function (s, e) { return s + e.annualIncrease; }, 0),
      // 2年以内に増える年額
      soonAnnual: soon.reduce(function (s, e) { return s + e.annualIncrease; }, 0),
    };
  }

  // ---------- 入力チェック ----------

  function num(v, fallback) {
    const n = Number(v);
    return isFinite(n) && n >= 0 ? n : fallback;
  }

  function validate(input, asOf) {
    const errors = [];
    if (input.usage !== 'passenger' && input.usage !== 'cargo') {
      errors.push('用途区分を選んでください');
    }
    const y = Number(input.firstYear), m = Number(input.firstMonth);
    if (!y || !m || m < 1 || m > 12) {
      errors.push('初度検査年月を選んでください');
    } else if (monthIndex({ y: y, m: m }) > monthIndex(asOf)) {
      errors.push('初度検査年月が未来になっています');
    }
    return errors;
  }

  // ---------- まとめて計算 ----------

  /**
   * @param {object} input  画面の入力値
   * @param {object} rates  data/rates.json の中身
   * @param {Date}   date   計算の基準日（ふつうは今日）
   */
  function calculate(input, rates, date) {
    const asOf = dateToYm(date || new Date());
    const errors = validate(input, asOf);
    if (errors.length) return { ok: false, errors: errors };

    const d = rates.defaults;
    const usage = input.usage;
    const first = { y: Number(input.firstYear), m: Number(input.firstMonth) };
    const eco = input.eco || 'unknown';
    const km = num(input.annualKm, d.annualKm.value);

    const fy = fiscalYear(asOf);
    const cycle = currentCycleYears(usage, first, asOf);
    const next = nextInspection(usage, first, asOf);

    const weightPer = weightTaxPerInspection(first, next, cycle, eco, rates);
    const jibaiPer = jibaisekiPerInspection(cycle, rates);
    const servicePer = num(input.shakenService, d.shakenService.value);

    const items = {
      keiTax: keiTaxAmount(usage, first, fy, rates),
      weightTax: weightPer / cycle,
      jibaiseki: jibaiPer / cycle,
      shakenService: servicePer / cycle,
      fuel: fuelCost(km, num(input.fuelEconomy, d.fuelEconomy.value), num(input.gasPrice, d.gasolinePrice.value)),
      oil: perKm(km, num(input.oilIntervalKm, d.oilIntervalKm.value), num(input.oilCost, d.oilCost.value)),
      tire: perKm(km, num(input.tireIntervalKm, d.tireIntervalKm.value), num(input.tireCost, d.tireCost.value)),
      parking: num(input.parkingMonthly, d.parkingMonthly.value) * 12,
    };
    Object.keys(items).forEach(function (k) { items[k] = Math.round(items[k]); });

    const total = Object.keys(items).reduce(function (s, k) { return s + items[k]; }, 0);
    const ageMonths = monthIndex(asOf) - monthIndex(first);
    const events = surchargeEvents({ usage: usage, eco: eco }, first, asOf, rates);

    return {
      ok: true,
      asOf: asOf,
      fiscalYear: fy,
      age: splitMonths(ageMonths),
      keiTaxCategory: keiTaxCategory(first, fy, rates),
      weightTaxCategory: cycle === 3 ? 'newCar' : weightTaxCategory(first, next, rates),
      cycleYears: cycle,
      nextInspection: next,
      perInspection: { weightTax: weightPer, jibaiseki: jibaiPer, shakenService: servicePer },
      items: items,
      total: total,
      monthly: Math.round(total / 12),
      surchargeEvents: events,
      notice: surchargeNotice(events),
    };
  }

  // ---------- 普通車（自家用乗用）：中古車の比較で使う ----------

  function pickBand(bands, key, value) {
    for (let i = 0; i < bands.length; i++) {
      if (value <= bands[i][key]) return bands[i];
    }
    return bands[bands.length - 1];
  }

  // 重課の額：標準税率×1.15 を100円未満切り捨て（小数の誤差を避けるため整数で計算）
  function surchargedAmount(base, rule) {
    return Math.floor(base * Math.round(rule.rate * 100) / 100 / rule.roundTo) * rule.roundTo;
  }

  // 自動車税の区分と金額。fuel は 'gasoline' | 'diesel' | 'hybrid'
  function futsuTax(cc, fuel, first, fy, rates) {
    const t = rates.futsu.jidoshaTax;
    const band = pickBand(t.bands, 'maxCc', cc);
    const base = monthIndex(first) >= monthIndex(t.newRateFrom) ? band.new : band.old;
    const rule = t.surchargeRule;
    const years = fuel === 'diesel' ? rule.dieselYears : rule.gasolineYears;
    // 4月1日に初回登録から13年（11年）を超えている年度から：初度登録の年度＋14（＋12）
    const startFY = fiscalYear(first) + years + 1;
    const surcharged = fuel !== 'hybrid' && fy >= startFY;
    const amount = surcharged ? surchargedAmount(base, rule) : base;
    return { amount: amount, base: base, category: surcharged ? 'surcharge' : 'normal', startFY: startFY, exempt: fuel === 'hybrid' };
  }

  // 重量税の13年・18年経過の始まり（初度登録年月から12年10か月・17年10か月）
  function futsuWeightStart(first, years, rates) {
    return addMonths(first, years * 12 - rates.futsu.weightTax.elapsedRule.monthsBefore);
  }

  function futsuWeightCategory(first, inspection, rates) {
    const idx = monthIndex(inspection);
    if (idx >= monthIndex(futsuWeightStart(first, 18, rates))) return 'over18';
    if (idx >= monthIndex(futsuWeightStart(first, 13, rates))) return 'over13';
    return 'normal';
  }

  function futsuWeightTax(ton, first, inspection, eco, rates) {
    const band = pickBand(rates.futsu.weightTax.bands, 'maxTon', ton);
    const cat = futsuWeightCategory(first, inspection, rates);
    if (cat !== 'normal') return band[cat];
    return eco === 'yes' ? band.eco : band.normal;
  }

  function futsuSurchargeEvents(input, first, asOf, rates) {
    const cc = num(input.displacement, 1500);
    const ton = num(input.weightTon, 1.5);
    const fuel = input.fuel || 'gasoline';
    const nowIdx = monthIndex(asOf);
    const t0 = futsuTax(cc, fuel, first, 0, rates);
    const band = pickBand(rates.futsu.weightTax.bands, 'maxTon', ton);
    const baseWeight = input.eco === 'yes' ? band.eco : band.normal;
    const r = rates.futsu.jidoshaTax.surchargeRule;
    const list = [];
    if (fuel !== 'hybrid') {
      list.push({
        key: 'keiTax', label: '自動車税の重課', start: { y: t0.startFY, m: 4 },
        annualIncrease: surchargedAmount(t0.base, r) - t0.base,
      });
    }
    list.push({ key: 'weight13', label: '重量税の重課（13年経過）', start: futsuWeightStart(first, 13, rates), annualIncrease: (band.over13 - baseWeight) / 2 });
    list.push({ key: 'weight18', label: '重量税の重課（18年経過）', start: futsuWeightStart(first, 18, rates), annualIncrease: (band.over18 - band.over13) / 2 });
    return list.map(function (e) {
      const monthsUntil = monthIndex(e.start) - nowIdx;
      e.already = monthsUntil <= 0;
      e.monthsUntil = Math.max(0, monthsUntil);
      e.until = splitMonths(e.monthsUntil);
      e.annualIncrease = Math.round(e.annualIncrease);
      return e;
    });
  }

  // ---------- 中古車の比較：買ってから手放すまでの総額 ----------

  /**
   * 買った月から years 年乗って手放すまでにかかるお金の合計。
   *
   * input: carType（'kei' | 'futsu'）, usage, firstYear, firstMonth, eco, price（円）, years（1〜10）,
   *        普通車のとき displacement（cc）, weightTon（t）, fuel（'gasoline' | 'diesel' | 'hybrid'）,
   *        nextShaken（'auto' | 'with2y' | 'now'）, resale（円）, repairPerYear（円）,
   *        annualKm, fuelEconomy, gasPrice, shakenService, oil*, tire*, parkingMonthly
   *
   * 軽自動車税：保有中に来る4月1日ごとに1年分（買った月が4月なら前の持ち主の負担とみなす）。
   * 車検：nextShaken が 'auto' なら初度検査から計算した次の車検、'with2y' は買ってから2年後、
   *       'now' は買ったときに受ける。以後2年ごと。手放す月より前に来る車検だけ数える。
   */
  function ownershipCost(input, rates, date) {
    const start = dateToYm(date || new Date());
    const errors = validate(input.carType === 'futsu' ? Object.assign({}, input, { usage: 'passenger' }) : input, start);
    if (errors.length) return { ok: false, errors: errors };

    const d = rates.defaults;
    const isFutsu = input.carType === 'futsu';
    // 普通車は乗用だけ（車検の周期は乗用と同じ：初回3年・以降2年）
    const usage = isFutsu ? 'passenger' : input.usage;
    const first = { y: Number(input.firstYear), m: Number(input.firstMonth) };
    const eco = input.eco || 'unknown';
    const fuelType = input.fuel || 'gasoline';
    const cc = num(input.displacement, 1500);
    const ton = num(input.weightTon, 1.5);
    const years = Math.min(10, Math.max(1, Math.round(num(input.years, 5)) || 1));
    const months = years * 12;
    const startIdx = monthIndex(start);

    // 軽自動車税
    let keiTax = 0;
    const keiByYear = [];
    for (let t = 1; t < months; t++) {
      const ym = fromIndex(startIdx + t);
      if (ym.m !== 4) continue;
      const fy = ym.y;
      let amount, category;
      if (isFutsu) {
        const ft = futsuTax(cc, fuelType, first, fy, rates);
        amount = ft.amount;
        category = ft.category;
      } else {
        category = keiTaxCategory(first, fy, rates);
        // ハイブリッドの軽は重課の対象外
        if (category === 'surcharge' && fuelType === 'hybrid') category = isOldKeiRate(first, rates) ? 'old' : 'new';
        amount = rates.keiTax[usage][category];
      }
      keiTax += amount;
      keiByYear.push({ fiscalYear: fy, amount: amount, category: category });
    }

    // 車検
    let offset;
    if (input.nextShaken === 'with2y') offset = 24;
    else if (input.nextShaken === 'now') offset = 0;
    else offset = monthIndex(nextInspection(usage, first, start)) - startIdx;
    const servicePer = num(input.shakenService, d.shakenService.value);
    const inspections = [];
    for (let t = offset; t < months; t += 24) {
      const ym = fromIndex(startIdx + t);
      inspections.push({
        ym: ym,
        weightTax: isFutsu ? futsuWeightTax(ton, first, ym, eco, rates) : weightTaxPerInspection(first, ym, 2, eco, rates),
        weightCategory: isFutsu ? futsuWeightCategory(first, ym, rates) : weightTaxCategory(first, ym, rates),
        jibaiseki: isFutsu ? rates.futsu.jibaiseki.months24 : rates.jibaiseki.months24,
        service: servicePer,
      });
    }
    const sum = function (list, key) { return list.reduce(function (s, x) { return s + x[key]; }, 0); };
    const weightTax = sum(inspections, 'weightTax');
    const jibaiseki = sum(inspections, 'jibaiseki');
    const shakenService = sum(inspections, 'service');

    // 走る費用（毎年同じ）
    const km = num(input.annualKm, d.annualKm.value);
    const fuel = fuelCost(km, num(input.fuelEconomy, d.fuelEconomy.value), num(input.gasPrice, d.gasolinePrice.value)) * years;
    const oil = perKm(km, num(input.oilIntervalKm, d.oilIntervalKm.value), num(input.oilCost, d.oilCost.value)) * years;
    const tire = perKm(km, num(input.tireIntervalKm, d.tireIntervalKm.value), num(input.tireCost, d.tireCost.value)) * years;
    const parking = num(input.parkingMonthly, d.parkingMonthly.value) * 12 * years;
    const repair = num(input.repairPerYear, 0) * years;

    const items = {
      price: num(input.price, 0),
      keiTax: keiTax,
      weightTax: weightTax,
      jibaiseki: jibaiseki,
      shakenService: shakenService,
      fuel: fuel,
      oilTire: oil + tire,
      parking: parking,
      repair: repair,
      resale: -num(input.resale, 0),
    };
    Object.keys(items).forEach(function (k) { items[k] = Math.round(items[k]); });
    const total = Object.keys(items).reduce(function (s, k) { return s + items[k]; }, 0);
    const end = fromIndex(startIdx + months);

    return {
      ok: true,
      start: start,
      end: end,
      years: years,
      ageAtStart: splitMonths(startIdx - monthIndex(first)),
      ageAtEnd: splitMonths(startIdx + months - monthIndex(first)),
      keiByYear: keiByYear,
      inspections: inspections,
      items: items,
      total: total,
      perYear: Math.round(total / years),
      perMonth: Math.round(total / months),
      carType: isFutsu ? 'futsu' : 'kei',
      surchargeEvents: (isFutsu
        ? futsuSurchargeEvents(input, first, start, rates)
        : surchargeEvents({ usage: usage, eco: eco }, first, start, rates).filter(function (e) {
          return !(fuelType === 'hybrid' && e.key === 'keiTax');
        })).map(function (e) {
        e.duringOwnership = !e.already && e.monthsUntil < months;
        return e;
      }),
    };
  }

  const KeiCalc = {
    calculate: calculate,
    ownershipCost: ownershipCost,
    futsuTax: futsuTax,
    futsuWeightCategory: futsuWeightCategory,
    // テスト用に中身も公開
    monthIndex: monthIndex,
    addMonths: addMonths,
    fiscalYear: fiscalYear,
    keiTaxCategory: keiTaxCategory,
    keiTaxAmount: keiTaxAmount,
    keiSurchargeStartFY: keiSurchargeStartFY,
    nextInspection: nextInspection,
    currentCycleYears: currentCycleYears,
    weightTaxCategory: weightTaxCategory,
    weightTaxPerInspection: weightTaxPerInspection,
    surchargeEvents: surchargeEvents,
    NOTICE_WITHIN_MONTHS: NOTICE_WITHIN_MONTHS,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KeiCalc;
  } else {
    root.KeiCalc = KeiCalc;
  }
})(this);
