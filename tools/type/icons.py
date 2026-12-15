"""The icons and the link preview, drawn from Falaj itself.

    python3 tools/type/icons.py

writes site/favicon.svg: the Kufi noon (ن, the first letter of نخلة, palm) in paper on night ink,
with its square dot lit in palm yellow, as every palm is lit on the map. If Playwright is installed
(pip install playwright && playwright install chromium) it also renders site/apple-touch-icon.png
(180 x 180) and site/og.png (1200 x 630, the picture shown when the link is shared). Run it again
after changing the font.
"""
import os, pathlib, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
import pathops

ROOT = pathlib.Path(__file__).resolve().parents[2]
SITE = ROOT / 'site'
NIGHT, PAPER, PALM = '#12202a', '#f4f5f2', '#f5cf5f'


def noon():
    """the isolated noon from Falaj Bold, as its bowl and its dot"""
    font = TTFont(SITE / 'fonts' / 'falaj-bold.woff2')
    glyph = font.getGlyphSet()[font.getBestCmap()[ord('ن')]]
    path = pathops.Path(); glyph.draw(path.getPen())
    bowl, dot = sorted(path.contours, key=lambda c: c.bounds[1])       # the bowl reaches lower than the dot
    return bowl, dot, path.bounds


def svg_d(path, s, dx, dy):
    """font units (y up) to icon units (y down)"""
    q = pathops.Path(); path.draw(q.getPen())
    pen = SVGPathPen(None); q.transform(s, 0, 0, -s, dx, dy).draw(pen)
    return pen.getCommands()


def icon(size, pad):
    bowl, dot, (x0, y0, x1, y1) = noon()
    s = size * (1 - 2 * pad) / (y1 - y0)
    dx, dy = (size - (x1 - x0) * s) / 2 - x0 * s, size * pad + y1 * s
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">'
            f'<rect width="{size}" height="{size}" fill="{NIGHT}"/>'
            f'<path fill="{PAPER}" d="{svg_d(bowl, s, dx, dy)}"/>'
            f'<path fill="{PALM}" d="{svg_d(dot, s, dx, dy)}"/></svg>\n')


FACES = ''.join(f'@font-face{{font-family:Falaj;src:url({(SITE / "fonts" / f"falaj-{n}.woff2").as_uri()});font-weight:{w}}}'
                for n, w in (('light', 300), ('regular', 400), ('bold', 700)))

OG = f"""<!doctype html><html><head><meta charset="utf-8"><style>{FACES}
html,body{{margin:0;width:1200px;height:630px;background:{NIGHT};color:#f3f5f4;font-family:Falaj;overflow:hidden}}
.ar{{position:absolute;right:72px;top:70px;font-size:132px;line-height:1.25;direction:rtl}}
.en{{position:absolute;left:72px;top:318px;font-weight:300;font-size:50px;line-height:1.15}}
.foot{{position:absolute;left:72px;right:72px;bottom:64px;display:flex;justify-content:space-between;align-items:center;font-size:22px}}
.mark{{display:flex;gap:16px;align-items:center;font-weight:700;font-size:26px}}
.mark i{{width:1px;height:22px;background:currentColor;opacity:.45}}
.at{{display:flex;gap:18px;align-items:center;color:#a9b4bb}}
.at b{{color:#f3f5f4;font-weight:700}}
.sq{{width:14px;height:14px;background:{PALM}}}
</style></head><body>
<div class="ar">أين نبدأ الفحص؟</div>
<div class="en">Which farms in Liwa<br>should we visit first?</div>
<div class="foot"><div class="mark"><span>Liwa Twin</span><i></i><span>توأم ليوا</span></div>
<div class="at"><span class="sq"></span><span>23.12° N&#8195;53.78° E</span></div></div>
</body></html>"""


if __name__ == '__main__':
    (SITE / 'favicon.svg').write_text(icon(64, 0.14))
    print('wrote site/favicon.svg')
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit('Playwright is not installed, so og.png and apple-touch-icon.png were left as they are.')
    build = pathlib.Path(__file__).resolve().parent / 'build'; build.mkdir(exist_ok=True)
    (build / 'touch.svg').write_text(icon(180, 0.2))
    (build / 'og.html').write_text(OG)
    with sync_playwright() as p:
        chrome = os.environ.get('CHROME')               # a Chrome of your own, if Playwright's is not installed
        b = p.chromium.launch(executable_path=chrome, args=['--no-sandbox'] if chrome else [])
        pg = b.new_page(viewport={'width': 180, 'height': 180})
        pg.goto((build / 'touch.svg').as_uri()); pg.screenshot(path=str(SITE / 'apple-touch-icon.png'))
        pg = b.new_page(viewport={'width': 1200, 'height': 630})
        pg.goto((build / 'og.html').as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(SITE / 'og.png'))
        b.close()
    print('wrote site/apple-touch-icon.png and site/og.png')
