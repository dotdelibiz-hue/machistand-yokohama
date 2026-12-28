/* まちスタンド横浜 トップ（素のJS・依存なし）：写真スライド、新着の分類・検索・エリア、もっと見る
 * 記事を足すときは <ul data-list="news"> の先頭に <li> を1つ入れるだけでよい。スライドも、そこから写真のある新しい記事を選ぶ。JSが無いときは全件が並ぶ。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api; else api.init();
})(this, function () {
  "use strict";
  // エリアの絵から新着をさがすときの言葉。題名と写真の説明に当てる
  var AREAS = {
    minatomirai: ["みなとみらい", /みなとみらい|ランドマーク|パシフィコ|ベイホテル|MARK IS|YOXO/], akarenga: ["赤レンガ・馬車道", /赤レンガ|馬車道|関内|出初式/],
    eki: ["横浜駅", /横浜駅|ニュウマン|スカイビル|YOKOHAMA COAST|もつ八/], noge: ["桜木町・野毛", /桜木町|野毛|コレットマーレ|伊勢山/],
    yamate: ["中華街・山下・本牧", /中華街|山下|元町|マリンタワー|三溪園|本牧/], kohoku: ["港北・都筑・戸塚", /港北|都筑|大倉山|白楽|鶴見|戸塚/]
  };
  function short(t) { return t.replace(/^横浜(イベント速報|市 開店速報|市 開店・閉店速報)｜/, ""); }
  // スライドに出す記事：先頭（新着で大きく出る）を除き、報道用の写真がある新しい5本。値段入りのチラシや、文字だらけの告知画像は使わない（増えたら NG に足す）
  var NG = /kappasushi|sugakiya|kora-kani|kannai-ekichika|pukey|eric-carle|owndays/;
  function pick(items) { return items.filter(function (n, i) { return i > 0 && /\/20\d\d-/.test(n.href) && /thumbs\/(press|photo)/.test(n.src) && !NG.test(n.src); }).slice(0, 5); }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function slides(list) {
    return list.map(function (n, i) {
      return '<a class="slide" href="' + esc(n.href) + '"><span class="ph photo"><img src="' + esc(n.src) + '" alt="' + esc(n.alt) + '" width="900" height="600"' + (i ? ' loading="lazy"' : ' fetchpriority="high"') + ' decoding="async"></span><span class="cap"><span class="cat">' + esc(n.cat) + "</span><b>" + esc(short(n.title)) + "</b></span></a>";
    }).join("");
  }

  function init() {
    var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var list = $('[data-list="news"]'); if (!list) return;
    var items = all("li", list), info = items.map(function (li) {
      var i = $("img", li), h = $("h3", li), t = $(".tag", li);
      return { href: $("a", li).getAttribute("href"), src: i ? i.getAttribute("src") : "", alt: i ? i.alt : "", title: h.textContent, cat: t ? t.textContent.replace(/^#/, "").replace("開店閉店", "開店・閉店") : "" };
    });

    /* 写真スライド */
    var track = $(".track"), sl = pick(info), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (sl.length > 2 && (!$(".slide", track) || $(".slide", track).getAttribute("href") !== sl[0].href)) track.innerHTML = slides(sl);
    var s = all(".slide", track), dots = $(".dots"), cur = 0, held = false;
    dots.innerHTML = s.map(function () { return "<i></i>"; }).join("");
    function go(n) { var e = s[(n + s.length) % s.length].getBoundingClientRect(), r = track.getBoundingClientRect(); track.scrollTo({ left: track.scrollLeft + e.left - r.left - (r.width - e.width) / 2, behavior: still ? "instant" : "smooth" }); }
    function mark() {
      var r = track.getBoundingClientRect(), c = r.left + r.width / 2, best = 1e9;
      s.forEach(function (e, k) { var b = e.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - c); if (d < best) { best = d; cur = k; } });
      all("i", dots).forEach(function (e, k) { e.classList.toggle("cur", k === cur); });
    }
    track.addEventListener("scroll", function () { requestAnimationFrame(mark); }, { passive: true });
    $(".prev").onclick = function () { held = true; go(cur - 1); }; $(".next").onclick = function () { held = true; go(cur + 1); };
    ["pointerdown", "focusin", "touchstart"].forEach(function (t) { track.addEventListener(t, function () { held = true; }, { passive: true }); });
    if (innerWidth >= 900 && s.length > 2) { var b0 = still; still = true; go(1); still = b0; }   // PCは左右に隣の写真を見せる
    mark();
    if (!still) setInterval(function () { if (!held && !document.hidden && track.getBoundingClientRect().bottom > 0) go(cur + 1); }, 5000);

    /* 新着：先頭を大きく。分類・検索・エリアで絞る */
    var FIRST = 11, STEP = 12, shown = FIRST, cat = "", q = "", area = "", tabs = $('[data-tabs="news"]'), btns = all("button", tabs), found = $(".found"), none = $(".none");
    items.forEach(function (li, i) { var h = $("h3", li), t = $(".tag", li); h.textContent = short(h.textContent); if (t) t.textContent = info[i].cat; });
    var more = document.createElement("button"); more.type = "button"; more.className = "more"; more.textContent = "新着をもっと見る"; list.after(more);
    function draw() {
      var words = q.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      items.forEach(function (li, i) {
        var t = (info[i].title + " " + info[i].alt + " " + info[i].cat).toLowerCase();
        var ok = (!cat || li.getAttribute("data-cat") === cat || (cat === "info" && li.getAttribute("data-cat") === "vendor")) && words.every(function (w) { return t.indexOf(w) >= 0; }) && (!area || AREAS[area][1].test(info[i].title + info[i].alt));
        li.hidden = !ok; li.classList.toggle("is-top", ok && n === 0); li.classList.toggle("is-more", ok && n >= shown); if (ok) n++;
      });
      more.hidden = n <= shown; none.hidden = n > 0; found.hidden = !(q || area);
      $("span", found).textContent = "「" + (q || (area && AREAS[area][0])) + "」の記事 " + n + "本";
      btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cat") === cat)); });
    }
    function find(nq, na, push) { q = nq; area = na; cat = ""; shown = FIRST; draw(); if (push) { try { history.pushState(null, "", location.pathname + (q ? "?q=" + encodeURIComponent(q) : area ? "?area=" + area : "")); } catch (e) { /* 履歴が使えなくても探せる */ } } if (q || area) $("#new").scrollIntoView(); }
    function read() { var u = new URLSearchParams(location.search), a = u.get("area"); find((u.get("q") || "").trim(), AREAS[a] ? a : "", false); $(".search input").value = q; }
    btns.forEach(function (b) { b.addEventListener("click", function () { cat = b.getAttribute("data-cat"); shown = FIRST; draw(); }); });
    more.addEventListener("click", function () { var k = shown; shown += STEP; draw(); var a = all("li:not([hidden]) > a", list)[k]; if (a) a.focus({ preventScroll: true }); });
    $("button", found).addEventListener("click", function () { $(".search input").value = ""; find("", "", true); });
    $(".search").addEventListener("submit", function (e) { e.preventDefault(); find($(".search input").value.trim(), "", true); });
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-find]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); var u = new URL(a.href).searchParams; find(u.get("q") || "", u.get("area") || "", true); $(".search input").value = q;
    });
    addEventListener("popstate", read);
    tabs.hidden = false; read();
  }
  return { init: init, AREAS: AREAS, pick: pick, slides: slides, short: short };
});
