/*
 * サイトの設定（あとから書き換える場所はここだけ）
 *
 * - GA4 の測定ID：Googleアナリティクスで発行した「G-XXXXXXXXXX」を入れる。空なら計測しない。
 * - アフィリエイト：ASP で発行された広告タグ（HTML）を入れる。空なら枠ごと表示しない。
 *   「PR」表記は画面側で必ず付く。
 * - お問い合わせ：Googleフォームなどの URL。
 */
window.SITE_CONFIG = {
  siteName: '軽自動車 維持費シミュレーター',
  operatorName: 'sNAGUs',
  contactFormUrl: 'https://forms.gle/eQ9bb9xPBNzC1Bim9',

  ga4MeasurementId: 'G-TH1TK447CX',

  affiliate: {
    // 結果の下に出す枠
    result: '',
    // 重課のお知らせの中に出す枠（買取査定など）
    surcharge: '',
  },
};
