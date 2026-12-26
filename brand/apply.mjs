// 全ページに共通の外枠（head・ローディング・ヘッダー・フッター・下のタブ）を入れ、一覧の静的HTMLを書き直す。何度かけても同じ結果になる。
// 使い方: node brand/apply.mjs    記事を足したあと、data/*.json を変えたあとに1回かける
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const ROOT = path.join(import.meta.dirname, '..'), require = createRequire(import.meta.url);
const EV = require('../magazine/assets/js/events.js'), OC = require('../magazine/assets/js/openclose.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), json = f => JSON.parse(read(f));
const V = '20261227e'; // CSS・JSを変えたら日付を上げる（ブラウザに残った古いファイルを使わせない）
const now = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);

const NAV = [['weekend/', '今週末', 'yoru'], ['open-close/', '開店・閉店', 'tatsu'], ['#new', '横浜の新着', 'light'], ['stalls/', '出店する', 'kitchencar']];
const ST = 'https://stalls.pavilitas.co.jp/" target="_blank" rel="noopener';
const mark = read('magazine/assets/img/mark.svg').match(/<svg[^>]*>(.*)<\/svg>/s)[1];
const cut = mark.match(/^(<clipPath.*?<\/clipPath>)(<path[^>]*>)(<path[^>]*><g.*?<\/g>)<path fill="([^"]*)" d="(.*?)(M2 52.*?)"\/>$/s);
const LD = `<div class="ld" id="ld" aria-hidden="true"><svg viewBox="0 0 64 64">${cut[1]}<g class="top">${cut[2]}</g><path class="leg" fill="${cut[4]}" d="${cut[5]}"/><g class="roof">${cut[3]}</g><path class="g" fill="${cut[4]}" d="${cut[6]}"/></svg></div>`.replaceAll('#a)', '#ld-a)').replace('id="a"', 'id="ld-a"');
const HEAD = `<!-- shell:head --><script>(function(h){h.classList.add("js");try{if(sessionStorage.getItem("ms-ld"))h.classList.add("ld-quick");sessionStorage.setItem("ms-ld","1")}catch(e){}})(document.documentElement)</script>
<noscript><style>.ld{display:none}</style></noscript>
<meta name="theme-color" content="#ffc814">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/magazine/assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=LINE+Seed+JP:wght@400;700;800&amp;display=swap">
<link rel="stylesheet" href="/magazine/assets/css/style.css?v=${V}"><!-- /shell:head -->`;
const TAIL = `<!-- shell:tail --><script>(function(){var H=document.documentElement,d=document.getElementById("ld");if(!d)return;
var R=matchMedia("(prefers-reduced-motion: reduce)").matches,MIN=R?0:H.classList.contains("ld-quick")?280:800,t0=Date.now(),done=false;
function hide(){d.classList.remove("is-leaving");d.classList.add("is-done");H.classList.add("ld-end")}
function end(){if(done)return;done=true;setTimeout(hide,Math.max(0,MIN-(Date.now()-t0)))}
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",end):end();
document.addEventListener("click",function(e){if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
var a=e.target.closest&&e.target.closest("a[href]");if(!a||(a.target&&a.target!=="_self")||a.hasAttribute("download"))return;
var u;try{u=new URL(a.href,location.href)}catch(_){return}
if(!/^https?:$/.test(u.protocol)||u.origin!==location.origin||(u.pathname===location.pathname&&u.search===location.search))return;
e.preventDefault();d.classList.remove("is-done");d.classList.add("is-leaving");setTimeout(function(){location.href=u.href},R?0:170)});
addEventListener("pageshow",function(e){if(e.persisted)hide()})})()</script><!-- /shell:tail -->`;

