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

  // A8.net のタグはそのまま貼る（<a> と計測用の 1×1 画像を消さない）
  affiliate: {
    // 結果の下に出す枠：カーネクスト 320×50 バナー（MOTA が承認されたら差し替え）
    result: `
<a href="https://px.a8.net/svt/ejp?a8mat=4BILSK+D73XIQ+32YG+HWI5T" rel="nofollow">
<img border="0" width="320" height="50" alt="カーネクスト 中古車買取" src="https://www27.a8.net/svt/bgt?aid=261208532798&wid=001&eno=01&mid=s00000014380003007000&mc=1"></a>
<img border="0" width="1" height="1" src="https://www17.a8.net/0.gif?a8mat=4BILSK+D73XIQ+32YG+HWI5T" alt="">`,

    // 重課のお知らせの中に出す枠：カーネクスト テキストリンク（素材ID 001）
    surcharge: `
<p class="aff-lead">古い車や距離の多い車にいくらの値段がつくか、無料の査定で確かめられます。</p>
<a href="https://px.a8.net/svt/ejp?a8mat=4BILSK+D73XIQ+32YG+HV7V6" rel="nofollow">電話一本で無料査定・高価格買取【カーネクスト】</a>
<img border="0" width="1" height="1" src="https://www15.a8.net/0.gif?a8mat=4BILSK+D73XIQ+32YG+HV7V6" alt="">`,

    // 任意保険の話の下に出す枠：インズウェブ テキストリンク（素材ID 003）
    insurance: `
<p class="aff-lead">任意保険は、同じ条件でも保険会社によって保険料が変わります。いくつかの会社の見積もりをまとめて取ると、比べやすくなります。</p>
<a href="https://px.a8.net/svt/ejp?a8mat=4BIML7+7O95GY+2PS+15OZHU" rel="nofollow">無料の自動車保険一括見積もりサービス</a>

<img border="0" width="1" height="1" src="https://www17.a8.net/0.gif?a8mat=4BIML7+7O95GY+2PS+15OZHU" alt="">`,

    // 中古車を買う人向けの枠：ガリバー中古車在庫問い合わせ テキストリンク（素材ID 011）
    buy: `
<p class="aff-lead">希望の条件を伝えると、代わりに中古車を探してもらえるサービスもあります。</p>
<A href="https://px.a8.net/svt/ejp?a8mat=4BILSP+DML78Y+9QU+NVP2Q" rel="nofollow">ガリバーの中古車探しのエージェント</A>
<img border="0" width="1" height="1" src="https://www19.a8.net/0.gif?a8mat=4BILSP+DML78Y+9QU+NVP2Q" alt="">`,
  },
};
