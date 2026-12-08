/*
 * 全ページ共通：GA4 の読み込みと、運営者名・お問い合わせ先の差し込み
 * 設定は js/config.js にある。
 */
(function () {
  'use strict';
  var cfg = window.SITE_CONFIG || {};

  // GA4：測定IDが入っているときだけ読み込む。手元の確認（localhost・ファイル直開き）では読み込まない
  var isLocal = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (cfg.ga4MeasurementId && !isLocal) {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4MeasurementId);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', cfg.ga4MeasurementId);
  }

  // GA4 にイベントを送る（GA4 が無効なら何もしない）。app.js からも使う。
  window.siteTrack = function (name, params) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, params || {});
    }
  };

  // 広告のクリックと、記事からシミュレーターへのボタンのクリックを記録する
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var ad = a.closest('.affiliate');
    if (ad) {
      window.siteTrack('affiliate_click', {
        ad_slot: ad.getAttribute('data-affiliate-slot') || ad.getAttribute('data-affiliate-static') || '',
        ad_type: a.querySelector('img') ? 'banner' : 'text'
      });
      return;
    }
    if (a.classList.contains('button-primary')) {
      window.siteTrack('cta_click', { link_text: a.textContent.trim().slice(0, 40), link_url: a.getAttribute('href') });
    }
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-site-name]').forEach(function (el) {
      el.textContent = cfg.siteName || el.textContent;
    });
    document.querySelectorAll('[data-operator-name]').forEach(function (el) {
      el.textContent = cfg.operatorName || '（準備中）';
    });
    document.querySelectorAll('[data-contact-link]').forEach(function (el) {
      if (cfg.contactFormUrl) {
        el.href = cfg.contactFormUrl;
      } else {
        el.removeAttribute('href');
        el.textContent = 'お問い合わせフォーム（準備中）';
      }
    });
    // 記事ページの広告枠：config.js の affiliate から中身を入れる（空なら出さない）
    document.querySelectorAll('[data-affiliate-static]').forEach(function (el) {
      var html = (cfg.affiliate || {})[el.getAttribute('data-affiliate-static')] || '';
      if (!html) return;
      el.querySelector('.affiliate-content').innerHTML = html;
      el.hidden = false;
    });

    var y = document.getElementById('footer-year');
    if (y) y.textContent = new Date().getFullYear();
  });
})();
