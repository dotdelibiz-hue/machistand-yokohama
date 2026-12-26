// アイコンとOGP画像を書き出す。使い方: node brand/icons.cjs（playwright が要る）。先に brand/build.py をかける
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), svg = f => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(R, 'magazine/assets/img', f)).toString('base64');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, html, o) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>*{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden}</style>${html}`); await p.waitForTimeout(150); return p.screenshot(o); };
  const icon = s => `<div style="height:100%;background:#fff;display:grid;place-items:center"><img src="${svg('mark.svg')}" style="width:74%"></div>`;
  for (const [n, s] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) await shot(s, s, icon(s), { path: path.join(R, n) });
  const png = await shot(32, 32, `<img src="${svg('mark.svg')}" width="32" height="32" style="display:block">`, { omitBackground: true });
  const head = Buffer.alloc(22); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 32; head[7] = 32; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(R, 'favicon.ico'), Buffer.concat([head, png]));
  const zu = ['marche', 'kitchencar', 'asaichi', 'ramen', 'cafe', 'barber', 'machi'];
  await shot(1200, 630, `<div style="height:100%;background:#fbf5e6;position:relative"><div style="height:64px;background:repeating-linear-gradient(135deg,#ffc814 0 34px,#d9291c 34px 68px)"></div>
   <div style="padding:62px 110px 0"><img src="${svg('logo.svg')}" style="width:100%"></div>
   <div style="position:absolute;left:0;right:0;bottom:0;height:52px;background:#17202e"></div><div style="position:absolute;left:44px;right:44px;bottom:36px;display:flex;justify-content:space-between">${zu.map(z => `<img src="${svg('zu/' + z + '.svg')}" width="150">`).join('')}</div></div>`,
    { path: path.join(R, 'magazine/assets/img/og-yokohama.jpg'), type: 'jpeg', quality: 90 });
  await b.close();
})();
