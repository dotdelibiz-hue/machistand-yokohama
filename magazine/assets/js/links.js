/* 全ページ共通：外部リンク、写真クレジット、サイト計測。
 * 外部リンクは <a data-ext="line"> のように書き、行き先はここだけで変える。null の間はボタンも、その前後のLINEの案内文も画面に出さない。
 */
(function () {
  "use strict";
  var LINKS = {
    line: null,       // LINE公式アカウントの友だち追加URL（例: https://lin.ee/xxxx）。入れると全ページにLINEの案内が戻る
    form: null,       // 出店申込フォームURL
    instagram: null,  // Instagram公式アカウントURL
    tips: "mailto:biz@pavilitas.co.jp?subject=" + encodeURIComponent("まちスタンド横浜への情報提供")
  };
  document.querySelectorAll("a[data-ext]").forEach(function (a) {
    var key = a.getAttribute("data-ext"), url = LINKS[key];
    if (url) {
      a.href = url;
      if (/^http/.test(url)) { a.target = "_blank"; a.rel = "noopener"; }
      return;
    }
    var box = a.parentNode && a.parentNode.tagName === "LI" ? a.parentNode : a;
    box.hidden = true;
    var p = a.parentNode;
    if (key === "line" && p && p.tagName === "P" && p.closest(".article")) {
      p.hidden = true;
      for (var q = p.previousElementSibling; q && (q.tagName === "P" || q.tagName === "H2"); q = q.previousElementSibling) {
        if (q.textContent.indexOf("LINE") < 0) break;
        q.hidden = true;
        if (q.tagName === "H2") break;
      }
    }
  });
  document.querySelectorAll("[data-needs]").forEach(function (n) { if (!LINKS[n.getAttribute("data-needs")]) n.hidden = true; });

  // 写真のクレジットは写真のそばに書いておき、表示はページのいちばん下にまとめる
  window.MSCredits = function () {
    var foot = document.querySelector(".ft .wrap");
    if (!foot || !document.documentElement.classList.contains("js")) return;
    var seen = {}, out = [];
    document.querySelectorAll("main .img-credit").forEach(function (n) {
      if (n.closest("[hidden]")) return;
      var h = n.innerHTML.trim().replace(/^画像：/, "").replace(/（プレスリリースより）/, "").replace(/>出典</, ">出典<");
      if (!seen[h]) { seen[h] = 1; out.push(h); }
    });
    var box = foot.querySelector(".foot-credit");
    if (!box) { box = document.createElement("p"); box.className = "foot-credit"; foot.appendChild(box); }
    box.hidden = !out.length;
    box.innerHTML = "画像：" + out.join("／");
  };
  window.MSCredits();

  // 空の色は、横浜の朝・昼・夕で替わる。見出しの看板は、画面に入ったときに立つ
  var h = (new Date().getUTCHours() + 9) % 24;
  document.documentElement.setAttribute("data-t", h >= 5 && h < 10 ? "asa" : h >= 10 && h < 16 ? "hiru" : "yu");
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("up"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8px" });
    document.querySelectorAll(".hd, .bn, .areas").forEach(function (n) { io.observe(n); });
  }

  // 古いひな形の題字・フッターのまま足されたページは、いまのものに差し替える
  var old = document.querySelector(".site-header");
  if (old) fetch("/magazine/about/").then(function (r) { return r.text(); }).then(function (t) {
    var d = new DOMParser().parseFromString(t, "text/html"), f = document.querySelector(".site-footer"), tab = document.querySelector(".tabbar");
    d.querySelectorAll("[aria-current]").forEach(function (n) { n.removeAttribute("aria-current"); });
    d.querySelectorAll(".ft [data-ext]").forEach(function (n) { if (!LINKS[n.getAttribute("data-ext")]) n.parentNode.remove(); });
    old.replaceWith(d.querySelector(".hdr")); if (f) f.replaceWith(d.querySelector(".ft")); if (tab) tab.remove();
    document.documentElement.classList.add("js"); window.MSCredits();
  }).catch(function () { /* つながらなければ古い見た目のまま読める */ });
})();

/* サイト計測（中央ハブの「サイト計測」に載る分）。PVは D1、ヒートマップ・録画は Microsoft Clarity「Pavilitas 全サイト」。全ページが読み込むこのファイルに置く（記事を足しても漏れない）。 */
(function () {
  if (location.hostname !== "yokohama.pavilitas.co.jp") return;
  function pv() {
    try { navigator.sendBeacon("https://dotdeli-eigyo-site.dotdeli-biz.workers.dev/api/pv-beacon", JSON.stringify({ p: location.pathname, r: document.referrer })); } catch (e) {}
  }
  if (document.prerendering) document.addEventListener("prerenderingchange", pv, { once: true }); else pv();
  if (true) (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","zttn0llmme");
})();
