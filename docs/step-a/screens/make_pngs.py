# Makes a PNG of every screen at 1280 x 800 and 1024 x 700 (task 0013). Needs Playwright for Python and its Chromium:
#   pip install playwright && python -m playwright install chromium      (or set CHROME to a Chromium already there)
#   python3 docs/step-a/screens/make_pngs.py
import os, pathlib, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
SIZES = [(1280, 800), (1024, 700)]
pages = sorted(p for p in HERE.glob('[0-9][0-9]-*.html'))
with sync_playwright() as p:
    kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
    b = p.chromium.launch(**kw)
    for page in pages:
        if len(sys.argv) > 1 and not any(a in page.name for a in sys.argv[1:]):
            continue
        for w, h in SIZES:
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
            pg.goto(page.as_uri())
            pg.evaluate('document.fonts.ready')
            pg.wait_for_timeout(150)
            out = HERE / 'png' / f'{page.stem}-{w}x{h}.png'
            out.parent.mkdir(exist_ok=True)
            pg.screenshot(path=str(out))
            pg.close()
            print(out.relative_to(HERE))
    b.close()
