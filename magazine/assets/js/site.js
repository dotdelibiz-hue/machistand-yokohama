/* まちスタンド横浜 トップの新着一覧（素のJS・依存なし）
 * [data-list="x"] の先頭を大きく出し、5件目からは「もっと見る」でしまう。[data-tabs="x"] は data-cat での絞り込み。
 * 記事を足すときは <ul data-list="news"> の先頭に <li> を1つ入れるだけでよい。JSが無いときは全件が並ぶ。
 */
(function () {
  "use strict";
  document.querySelectorAll("[data-tabs]").forEach(function (tabs) {
    var list = document.querySelector('[data-list="' + tabs.getAttribute("data-tabs") + '"]');
    if (!list) return;
    var items = Array.prototype.slice.call(list.children), LIMIT = 4, open = false, cat = "";
    var btns = tabs.querySelectorAll("button[data-cat]");
    var more = document.createElement("button");
    more.type = "button"; more.className = "btn news-more";
    list.after(more);
    // 題名の頭の「横浜イベント速報｜」は札と同じ意味なので、一覧では省いて中身を先に見せる
    items.forEach(function (li) {
      var h = li.querySelector("h3");
      if (h) h.textContent = h.textContent.replace(/^横浜(イベント速報|市 開店速報|市 開店・閉店速報)｜/, "");
    });
    function draw() {
      var hit = items.filter(function (li) { var ok = !cat || li.getAttribute("data-cat") === cat; li.hidden = !ok; return ok; });
      items.forEach(function (li) { li.classList.remove("is-top", "is-more"); });
      hit.forEach(function (li, i) { li.classList.toggle("is-top", i === 0); li.classList.toggle("is-more", !open && i >= LIMIT); });
      more.hidden = open || hit.length <= LIMIT;
      more.textContent = "あと" + (hit.length - LIMIT) + "本読む";
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        cat = b.getAttribute("data-cat"); open = false;
        btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        draw();
      });
    });
    more.addEventListener("click", function () { open = true; draw(); var a = list.querySelectorAll("li:not([hidden]) > a")[LIMIT]; if (a) a.focus({ preventScroll: true }); });
    tabs.hidden = false;
    draw();
  });
})();
