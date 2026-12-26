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
    roof = "M8 19H56L60 32H4Z"
    return (f'<clipPath id="{uid}"><path d="{roof}"/></clipPath>'
            f'<path fill="{ink}" d="M27 2h10v11H27zM2 12h60v7H2z"/>'
            f'<path fill="{YEL}" d="{roof}"/><g clip-path="url(#{uid})">{stripes(4, 60, 19, 32, 9)}</g>'
            f'<path fill="{ink}" d="M14 32h9l4 20h-9zM41 32h9l-4 20h-9zM2 52h60v8H2z"/>')

def svg(w, h, body, extra=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"{extra}>{body}</svg>\n'

def put(name, s):
    os.makedirs(os.path.dirname(f"{IMG}/{name}"), exist_ok=True); open(f"{IMG}/{name}", "w").write(s)

# ロゴ：名前の7文字が、印と同じ地面に立つ。都市名は立て札
def logo(ink=INK, plate=INK, plate_t="#fff", uid="l", city="横浜"):
    t, x = text("まちスタンド", 74, 49.5, 47, -1.5)
    c, cx = text(city, x + 16, 42.6, 36, 0)
    w = cx + 8
    body = (mark(ink, uid).replace("M2 52h60v8H2z", f"M2 52H{w:.1f}v8H2z") + f'<path fill="{ink}" d="{t}"/>'
            f'<path fill="{plate}" d="M{x+8:.1f} 7H{w:.1f}v46H{x+8:.1f}z"/><path fill="{plate_t}" d="{c}"/>')
    return svg(f"{w:.1f}", 64, body, ' role="img" aria-label="まちスタンド横浜"')

put("logo.svg", logo())
put("logo-w.svg", logo("#fff", YEL, INK, "w"))
put("mark.svg", svg(64, 64, mark()))
put("favicon.svg", svg(64, 64, re.sub(r'<clipPath.*?</clipPath>|<g .*?</g>', "", mark()).replace(YEL, RED)))  # 16pxでは縞がつぶれるので赤1色

# 図案：すべて同じ地面（y=88〜96）に立つ、太い切り絵の形。色は墨・赤・黄・生成りだけ
G = f'<path fill="{INK}" d="M4 88h88v6H4z"/>'
def st(x0, x1, y0, y1, w, uid, shape):
    return f'<clipPath id="{uid}"><path d="{shape}"/></clipPath><path fill="{YEL}" d="{shape}"/><g clip-path="url(#{uid})">{stripes(x0, x1, y0, y1, w)}</g>'
I, R, Y, P = f'fill="{INK}"', f'fill="{RED}"', f'fill="{YEL}"', f'fill="{PAPER}"'
ZU = {
 "marche": st(8,88,14,36,9,"m","M16 14H80L90 36H6Z")+f'<path {I} d="M12 36h7v52h-7zM77 36h7v52h-7zM19 66h58v22H19z"/><path {R} d="M34 66a14 14 0 0 1 28 0z"/>',
 "asaichi": f'<path {R} d="M14 88a34 34 0 0 1 68 0z"/><path {I} d="M48 54C35 43 35 23 48 8C61 23 61 43 48 54zM43 54C27 54 14 43 11 26C28 27 41 38 43 54zM53 54C69 54 82 43 85 26C68 27 55 38 53 54z"/>',
 "kitchencar": f'<path {Y} d="M10 20H60L64 34H6Z"/><path {I} d="M8 34h54v46H8z"/><path {R} d="M62 40h14l14 20v20H62z"/><path {P} d="M68 46h6l8 13H68zM16 40h34v18H16z"/><path {Y} d="M14 58h38v5H14z"/><circle cx="26" cy="80" r="9" {I}/><circle cx="26" cy="80" r="4.5" {P}/><circle cx="74" cy="80" r="9" {I}/><circle cx="74" cy="80" r="4.5" {P}/>',
 "ramen": f'<path {I} d="M58 8h5L52 52h-5zM68 10h5L58 52h-5z"/><path {Y} d="M16 52c0-8 10-12 32-12s32 4 32 12z"/><path {R} d="M8 52H88C88 70 78 82 66 82H30C18 82 8 70 8 52z"/><path {I} d="M32 82h32v6H32z"/>',
 "cafe": f'<path {I} d="M16 42H68V68a20 20 0 0 1-20 20H36A20 20 0 0 1 16 68z"/><path fill="none" stroke="{INK}" stroke-width="8" d="M68 50h5a9 9 0 0 1 0 18h-6"/><path {R} d="M38 8c12 10-6 14 6 28h-9c-9-14 6-18-6-28z"/>',
 "pan": f'<path {R} d="M16 88V54C4 47 6 20 28 20C36 20 43 22 48 27C53 22 60 20 68 20C90 20 92 47 80 54V88z"/><path {Y} d="M25 88V48C15 45 16 29 29 29C37 29 43 32 48 38C53 32 59 29 67 29C80 29 81 45 71 48V88z"/>',
 "teppan": f'<path {R} d="M18 56C18 38 32 34 48 34S78 38 78 56z"/><path {I} d="M4 56H92V66H4zM14 66H24V88H14zM72 66H82V88H72zM64 4L73 7L63 31L54 28z"/>',
 "yakitori": f'<path {I} d="M45 4h6v84h-6z"/><path {R} d="M26 14H70V34H26zM26 58H70V78H26z"/><path {I} d="M34 38H62V54H34z"/>',
 "barber": f'<path {P} d="M34 24H62V72H34Z"/><path {R} d="M34 40L62 26V38L34 52zM34 62L62 48V60L34 72z"/><path {I} d="M28 14h40v10H28zM28 72h40v16H28z"/><circle cx="48" cy="10" r="7" {R}/>',
 "shop": st(8, 88, 18, 38, 9, "s", "M12 18H84L90 38H6Z") + f'<path {I} d="M10 38h76v50H10z"/><path {P} d="M18 48h28v28H18z"/><path {Y} d="M54 48h24v40H54z"/>',
 "gacha": f'<path {R} d="M22 12h52v32H22z"/><path {P} d="M28 18h40v22H28z"/><circle cx="37" cy="33" r="6" {Y}/><circle cx="50" cy="32" r="7" {R}/><path {I} d="M18 44h60v44H18z"/><circle cx="48" cy="58" r="9" {Y}/>',
 "fashion": f'<path {R} d="M32 12h12c2 6 6 6 8 0h12l20 14-9 15-9-5v36H30V36l-9 5-9-15z"/><path {I} d="M45 72h6v16h-6zM30 72h36v4H30z"/>',
 "light": f'<path {I} d="M48 4L66 18H30zM38 50H58V57H52V88H44V57H38z"/><path {R} d="M30 18H66L59 50H37z"/><path {Y} d="M41 24H55L52 44H44z"/>',
 "tree": f'<path {I} d="M43 74h10v14H43z"/><path {R} d="M48 6L68 32H28z"/><path {Y} d="M48 24L74 52H22z"/><path {I} d="M48 42L82 76H14z"/>',
 "machi": f'<path {R} d="M6 88V46L21 32L36 46V88z"/><path {I} fill-rule="evenodd" d="M40 12H57V88H40zM45 20V30H52V20z"/><path {Y} d="M61 42H90V88H61z"/>',
 # 横浜にしかない形（赤レンガ倉庫・観覧車・三塔）
 "akarenga": f'<path {R} d="M6 46H90V88H6z"/><path {I} d="M2 48L26 26L48 46L70 26L94 48V52H2z"/><path {Y} d="M14 88V70a6 6 0 0 1 12 0V88zM42 88V70a6 6 0 0 1 12 0V88zM70 88V70a6 6 0 0 1 12 0V88z"/>',
 "kanran": f'<path {I} d="M45 40h6L70 88H61L48 54L35 88H26z"/><circle cx="48" cy="38" r="26" fill="none" stroke="{INK}" stroke-width="5"/>' + "".join(f'<circle cx="{48+26*dx:.1f}" cy="{38+26*dy:.1f}" r="7.5" fill="{c}"/>' for dx, dy, c in ((0, -1, RED), (.71, -.71, YEL), (1, 0, RED), (.71, .71, YEL), (0, 1, RED), (-.71, .71, YEL), (-1, 0, RED), (-.71, -.71, YEL))),
 "santo": f'<path {I} d="M4 88V44H9V32H14V20H18V8H22V20H26V32H31V44H36V88z"/><path {Y} d="M41 88V46H61V88z"/><path {R} d="M38 46a13 16 0 0 1 26 0z"/><path {I} d="M49 18h4v14h-4z"/><path {R} d="M68 88V42H90V88z"/><path {I} d="M66 42L72 28H76V16L79 4L82 16V28H86L92 42z"/><circle cx="79" cy="54" r="5.5" {P}/>',
 # 4つの入口
 "yoru": f'<path {I} fill-rule="evenodd" d="M8 16H45V68H8zM22 26a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0zM22 68h9v20h-9z"/><path {R} fill-rule="evenodd" d="M51 16H88V68H51zM65 26a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z"/><path {I} d="M65 68h9v20h-9z"/>',
 "tatsu": st(4,60,14,46,8,"t","M4 46C4 26 17 14 32 14S60 26 60 46z")+f'<path {I} d="M29 6h6v8h-6zM29 46h6v42h-6zM75 6h6v10h-6zM75 64h6v24h-6z"/><path {R} d="M78 14C84 26 88 46 88 66H68C68 46 72 26 78 14z"/>',
 "hito": f'<circle cx="48" cy="24" r="15" {R}/><path {I} d="M20 64C20 49 31 43 48 43S76 49 76 64z"/><path {Y} d="M8 64H88V88H8z"/>',
 "shirabe": f'<path {I} d="M12 14H84V27H12zM42 27H55V88H42zM20 48H33V88H20z"/><path {R} d="M55 48H79V61H55z"/>',
}
for k, b in ZU.items(): put(f"zu/{k}.svg", svg(96, 96, b + G))

# OGP画像のもと（1200×630）。icons.cjs が画像にする。大きな「立」と都市名だけ
def og(city="横浜"):
    a, _ = text("まちスタンド", 534, 172, 108, -2)
    c, cx = text(city, 552, 478, 300, 0)
    q, _ = text("今週末、横浜でどこ行く？", 60, 604, 44, 0)
    m = mark(uid="o").replace("M2 52h60v8H2z", "")
    return svg(1200, 630, f'<path fill="{PAPER}" d="M0 0h1200v630H0z"/><g transform="translate(46 64) scale(7.3)">{m}</g><path fill="{INK}" d="{a}"/>'
               f'<path fill="{INK}" d="M536 206H{cx+16:.0f}v240H536zM0 442h1200v188H0z"/><path fill="#fff" d="{c}"/><path fill="{YEL}" d="{q}"/>')
open(os.path.dirname(os.path.abspath(__file__)) + "/og.svg", "w").write(og())
