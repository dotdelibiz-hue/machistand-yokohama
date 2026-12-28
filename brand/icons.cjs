// アイコンとOGP画像を書き出す。使い方: node brand/icons.cjs（playwright が要る）。先に brand/build.py をかける
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), svg = f => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(R, 'magazine/assets/img', f)).toString('base64');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, html, o) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>*{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden}</style>${html}`); await p.waitForTimeout(150); return p.screenshot(o); };
  const icon = s => `<div style="height:100%;background:#fff;display:grid;place-items:center"><img src="${svg('mark.svg')}" style="width:74%"></div>`;
  for (const [n, s] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) await shot(s, s, icon(s), { path: path.join(R, n) });
  const png = await shot(32, 32, `<img src="${svg('favicon.svg')}" width="32" height="32" style="display:block">`, { omitBackground: true });
  const head = Buffer.alloc(22); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 32; head[7] = 32; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(R, 'favicon.ico'), Buffer.concat([head, png]));
  const b64 = f => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(__dirname, f)).toString('base64');
  const logo = 'data:image/svg+xml;base64,' + Buffer.from(fs.readFileSync(path.join(__dirname, 'logo.svg'), 'utf8').replace(/viewBox="0 0 (\d+) 42"/, 'viewBox="0 0 $1 42" width="$1" height="42"')).toString('base64');
  const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(R, 'magazine/assets/css/h.woff2')).toString('base64');
  await shot(1200, 630, `<style>@font-face{font-family:H;src:url(${font})}body{background:#dceaf5;font:900 44px/1.4 H;color:#1c2733;text-align:center}</style><img src="${logo}" style="width:860px;height:auto;display:block;margin:96px auto 34px">横浜の今週末と、開店・閉店<div style="position:absolute;left:0;right:0;bottom:56px;height:200px;background:url(${b64('town.svg')}) 40px 100%/1402px 200px repeat-x"></div><div style="position:absolute;left:0;right:0;bottom:0;height:56px;background:#0b57a4;border-top:4px solid #1c2733"></div>`, { path: path.join(R, 'magazine/assets/img/og-yokohama.jpg'), type: 'jpeg', quality: 92 });
  await b.close();
})();
