// 全ページに共通の外枠（head・ローディング・題字・フッター）を入れ、一覧の静的HTMLを書き直す。何度かけても同じ結果になる。
// 使い方: node brand/apply.mjs    記事を足したあと、data/*.json を変えたあとに1回かける
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const ROOT = path.join(import.meta.dirname, '..'), require = createRequire(import.meta.url);
const EV = require('../magazine/assets/js/events.js'), OC = require('../magazine/assets/js/openclose.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), json = f => JSON.parse(read(f));
const V = '20261228a'; // CSS・JSを変えたら日付を上げる（ブラウザに残った古いファイルを使わせない）
const now = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const TOP = require('../magazine/assets/js/site.js'), ART = json('brand/art.json');
const TAGLINE = ART.tagline, inline = f => read(f).trim().replace(/^<svg /, '<svg role="img" aria-label="まちスタンド横浜" ').replace(' aria-hidden="true"', '');
const strip = t => t.replace(/<[^>]+>/g, '');

const ST = 'https://stalls.pavilitas.co.jp/" target="_blank" rel="noopener';
const HEAD = `<!-- shell:head --><meta name="theme-color" content="#0b57a4">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/magazine/assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/magazine/assets/css/style.css?v=${V}"><!-- /shell:head -->`;
// ローディング：立て看板が起きて、脚が開く。目印と下準備を body の先頭に置く（記事を足す道具が、ここから下をそのまま写すため）
const LD = `<script>(function(h){h.classList.add("js");try{if(sessionStorage.getItem("ms-ld"))h.classList.add("ld-quick");sessionStorage.setItem("ms-ld","1")}catch(e){}})(document.documentElement)</script><noscript><style>.ld{display:none}</style></noscript>
<div class="ld" id="ld" aria-hidden="true">${ART.loader}</div>`;
const TAIL = `<!-- shell:tail --><script>(function(){var H=document.documentElement,d=document.getElementById("ld");if(!d)return;
var R=matchMedia("(prefers-reduced-motion: reduce)").matches,MIN=R?0:H.classList.contains("ld-quick")?260:700,t0=Date.now(),done=false;
function hide(){d.classList.remove("is-leaving");d.classList.add("is-done");H.classList.add("ld-end")}
function end(){if(done)return;done=true;setTimeout(hide,Math.max(0,MIN-(Date.now()-t0)))}
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",end):end();
document.addEventListener("click",function(e){if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
var a=e.target.closest&&e.target.closest("a[href]");if(!a||(a.target&&a.target!=="_self")||a.hasAttribute("download"))return;
var u;try{u=new URL(a.href,location.href)}catch(_){return}
if(!/^https?:$/.test(u.protocol)||u.origin!==location.origin||(u.pathname===location.pathname&&u.search===location.search))return;
e.preventDefault();d.classList.remove("is-done");d.classList.add("is-leaving");setTimeout(function(){location.href=u.href},R?0:130)});
addEventListener("pageshow",function(e){if(e.persisted)hide()})})()</script><!-- /shell:tail -->`;

const NAV = [['#new', '新着'], ['weekend/', '今週末'], ['open-close/', '開店・閉店'], ['#area', 'エリア'], ['stalls/', '出店する']];
const header = p => `<header class="hdr" id="top">
 <div class="bar">
  <a class="logo" href="/magazine/">${inline('brand/logo.svg')}</a>
  <p class="say">${TAGLINE}</p>
  <form class="search" role="search" action="/magazine/" method="get"><input type="search" name="q" placeholder="さがす" aria-label="記事をさがす" enterkeyhint="search"><button aria-label="さがす"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button></form>
 </div>
 <nav class="gn" aria-label="メインメニュー"><ul>${NAV.map(([k, t]) => `<li><a href="/magazine/${k}"${k === p + '/' ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul></nav>
</header>`;
const cities = read('magazine/index.html').match(/<!-- cities:start -->.*?<!-- cities:end -->/s)[0]
  .replace(/<nav class="foot-cities"([^>]*)><p class="foot-cities-t">(.*?)<\/p>(.*?)<\/nav>/s, '<details class="foot-cities"><summary>$2</summary>$3</details>');
const footer = `<footer class="ft">
 <div class="wrap">
  <div class="flogo">${inline('brand/logo-w.svg')}</div>
  <p class="ftag">${TAGLINE}</p>
  <nav aria-label="サイト内のページ"><ul>
   <li><a href="/magazine/weekend/">今週末のイベント</a></li>
   <li><a href="/magazine/open-close/">開店・閉店</a></li>
   <li><a href="${ST}">出店者募集</a></li>
   <li><a href="/magazine/vendors/">出店者の取材</a></li>
   <li><a href="/magazine/kininaru/">現地調査</a></li>
   <li><a href="/magazine/about/">まちスタンド横浜について</a></li>
   <li><a href="/magazine/about/#contact">お問い合わせ</a></li>
   <li><a href="/magazine/about/#privacy">プライバシーポリシー</a></li>
   <li><a href="/magazine/stalls/" data-ext="line">LINEで受け取る</a></li>
   <li><a href="/magazine/about/#contact" data-ext="instagram">Instagram</a></li>
  </ul></nav>
  ${cities}
  <address>運営：<a href="https://pavilitas.co.jp/">Pavilitas株式会社</a>（フェス・イベント主催会社）／神奈川県横浜市神奈川区栄町2-1</address>
  <p class="foot-more"><a href="https://bread.pavilitas.co.jp/magazine/">パンびより</a><a href="https://taiwan.pavilitas.co.jp/magazine/">台湾びより</a><a href="https://sake.pavilitas.co.jp/magazine/">さかずき</a><a href="https://local.pavilitas.co.jp/magazine/">地方創生総合研究所</a><a href="https://one.pavilitas.co.jp/">PRESS ONE</a></p>
  <p class="copyright">© まちスタンド横浜 / Pavilitas株式会社</p>
 </div>
</footer>`;

// トップの新着一覧（自動投稿がここに <li> を足す）を読み、スライド・タグ・写真の引き当てに使う
const NEWS = [...read('magazine/index.html').match(/<ul class="news" data-list="news">(.*?)\n   <\/ul>/s)[1].matchAll(/<li data-cat="(\w+)">(.*?)<\/li>/gs)].map(([, , h]) => ({
  href: h.match(/href="([^"]+)"/)[1], src: (h.match(/<img src="([^"]+)"/) || [])[1] || '', alt: (h.match(/alt="([^"]*)"/) || [])[1] || '',
  title: strip(h.match(/<h3>(.*?)<\/h3>/s)[1]), cat: strip(h.match(/<span class="tag[^>]*>(.*?)<\/span>/s)[1]).replace(/^#/, '').replace('開店閉店', '開店・閉店') }));
const photos = Object.fromEntries(NEWS.filter(n => n.src).map(n => [n.href, n.src]));
const AREA_ART = { minatomirai: 'a-minatomirai', akarenga: 'a-akarenga', eki: 'a-yokohama', noge: 'a-noge', yamate: 'a-hakuraku', kohoku: 'a-totsuka' };
const TAGS = ['初詣', 'お正月', '朝市', 'マルシェ', '中華街', 'いちご狩り', 'パン', '入場無料', 'オープン', '赤レンガ', '縁日', 'グルメ', 'ラーメン', 'キッチンカー', 'イルミネーション', '花火', '桜', '親子'];

const files = fs.readdirSync(ROOT, { recursive: true }).map(String).filter(f => /(^|\/)(index|404)\.html$/.test(f) && f !== 'index.html' && !f.startsWith('.git'));
for (const f of files) {
  let s = read(f), n = s;
  const p = f.startsWith('magazine/') ? (f.split('/').length > 2 ? f.split('/')[1] : f.endsWith('404.html') ? '404' : '') : '404';
  if (s.includes('<!-- shell:head -->')) s = s.replace(/<!-- shell:head -->.*?<!-- \/shell:head -->/s, () => HEAD);
  else {
    s = s.replace(/<meta name="theme-color"[^>]*>\n/, '').replace(/<link rel="(icon|preconnect|manifest|apple-touch-icon)"[^>]*>\n/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n/, '');
    s = s.replace(/<link rel="stylesheet" href="\/magazine\/assets\/css\/style\.css[^>]*>/, () => HEAD);
  }
  s = s.replace(/<body[^>]*>.*?(?=<a class="skip")/s, () => `<body data-p="${p}">\n${LD}\n`);
  s = s.replace(/<header class="(site-header|hdr)".*?<\/header>/s, () => header(p)).replace(/<footer class="(site-footer|ft)">.*?<\/footer>/s, () => footer).replace(/<nav class="tabbar".*?<\/nav>\n?/s, '');
  s = s.replace(/<!-- shell:tail -->.*?<!-- \/shell:tail -->\n?/s, '').replace('</body>', () => TAIL + '\n</body>');
  s = s.replace(/(src="\/magazine\/assets\/js\/[\w-]+\.js)(\?v=\w+)?"/g, `$1?v=${V}"`);
  const put = (k, h) => { s = s.replace(new RegExp(`(<!-- static:${k}:start -->).*?(<!-- static:${k}:end -->)`, 's'), (_, a, b) => `${a}\n${h()}\n${b}`); };
  const ev = json('magazine/data/events.json'), oc = OC.visibleItems(json('magazine/data/openclose.json'));
  const up = json('magazine/data/upcoming.json');
  put('events', () => (EV.past(ev, now) && EV.nextHTML(ev, up, now)) || EV.weekendHTML(ev));
  put('events-ld', () => `<script type="application/ld+json">\n${JSON.stringify(EV.buildEventGraph(ev), null, 1)}\n</script>`);
  put('openclose', () => OC.listHTML(oc));
  put('slides', () => TOP.slides(TOP.pick(NEWS)));
  put('event-top', () => EV.weekendList(ev, up, now, photos, 5));
  put('oc-top', () => OC.topHTML(oc, now));
  put('areas', () => Object.entries(TOP.AREAS).filter(([k, [, re]]) => NEWS.some(n => re.test(n.title + n.alt))).map(([k, [t]]) => `<li><a href="/magazine/?area=${k}" data-find><span class="ph art">${ART.art[AREA_ART[k]]}</span><b>${t}</b></a></li>`).join('\n'));
  put('tags', () => TAGS.filter(t => NEWS.some(n => (n.title + n.alt).includes(t))).slice(0, 12).map(t => `<li><a href="/magazine/?q=${encodeURIComponent(t)}" data-find>${t}</a></li>`).join(''));
  for (const k of ['new', 'event', 'oc', 'area', 'tags']) s = s.replace(new RegExp(`<h2 class="hd" id="h-${k}">.*?</h2>`, 's'), () => `<h2 class="hd" id="h-${k}">${ART.heads[k === 'new' ? 'news' : k]}</h2>`);
  s = s.replace(/(<a class="bn"[^>]*>).*?(<\/a><!-- bn -->)/s, (_, a, b) => a + ART.banner + b);
  const c = OC.counts(oc), om = json('magazine/data/openclose.json').meta;
  s = s.replace(/(data-oc-count="(\w+)">)\d+/g, (_, a, k) => a + c[k]).replace(/(data-oc-updated>)[^<]*/g, `$1${om.updated}`).replace(/(data-oc-label>)[^<]*/g, `$1${om.label}`).replace(/(data-oc-shown>)[^<]*/g, `$1全${oc.length}件を表示中`);
  if (s !== read(f)) { fs.writeFileSync(path.join(ROOT, f), s); console.log('更新', f); }
}
