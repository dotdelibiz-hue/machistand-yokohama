/* まちスタンド横浜 — イベント描画（素のJS・依存なし）
 * data/events.json を読み込み、[data-events] 要素に描画する。
 *   data-events="weekend" … 日付別に全件＋フィルタ（今週末カレンダー）
 *   data-events="pick"    … pick=true のみ（トップの厳選）
 * Event構造化データは sample=false のイベントのみ出力（meta.emitSampleSchema=true で検証用に出力）。
 * 実データの任意項目: url=出典（画面に「出典」リンク＋checkedAt=確認日）、officialUrl=公式サイト、
 *   dateText=日時の表記（会期もの・日ごとに時間が違うもの）、organizer=null（主催者が出典に明記なし→表示・構造化データとも出さない）。
 *   meta.weekStart より前に始まる会期ものは「開催中」、weekStart より前に終わるものは「今週末の前に終了」の見出しにまとめる。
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
  var DATA_URL = "/magazine/data/events.json";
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

  function domain(u) { var m = /^https?:\/\/(?:www\.)?([^\/?#]+)/.exec(u || ""); return m ? m[1] : u; }

  // 今週末より前に始まる会期もの：日付バッジは終了日（「〜12/30」）で出す
  function badgeDate(ev, meta) {
    var s = parts(ev.startDate), e = parts(ev.endDate);
    if (meta && meta.weekStart && s && e && s.date < meta.weekStart) return { p: e, until: true };
    return { p: s || {}, until: false };
  }

  // 写真（ev.photo）。photoKind: "image" は実写ではないイメージ画像 → alt と画像上に「※イメージ画像」を明記
  // photoKind: "press" はプレスリリースの写真・キービジュアル → 提供元クレジット（photoCredit の文言そのまま）と出典リンクを本文の出典欄に表示（photoCredit / photoSourceUrl。日付バッジと重ならないよう写真の外に置く）
  // window.MS_IMG は preview.html（単体プレビュー）が埋め込む画像の data URI 表（公開サイトでは未定義）
  function photoFigure(ev, cls) {
    var isImage = ev.photoKind === "image";
    var alt = (ev.photoAlt || ev.name) + (isImage ? "（イメージ画像）" : "");
    var src = (typeof window !== "undefined" && window.MS_IMG && window.MS_IMG[ev.photo]) || ev.photo;
    return '<figure class="' + cls + ' photo' + (ev.photoKind === "press" ? " is-press" : "") + '"><img src="' + esc(src) + '" alt="' + esc(alt) + '" width="900" height="675" loading="lazy" decoding="async"' +
      (ev.photoPos ? ' class="' + esc(ev.photoPos) + '"' : "") + ">" +
      (isImage ? '<figcaption class="img-note">※イメージ画像</figcaption>' : "") + "</figure>";
  }
  function pressCredit(it) {
    if (it.photoKind !== "press" || !it.photoCredit) return "";
    return '<p class="img-credit">' + esc(it.photoCredit) +
      (it.photoSourceUrl ? '<a href="' + esc(it.photoSourceUrl) + '" target="_blank" rel="noopener">出典</a>' : "") + "</p>";
  }

  // 写真のない催しは、AI画像ではなく図案（assets/img/zu/）で示す。photoKind が "image" の古いデータも図案に置き換える
  // 中身で選べないときは、場所で選ぶ（赤レンガ倉庫・観覧車・三塔）
  var ZU = [[/キッチンカー/, "kitchencar"], [/朝市|農家|野菜/, "asaichi"], [/クリスマス/, "tree"], [/イルミ|夜/, "light"], [/マルシェ|市場|商店街/, "marche"]];
  var ZU_AREA = [[/赤レンガ/, "akarenga"], [/みなとみらい|桜木町|パシフィコ/, "kanran"], [/山下|日本大通り|大さん橋|関内|馬車道/, "santo"]];
  function zu(ev) {
    var t = (ev.tags || []).join(" ") + " " + ev.name, hit = "machi", at = ev.area + " " + ev.venue;
    ZU_AREA.some(function (z) { if (z[0].test(at)) { hit = z[1]; return true; } return false; });
    ZU.some(function (z) { if (z[0].test(t)) { hit = z[1]; return true; } return false; });
    return '<figure class="ph is-zu"><img src="/magazine/assets/img/zu/' + hit + '.svg" alt="" width="96" height="96" loading="lazy"></figure>';
  }

  // その日の時間。土日で時間が違うものや会期ものは data の hours（文字列か {"2026-12-27":"13:00〜17:00"}）に書く
  function hoursOn(ev, day) {
    var h = ev.hours && (typeof ev.hours === "string" ? ev.hours : ev.hours[day]);
    if (!h && ev.startDate.slice(0, 10) === ev.endDate.slice(0, 10)) h = timeRange(ev);
    return (h || "").replace(/^0/, "");
  }
  function mins(t) { var m = /(\d{1,2}):(\d{2})/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : 1440; }
  // その日に開いている催し。その日だけのものが先、早い順
  function listOn(events, day) {
    function multi(ev) { return ev.endDate.slice(0, 10) > ev.startDate.slice(0, 10) ? 1 : 0; }
    return events.filter(function (ev) { return on(ev, day); }).sort(function (a, b) { return multi(a) - multi(b) || mins(hoursOn(a, day)) - mins(hoursOn(b, day)); });
  }
  function clock() { var d = new Date(Date.now() + 9 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); }

  // 今日（JST）と、立て看板に出す週末。データの週が過ぎたら次の土日に送る
  function today() { return new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); }
  function weekend(meta, now) {
    var a = meta.weekStart, b = meta.weekEnd;
    if (b < now) {
      var d = new Date(now + "T00:00Z"), add = (6 - d.getUTCDay() + 7) % 7;
      if (d.getUTCDay() === 0) add = -1;
      d.setUTCDate(d.getUTCDate() + add); a = d.toISOString().slice(0, 10);
      d.setUTCDate(d.getUTCDate() + 1); b = d.toISOString().slice(0, 10);
    }
    return [a, b];
  }
  function on(ev, day) { return ev.startDate.slice(0, 10) <= day && (ev.endDate || ev.startDate).slice(0, 10) >= day; }
  // at = 今の時刻（分）。渡すと、今日もう終わった催しは後ろに下げる
  function boardHTML(data, now, at) {
    return weekend(data.meta, now).map(function (day) {
      var p = parts(day), past = day < now, all = listOn(data.events || [], day), list = all;
      if (day === now && at != null) {
        var over = function (ev) { return mins(hoursOn(ev, day).split("〜")[1]) <= at ? 1 : 0; };
        list = all.filter(function (ev) { return !over(ev); }); if (!list.length) list = all;
      }
      var n = '<a class="dayb-n" href="/magazine/weekend/?day=' + day + '"><span class="n"><b>' + p.d + "</b></span><span>" + WEEK[p.wd] + '</span><span class="visually-hidden">' + p.m + "月" + p.d + "日</span>" +
        (past ? "" : all.length ? "<small>" + all.length + "件</small>" : "") + "</a>";
      return '<li class="dayb' + (p.wd === 0 ? " is-sun" : "") + (past ? " is-past" : "") + '">' + n + (past ? "<p>終了</p>" : "<ul>" +
        (list.slice(0, 3).map(function (ev) {
          var h = hoursOn(ev, day);
          return '<li><a href="/magazine/weekend/#' + esc(ev.id) + '"><small>' + (h ? "<b>" + esc(h) + "</b> " : "") + esc(ev.area) + "</small><b>" + esc(ev.name) + "</b></a></li>";
        }).join("") || '<li><a href="/magazine/weekend/"><b>木曜の更新で並びます</b></a></li>') + "</ul>") + "</li>";
    }).join("");
  }
  // 看板の下のボタン。日曜は、看板に載りきらない件数を出す
  function moreText(data, now, at) {
    var w = weekend(data.meta, now), n = listOn(data.events || [], w[1]).filter(function (ev) { return mins(hoursOn(ev, w[1]).split("〜")[1]) > at; }).length - 3;
    return w[1] === now && n > 0 ? parts(now).d + "日はほかに" + n + "件。ぜんぶ見る" : "土日の予定を、ぜんぶ見る";
  }
  // 「迷ったら、この1本。」：pick の先頭を大きく、残りは小さく。hook＝その場所でしか言えない事実を1つ
  function pickHTML(data, now) {
    var w = weekend(data.meta, now), day = w[0] < now ? w[1] : w[0];
    return (data.events || []).filter(function (ev) { return ev.pick && ev.endDate.slice(0, 10) >= now; })
      .sort(function (a, b) { return (+a.pick === 1 && a.pick !== true ? 0 : 1) - (+b.pick === 1 && b.pick !== true ? 0 : 1); }).slice(0, 3)
      .map(function (ev, i) {
        var d = on(ev, day) ? day : ev.startDate.slice(0, 10), p = parts(d), h = hoursOn(ev, d);
        return '<li class="' + (i ? "" : "is-top") + '"><a href="/magazine/weekend/#' + esc(ev.id) + '">' + (ev.photo && ev.photoKind !== "image" ? photoFigure(ev, "ph") : zu(ev)) +
          "<div>" + (ev.hook ? "<h3>" + esc(ev.hook) + "</h3><p><b>" + esc(ev.name) + "</b></p>" : "<h3>" + esc(ev.name) + "</h3>") +
          "<p>" + p.d + "日（" + WEEK[p.wd] + "）" + esc(h) + "　" + esc(ev.area) + "</p></div></a>" + pressCredit(ev) + "</li>";
      }).join("");
  }

  function card(ev, meta, day) {
    var bd = day ? { p: parts(day), until: false } : badgeDate(ev, meta);
    var p = bd.p;
    var wcls = p.wd === 0 ? " is-sun" : p.wd === 6 ? " is-sat" : "";
    var badges = "";
    if (ev.organizer && ev.organizer.isOperator) badges += '<span class="badge is-own">運営会社主催</span>';
    if (ev.sample) badges += '<span class="badge is-sample">サンプル（要差し替え）</span>';
    var tags = (ev.tags || []).map(function (t) { return '<li><span class="tag">#' + esc(t) + "</span></li>"; }).join("");

    var photo = ev.photo && ev.photoKind !== "image" ? photoFigure(ev, "ph") : zu(ev);

    var org = "";
    if (ev.organizer) {
      org = ev.organizer.isOperator
        ? '<p class="org"><strong>主催：' + esc(ev.organizer.name) + "</strong>（当メディア「まちスタンド横浜」の運営会社です）</p>"
        : '<p class="org">主催：' + esc(ev.organizer.name) + "</p>";
    }
    var link;
    if (ev.url && !ev.sample) {
      link = '<p class="small ev-src">出典：<a href="' + esc(ev.url) + '" target="_blank" rel="noopener">' + esc(domain(ev.url)) + "</a>" +
        (ev.officialUrl ? '／<a href="' + esc(ev.officialUrl) + '" target="_blank" rel="noopener">公式サイト</a>' : "") +
        (ev.checkedAt ? "（" + esc(ev.checkedAt.replace(/-/g, ".")) + "確認）" : "") + "</p>";
    } else {
      link = ev.url
        ? '<p class="small"><a href="' + esc(ev.url) + '" target="_blank" rel="noopener">公式情報を見る</a></p>'
        : '<p class="small mute">公式URL：未登録</p>';
    }
    var when = ev.dateText ? esc(ev.dateText) : (p.m ? p.m + "月" + p.d + "日（" + WEEK[p.wd] + "）" : "") + " " + esc(timeRange(ev));

    return '<li class="ev" id="' + esc(ev.id) + '" data-tags="' + esc((ev.tags || []).join(",")) + '">' +
      '<div class="ev-photo">' + photo +
      '<div class="ev-date" aria-hidden="true"><span class="m">' + (bd.until ? "〜" : "") + (p.m || "") + '月</span><span class="d">' + (p.d || "") +
      '</span><span class="w' + wcls + '">' + (WEEK[p.wd] || "") + "</span></div></div>" +
      '<div class="ev-body"' + (ev.sample ? " data-nosnippet" : "") + ">" + (badges ? "<div>" + badges + "</div>" : "") +
      (tags ? '<ul class="tags">' + tags + "</ul>" : "") +
      (ev.hook ? '<p class="hook">' + esc(ev.hook) + "</p>" : "") + "<h3>" + esc(ev.name) + "</h3>" +
      "<dl><dt>日時</dt><dd>" + when + "</dd>" +
      "<dt>場所</dt><dd>" + esc(ev.area) + "／" + esc(ev.venue) + (ev.address ? '<a class="map" href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(ev.address) + '" target="_blank" rel="noopener">地図でひらく</a>' : "") + "</dd>" +
      "<dt>料金</dt><dd>" + esc(ev.price) + "</dd></dl>" +
      "<p>" + esc(ev.summary) + "</p>" + org + link + pressCredit(ev) + "</div></li>";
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
      // イメージ画像（実写ではない）はイベントの写真として構造化データに出さない
      image: [ev.photo && ev.photoKind !== "image" ? (ev.photo.indexOf("http") === 0 ? ev.photo : SITE.replace(/\/magazine$/, "") + ev.photo) : SITE + "/assets/img/og-yokohama.jpg"]
    };
    if (ev.organizer) o.organizer = { "@type": "Organization", name: ev.organizer.name };   // 主催者が出典に明記なし（null）なら出さない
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
  // 日付ごとにまとめる。meta.weekStart より前に始まるものは「開催中（会期もの）」「今週末の前に終了」に分ける
  function byDate(events, meta) {
    var ws = meta && meta.weekStart;
    var g = {}, order = [];
    function put(k, ev) { if (!g[k]) { g[k] = []; order.push(k); } g[k].push(ev); }
    var sorted = events.slice().sort(function (a, b) { return a.startDate < b.startDate ? -1 : 1; });
    var ongoing = [], ended = [], dated = [];
    sorted.forEach(function (ev) {
      var s = parts(ev.startDate), e = parts(ev.endDate);
      if (ws && s && s.date < ws) ((e && e.date >= ws) ? ongoing : ended).push(ev);
      else dated.push(ev);
    });
    dated.forEach(function (ev) { put((parts(ev.startDate) || {}).date || "未定", ev); });
    ongoing.forEach(function (ev) { put("ongoing", ev); });
    ended.forEach(function (ev) { put("ended", ev); });
    return { groups: g, order: order };
  }

  function dayHead(k, list) {
    if (k === "ongoing") return { w: "会期", t: "開催中のイベント（今週末も開催）" };
    if (k === "ended") {
      var e = parts(list[0].endDate) || {};
      return { w: "終了", t: "今週末の前に終了（" + (e.m ? e.m + "月" + e.d + "日（" + WEEK[e.wd] + "）まで" : "日付は各イベント参照") + "）" };
    }
    var p = parts(k + "T00:00");
    return { w: p ? WEEK[p.wd] : "", t: (p ? p.m + "月" + p.d + "日" : k) + "のイベント" };
  }

  // 今週末カレンダーの一覧HTML（日付ごとの section）。ブラウザの描画と、ビルド時の静的HTML書き出し
  // （tools/static-lists.mjs → weekend/index.html の <!-- static:events --> 区間）の両方で使う＝JSなしでも同じ一覧が見える
  function weekendHTML(data) {
    var by = byDate(data.events || [], data.meta);
    var html = "";
    by.order.forEach(function (k) {
      var list = by.groups[k], h = dayHead(k, list);
      html += '<section class="day" data-day="' + k + '"><h2 class="day-h"><span class="w">' + h.w +
        '</span><span class="t">' + h.t + "</span></h2>" +
        '<ul class="ev-list">' + list.map(function (ev) { return card(ev, data.meta); }).join("") + "</ul></section>";
    });
    return html || "<p>今週末の掲載イベントは準備中です。</p>";
  }

  // 今週末ページ：日付とタグで絞る。日付は「その日に開いているか」で選ぶ（土日両方の催しは日曜にも出る）
  function renderWeekend(el, data) {
    var evs = data.events || [], meta = data.meta, fbox = document.querySelector("[data-filters]"), dbox = document.querySelector("[data-days]"), count = document.querySelector("[data-count]");
    var q = {}, days = [meta.weekStart, meta.weekEnd], now = today(), day = "", tag = "";
    try { var u = new URLSearchParams(location.search); q = { day: u.get("day"), tag: u.get("tag") }; } catch (e) { /* 古い端末は全件表示 */ }
    if (days.indexOf(q.day) >= 0) day = q.day;
    else if (days.indexOf(now) >= 0 && !q.tag) day = now;
    if (evs.some(function (ev) { return (ev.tags || []).indexOf(q.tag) >= 0; })) tag = q.tag;
    var here = location.hash && evs.filter(function (ev) { return "#" + ev.id === location.hash; })[0];
    if (here && day && !on(here, day)) day = "";
    function btn(k, v, cur, h) { return '<li><button type="button" data-' + k + '="' + esc(v) + '" aria-pressed="' + (v === cur) + '">' + h + "</button></li>"; }
    function has(ev) { return !tag || (ev.tags || []).indexOf(tag) >= 0; }
    function draw(moved) {
      var pool = day ? listOn(evs, day) : evs, tags = {}, list, p = day && parts(day);
      pool.forEach(function (ev) { (ev.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
      if (tag && !tags[tag]) tag = "";
      list = pool.filter(has);
      el.innerHTML = day
        ? '<section class="day" data-day="' + day + '"><h2 class="day-h' + (p.wd === 0 ? " is-sun" : "") + '"><span class="w">' + WEEK[p.wd] + '</span><span class="t">' + p.m + "月" + p.d + "日に行ける" + list.length + '件</span></h2><ul class="ev-list">' + list.map(function (ev) { return card(ev, meta, day); }).join("") + "</ul></section>"
        : weekendHTML({ meta: meta, events: list });
      if (dbox) dbox.innerHTML = days.map(function (d) { var x = parts(d); return btn("day", d, day, "<b>" + x.d + "</b>" + WEEK[x.wd] + "<small>" + listOn(evs, d).length + "件</small>"); }).join("") + btn("day", "", day, "両日");
      if (fbox) fbox.innerHTML = btn("tag", "", tag, "すべて") + Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; }).map(function (t) { return btn("tag", t, tag, esc(t)); }).join("");
      if (count) count.textContent = day ? "" : (tag ? "「" + tag + "」" : "全") + list.length + "件";
      if (moved) {
        el.classList.remove("is-moved"); void el.offsetWidth; el.classList.add("is-moved");
        if (dbox && dbox.getBoundingClientRect().top <= 0) el.scrollIntoView();
        if (window.MSCredits) window.MSCredits();
      }
    }
    function pick(box, k, set) {
      if (box) box.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-" + k + "]"); if (!b) return;
        var v = b.getAttribute("data-" + k); set(v); draw(true);
        var f = box.querySelector("button[data-" + k + '="' + v + '"]'); if (f) f.focus({ preventScroll: true });
        try { history.replaceState(null, "", location.pathname + (day || tag ? "?" + [day && "day=" + day, tag && "tag=" + encodeURIComponent(tag)].filter(Boolean).join("&") : "")); } catch (e2) { /* 履歴が使えなくても絞り込みは動く */ }
      });
    }
    pick(dbox, "day", function (v) { day = v; }); pick(fbox, "tag", function (v) { tag = v; });
    draw();
  }

  // 同じ中身なら書き換えない（立ち終わった数字がもう一度立たないように）
  function swap(el, html) { var t = document.createElement("div"); t.innerHTML = html; if (t.innerHTML !== el.innerHTML.replace(/<!--.*?-->/g, "").trim()) el.innerHTML = html; }
  function renderBoard(el, data) {
    swap(el, boardHTML(data, today(), clock()));
    var m = document.querySelector(".board-more a"); if (m) m.textContent = moreText(data, today(), clock());
  }
  function renderPick(el, data) {
    swap(el, pickHTML(data, today()));
    var n = el.children.length, sec = el.closest("section"); if (sec) sec.hidden = !n;   // 週末が過ぎたら次の更新まで欄ごとしまう
  }

  function fillMeta(data) {
    document.querySelectorAll("[data-week-label]").forEach(function (n) { n.textContent = (data.meta && data.meta.weekLabel) || ""; });
    document.querySelectorAll("[data-updated]").forEach(function (n) { n.textContent = (data.meta && data.meta.updated) || ""; });
  }

  function injectLD(data) {
    // ビルド時に静的なEvent構造化データ（ItemList）を書き出し済みなら二重に出さない
    var has = false;
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (n) { if (n.textContent.indexOf('"ItemList"') >= 0) has = true; });
    if (has) return;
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
          else if (el.getAttribute("data-events") === "board") renderBoard(el, data);
          else renderPick(el, data);
        });
        if (window.MSCredits) window.MSCredits();
        var h = location.hash && document.getElementById(location.hash.slice(1)); if (h) { h.scrollIntoView(); h.classList.add("is-here"); }
      })
      .catch(function () {
        targets.forEach(function (el) { if (!el.querySelector(".ev, .dayb")) el.innerHTML = '<p class="notice">イベント情報を読み込めませんでした。時間をおいて再読み込みしてください。</p>'; });
      });
  }

  return { init: init, buildEventGraph: buildEventGraph, eventLD: eventLD, parts: parts, card: card, boardHTML: boardHTML, pickHTML: pickHTML, weekendHTML: weekendHTML };
});
