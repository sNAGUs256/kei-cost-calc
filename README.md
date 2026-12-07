# kei-cost-calc
軽自動車（古い軽・軽バン・軽トラ）の年間維持費シミュレーター

公開URL：https://snagus256.github.io/kei-cost-calc/

## ファイル構成

| ファイル | 中身 |
|---|---|
| `index.html` | メインページ（入力・結果・重課のお知らせ・解説） |
| `privacy.html` / `disclaimer.html` / `about.html` | プライバシーポリシー・免責事項・運営者情報 |
| `css/style.css` | 見た目（スマホ優先） |
| `js/calc.js` | 計算ロジック（画面と切り離してある。Node.jsでも動く） |
| `js/app.js` | 画面の操作・URLへの反映・グラフ |
| `js/config.js` | **あとで書き換える設定**：GA4の測定ID、アフィリエイトタグ、運営者名、お問い合わせURL |
| `js/site.js` | 全ページ共通（GA4読み込みなど） |
| `data/rates.json` | 税額・保険料（すべて出典URLと適用開始日つき） |
| `tests/calc.test.js` | 計算のテスト |

## 手元で動かす

`data/rates.json` を `fetch` で読むので、ファイルを直接開くのではなく簡易サーバーで開く。

```
python -m http.server 8000
```

http://localhost:8000 を開く。

## テスト

```
node --test tests/
```

## 料金が改定されたら

`data/rates.json` の数字・`source`・`effectiveFrom`・`asOfLabel` を書き換え、`node tools/make-rates-js.js` で `data/rates.js`（ファイルを直接開いたとき用の予備）を作り直してからテストを実行する。
次に確認するタイミングの目安：
- 自動車重量税：エコカー減税の期限（2028年4月30日）
- 自賠責保険：損害保険料率算出機構の基準料率の届出（例年1〜4月ごろ発表）
- ガソリン単価：初期値なので、ときどき資源エネルギー庁の調査に合わせる
