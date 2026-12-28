#!/usr/bin/env python3
"""図案・題字・見出しの書体・アイコンの元を書き出す。使い方: python3 brand/build.py <Zen Kaku Gothic New Black の ttf>（要 fonttools）
art.json＝場所と催しの絵（この絵が元。色を変えるときはここを直す）。見出しの文字を変えたら、必ずかけ直す（書体は使う字だけの切り出し）。"""
import json, re, subprocess, sys, tempfile
from pathlib import Path
B = Path(__file__).parent; ROOT = B.parent; IMG = ROOT / 'magazine/assets/img'; ZU = IMG / 'zu'
INK, K, M, A, P, W, SKY = '#1c2733', '#0b57a4', '#7fb1dc', '#d2694a', '#cfe1f1', '#fff', '#dceaf5'
D = json.loads((B / 'art.json').read_text()); ART = D['art']

def sign(x, y, h, face=K, sym='', lw=None):
    """立て看板。x=前板の左足 y=地面 h=高さ。題字・見出し・図案・終わりの絵はすべてこの形"""
    k = h / 44; lw = lw or max(1.6, 2.2 * k); pt = lambda a, b: f'{x + a * k:.1f} {y - h + b * k:.1f}'
    return (f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="leg" d="M{pt(31, 3)}L{pt(39, 43)}M{pt(29, 29)}L{pt(36, 29)}M{pt(5.2, 34)}L{pt(4, 43)}M{pt(27.6, 34)}L{pt(26.4, 43)}" stroke="{INK}" stroke-width="{lw:.2f}"/>'
            f'<path d="M{pt(9, 2)}L{pt(31, 2)}L{pt(27.2, 37)}L{pt(5.2, 37)}z" fill="{face}" stroke="{face}" stroke-width="{1.6 * k:.2f}"/>'
            f'<g transform="translate({x} {y - h}) scale({k:.3f}) matrix(1 0 -.108 1 3.6 0)" stroke="#fff" stroke-width="1.7">{sym}</g></g>')
