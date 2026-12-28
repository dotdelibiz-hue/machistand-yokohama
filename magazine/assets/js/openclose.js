/* まちスタンド — 開店・閉店速報の描画（素のJS・依存なし）
 * data/openclose.json を読み込み、[data-openclose] 要素に描画する。
 *   data-openclose="top"  … トップの「開店・閉店」（開店は写真で4件、閉店は文字で5件）
 *   data-openclose="list" … 一覧ページ（全件＋開店／閉店の絞り込み）
 * 表示するのは status="confirmed"（公式発表・現地確認・店舗への直接確認で裏付け済み）のみ。
 * status="unconfirmed"（タレコミ段階）は画面に出さない＝未確認情報を速報として断定しない。
 * 実データの任意項目: sourceUrl=出典URL（「出典」リンクを出す）、secondary=true=二次情報（「二次情報」バッジ）。
 * preview.html では window.MS_OPENCLOSE_DATA に openclose.json を埋め込み、fetch せずに描画する。
 * Node から require して visibleItems() を検証に使えるよう UMD 形式。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) { module.exports = api; }
  else { root.MSOpenClose = api; api.init(); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DATA_URL = "/magazine/data/openclose.json";
  var WEEK = ["日", "月", "火", "水", "木", "金", "土"];
  var TYPE = { open: "開店", close: "閉店" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // 画面に出してよい項目：確認済み（confirmed）かつ開店／閉店の区分が正しいもの。新しい日付順
  function visibleItems(data) {
    return (data.items || [])
      .filter(function (it) { return it.status === "confirmed" && TYPE[it.type]; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }

  function dateLabel(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "日付未定";
    var wd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay();
    return +m[2] + "/" + +m[3] + "（" + WEEK[wd] + "）";
  }

  function label(it) { return TYPE[it.type] + (it.planned ? "予定" : ""); }

  // 写真（it.photo）。photoKind: "image" は実写ではないイメージ画像（業種に近い写真の再利用）→ alt と画像上に「※イメージ画像」
  // photoKind: "press" はプレスリリースの写真 → 本文の確認欄に提供元クレジット（photoCredit の文言そのまま）と出典リンク（photoCredit / photoSourceUrl）
  // window.MS_IMG は preview.html（単体プレビュー）が埋め込む画像の data URI 表（公開サイトでは未定義）
  function photoFigure(it) {
    var isImage = it.photoKind === "image";
    var alt = (it.photoAlt || it.name) + (isImage ? "（イメージ画像）" : "");
    var src = (typeof window !== "undefined" && window.MS_IMG && window.MS_IMG[it.photo]) || it.photo;
    return '<figure class="ph r-11 photo' + (it.photoKind === "press" ? " is-press" : "") + '"><img src="' + esc(src) + '" alt="' + esc(alt) + '" width="900" height="675" loading="lazy" decoding="async"' +
      (it.photoPos ? ' class="' + esc(it.photoPos) + '"' : "") + ">" +
      (isImage ? '<figcaption class="img-note">※イメージ画像</figcaption>' : "") + "</figure>";
  }
  function pressCredit(it) {
    if (it.photoKind !== "press" || !it.photoCredit) return "";
    return '<p class="img-credit">' + esc(it.photoCredit) +
      (it.photoSourceUrl ? '<a href="' + esc(it.photoSourceUrl) + '" target="_blank" rel="noopener">出典</a>' : "") + "</p>";
  }

  // 写真のない店は図案で示す（photoKind "image" の古いデータも置き換える）
  var ZU = [[/らー?麺|ラーメン|らーめん|タンメン/, "ramen"], [/焼きそば|お好み|鉄板/, "teppan"], [/鳥|焼鳥|串/, "yakitori"], [/BARBER|理容|美容|barber/, "barber"], [/デリフランス|パン|ベーカリー/, "pan"], [/ガシャポン|ガチャ|玩具/, "gacha"], [/カフェ|キッチン|コーヒー|COFFEE|喫茶/i, "cafe"], [/Bean|アパレル|服/i, "fashion"]];
  function zu(it) {
    var hit = "shop";
    ZU.some(function (z) { if (z[0].test(it.name)) { hit = z[1]; return true; } return false; });
    return '<figure class="ph r-11 is-zu"><img src="/magazine/assets/img/zu/' + hit + '.svg" alt="" width="240" height="180" loading="lazy"></figure>';
  }
  function pic(it) { return it.photo && it.photoKind !== "image" ? photoFigure(it) : zu(it); }

  function item(it) {
    var badges = '<span class="oc-badge is-' + it.type + '">' + label(it) + "</span>";
    var sample = it.sample ? '<span class="badge is-sample">サンプル（要差し替え）</span>' : "";
    var second = it.secondary ? '<span class="badge is-sample">二次情報</span>' : "";
    var src = it.sourceUrl ? '／<a href="' + esc(it.sourceUrl) + '" target="_blank" rel="noopener">出典</a>' : "";
    return '<li class="oc-item is-' + it.type + '" id="' + esc(it.id) + '" data-type="' + it.type + '">' +
      pic(it) +
      '<div class="oc-body"' + (it.sample ? " data-nosnippet" : "") + ">" +
      '<p class="oc-meta">' + badges + '<time datetime="' + esc(it.date) + '">' + dateLabel(it.date) + "</time>" +
      '<span class="oc-area">' + esc(it.area) + "</span></p>" +
      "<h3>" + esc(it.name) + "</h3>" +
      '<p class="oc-note">' + esc(it.note) + "</p>" +
      '<p class="oc-src">' + sample + second + "確認：" + esc(it.source) + (it.checkedAt ? "（" + esc(it.checkedAt.replace(/-/g, ".")) + "）" : "") + src + "</p>" + pressCredit(it) +
      "</div></li>";
  }

  function counts(list) {
    var c = { open: 0, close: 0 };
    list.forEach(function (it) { c[it.type]++; });
    return c;
  }

  function fillMeta(data, list) {
    var c = counts(list);
    document.querySelectorAll("[data-oc-count]").forEach(function (n) {
      var k = n.getAttribute("data-oc-count");
      n.textContent = k === "all" ? list.length : c[k] || 0;
    });
    document.querySelectorAll("[data-oc-updated]").forEach(function (n) { n.textContent = (data.meta && data.meta.updated) || ""; });
    document.querySelectorAll("[data-oc-label]").forEach(function (n) { n.textContent = (data.meta && data.meta.label) || ""; });
  }

  // トップ：開いた店・これから開く店を写真で4件（今日に近い順）、閉まる店は文字で5件（閉店日が近い順）。値段入りのチラシ写真（photoFlyer）は使わない
  function topHTML(list, now) {
    var t = Date.parse(now), far = function (it) { return Math.abs(Date.parse(it.date) - t); }, md = function (it) { var d = it.date.split("-"); return +d[1] + "." + +d[2]; };
    var link = function (it) { return '<li><a href="/magazine/open-close/#' + esc(it.id) + '">'; }, tag = function (it) { return '<span class="oc"><i>' + TYPE[it.type] + "</i>" + md(it) + "</span>"; };
    var tx = function (it) { return "<b>" + esc(it.name) + '</b><span class="area">' + esc(it.area.replace(/（.*/, "")) + "</span>"; };
    var op = list.filter(function (it) { return it.type === "open" && it.photo && it.photoKind !== "image" && !it.photoFlyer; }).sort(function (a, b) { return far(a) - far(b); }).slice(0, 4).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var cl = list.filter(function (it) { return it.type === "close"; }), soon = cl.filter(function (it) { return it.date >= now; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (soon.length < 3) soon = cl.slice(0, 5);
    return '<ul class="cards">' + op.map(function (it) { return link(it) + photoFigure(it) + tag(it) + tx(it) + "</a>" + pressCredit(it) + "</li>"; }).join("") + '</ul><ul class="closes">' +
      soon.slice(0, 5).map(function (it) { return link(it) + tag(it) + '<span class="tx">' + tx(it) + "</span></a></li>"; }).join("") + "</ul>";
  }
  function renderTop(el, list) { el.innerHTML = topHTML(list, new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)); }

  // 一覧ページのHTML（新しい順の全件）。ブラウザの描画と、ビルド時の静的HTML書き出し
  // （tools/static-lists.mjs → open-close/index.html の <!-- static:openclose --> 区間）の両方で使う
  function listHTML(list) {
    return list.map(item).join("") || '<li class="oc-empty">現在掲載中の開店・閉店情報はありません。</li>';
  }

  function renderList(el, list) {
    el.innerHTML = listHTML(list);
    var box = document.querySelector("[data-oc-filter]");
    var shown = document.querySelector("[data-oc-shown]");
    function apply(type) {
      var n = 0;
      el.querySelectorAll(".oc-item").forEach(function (li) {
        var hit = !type || li.getAttribute("data-type") === type;
        li.hidden = !hit;
        if (hit) n++;
      });
      if (shown) shown.textContent = (type ? TYPE[type] + "の" : "全") + n + "件を表示中";
    }
    if (box) {
      box.hidden = false;
      box.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-type]");
        if (!b) return;
        box.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        apply(b.getAttribute("data-type"));
      });
    }
    var initial = "";
    try { initial = new URLSearchParams(location.search).get("type") || ""; } catch (e) { /* 古い端末は全件 */ }
    if (!TYPE[initial]) initial = "";
    if (box && initial) box.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-type") === initial ? "true" : "false"); });
    apply(initial);
  }

  function init() {
    var targets = document.querySelectorAll("[data-openclose]");
    if (!targets.length) return;
    var load = (typeof window !== "undefined" && window.MS_OPENCLOSE_DATA)
      ? Promise.resolve(window.MS_OPENCLOSE_DATA)   // preview.html（単体ファイル）ではデータを埋め込み済み
      : fetch(DATA_URL, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    load
      .then(function (data) {
        var list = visibleItems(data);
        fillMeta(data, list);
        targets.forEach(function (el) {
          if (el.getAttribute("data-openclose") === "list") renderList(el, list);
          else renderTop(el, list);
        });
        if (window.MSCredits) window.MSCredits();
        var h = location.hash && document.getElementById(location.hash.slice(1)); if (h) { h.scrollIntoView(); h.classList.add("is-here"); }
      })
      .catch(function () {
        targets.forEach(function (el) { if (!el.querySelector("li")) el.innerHTML = '<li class="oc-empty">開店・閉店情報を読み込めませんでした。時間をおいて再読み込みしてください。</li>'; });
      });
  }

  return { init: init, visibleItems: visibleItems, item: item, label: label, topHTML: topHTML, listHTML: listHTML, counts: counts };
});
