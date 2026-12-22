/* 外部リンクの一元管理。URLが決まったらここだけ書き換える。
 * <a data-ext="line"> のように指定した要素の href を差し替える。
 * 未設定（null）の間の扱い（SEO指示書 2026-12-22「未設定URLのプレースホルダを本番に出さない」）:
 *   - ローカル確認（file:// ・localhost）では data-todo を付けて「（URL未設定）」と表示する（社内確認用）
 *   - 公開環境では「URL未設定」表示を出さない。line はページ内の説明箇所（出店募集ページの #line）への内部リンクのまま残し、
 *     それ以外（form / instagram / tips）は行き先がないのでボタンごと非表示にする
 *   - 公開前チェック: node tools/check-all.mjs --release は null が残っているとエラーにする
 */
(function () {
  "use strict";
  var LINKS = {
    line: null,       // TODO: LINE公式アカウントの友だち追加URL（例: https://lin.ee/xxxx）
    form: null,       // TODO: 出店申込フォームURL（Googleフォーム等の外部サービス想定）
    instagram: null,  // TODO: Instagram公式アカウントURL
    tips: null        // TODO: 情報提供フォームURL
  };
  var LOCAL = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname);
  document.querySelectorAll("a[data-ext]").forEach(function (a) {
    var key = a.getAttribute("data-ext");
    var url = LINKS[key];
    if (url) {
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
    } else if (LOCAL) {
      a.setAttribute("data-todo", "");
    } else if (key !== "line") {
      var box = a.parentNode && a.parentNode.tagName === "LI" ? a.parentNode : a;
      box.style.display = "none";
    }
  });
})();