def svg(w, h, body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>\n'
def out(p, s): p.write_text(re.sub(r'var\(--sky,\s*(#\w+)\)', r'\1', s))

# 店の業種。板の中の印だけを替える
SY = {'ramen': '<path d="M10 18h16c0 5-3 8-5.500 9h-5C13 26 10 23 10 18zM14 15l9-5M17 15l8-3.500"/>', 'teppan': '<path d="M9.500 22h17M12 22v5M24 22v5M13 18.500c0-5 10-5 10 0z"/>',
      'yakitori': '<path d="M18 9v19M14.500 11.500h7v4h-7zM14.500 18.500h7v4h-7z"/>', 'barber': '<path d="M12.500 10l9.500 12M23.500 10L14 22"/><circle cx="12.500" cy="24.500" r="2.500"/><circle cx="23.500" cy="24.500" r="2.500"/>',
      'pan': '<path d="M12.500 17c-3.500-1.500-2-6 1.500-6h8c3.500 0 5 4.500 1.500 6v9h-11z"/>', 'gacha': '<circle cx="18" cy="19" r="8"/><path d="M10 19h16M15.500 19a2.500 2.500 0 0 0 5 0"/>',
      'cafe': '<path d="M11 15h11v6c0 3-2 5-4 5h-3c-2 0-4-2-4-5zM22 16.500c5-1 5 5 0 5M14.500 9.500v2.500M18.500 9.500v2.500"/>', 'fashion': '<path d="M14.500 11l-5 3 2 4 2-1v9.500h9V17l2 1 2-4-5-3c-1 2.500-6 2.500-7 0z"/>',
      'shop': '<path d="M12 28V11h12v17M9.500 28h17M20.500 20v.1"/>', 'hito': '<circle cx="18" cy="14" r="4"/><path d="M10 27c0-9 16-9 16 0z"/>', 'shirabe': '<circle cx="16.500" cy="17" r="5.500"/><path d="M20.500 21.500l5 5.500"/>'}
def shop(sym):
    town = f'<path d="M0 148V84h34v64zM40 148V58h40v90zM168 148V70h36v78zM210 148V92h30v56z" fill="#ffffff99"/>'
    return svg(240, 180, f'<path d="M0 0h240v180H0z" fill="{SKY}"/>{town}<path d="M0 148h240v32H0z" fill="{P}"/><path d="M0 148h240" stroke="{INK}" stroke-width="2"/>{sign(70, 162, 122, sym=sym, lw=3.4)}')

if __name__ == '__main__':
    for f in ZU.glob('*.svg'): f.unlink()
    for k, s in SY.items(): out(ZU / f'{k}.svg', shop(s))
    full = lambda k: ART[k].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
    for name, k in {'asaichi': 'asaichi', 'park': 'funsui', 'marche': 'hashi', 'kanran': 'a-minatomirai', 'akarenga': 'a-akarenga', 'eki': 'a-yokohama', 'yokocho': 'a-noge', 'shotengai': 'a-hakuraku', 'ichigo': 'a-totsuka'}.items(): out(ZU / f'{name}.svg', full(k))
    cart = re.search(r'<svg class="cart".*?>(.*)</svg>', D['banner'], re.S).group(1)
    out(ZU / 'kitchencar.svg', svg(240, 180, f'<path d="M0 0h240v180H0z" fill="{SKY}"/><path d="M0 148V66h40v82zM48 148V44h46v104zM176 148V58h40v90z" fill="#ffffff99"/><path d="M0 148h240v32H0z" fill="{P}"/><path d="M0 148h240" stroke="{INK}" stroke-width="2"/><g transform="translate(26 23.500) scale(1.500)" fill="none">{cart}</g>'))
    stars = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff"/>' for x, y, r in ((24, 26, 1.6), (70, 14, 1.2), (118, 30, 1.6), (150, 12, 1.2), (206, 22, 1.6), (232, 44, 1.2)))
    night = full('a-minatomirai').replace('var(--sky,#e4f0f8)', '#123a68').replace(f'stroke="{INK}"', 'stroke="#a5cbe4"')
    out(ZU / 'light.svg', re.sub(r'(fill="#123a68"/>)', r'\1' + stars, night, count=1))

    logo = lambda f: re.sub(r'<svg [^>]*viewBox="([^"]*)"[^>]*>', r'<svg xmlns="http://www.w3.org/2000/svg" viewBox="\1" fill="none">', (B / f).read_text())
    out(IMG / 'logo.svg', logo('logo.svg')); out(IMG / 'logo-w.svg', logo('logo-w.svg'))
    # 印：立て看板に「横」1字ぶんの線のかわりに、告知の3本線
    lines = '<path d="M11.500 12.500h13M11.500 19h13M11.500 25.500h8" stroke-width="2.600"/>'
    out(IMG / 'mark.svg', svg(64, 64, sign(7.5, 60, 57, sym=lines, lw=3.6)))
    out(IMG / 'favicon.svg', svg(64, 64, f'<rect width="64" height="64" rx="12" fill="#fff"/>{sign(9, 59, 54, sym=lines, lw=4)}'))

    # 見出しの書体：固定の見出しと日付に使う字だけ
    if len(sys.argv) > 1:
        t = '横浜の今週末と、開店・閉店' + '横浜市の月日土日火水木金祝今週末次開催中会期終了行ける件（）・、。〜0123456789' + re.sub(r'<svg.*?</svg>|<[^>]+>', '', ''.join(D['heads'].values()) + D['banner'], flags=re.S)
        for f in [ROOT / 'magazine/index.html', ROOT / 'magazine/404.html', *(ROOT / 'magazine').glob('*/index.html')]:
            s = f.read_text(); t += ''.join(re.findall(r'<h[12][^>]*>(.*?)</h[12]>', s, re.S))
        with tempfile.NamedTemporaryFile('w', suffix='.txt') as tf:
            tf.write(''.join(sorted(set(re.sub(r'<[^>]+>', '', t))))); tf.flush()
            subprocess.run(['pyftsubset', sys.argv[1], f'--text-file={tf.name}', '--flavor=woff2', '--layout-features=*', f'--output-file={ROOT}/magazine/assets/css/h.woff2'], check=True)
