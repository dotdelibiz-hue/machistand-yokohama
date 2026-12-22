/* まちスタンド横浜 — トップの記事スライダー・新着カテゴリタブ・件数表示（素のJS・依存なし）
 * [data-slider] … CSSの scroll-snap で横に送るトラック。JSはドット・矢印・自動送りを足すだけ。
 *                 JSが無くてもスワイプ／スクロールで全スライドを見られる。
 * [data-list-count="x"] … [data-list="x"] の項目数を表示（新着の件数を手で数え直さない）。
 */
(function () {
  "use strict";

  document.querySelectorAll("[data-list-count]").forEach(function (n) {
    var list = document.querySelector('[data-list="' + n.getAttribute("data-list-count") + '"]');
    if (list) n.textContent = list.children.length;
  });

  // [data-tabs="x"] … [data-list="x"] の項目を data-cat で絞り込むカテゴリタブ。
  // JSが無いときはタブ自体を出さず（hidden のまま）、全件を表示する。
  document.querySelectorAll("[data-tabs]").forEach(function (tabs) {
    var list = document.querySelector('[data-list="' + tabs.getAttribute("data-tabs") + '"]');
    if (!list) return;
    var btns = tabs.querySelectorAll("button[data-cat]");
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var cat = b.getAttribute("data-cat");
        btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        Array.prototype.forEach.call(list.children, function (li) {
          li.hidden = !!cat && li.getAttribute("data-cat") !== cat;
        });
      });
    });
    tabs.hidden = false;
  });

  document.querySelectorAll("[data-slider]").forEach(function (root) {
    var track = root.querySelector("[data-slides]");
    var ctrl = root.querySelector("[data-slider-ctrl]");
    var dotsBox = root.querySelector("[data-dots]");
    if (!track || !ctrl || !dotsBox) return;
    var slides = Array.prototype.slice.call(track.children);
    if (slides.length < 2) return;
    var current = 0, timer = null;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    slides.forEach(function (s, i) {
      s.setAttribute("aria-roledescription", "スライド");
      s.setAttribute("aria-label", (i + 1) + " / " + slides.length);
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", (i + 1) + "枚目を表示");
      b.addEventListener("click", function () { go(i); stop(); });
      li.appendChild(b);
      dotsBox.appendChild(li);
    });
    var dots = dotsBox.querySelectorAll("button");
    ctrl.hidden = false;

    function go(i) {
      current = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[current].offsetLeft - track.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft || 0), behavior: reduce ? "auto" : "smooth" });
      mark();
    }
    function mark() {
      dots.forEach(function (d, i) { d.setAttribute("aria-current", i === current ? "true" : "false"); });
    }
    // 手でスワイプしたときも現在位置を追従
    var raf = 0;
    track.addEventListener("scroll", function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        var x = track.scrollLeft, best = 0, bestD = Infinity;
        slides.forEach(function (s, i) {
          var d = Math.abs(s.offsetLeft - track.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft || 0) - x);
          if (d < bestD) { bestD = d; best = i; }
        });
        current = best; mark();
      });
    }, { passive: true });

    root.querySelector("[data-prev]").addEventListener("click", function () { go(current - 1); stop(); });
    root.querySelector("[data-next]").addEventListener("click", function () { go(current + 1); stop(); });

    function start() { if (!reduce && !timer) timer = setInterval(function () { go(current + 1); }, 6000); }
    function stop() { clearInterval(timer); timer = null; }
    root.addEventListener("pointerdown", stop);
    root.addEventListener("focusin", stop);
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : null; });
    mark();
    start();
  });
})();
