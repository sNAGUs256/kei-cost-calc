/*
 * 画面の操作
 * - data/rates.json を読み込み、フォームに初期値を入れる
 * - 入力が変わるたびに KeiCalc.calculate() で再計算して表示する
 * - 入力内容を URL に反映し、その URL を開くと同じ結果が出るようにする
 */
(function () {
  'use strict';

  var form = document.getElementById('calc-form');
  var cfg = window.SITE_CONFIG || {};
  var rates = null;

  // 内訳の表示名と色（グラフと表で共通）
  var ITEMS = [
    { key: 'fuel', label: 'ガソリン代', color: '#1f6f5c' },
    { key: 'shakenService', label: '車検の整備費', color: '#3f9b83' },
    { key: 'keiTax', label: '軽自動車税', color: '#e0893a' },
    { key: 'jibaiseki', label: '自賠責保険', color: '#c25e3c' },
    { key: 'weightTax', label: '重量税', color: '#f1b55f' },
    { key: 'tire', label: 'タイヤ', color: '#6c7a89' },
    { key: 'oil', label: 'オイル', color: '#9aa7b4' },
    { key: 'parking', label: '駐車場代', color: '#4a5b8c' },
  ];

  // URL に入れる項目
  var FIELDS = ['usage', 'firstYear', 'firstMonth', 'eco', 'annualKm', 'fuelEconomy', 'gasPrice',
    'parkingMonthly', 'shakenService', 'oilCost', 'oilIntervalKm', 'tireCost', 'tireIntervalKm'];
  // 短い URL にするための別名
  var SHORT = {
    usage: 'u', firstYear: 'y', firstMonth: 'm', eco: 'e', annualKm: 'km', fuelEconomy: 'fe', gasPrice: 'gp',
    parkingMonthly: 'pk', shakenService: 'sv', oilCost: 'oc', oilIntervalKm: 'oi', tireCost: 'tc', tireIntervalKm: 'ti',
  };

  function yen(n) {
    return Math.round(n).toLocaleString('ja-JP');
  }

  function defaultsFromRates() {
    var d = rates.defaults;
    return {
      usage: 'passenger', firstYear: '', firstMonth: '', eco: 'unknown',
      annualKm: d.annualKm.value, fuelEconomy: d.fuelEconomy.value, gasPrice: d.gasolinePrice.value,
      parkingMonthly: d.parkingMonthly.value, shakenService: d.shakenService.value,
      oilCost: d.oilCost.value, oilIntervalKm: d.oilIntervalKm.value,
      tireCost: d.tireCost.value, tireIntervalKm: d.tireIntervalKm.value,
    };
  }

  // ---------- フォームの読み書き ----------

  function setField(name, value) {
    var els = form.elements[name];
    if (!els) return;
    if (els instanceof RadioNodeList && els.length && els[0].type === 'radio') {
      Array.prototype.forEach.call(els, function (r) { r.checked = String(r.value) === String(value); });
    } else {
      els.value = value;
    }
  }

  function readForm() {
    var v = {};
    FIELDS.forEach(function (name) {
      var el = form.elements[name];
      v[name] = el ? el.value : '';
    });
    return v;
  }

  function fillSelects() {
    var now = new Date().getFullYear();
    var ySel = document.getElementById('firstYear');
    for (var y = now; y >= 1990; y--) {
      var o = document.createElement('option');
      o.value = y;
      o.textContent = y + '年' + wareki(y);
      ySel.appendChild(o);
    }
    var mSel = document.getElementById('firstMonth');
    for (var m = 1; m <= 12; m++) {
      var mo = document.createElement('option');
      mo.value = m;
      mo.textContent = m + '月';
      mSel.appendChild(mo);
    }
  }

  // 車検証は和暦で書かれていることが多いので併記する
  function wareki(y) {
    if (y >= 2019) return '（令和' + (y === 2019 ? '元' : y - 2018) + '年）';
    if (y >= 1989) return '（平成' + (y === 1989 ? '元' : y - 1988) + '年）';
    return '';
  }

  // ---------- URL ----------

  function readUrl() {
    var p = new URLSearchParams(location.search);
    var v = {};
    FIELDS.forEach(function (name) {
      var val = p.get(SHORT[name]);
      if (val !== null && val !== '') v[name] = val;
    });
    return v;
  }

  function writeUrl(v) {
    var d = defaultsFromRates();
    var p = new URLSearchParams();
    FIELDS.forEach(function (name) {
      // 必須項目と、初期値から変えた項目だけ入れる
      var isRequired = name === 'usage' || name === 'firstYear' || name === 'firstMonth';
      if (v[name] === '' || v[name] == null) return;
      if (isRequired || String(v[name]) !== String(d[name])) p.set(SHORT[name], v[name]);
    });
    var qs = p.toString();
    try {
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    } catch (e) {
      // ファイルを直接開いたときなど、URLを書き換えられない環境では何もしない
    }
  }

  // ---------- 表示 ----------

  // 計算の記録：ページを開いてから最初に結果が出たときに1回だけ GA4 に送る。
  // 入力欄を触ったとき、または条件付きのURL（記事のボタンなど）で開いたときだけ数える。
  var calcTracked = false;
  var interacted = false;
  var openedWithInput = false;

  function trackCalculation(v, r) {
    if (calcTracked || !(interacted || openedWithInput) || !window.siteTrack) return;
    calcTracked = true;
    window.siteTrack('calculate', {
      usage: v.usage,
      age_years: r.age.years,
      kei_tax_category: r.keiTaxCategory,
      opened_from: interacted ? 'input' : 'url'
    });
  }

  function render() {
    var v = readForm();
    writeUrl(v);
    var r = KeiCalc.calculate(v, rates, new Date());

    var empty = document.getElementById('result-empty');
    var body = document.getElementById('result-body');
    var notice = document.getElementById('surcharge-notice');

    if (!r.ok) {
      empty.hidden = false;
      body.hidden = true;
      notice.hidden = true;
      var needsDate = !v.firstYear || !v.firstMonth;
      empty.querySelector('p').textContent = needsDate
        ? '初度検査年月を選ぶと、ここに年間の維持費が出ます。'
        : r.errors.join('／');
      toggleAffiliate('result', false);
      return;
    }

    empty.hidden = true;
    body.hidden = false;

    document.getElementById('total-year').textContent = yen(r.total);
    document.getElementById('total-month').textContent = yen(r.monthly);
    document.getElementById('car-summary').textContent = summaryText(v, r);

    renderBreakdown(r);
    renderChart(r);
    renderNextSurcharge(r);
    renderNotice(r);
    toggleAffiliate('result', true);
    trackCalculation(v, r);
  }

  var CATEGORY_LABEL = { old: '旧税率', new: '新税率', surcharge: '重課' };
  var WEIGHT_LABEL = { newCar: '新車', normal: '13年未満', over13: '13年経過', over18: '18年経過' };

  function summaryText(v, r) {
    var usage = v.usage === 'cargo' ? '自家用貨物（軽バン・軽トラ）' : '自家用乗用';
    return usage + '・初度検査から' + r.age.years + '年' + r.age.months + 'か月。'
      + '軽自動車税は' + CATEGORY_LABEL[r.keiTaxCategory] + '、次の車検（' + r.nextInspection.y + '年' + r.nextInspection.m + '月ごろ）の重量税は'
      + WEIGHT_LABEL[r.weightTaxCategory] + 'の税額です。';
  }

  function itemNote(key, r) {
    var c = r.cycleYears;
    var per = r.perInspection;
    if (key === 'weightTax') return yen(per.weightTax) + '円 ÷ ' + c + '年';
    if (key === 'jibaiseki') return yen(per.jibaiseki) + '円（' + (c === 3 ? 36 : 24) + 'か月）÷ ' + c + '年';
    if (key === 'shakenService') return yen(per.shakenService) + '円 ÷ ' + c + '年';
    if (key === 'keiTax') return CATEGORY_LABEL[r.keiTaxCategory];
    return '';
  }

  function renderBreakdown(r) {
    var tbody = document.getElementById('breakdown-body');
    tbody.innerHTML = '';
    ITEMS.forEach(function (it) {
      var tr = document.createElement('tr');
      var th = document.createElement('th');
      th.innerHTML = '<span class="swatch" style="background:' + it.color + '"></span>' + it.label;
      var note = itemNote(it.key, r);
      if (note) {
        var s = document.createElement('small');
        s.textContent = note;
        th.appendChild(s);
      }
      var td = document.createElement('td');
      td.textContent = yen(r.items[it.key]) + '円';
      tr.appendChild(th);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    document.getElementById('breakdown-total').textContent = yen(r.total) + '円';
  }

  // SVG で横長の積み上げ棒グラフを描く（ライブラリなし）
  function renderChart(r) {
    var box = document.getElementById('chart');
    var W = 100, H = 14;
    var parts = ITEMS.filter(function (it) { return r.items[it.key] > 0; });
    var x = 0;
    var rects = parts.map(function (it) {
      var w = r.total ? (r.items[it.key] / r.total) * W : 0;
      var rect = '<rect x="' + x.toFixed(3) + '" y="0" width="' + w.toFixed(3) + '" height="' + H + '" fill="' + it.color + '"><title>'
        + it.label + ' ' + yen(r.items[it.key]) + '円</title></rect>';
      x += w;
      return rect;
    }).join('');
    var legend = parts.map(function (it) {
      var pct = r.total ? Math.round((r.items[it.key] / r.total) * 100) : 0;
      return '<li><span class="swatch" style="background:' + it.color + '"></span>' + it.label + ' <b>' + pct + '%</b></li>';
    }).join('');
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" class="bar">' + rects + '</svg>'
      + '<ul class="legend">' + legend + '</ul>';
  }

  function untilText(e) {
    var u = e.until;
    if (u.years === 0) return u.months + 'か月';
    return u.years + '年' + (u.months ? u.months + 'か月' : '');
  }

  function startText(e) {
    return e.start.y + '年' + e.start.m + '月';
  }

  function renderNextSurcharge(r) {
    var el = document.getElementById('next-surcharge');
    var next = r.notice.next;
    if (!next) {
      el.textContent = 'すでに13年・18年の重課がすべて反映されています。';
      return;
    }
    var when = next.key === 'keiTax' ? '（' + startText(next) + 'からの年度分）' : '（' + startText(next) + '以降の車検から）';
    el.innerHTML = '次の重課まで <strong>あと約' + untilText(next) + '</strong>：' + next.label + when
      + '。重課後は年あたり<strong>' + yen(next.annualIncrease) + '円</strong>増えます。';
  }

  function renderNotice(r) {
    var n = r.notice;
    var section = document.getElementById('surcharge-notice');
    section.hidden = !n.show;
    toggleAffiliate('surcharge', n.show);
    if (!n.show) return;

    var html = '';
    if (n.already.length) {
      html += '<p class="notice-lead">この車は<strong>すでに重課</strong>されていて、重課前より<strong>年あたり約' + yen(n.alreadyAnnual) + '円</strong>多く払っています。</p><ul>';
      n.already.forEach(function (e) {
        html += '<li>' + e.label + '：年+' + yen(e.annualIncrease) + '円</li>';
      });
      html += '</ul>';
    }
    if (n.soon.length) {
      html += '<p class="notice-lead"><strong>2年以内に重課</strong>が始まり、<strong>年あたり約' + yen(n.soonAnnual) + '円</strong>増えます。</p><ul>';
      n.soon.forEach(function (e) {
        var when = e.key === 'keiTax' ? startText(e) + 'からの年度分' : startText(e) + '以降の車検から';
        html += '<li>' + e.label + '：あと約' + untilText(e) + '（' + when + '）、年+' + yen(e.annualIncrease) + '円</li>';
      });
      html += '</ul>';
    }
    html += '<p class="notice-tip">乗り換えを考えるなら、重課が始まる前や次の車検の前に、今の車がいくらで売れるかを調べておくと比べやすくなります。</p>';
    document.getElementById('notice-body').innerHTML = html;
  }

  // ---------- アフィリエイト枠 ----------

  function toggleAffiliate(slot, visible) {
    var el = document.querySelector('[data-affiliate-slot="' + slot + '"]');
    if (!el) return;
    var html = (cfg.affiliate || {})[slot] || '';
    // 中身が空なら枠ごと隠す（中身を入れれば「PR」表記つきで出る）
    el.hidden = !(visible && html);
    var content = el.querySelector('.affiliate-content');
    if (html && content.innerHTML !== html) content.innerHTML = html;
  }

  // ---------- 出典と時点 ----------

  function renderSources() {
    document.getElementById('rates-asof').textContent = rates.asOfLabel;
    var list = [
      ['軽自動車税（種別割）', rates.keiTax],
      ['自動車重量税（継続検査・2年）', rates.weightTax.continuing2y],
      ['自動車重量税（新車・3年）', rates.weightTax.newCar3y],
      ['重量税の13年・18年経過の判定', rates.weightTax.elapsedRule],
      ['自賠責保険料', rates.jibaiseki],
      ['ガソリン単価の初期値', rates.defaults.gasolinePrice],
    ];
    if (rates.futsu) {
      list.push(['普通車の自動車税（2台比較で使用）', rates.futsu.jidoshaTax]);
      list.push(['普通車の重量税（2台比較で使用）', rates.futsu.weightTax]);
      list.push(['普通車の自賠責保険料（2台比較で使用）', rates.futsu.jibaiseki]);
    }
    var ul = document.getElementById('sources-list');
    ul.innerHTML = '';
    list.forEach(function (row) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = row[1].source;
      a.textContent = row[0];
      a.rel = 'noopener';
      a.target = '_blank';
      li.appendChild(a);
      li.appendChild(document.createTextNode('（' + row[1].effectiveFrom + '〜）'));
      ul.appendChild(li);
    });
  }

  // ---------- 起動 ----------

  function init(data) {
    rates = data;
    var fromUrl = readUrl();
    openedWithInput = !!(fromUrl.firstYear && fromUrl.firstMonth);
    var values = Object.assign(defaultsFromRates(), fromUrl);
    Object.keys(values).forEach(function (k) { setField(k, values[k]); });
    renderSources();

    form.addEventListener('input', function () { interacted = true; render(); });
    form.addEventListener('change', function () { interacted = true; render(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    document.getElementById('reset-defaults').addEventListener('click', function () {
      var d = defaultsFromRates();
      ['eco', 'gasPrice', 'parkingMonthly', 'shakenService', 'oilCost', 'oilIntervalKm', 'tireCost', 'tireIntervalKm']
        .forEach(function (k) { setField(k, d[k]); });
      render();
    });

    document.getElementById('copy-url').addEventListener('click', function () {
      var msg = document.getElementById('copy-msg');
      var url = location.href;
      if (window.siteTrack) window.siteTrack('copy_url', {});
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { msg.textContent = 'コピーしました'; },
          function () { msg.textContent = url; });
      } else {
        msg.textContent = url;
      }
      setTimeout(function () { msg.textContent = ''; }, 3000);
    });

    render();
  }

  // 年・月の選択肢は料金データを待たずにすぐ入れる
  fillSelects();

  function showLoadError() {
    document.getElementById('result-empty').querySelector('p').textContent =
      '料金データを読み込めませんでした。ページを再読み込みしてください。';
  }

  // ファイルを直接開いた場合（file://）は fetch が使えないので、
  // 同じ中身の data/rates.js を <script> で読み込む
  function loadFallback() {
    var s = document.createElement('script');
    s.src = 'data/rates.js';
    s.onload = function () {
      if (window.KEI_RATES) init(window.KEI_RATES);
      else showLoadError();
    };
    s.onerror = showLoadError;
    document.head.appendChild(s);
  }

  fetch('data/rates.json', { cache: 'no-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then(init, loadFallback);
})();
