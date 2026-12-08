// 自動生成：直接編集しない。data/rates.json を直して node tools/make-rates-js.js を実行する
window.KEI_RATES = {
  "asOfLabel": "2026年12月",
  "note": "税額・保険料はすべて公式資料で確認した値。各値に出典URL(source)と適用開始日(effectiveFrom)を付ける。改定があったらこのファイルだけ直せばよい。",

  "keiTax": {
    "description": "軽自動車税（種別割）・四輪以上・自家用の年税額（円）。四輪以上の税率区分は令和8年度も変更なし。",
    "source": "https://www.city.hiroshima.lg.jp/living/zei/1006010/1025590/1019128.html",
    "sourceNote": "広島市「令和8年度の軽自動車税の税率」（2026年5月1日更新）で確認。税率は地方税法の標準税率で全国共通。",
    "effectiveFrom": "2016-04-01",
    "passenger": { "old": 7200, "new": 10800, "surcharge": 12900 },
    "cargo":     { "old": 4000, "new": 5000,  "surcharge": 6000 },
    "oldRateLastInspection": { "y": 2015, "m": 3, "note": "最初の検査が平成27年3月以前なら旧税率" },
    "surchargeRule": {
      "yearsAfterFirstFiscalYear": 14,
      "note": "初度検査年月の属する年度＋14の年度から重課。例：令和8年度(2026年度)は初度検査が平成25年(2013年)3月以前の車が重課（広島市の表で確認）。電気・天然ガス・メタノール・ガソリンハイブリッド等は重課対象外。"
    }
  },

  "weightTax": {
    "description": "自動車重量税・検査対象軽自動車（二輪を除く）・自家用（円/回）",
    "continuing2y": {
      "source": "https://www.mlit.go.jp/jidosha/content/001884517.pdf",
      "sourceNote": "国土交通省「2026年5月1日からの自動車重量税の税額表」5.検査対象軽自動車 2年自家用",
      "effectiveFrom": "2026-05-01",
      "eco": 5000, "normal": 6600, "over13": 8200, "over18": 8800
    },
    "newCar3y": {
      "source": "https://www.mlit.go.jp/jidosha/content/001993968.pdf",
      "sourceNote": "国土交通省 令和8年度税制改正資料「新車新規登録等における自動車重量税の税額表」5.検査対象軽自動車（3年自家用 エコカー減税対象外 9,900円）。本則税率は2年5,000円と同じ年2,500円×3年。",
      "effectiveFrom": "2026-05-01",
      "eco": 7500, "normal": 9900
    },
    "elapsedRule": {
      "source": "https://www.mlit.go.jp/jidosha/content/001884517.pdf",
      "effectiveFrom": "2026-05-01",
      "monthOfYear": 11,
      "note": "検査対象軽自動車は、初度検査年から13年（18年）を経過した年の11月1日以後に受ける検査から13年経過（18年経過）の税率（租税特別措置法施行令第51条の3）。例：2012年初度検査→2025年11月1日から。"
    }
  },

  "jibaiseki": {
    "description": "自賠責保険・軽自動車（検査対象車）・離島以外の地域（沖縄県を除く）（円）",
    "source": "https://www.giroj.or.jp/ratemaking/cali/pdf/202604_table.pdf",
    "sourceNote": "損害保険料率算出機構「自動車損害賠償責任保険基準料率」2026年4月30日届出。2026年11月1日以降に保険期間が始まる契約に適用。",
    "effectiveFrom": "2026-11-01",
    "months24": 18660,
    "months25": 19170,
    "months36": 24830,
    "months37": 25330
  },

  "futsu": {
    "description": "普通自動車・小型自動車（自家用乗用）の税額・保険料（円）",
    "jidoshaTax": {
      "description": "自動車税（種別割）自家用乗用・年額。総排気量ごと。2019年10月1日以後に初回新規登録した車は new、それ以前は old。",
      "source": "https://www.tax.metro.tokyo.lg.jp/kazei/automobiles/shubetsu",
      "sourceNote": "東京都主税局「自動車税種別割」税率表（自家用・乗用車）。重課の額は同局『自家用 自動車税グリーン化税制月割税額表（重課）』で確認。税率は地方税法の標準税率で全国共通。",
      "effectiveFrom": "2019-10-01",
      "newRateFrom": { "y": 2019, "m": 10 },
      "bands": [
        { "maxCc": 1000, "label": "1L以下", "new": 25000, "old": 29500 },
        { "maxCc": 1500, "label": "1.5L以下", "new": 30500, "old": 34500 },
        { "maxCc": 2000, "label": "2L以下", "new": 36000, "old": 39500 },
        { "maxCc": 2500, "label": "2.5L以下", "new": 43500, "old": 45000 },
        { "maxCc": 3000, "label": "3L以下", "new": 50000, "old": 51000 },
        { "maxCc": 3500, "label": "3.5L以下", "new": 57000, "old": 58000 },
        { "maxCc": 4000, "label": "4L以下", "new": 65500, "old": 66500 },
        { "maxCc": 4500, "label": "4.5L以下", "new": 75500, "old": 76500 },
        { "maxCc": 6000, "label": "6L以下", "new": 87000, "old": 88000 },
        { "maxCc": 99999, "label": "6L超", "new": 110000, "old": 111000 }
      ],
      "surchargeRule": {
        "rate": 1.15,
        "roundTo": 100,
        "gasolineYears": 13,
        "dieselYears": 11,
        "note": "4月1日現在、初回新規登録から13年（ディーゼルは11年）を超える車は概ね15%重課（標準税率×1.15、100円未満切り捨て。東京都の重課税額表の値と一致）。電気・天然ガス・メタノール・ガソリンハイブリッドは対象外。"
      }
    },
    "weightTax": {
      "description": "自動車重量税・乗用車・2年自家用（円/回）。車両重量0.5トンごと。",
      "source": "https://www.mlit.go.jp/jidosha/content/001884517.pdf",
      "sourceNote": "国土交通省「2026年5月1日からの自動車重量税の税額表」1.乗用車 2年自家用",
      "effectiveFrom": "2026-05-01",
      "bands": [
        { "maxTon": 0.5, "label": "0.5t以下", "eco": 5000, "normal": 8200, "over13": 11400, "over18": 12600 },
        { "maxTon": 1.0, "label": "1t以下", "eco": 10000, "normal": 16400, "over13": 22800, "over18": 25200 },
        { "maxTon": 1.5, "label": "1.5t以下", "eco": 15000, "normal": 24600, "over13": 34200, "over18": 37800 },
        { "maxTon": 2.0, "label": "2t以下", "eco": 20000, "normal": 32800, "over13": 45600, "over18": 50400 },
        { "maxTon": 2.5, "label": "2.5t以下", "eco": 25000, "normal": 41000, "over13": 57000, "over18": 63000 },
        { "maxTon": 3.0, "label": "3t以下", "eco": 30000, "normal": 49200, "over13": 68400, "over18": 75600 }
      ],
      "elapsedRule": {
        "monthsBefore": 2,
        "note": "登録自動車は初度登録年月から12年10か月（17年10か月）以後に受ける検査から13年（18年）経過の税率。例：2012年6月初度登録→2025年4月1日から（国交省資料）。"
      }
    },
    "jibaiseki": {
      "description": "自賠責保険・自家用乗用自動車・離島以外の地域（沖縄県を除く）（円）",
      "source": "https://www.giroj.or.jp/ratemaking/cali/pdf/202604_table.pdf",
      "sourceNote": "損害保険料率算出機構「自動車損害賠償責任保険基準料率」2026年4月30日届出。2026年11月1日以降に保険期間が始まる契約に適用。",
      "effectiveFrom": "2026-11-01",
      "months24": 18560,
      "months25": 19070,
      "months36": 24690,
      "months37": 25180
    }
  },

  "defaults": {
    "description": "入力欄の初期値（目安）。ユーザーが変更できる。",
    "gasolinePrice": {
      "value": 170,
      "source": "https://www.enecho.meti.go.jp/statistics/petroleum_and_lpgas/pl007/",
      "sourceNote": "資源エネルギー庁 石油製品価格調査：2026年11月30日時点のレギュラーガソリン全国平均 170.0円/L（2026年12月2日公表）。補助金縮小で今後上がる見込み。",
      "effectiveFrom": "2026-11-30"
    },
    "annualKm": { "value": 8000, "sourceNote": "指示書の初期値" },
    "fuelEconomy": { "value": 18, "sourceNote": "指示書の初期値（km/L）" },
    "parkingMonthly": { "value": 0, "sourceNote": "指示書の初期値" },
    "shakenService": {
      "value": 40000,
      "sourceNote": "目安：軽自動車の車検で法定費用以外にかかる点検整備・代行手数料・検査手数料（印紙代）の合計。ディーラー・整備工場・車検専門店の相場がおおむね3〜6万円のため中間の4万円。古い車は部品交換で増えやすい。"
    },
    "oilCost": {
      "value": 3500,
      "sourceNote": "目安：軽自動車のエンジンオイル交換（約3L・工賃込み）はカー用品店・ガソリンスタンドでおおむね3,000〜4,000円。"
    },
    "oilIntervalKm": {
      "value": 5000,
      "sourceNote": "目安：軽自動車（ノンターボ）のメーカー推奨はおおむね10,000〜15,000kmまたは6か月〜1年だが、シビアコンディション扱いが多く実際は5,000km前後で替える人が多い。"
    },
    "tireCost": {
      "value": 40000,
      "sourceNote": "目安：軽自動車用（145/80R12〜155/65R14程度）の国産タイヤ4本＋組替・バランス工賃でおおむね3〜5万円。"
    },
    "tireIntervalKm": {
      "value": 30000,
      "sourceNote": "目安：タイヤの交換時期は走行3万km前後または4〜5年が一般的な目安。"
    }
  }
};
