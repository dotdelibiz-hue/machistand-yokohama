"""地域別ホストのルートに置く静的サイトを出力する。"""
import argparse
import csv
import shutil
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("destination", type=Path)
output = parser.parse_args().destination
hub = "https://yokohama.pavilitas.co.jp"
assets = root / "magazine/assets"
for slug, name, *_ in csv.reader((root / "regions/areas.tsv").read_text().splitlines(), delimiter="\t"):
    subdomain = "fujisawa" if slug == "shonan" else slug
    host = f"{subdomain}.pavilitas.co.jp"
    target = output / host
    target.mkdir(exist_ok=True, parents=True)
    html = (root / "regions" / slug / "index.html").read_text()
    html = html.replace("../../magazine/assets/", "assets/")
    for path in ("../", "../../regions/"):
        html = html.replace(f'href="{path}"', f'href="{hub}/regions/"')
    html = html.replace('href="../../magazine/"', f'href="{hub}/magazine/"')
    (target / "index.html").write_text(html)
    (target / "CNAME").write_text(host + "\n")
    (target / ".nojekyll").touch()
    for path in ("css/style.css", "css/h.woff2", "img/favicon.svg", "img/mark.svg",
                 "img/zu/eki.svg", "img/zu/shotengai.svg"):
        dest = target / "assets" / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(assets / path, dest)