const cur = (k, p) => k === p ? ' aria-current="page"' : '';
const header = p => `<header class="site-header" id="top">
 <div class="bar">
  <a class="logo" href="/magazine/"><img src="/magazine/assets/img/logo.svg" alt="まちスタンド横浜" width="446" height="64"></a>
  <div class="head-actions"><a class="header-cta" href="${ST}">出店者募集</a></div>
 </div>
 <nav class="gnav" aria-label="メインメニュー"><ul>${NAV.map(([k, t]) => `<li><a href="/magazine/${k}"${cur(k, p + '/')}>${t}</a></li>`).join('')}<li class="pc"><a href="/magazine/about/"${cur('about', p)}>まちスタンドについて</a></li></ul></nav>
</header>`;
const cities = read('magazine/index.html').match(/<!-- cities:start -->.*?<!-- cities:end -->/s)[0];
const footer = `<footer class="site-footer">
 <div class="wrap">
  <div class="foot-grid">
   <div>
    <p class="foot-logo"><img src="/magazine/assets/img/logo-w.svg" alt="まちスタンド横浜" width="446" height="64" loading="lazy"></p>
    <p>週末、まちが立つ。<br>屋根の縞は、船の旗の「Y」。YokohamaのYです。</p>
    <ul class="sns" aria-label="公式LINE・SNS">
     <li><a class="is-line" href="/magazine/stalls/" data-ext="line">LINEで週末の3本を受け取る</a></li>
     <li><a href="/magazine/about/#contact" data-ext="instagram">Instagram</a></li>
    </ul>
   </div>
   <ul class="foot-links">
    <li><a href="/magazine/weekend/">今週末のイベント</a></li>
    <li><a href="/magazine/open-close/">開店・閉店速報</a></li>
    <li><a href="/magazine/vendors/">立つ人</a></li>
    <li><a href="/magazine/kininaru/">行って、数える。</a></li>
    <li><a href="${ST}">出店者募集</a></li>
    <li><a href="/magazine/about/">まちスタンドについて</a></li>
    <li><a href="/magazine/about/#policy">編集方針・主催表記</a></li>
    <li><a href="/magazine/about/#privacy">プライバシーポリシー</a></li>
    <li><a href="/magazine/about/#contact">お問い合わせ</a></li>
   </ul>
  </div>
  ${cities}
  <address>運営：<a href="https://pavilitas.co.jp/">Pavilitas株式会社</a>（フェス・イベント主催会社）／神奈川県横浜市神奈川区栄町2-1</address>
  <p class="foot-more">Pavilitasのメディア：<a href="https://bread.pavilitas.co.jp/magazine/">パンびより</a><a href="https://taiwan.pavilitas.co.jp/magazine/">台湾びより</a><a href="https://sake.pavilitas.co.jp/magazine/">さかずき</a><a href="https://local.pavilitas.co.jp/magazine/">地方創生総合研究所</a><a href="https://one.pavilitas.co.jp/">PRESS ONE</a></p>
  <p class="copyright">© まちスタンド横浜 / Pavilitas株式会社</p>
 </div>
</footer>`;
const tabbar = p => `<nav class="tabbar" aria-label="クイックメニュー"><ul>
 <li><a href="/magazine/"${cur('', p)}><img src="/magazine/assets/img/mark.svg" alt="" width="28" height="28">トップ</a></li>
${NAV.map(([k, t, z]) => ` <li><a href="/magazine/${k}"${cur(k, p + '/')}><img src="/magazine/assets/img/zu/${z}.svg" alt="" width="28" height="28">${t.replace('横浜の', '')}</a></li>`).join('\n')}
</ul></nav>`;

const files = fs.readdirSync(ROOT, { recursive: true }).map(String).filter(f => /(^|\/)(index|404)\.html$/.test(f) && f !== 'index.html' && !f.startsWith('.git'));
for (const f of files) {
  let s = read(f), n = s;
  const p = f.startsWith('magazine/') ? (f.split('/').length > 2 ? f.split('/')[1] : f.endsWith('404.html') ? '404' : '') : '404';
  if (s.includes('<!-- shell:head -->')) s = s.replace(/<!-- shell:head -->.*?<!-- \/shell:head -->/s, () => HEAD);
  else {
    s = s.replace(/<meta name="theme-color"[^>]*>\n/, '').replace(/<link rel="(icon|preconnect)"[^>]*>\n/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n/, '');
    s = s.replace(/<link rel="stylesheet" href="\/magazine\/assets\/css\/style\.css[^>]*>/, () => HEAD);
  }
  s = s.replace(/<body[^>]*>(\n<div class="ld".*?<\/svg><\/div>)?/s, () => `<body data-p="${p}">\n${LD}`);
  s = s.replace(/<header class="site-header".*?<\/header>/s, () => header(p)).replace(/<footer class="site-footer">.*?<\/footer>/s, () => footer).replace(/<nav class="tabbar".*?<\/nav>/s, () => tabbar(p));
  s = s.replace(/<!-- shell:tail -->.*?<!-- \/shell:tail -->\n?/s, '').replace('</body>', () => TAIL + '\n</body>');
  s = s.replace(/(src="\/magazine\/assets\/js\/[\w-]+\.js)(\?v=\w+)?"/g, `$1?v=${V}"`);
  const put = (k, h) => { s = s.replace(new RegExp(`(<!-- static:${k}:start -->).*?(<!-- static:${k}:end -->)`, 's'), (_, a, b) => `${a}\n${h()}\n${b}`); };
  const ev = json('magazine/data/events.json'), oc = OC.visibleItems(json('magazine/data/openclose.json'));
  put('events', () => EV.weekendHTML(ev));
  put('events-ld', () => `<script type="application/ld+json">\n${JSON.stringify(EV.buildEventGraph(ev), null, 1)}\n</script>`);
  put('board', () => EV.boardHTML(ev, now));
  put('pick', () => EV.pickHTML(ev, now));
  put('openclose', () => OC.listHTML(oc));
  put('oc-top', () => OC.topHTML(oc, now));
  if (s !== read(f)) { fs.writeFileSync(path.join(ROOT, f), s); console.log('更新', f); }
}
