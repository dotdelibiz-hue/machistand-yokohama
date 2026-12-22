/* まちスタンド横浜 — イベント描画（素のJS・依存なし）
 * data/events.json を読み込み、[data-events] 要素に描画する。
 *   data-events="weekend" … 日付別に全件＋フィルタ（今週末カレンダー）
 *   data-events="pick"    … pick=true のみ（トップの厳選）
 * Event構造化データは sample=false のイベントのみ出力（meta.emitSampleSchema=true で検証用に出力）。
 * preview.html では window.MS_EVENTS_DATA に events.json を埋め込み、fetch せずに描画する。
 * Node から require して buildEventGraph() を検証に使えるよう UMD 形式。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) { module.exports = api; }
  else { root.MSEvents = api; api.init(); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SITE = "https://yokohama.pavilitas.co.jp/magazine"; // 公開URL（/magazine/ 配下）。末尾スラッシュなし
  var DATA_URL = "/machistand-yokohama/magazine/data/events.json";
  var WEEK = ["日", "月", "火", "水", "木", "金", "土"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // "2026-12-26T10:00:00+09:00" → JSTの各要素（端末のタイムゾーンに依存しない）
  function parts(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso || "");
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var wd = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
    return { y: y, m: mo, d: d, wd: wd, date: m[1] + "-" + m[2] + "-" + m[3], time: m[4] ? m[4] + ":" + m[5] : "" };
  }

  function timeRange(ev) {
    var s = parts(ev.startDate), e = parts(ev.endDate);
    if (!s) return "";
    var t = s.time;
    if (e && e.time) t += "〜" + (e.date !== s.date ? e.m + "/" + e.d + " " : "") + e.time;
    return t;
  }

  function card(ev) {
    var p = parts(ev.startDate) || {};
    var wcls = p.wd === 0 ? " is-sun" : p.wd === 6 ? " is-sat" : "";
    var badges = "";
    if (ev.organizer && ev.organizer.isOperator) badges += '<span class="badge is-own">運営会社主催</span>';
    if (ev.sample) badges += '<span class="badge is-sample">サンプル（要差し替え）</span>';
    var tags = (ev.tags || []).map(function (t) { return '<li><span class="tag">#' + esc(t) + "</span></li>"; }).join("");

    var photo = ev.photo
      ? '<img src="' + esc(ev.photo) + '" alt="' + esc(ev.name) + '" width="800" height="600" loading="lazy" decoding="async">'
      : '<div class="ph" role="img" aria-label="写真差し替え枠">被写体：' + esc(ev.photoNote || "現場写真（4:3）") + "</div>";

    var org = "";
    if (ev.organizer) {
      org = ev.organizer.isOperator
        ? '<p class="org"><strong>主催：' + esc(ev.organizer.name) + "</strong>（当メディア「まちスタンド横浜」の運営会社です）</p>"
        : '<p class="org">主催：' + esc(ev.organizer.name) + "</p>";
    }
    var link = ev.url
      ? '<p class="small"><a href="' + esc(ev.url) + '" target="_blank" rel="noopener">公式情報を見る</a></p>'
      : '<p class="small mute">公式URL：未登録</p>';

    return '<li class="ev" id="' + esc(ev.id) + '" data-tags="' + esc((ev.tags || []).join(",")) + '">' +
      '<div class="ev-photo">' + photo +
      '<div class="ev-date" aria-hidden="true"><span class="m">' + (p.m || "") + '月</span><span class="d">' + (p.d || "") +
      '</span><span class="w' + wcls + '">' + (WEEK[p.wd] || "") + "</span></div></div>" +
      '<div class="ev-body"' + (ev.sample ? " data-nosnippet" : "") + ">" + (badges ? "<div>" + badges + "</div>" : "") +
      (tags ? '<ul class="tags">' + tags + "</ul>" : "") +
      "<h3>" + esc(ev.name) + "</h3>" +
      "<dl><dt>日時</dt><dd>" + (p.m ? p.m + "月" + p.d + "日（" + WEEK[p.wd] + "）" : "") + " " + esc(timeRange(ev)) + "</dd>" +
      "<dt>場所</dt><dd>" + esc(ev.area) + "／" + esc(ev.venue) + "</dd>" +
      "<dt>料金</dt><dd>" + esc(ev.price) + "</dd></dl>" +
      "<p>" + esc(ev.summary) + "</p>" + org + link + "</div></li>";
  }

  /* ---------- 構造化データ（schema.org/Event） ---------- */
  function eventLD(ev) {
    var o = {
      "@type": "Event",
      "@id": SITE + "/weekend/#" + ev.id,
      name: ev.name,
      startDate: ev.startDate,
      endDate: ev.endDate || ev.startDate,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: ev.venue,
        address: {
          "@type": "PostalAddress",
          streetAddress: ev.address,
          addressLocality: "横浜市",
          addressRegion: "神奈川県",
          addressCountry: "JP"
        }
      },
      description: ev.summary,
      image: [ev.photo ? (ev.photo.indexOf("http") === 0 ? ev.photo : SITE + ev.photo) : SITE + "/assets/img/og-default.png"],
      organizer: { "@type": "Organization", name: ev.organizer ? ev.organizer.name : "" }
    };
    if (ev.organizer && ev.organizer.isOperator) o.organizer["@id"] = SITE + "/#organization";
    if (ev.url) o.url = ev.url;
    if (ev.isFree) {
      o.isAccessibleForFree = true;
      o.offers = { "@type": "Offer", price: 0, priceCurrency: "JPY", availability: "https://schema.org/InStock", url: ev.url || SITE + "/weekend/" };
    }
    return o;
  }

  function buildEventGraph(data, opts) {
    opts = opts || {};
    var includeSamples = opts.includeSamples || (data.meta && data.meta.emitSampleSchema);
    var list = (data.events || []).filter(function (ev) { return includeSamples || !ev.sample; });
    return {
      "@context": "https://schema.org",
      "@graph": [{
        "@type": "ItemList",
        "@id": SITE + "/weekend/#list",
        name: "横浜 今週末のイベント・マルシェ " + ((data.meta && data.meta.weekLabel) || ""),
        itemListElement: list.map(function (ev, i) { return { "@type": "ListItem", position: i + 1, item: eventLD(ev) }; })
      }]
    };
  }

  /* ---------- 描画 ---------- */
  function byDate(events) {
    var g = {};
    events.slice().sort(function (a, b) { return a.startDate < b.startDate ? -1 : 1; }).forEach(function (ev) {
      var k = (parts(ev.startDate) || {}).date || "未定";
      (g[k] = g[k] || []).push(ev);
    });
    return g;
  }

  function renderWeekend(el, data) {
    var groups = byDate(data.events || []);
    var html = "";
    Object.keys(groups).forEach(function (k) {
      var p = parts(k + "T00:00");
      html += '<section class="day" data-day="' + k + '"><h2 class="day-h"><span class="w">' + (p ? WEEK[p.wd] : "") +
        '</span><span class="t">' + (p ? p.m + "月" + p.d + "日" : k) + "のイベント</span></h2>" +
        '<ul class="ev-list">' + groups[k].map(card).join("") + "</ul></section>";
    });
    el.innerHTML = html || "<p>今週末の掲載イベントは準備中です。</p>";

    // タグフィルタ
    var fbox = document.querySelector("[data-filters]");
    if (fbox) {
      var tags = {};
      (data.events || []).forEach(function (ev) { (ev.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
      var keys = Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; });
      fbox.innerHTML = ['<li><button type="button" aria-pressed="true" data-tag="">すべて</button></li>']
        .concat(keys.map(function (t) { return '<li><button type="button" aria-pressed="false" data-tag="' + esc(t) + '">' + esc(t) + "</button></li>"; }))
        .join("");
      fbox.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-tag]");
        if (!b) return;
        fbox.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        applyFilter(el, b.getAttribute("data-tag"));
      });
    }
    var initial = "";
    try { initial = new URLSearchParams(location.search).get("tag") || ""; } catch (e) { /* 古い端末は全件表示 */ }
    if (fbox && initial) {
      var hitBtn = null;
      fbox.querySelectorAll("button[data-tag]").forEach(function (x) { if (x.getAttribute("data-tag") === initial) hitBtn = x; });
      if (hitBtn) fbox.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === hitBtn ? "true" : "false"); });
      else initial = "";
    }
    applyFilter(el, initial);
  }

  function applyFilter(el, tag) {
    var n = 0;
    el.querySelectorAll(".ev").forEach(function (li) {
      var hit = !tag || ("," + li.getAttribute("data-tags") + ",").indexOf("," + tag + ",") !== -1;
      li.hidden = !hit;
      if (hit) n++;
    });
    el.querySelectorAll(".day").forEach(function (sec) { sec.hidden = !sec.querySelector(".ev:not([hidden])"); });
    var c = document.querySelector("[data-count]");
    if (c) c.textContent = (tag ? "「" + tag + "」" : "全") + n + "件を表示中";
  }

  function renderPick(el, data) {
    var list = (data.events || []).filter(function (ev) { return ev.pick; }).slice(0, 3);
    el.innerHTML = list.map(card).join("") || "<li>今週末の厳選イベントは準備中です。</li>";
  }

  function fillMeta(data) {
    document.querySelectorAll("[data-week-label]").forEach(function (n) { n.textContent = (data.meta && data.meta.weekLabel) || ""; });
    document.querySelectorAll("[data-updated]").forEach(function (n) { n.textContent = (data.meta && data.meta.updated) || ""; });
  }

  function injectLD(data) {
    var g = buildEventGraph(data);
    if (!g["@graph"][0].itemListElement.length) return; // サンプルのみの週は出力しない
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(g);
    document.head.appendChild(s);
  }

  function init() {
    var targets = document.querySelectorAll("[data-events]");
    if (!targets.length) return;
    var load = (typeof window !== "undefined" && window.MS_EVENTS_DATA)
      ? Promise.resolve(window.MS_EVENTS_DATA)   // preview.html（単体ファイル）ではデータを埋め込み済み
      : fetch(DATA_URL, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    load
      .then(function (data) {
        fillMeta(data);
        targets.forEach(function (el) {
          if (el.getAttribute("data-events") === "weekend") { renderWeekend(el, data); injectLD(data); }
          else renderPick(el, data);
        });
      })
      .catch(function () {
        targets.forEach(function (el) { el.innerHTML = '<p class="notice">イベント情報を読み込めませんでした。時間をおいて再読み込みしてください。</p>'; });
      });
  }

  return { init: init, buildEventGraph: buildEventGraph, eventLD: eventLD, parts: parts, card: card };
});
