/*
 * 中古の軽 2台の総額比較（compare.html）の画面
 * 計算は calc.js の KeiCalc.ownershipCost を使う。
 */
(function () {
  'use strict';

  var form = document.getElementById('compare-form');
  var rates = null;

  // URL のキー（短くする）
  var SHARED = { years: 'n', annualKm: 'km', gasPrice: 'gp' };
  var CAR = {
    carType: 't', displacement: 'cc', weightTon: 'wt', fuel: 'fu',
    usage: 'u', firstYear: 'y', firstMonth: 'm', price: 'pr', nextShaken: 'sh',
    fuelEconomy: 'fe', shakenService: 'sv', repairPerYear: 'rp', resale: 'rs',
  };
  var CARS = ['a', 'b'];

  function yen(n) {
    return Math.round(n).toLocaleString('ja-JP');
  }

  function man(n) {
    // 円 → 「12.3万円」
    var v = Math.round(n / 1000) / 10;
    return v.toLocaleString('ja-JP') + '万円';
  }

  // 2台並べると幅が狭いので、和暦は短く（R6・H24）
  function wareki(y) {
    if (y >= 2019) return '（R' + (y - 2018) + '）';
    if (y >= 1989) return '（H' + (y - 1988) + '）';
    return '';
  }

  // ---------- 入力欄を作る ----------

  function buildCars() {
    var tpl = document.getElementById('car-fields');
    CARS.forEach(function (c) {
      var card = form.querySelector('[data-car="' + c + '"]');
      var frag = tpl.content.cloneNode(true);
      frag.querySelectorAll('[data-name]').forEach(function (el) {
        var name = c + '_' + el.getAttribute('data-name');
        el.name = name;
        if (el.type !== 'radio') el.id = name;
      });
      frag.querySelectorAll('[data-for]').forEach(function (el) {
        el.htmlFor = c + '_' + el.getAttribute('data-for');
      });
      card.appendChild(frag);

      var now = new Date().getFullYear();
      var ySel = card.querySelector('[data-name="firstYear"]');
      for (var y = now; y >= 1990; y--) {
        var o = document.createElement('option');
        o.value = y;
        o.textContent = y + '年' + wareki(y);
        ySel.appendChild(o);
      }
      var mSel = card.querySelector('[data-name="firstMonth"]');
      for (var m = 1; m <= 12; m++) {
        var mo = document.createElement('option');
        mo.value = m;
        mo.textContent = m + '月';
        mSel.appendChild(mo);
      }
    });
    var nSel = document.getElementById('years');
    for (var n = 1; n <= 10; n++) {
      var no = document.createElement('option');
      no.value = n;
      no.textContent = n + '年';
      nSel.appendChild(no);
    }
  }

  // ---------- 初期値・URL ----------

  function defaults() {
    var d = rates.defaults;
    var v = { years: 5, annualKm: d.annualKm.value, gasPrice: d.gasolinePrice.value };
    var cars = {
      a: { usage: 'passenger', firstYear: 2012, firstMonth: 4, price: 25 },
      b: { usage: 'passenger', firstYear: 2019, firstMonth: 4, price: 70 },
    };
    CARS.forEach(function (c) {
      var base = { carType: 'kei', displacement: 1500, weightTon: 1.5, fuel: 'gasoline', nextShaken: 'auto', fuelEconomy: d.fuelEconomy.value, shakenService: d.shakenService.value, repairPerYear: 0, resale: 0 };
      Object.assign(base, cars[c]);
      Object.keys(base).forEach(function (k) { v[c + '_' + k] = base[k]; });
    });
    return v;
  }

  function allKeys() {
    var list = Object.keys(SHARED).map(function (k) { return [k, SHARED[k]]; });
    CARS.forEach(function (c) {
      Object.keys(CAR).forEach(function (k) { list.push([c + '_' + k, c + CAR[k]]); });
    });
    return list;
  }

  function readUrl() {
    var p = new URLSearchParams(location.search);
    var v = {};
    allKeys().forEach(function (pair) {
      var val = p.get(pair[1]);
      if (val !== null && val !== '') v[pair[0]] = val;
    });
    return v;
  }

  function writeUrl(v) {
    var def = defaults();
    var p = new URLSearchParams();
    allKeys().forEach(function (pair) {
      if (String(v[pair[0]]) !== String(def[pair[0]])) p.set(pair[1], v[pair[0]]);
    });
    var q = p.toString();
    try {
      history.replaceState(null, '', location.pathname + (q ? '?' + q : ''));
    } catch (e) { /* file:// などでは何もしない */ }
  }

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
    allKeys().forEach(function (pair) {
      var el = form.elements[pair[0]];
      v[pair[0]] = el ? el.value : '';
    });
    return v;
  }

  function carInput(v, c) {
    var input = {
      years: v.years, annualKm: v.annualKm, gasPrice: v.gasPrice,
    };
    Object.keys(CAR).forEach(function (k) { input[k] = v[c + '_' + k]; });
    input.weightTon = Number(input.weightTon);
    input.displacement = Number(input.displacement);
    input.price = Number(input.price || 0) * 10000;
    input.resale = Number(input.resale || 0) * 10000;
    return input;
  }

  // ---------- 表示 ----------

  var ROWS = [
    ['price', '支払総額'],
    ['keiTax', '軽自動車税'],
    ['weightTax', '重量税'],
    ['jibaiseki', '自賠責保険'],
    ['shakenService', '車検の整備費'],
    ['fuel', 'ガソリン代'],
    ['oilTire', 'オイル・タイヤ'],
    ['repair', '修理代の見込み'],
    ['resale', '売値（差し引き）'],
  ];

  var WEIGHT_LABEL = { normal: '', over13: '・13年経過', over18: '・18年経過' };

  function inspectionText(r) {
    if (!r.inspections.length) return 'なし';
    return r.inspections.map(function (i) {
      return i.ym.y + '年' + i.ym.m + '月' + WEIGHT_LABEL[i.weightCategory];
    }).join('、');
  }

  function carNotes(label, r) {
    var lines = [];
    lines.push('買うとき：' + (r.carType === 'futsu' ? '初度登録' : '初度検査') + 'から' + r.ageAtStart.years + '年' + r.ageAtStart.months + 'か月、手放すとき：'
      + r.ageAtEnd.years + '年' + r.ageAtEnd.months + 'か月');
    lines.push('車検（' + r.inspections.length + '回）：' + inspectionText(r));
    var during = r.surchargeEvents.filter(function (e) { return e.duringOwnership; });
    var already = r.surchargeEvents.filter(function (e) { return e.already; });
    var NAMES = { keiTax: r.carType === 'futsu' ? '自動車税の重課' : '軽自動車税の重課', weight13: '重量税の13年経過', weight18: '重量税の18年経過' };
    if (already.length) {
      lines.push('買うときにすでに：' + already.map(function (e) { return NAMES[e.key]; }).join('、'));
    }
    if (during.length) {
      lines.push('乗っている間に始まる：' + during.map(function (e) {
        return NAMES[e.key] + '（' + e.start.y + '年' + (e.key === 'keiTax' ? '度' : e.start.m + '月') + '〜）';
      }).join('、'));
    }
    if (!already.length && !during.length) {
      lines.push('乗っている間に重課は始まりません');
    }
    if (r.carType === 'futsu' && r.keiByYear.length) {
      lines.unshift('自動車税：' + r.keiByYear.map(function (k) { return yen(k.amount) + '円'; })
        .filter(function (x, i, arr) { return arr.indexOf(x) === i; }).join(' → '));
    }
    var div = document.createElement('div');
    var h = document.createElement('p');
    h.className = 'compare-notes-title';
    h.textContent = label;
    div.appendChild(h);
    var ul = document.createElement('ul');
    lines.forEach(function (t) {
      var li = document.createElement('li');
      li.textContent = t;
      ul.appendChild(li);
    });
    div.appendChild(ul);
    return div;
  }

  // 車の種類で入力欄を出し分ける
  function updateVisibility() {
    CARS.forEach(function (c) {
      var card = form.querySelector('[data-car="' + c + '"]');
      var type = (form.elements[c + '_carType'] || {}).value || 'kei';
      card.querySelectorAll('[data-only]').forEach(function (el) {
        var show = el.getAttribute('data-only') === type;
        el.hidden = !show;
        if (el.tagName === 'OPTION') el.disabled = !show;
      });
      var fuel = form.elements[c + '_fuel'];
      if (type === 'kei' && fuel && fuel.value === 'diesel') fuel.value = 'gasoline';
    });
  }

  function fillFutsuSelects() {
    CARS.forEach(function (c) {
      var cc = form.elements[c + '_displacement'];
      if (cc.options.length) return;
      rates.futsu.jidoshaTax.bands.forEach(function (b) {
        var o = document.createElement('option');
        o.value = b.maxCc;
        o.textContent = b.label;
        cc.appendChild(o);
      });
      var wt = form.elements[c + '_weightTon'];
      rates.futsu.weightTax.bands.forEach(function (b) {
        var o = document.createElement('option');
        o.value = b.maxTon;
        o.textContent = b.label;
        wt.appendChild(o);
      });
    });
  }

  function render() {
    updateVisibility();
    var v = readForm();
    writeUrl(v);
    var now = new Date();
    var ra = KeiCalc.ownershipCost(carInput(v, 'a'), rates, now);
    var rb = KeiCalc.ownershipCost(carInput(v, 'b'), rates, now);

    var empty = document.getElementById('result-empty');
    var body = document.getElementById('result-body');
    if (!ra.ok || !rb.ok) {
      empty.hidden = false;
      body.hidden = true;
      var errs = [];
      if (!ra.ok) errs.push('車A：' + ra.errors.join('／'));
      if (!rb.ok) errs.push('車B：' + rb.errors.join('／'));
      empty.querySelector('p').textContent = errs.join('　');
      return;
    }
    empty.hidden = true;
    body.hidden = false;

    document.getElementById('result-title').textContent = ra.years + '年乗ったときの総額';

    var diff = ra.total - rb.total;
    var verdict = document.getElementById('verdict');
    if (Math.abs(diff) < 10000) {
      verdict.innerHTML = '2台の差は<strong>' + yen(Math.abs(diff)) + '円</strong>で、ほぼ同じです。';
    } else {
      var cheaper = diff > 0 ? '車B' : '車A';
      verdict.innerHTML = '<strong>' + cheaper + '</strong>のほうが<strong>' + man(Math.abs(diff)) + '</strong>安くなります'
        + '（1年あたり' + yen(Math.abs(diff) / ra.years) + '円）。';
    }

    // 棒グラフ
    var max = Math.max(ra.total, rb.total, 1);
    var bars = document.getElementById('compare-bars');
    bars.innerHTML = '';
    [['車A', ra], ['車B', rb]].forEach(function (pair) {
      var row = document.createElement('div');
      row.className = 'compare-bar';
      var name = document.createElement('span');
      name.className = 'compare-bar-name';
      name.textContent = pair[0];
      var track = document.createElement('span');
      track.className = 'compare-bar-track';
      var fill = document.createElement('span');
      fill.className = 'compare-bar-fill';
      fill.style.width = Math.max(2, pair[1].total / max * 100) + '%';
      track.appendChild(fill);
      var val = document.createElement('span');
      val.className = 'compare-bar-value';
      val.textContent = man(pair[1].total);
      row.appendChild(name);
      row.appendChild(track);
      row.appendChild(val);
      bars.appendChild(row);
    });

    // 内訳の表
    var tbody = document.getElementById('compare-rows');
    tbody.innerHTML = '';
    function addRow(label, a, b, cls) {
      var tr = document.createElement('tr');
      if (cls) tr.className = cls;
      var th = document.createElement('th');
      th.textContent = label;
      tr.appendChild(th);
      [a, b].forEach(function (x) {
        var td = document.createElement('td');
        td.textContent = x;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
    var types = [ra.carType, rb.carType];
    var taxLabel = types.indexOf('kei') < 0 ? '自動車税' : (types.indexOf('futsu') < 0 ? '軽自動車税' : '自動車税・軽自動車税');
    ROWS.forEach(function (row) {
      var a = ra.items[row[0]], b = rb.items[row[0]];
      if (row[0] === 'keiTax') row = [row[0], taxLabel];
      if (a === 0 && b === 0 && (row[0] === 'repair' || row[0] === 'resale')) return;
      addRow(row[1], yen(a) + '円', yen(b) + '円');
    });
    addRow('合計', yen(ra.total) + '円', yen(rb.total) + '円', 'sum');
    addRow('1か月あたり', yen(ra.perMonth) + '円', yen(rb.perMonth) + '円');

    var notes = document.getElementById('compare-notes');
    notes.innerHTML = '';
    notes.appendChild(carNotes('車A', ra));
    notes.appendChild(carNotes('車B', rb));

    trackOnce(v, ra, rb);
  }

  // GA4：最初に比較が出たときに1回だけ（入力したか、条件付きURLで開いたとき）
  var tracked = false, interacted = false, openedWithInput = false;
  function trackOnce(v, ra, rb) {
    if (tracked || !(interacted || openedWithInput) || !window.siteTrack) return;
    tracked = true;
    window.siteTrack('compare_calculate', {
      years: ra.years,
      types: ra.carType + '-' + rb.carType,
      age_a: ra.ageAtStart.years,
      age_b: rb.ageAtStart.years,
      opened_from: interacted ? 'input' : 'url',
    });
  }

  // ---------- 起動 ----------

  function init(data) {
    rates = data;
    fillFutsuSelects();
    var fromUrl = readUrl();
    openedWithInput = Object.keys(fromUrl).length > 0;
    var values = Object.assign(defaults(), fromUrl);
    Object.keys(values).forEach(function (k) { setField(k, values[k]); });

    form.addEventListener('input', function () { interacted = true; render(); });
    form.addEventListener('change', function () { interacted = true; render(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    document.getElementById('copy-url').addEventListener('click', function () {
      var msg = document.getElementById('copy-msg');
      var url = location.href;
      if (window.siteTrack) window.siteTrack('copy_url', { page_type: 'compare' });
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

  function showLoadError() {
    document.getElementById('result-empty').querySelector('p').textContent =
      '料金データを読み込めませんでした。ページを再読み込みしてください。';
  }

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

  buildCars();

  fetch('data/rates.json', { cache: 'no-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then(init, loadFallback);
})();
