"""横浜版の共通アセットを使い、地域一覧と各版を生成する。"""
import csv
from html import escape
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
with (ROOT / "areas.tsv").open(encoding="utf-8") as source:
    areas = list(csv.reader(source, delimiter="\t"))


def page(title, body, prefix):
    return f'''<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><link rel="stylesheet" href="{prefix}magazine/assets/css/style.css">
<link rel="icon" href="{prefix}magazine/assets/img/favicon.svg"></head><body>
<a class="skip" href="#main">本文へスキップ</a>
{body}
<footer class="ft"><div class="wrap"><a href="{prefix}regions/">地域一覧</a> ／ <a href="{prefix}magazine/">横浜版</a></div></footer>
</body></html>
'''


links = []
for slug, name, first, intro, second, detail in areas:
    title = "まちスタンド" + name
    links.append(f'<li><a href="./{slug}/">{title}</a></li>')
    cards = []
    for place, note, icon in [(first, intro, 'eki'), (second, detail, 'shotengai')]:
        query = quote(name + " " + place)
        cards.append(f'''<li><a href="https://www.google.com/maps/search/?api=1&amp;query={query}">
<figure class="ph r-11"><img src="../../magazine/assets/img/zu/{icon}.svg" width="240" height="160" alt=""></figure>
<div><span class="tag is-core">地図を見る</span><h3>{escape(place)}</h3><p>{escape(note)}</p></div></a></li>''')
    body = f'''<header class="hdr"><div class="bar"><a class="logo" href="./"><strong>
<img src="../../magazine/assets/img/mark.svg" width="34" height="34" alt="" style="display:inline-block;vertical-align:middle"> {title}</strong></a>
<p class="say">{name}のきょうを、立てておきました。</p></div>
<nav class="gn" aria-label="メインメニュー"><ul><li><a href="#guide">街歩き</a></li><li><a href="#weekend">今週末</a></li><li><a href="#shops">開店・閉店</a></li><li><a href="../">地域一覧</a></li></ul></nav></header>
<main id="main" class="cols"><div class="mainc"><section id="guide" class="sec">
<h1 class="hd">{name}の街歩き</h1><ul class="news">{"".join(cards)}</ul></section></div>
<aside><section id="weekend" class="sec"><h2 class="hd">今週末のイベント</h2><p>掲載準備中です。</p></section>
<section id="shops" class="sec"><h2 class="hd">開店・閉店</h2><p>掲載準備中です。</p></section></aside></main>'''
    folder = ROOT / slug
    folder.mkdir(exist_ok=True)
    (folder / "index.html").write_text(page(title, body, "../../"), encoding="utf-8")

directory = '<main id="main" class="wrap sec"><h1 class="hd">まちスタンド 地域一覧</h1><ul>' + "".join(links) + '</ul></main>'
(ROOT / "index.html").write_text(page("まちスタンド 地域一覧", directory, "../"), encoding="utf-8")
