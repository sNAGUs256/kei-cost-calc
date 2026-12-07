// 自動生成：直接編集しない。data/rates.json を直して node tools/make-rates-js.js を実行する
window.KEI_RATES = {
  "asOfLabel": "2026年12月",
  "note": "税額・保険料はすべて公式資料で確認した値。各値に出典URL(source)と適用開始日(effectiveFrom)を付ける。改定があったらこのファイルだけ直せばよい。",

  "keiTax": {
    "description": "軽自動車税（種別割）・四輪以上・自家用の年税額（円）。四輪以上の税率区分は令和8年度も変更なし。",
    "source": "https://www.city.hiroshima.lg.jp/soshiki/26/2213.html",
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
