#!/usr/bin/env python3
"""まちスタンドのロゴ・印・図案・背景・アイコンを書き出す。
使い方: pip install fonttools pillow && python3 brand/build.py <LINE Seed JP ExtraBold の ttf>
印は漢字の「立」であり、屋台でもある。幌の縞は国際信号旗の Y（黄と赤の斜め縞）＝ Yokohama。
"""
import sys, os, re
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = ROOT + "/magazine/assets/img"
INK, RED, YEL, PAPER = "#17202e", "#d9291c", "#ffc814", "#fbf5e6"
font = TTFont(sys.argv[1]); GS = font.getGlyphSet(); CM = font.getBestCmap(); UPM = font["head"].unitsPerEm

def text(s, x, base, size, gap=0):
    k, d = size / UPM, []
    for c in s:
        g = GS[CM[ord(c)]]; p = SVGPathPen(GS, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        g.draw(TransformPen(p, (k, 0, 0, -k, x, base))); d.append(p.getCommands()); x += g.width * k + gap
    return "".join(d), x - gap

def stripes(x0, x1, y0, y1, w=7.2, col=RED):
    """右上がりの斜め縞（信号旗Y）"""
    h, out, x = y1 - y0, "", x0 - (y1 - y0)
    while x < x1 + h:
        out += f"M{x:.1f} {y1}l{h} {-h}h{w}l{-h} {h}z"; x += w * 2
    return f'<path fill="{col}" d="{out}"/>'

# 印（64×64）。てっぺんの点・幌・2本の脚・地面 ＝ 立
def mark(ink=INK, uid="a"):
    roof = "M9 17H55L61 33H3Z"
    return (f'<clipPath id="{uid}"><path d="{roof}"/></clipPath>'
            f'<path fill="{ink}" d="M28 4h8v14h-8z"/>'
            f'<path fill="{YEL}" d="{roof}"/><g clip-path="url(#{uid})">{stripes(3, 61, 17, 33)}</g>'
            f'<path fill="{ink}" d="M15 33h8l4 19h-8zM41 33h8l-4 19h-8zM2 52h60v8H2z"/>')

def svg(w, h, body, extra=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"{extra}>{body}</svg>\n'

def put(name, s):
    os.makedirs(os.path.dirname(f"{IMG}/{name}"), exist_ok=True); open(f"{IMG}/{name}", "w").write(s)

# ロゴ：名前の7文字が、印と同じ地面に立つ。都市名は立て札
def logo(ink=INK, plate=INK, plate_t="#fff", uid="l", city="横浜"):
    t, x = text("まちスタンド", 74, 49.5, 47, -1.5)
    c, cx = text(city, x + 17, 37.5, 25, 0)
    w = cx + 9
    body = (mark(ink, uid).replace("M2 52h60v8H2z", f"M2 52H{w:.1f}v8H2z") + f'<path fill="{ink}" d="{t}"/>'
            f'<path fill="{plate}" d="M{x+8:.1f} 10H{w:.1f}v36H{x+8:.1f}zM{(x+8+w)/2-4:.1f} 46h8v7h-8z"/><path fill="{plate_t}" d="{c}"/>')
    return svg(f"{w:.1f}", 64, body, ' role="img" aria-label="まちスタンド横浜"')

put("logo.svg", logo())
put("logo-w.svg", logo("#fff", YEL, INK, "w"))
put("mark.svg", svg(64, 64, mark()))
put("favicon.svg", svg(64, 64, mark()))

# 図案：すべて同じ地面（y=88〜96）に立つ、太い切り絵の形。色は墨・赤・黄・生成りだけ
G = f'<path fill="{INK}" d="M4 88h88v6H4z"/>'
def st(x0, x1, y0, y1, w, uid, shape):
    return f'<clipPath id="{uid}"><path d="{shape}"/></clipPath><path fill="{YEL}" d="{shape}"/><g clip-path="url(#{uid})">{stripes(x0, x1, y0, y1, w)}</g>'
I, R, Y, P = f'fill="{INK}"', f'fill="{RED}"', f'fill="{YEL}"', f'fill="{PAPER}"'
ZU = {
 "marche": st(8, 88, 14, 34, 9, "m", "M16 14H80L90 34H6Z") + f'<path {I} d="M12 34h6v54h-6zM78 34h6v54h-6zM18 64h60v24H18z"/><path {R} d="M30 64a10 10 0 0 1 20 0z"/><path {Y} d="M50 64a9 9 0 0 1 18 0z"/><path {I} d="M38 47h4v8h-4z"/><path {P} d="M26 72h44v4H26z"/>',
 "asaichi": f'<path {R} d="M20 56a28 28 0 0 1 56 0z"/><path {Y} d="M10 56h76v8H10z"/><path {I} d="M10 64h76v24H10z"/><path {P} d="M28 76c8-9 22-9 30 0l8-6v12l-8-6c-8 9-22 9-30 0z"/><circle cx="35" cy="75" r="2" {I}/>',
 "kitchencar": st(8, 62, 22, 34, 7, "k", "M10 22H60V34H6Z") + f'<path {I} d="M8 34h54v46H8z"/><path {R} d="M62 40h14l14 20v20H62z"/><path {P} d="M68 46h6l8 13H68zM16 40h34v18H16z"/><path {Y} d="M14 58h38v5H14z"/><path {I} d="M27 50h12v8H27z"/><circle cx="33" cy="47" r="5" {I}/><circle cx="26" cy="80" r="9" {I}/><circle cx="26" cy="80" r="3.5" {P}/><circle cx="74" cy="80" r="9" {I}/><circle cx="74" cy="80" r="3.5" {P}/>',
 "ramen": f'<path {I} d="M58 8h5L52 52h-5zM68 10h5L58 52h-5z"/><path {Y} d="M16 52c0-8 10-12 32-12s32 4 32 12z"/><circle cx="34" cy="46" r="6" {P}/><circle cx="34" cy="46" r="2.5" {R}/><path {R} d="M10 52h76c0 16-9 26-20 30H30C19 78 10 68 10 52z"/><path {I} d="M32 82h32v6H32z"/><path {P} d="M22 60h52v4H22z"/>',
 "cafe": f'<path {I} d="M18 40h50v28c0 12-8 20-18 20H36c-10 0-18-8-18-20z"/><path fill="none" stroke="{INK}" stroke-width="7" d="M68 48h6a9 9 0 0 1 0 20h-7"/><path {R} d="M28 12c10 8-6 10 4 22h-7c-8-12 6-14-4-22zM48 12c10 8-6 10 4 22h-7c-8-12 6-14-4-22z"/><path {Y} d="M18 40h50v8H18z"/>',
 "pan": f'<path {Y} d="M12 56c0-22 16-34 36-34s36 12 36 34v32H12z"/><path {R} d="M26 36l10-6 6 20-10 6zM46 28h10l4 22H50zM66 36l8 10 0 14-9-6z"/><path {I} d="M12 74h72v14H12z"/>',
 "teppan": f'<path {R} d="M20 58c0-14 12-18 28-18s28 4 28 18z"/><path {Y} d="M28 48c8-6 12 6 20 0s12 6 20 0v5c-8 6-12-6-20 0s-12-6-20 0z"/><path {I} d="M6 58h84v8H6zM16 66h64v22H16z"/><path {Y} d="M28 88c-4-8 4-10 4-16 6 4 8 10 5 16zM52 88c-4-8 4-10 4-16 6 4 8 10 5 16z"/><path {I} d="M66 8l8 3-12 28-8-3z"/>',
 "yakitori": f'<path {I} d="M29 8h5v80h-5zM60 8h5v80h-5z"/><path {R} d="M18 18h27v14H18zM49 38h27v14H49z"/><path {Y} d="M20 35h23v9H20zM51 55h23v9H51zM51 24h23v11H51z"/><path {I} d="M18 47h27v14H18z"/>',
 "barber": st(32, 64, 24, 72, 9, "b", "M34 24H62V72H34Z") + f'<path {I} d="M28 14h40v10H28zM28 72h40v16H28z"/><circle cx="48" cy="10" r="7" {R}/>',
 "shop": st(8, 88, 18, 38, 9, "s", "M12 18H84L90 38H6Z") + f'<path {I} d="M10 38h76v50H10z"/><path {P} d="M18 48h28v28H18z"/><path {Y} d="M54 48h24v40H54z"/><circle cx="60" cy="68" r="2.5" {I}/><path {R} d="M26 60h12v16H26z"/>',
 "gacha": f'<path {R} d="M22 12h52v32H22z"/><path {P} d="M28 18h40v22H28z"/><circle cx="37" cy="33" r="6" {Y}/><circle cx="50" cy="32" r="7" {R}/><circle cx="61" cy="34" r="5" {I}/><path {I} d="M18 44h60v44H18z"/><circle cx="48" cy="58" r="9" {Y}/><path {I} d="M45 50h6v16h-6z"/><path {P} d="M34 72h28v10H34z"/>',
 "fashion": f'<path {R} d="M32 12h12c2 6 6 6 8 0h12l20 14-9 15-9-5v36H30V36l-9 5-9-15z"/><path {Y} d="M30 50h36v8H30z"/><path {I} d="M45 72h6v16h-6zM30 72h36v4H30z"/>',
 "light": f'<path {I} d="M45 56h6v32h-6z"/><circle cx="48" cy="34" r="12" {R}/><path {Y} d="M45 6h6v11h-6zM45 51h6v9h-6zM20 31h11v6H20zM65 31h11v6H65zM26 16l4-4 8 8-4 4zM58 44l4-4 8 8-4 4zM66 12l4 4-8 8-4-4zM34 40l4 4-8 8-4-4z"/>',
 "tree": f'<path {I} d="M43 72h10v16H43z"/><path {R} d="M48 8l20 24H28z"/><path {Y} d="M48 22l25 28H23z"/><path {I} d="M48 38l31 36H17z"/><circle cx="40" cy="62" r="3.5" {Y}/><circle cx="56" cy="65" r="3.5" {R}/><circle cx="48" cy="52" r="3" {P}/>',
 "machi": f'<path {R} d="M6 46h30v42H6z"/><path {I} d="M6 46l15-14 15 14z"/><path {I} d="M40 12h16v76H40z"/><path {Y} d="M60 40h30v48H60z"/><path {P} d="M12 54h7v10h-7zM23 54h7v10h-7zM44 20h8v6h-8zM44 32h8v6h-8zM44 44h8v6h-8zM44 56h8v6h-8z"/><path {I} d="M66 48h7v9h-7zM78 48h7v9h-7zM66 64h7v9h-7zM78 64h7v9h-7z"/>',
 # 4つの入口
 "yoru": f'<path {I} d="M20 20h7v68h-7zM69 20h7v68h-7z"/><path {Y} d="M10 20h76v44H10z"/><path {R} d="M10 20h76v12H10z"/><path {I} d="M20 40h12v16H20zM42 40h12v16H42z"/><path {R} d="M64 40h12v16H64z"/><path {I} d="M28 12h6v14h-6zM62 12h6v14h-6z"/>',
 "tatsu": st(4, 46, 24, 38, 7, "t", "M8 24H42L48 38H2Z") + f'<path {I} d="M8 38h34v50H8z"/><path {Y} d="M20 50h12v38H20z"/><path {I} d="M52 38h36v50H52z"/><path {P} d="M57 46h26v5H57zM57 55h26v5H57zM57 64h26v5H57zM57 73h26v5H57z"/><path {R} d="M50 24h40v14H50z"/>',
 "hito": f'<circle cx="48" cy="26" r="13" {R}/><path {I} d="M33 20c0-16 30-16 30 0z"/><path {I} d="M24 66c0-18 10-26 24-26s24 8 24 26z"/><path {Y} d="M36 46h24v20H36z"/><path {R} d="M8 64h80v8H8z"/><path {I} d="M14 72h68v16H14z"/>',
 "shirabe": f'<path {I} d="M18 88V62h12v26zM42 88V46h12v42z"/><path {R} d="M66 88V30h12v58z"/><circle cx="36" cy="30" r="17" {Y}/><circle cx="36" cy="30" r="10" {P}/><path {I} d="M34 23h5v9h-5zM47 40l6-5 11 13-6 5z"/>',
}
for k, b in ZU.items(): put(f"zu/{k}.svg", svg(96, 96, b + G))

# 背景：図案の輪郭だけを生成りの濃淡で敷く
def tone(s, uid):
    s = re.sub(r'<clipPath.*?</clipPath>|<g clip-path.*?</g>', '', s)
    s = s.replace(PAPER, "@").replace(INK, "#f3ead0").replace(RED, "#f5edd6").replace(YEL, "#f7f0dc")
    return s.replace("@", PAPER)
keys = ["marche", "ramen", "light", "kitchencar", "machi", "asaichi", "cafe", "hito", "barber"]
body = f'<path fill="{PAPER}" d="M0 0h432v432H0z"/>'
for i, k in enumerate(keys):
    r, c = divmod(i, 3); body += f'<g transform="translate({c*144+(24 if r%2 else 8)} {r*144+22})">{tone(ZU[k] + G, k)}</g>'
put("bg.svg", svg(432, 432, body))
