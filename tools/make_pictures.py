"""Makes the pictures of Fresing ToolBox's installer and of its pinning guide (task 0012).

    python3 tools/make_pictures.py            write everything below
    python3 tools/make_pictures.py --check    fail if a written file differs from what the script makes

Written:
    installer/installerSidebar.bmp      164 x 314, 24-bit: the side picture of the installer's and the uninstaller's
                                        first and last page (electron-builder: nsis.installerSidebar, uninstallerSidebar)
    installer/installerHeader.bmp       150 x 57, 24-bit: the picture at the top right of the other pages
    brand/installer-sidebar.png         the same two as PNG, for people to look at
    brand/installer-header.png
    app/guide/step-<n>.svg              the pinning guide's four pictures: plain drawings of Windows 11's taskbar and
                                        Settings, the place to click ringed in Fresing Green. No words in them: what
                                        a reader must recognise is put on top of the picture by the page, from the
                                        language file (app/guide/pictures.js says where)
    app/guide/pictures.js               the pictures and where each label goes on them

The Ft mark is tools/make_icons.py's (the owner's choice A9), drawn by its own code; nothing new is invented for the
brand: Deep Charcoal #1A2027, Fresing Green #479B29, white.

The drawings follow Windows 11 (23H2/24H2) in its light look as far as a drawing can: a 48 px taskbar with the icons
in the middle, ^ then network, sound and clock at the right; right-clicking the taskbar gives a small menu with
"Taskbar settings"; Settings → Personalization → Taskbar has the fold-out "Other system tray icons" with a switch per
app. They were made from that description, not from a screenshot.
"""

import io
import json
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import make_icons  # noqa: E402  (the mark and its drawing code)

ROOT = Path(__file__).resolve().parent.parent
MARK = make_icons.CHOSEN

CHARCOAL = "#1A2027"
GREEN = "#479B29"
W, H = 480, 220                       # every guide picture, in CSS pixels (the page shows them 1:1)

# Windows 11's light look, as plain colours.
WALL_TOP, WALL_BOTTOM = "#BCD6F2", "#E4EEF9"
BAR, BAR_LINE = "#EEF0F3", "#DADDE1"
PANEL, CARD, CARD_LINE = "#F3F3F3", "#FBFBFB", "#E3E3E3"
GREY, GREY_DARK = "#C9CDD2", "#8A9099"
ACCENT = "#0067C0"


# ---------------------------------------------------------------------------------------------------- installer
def sidebar():
    """164 x 314: the Ft mark on Deep Charcoal, a thin green line at the foot."""
    img = Image.new("RGB", (164, 314), CHARCOAL)
    mark = make_icons.render(MARK, 116)
    img.paste(mark, (24, 58), mark)
    green = Image.new("RGB", (164, 4), GREEN)
    img.paste(green, (0, 310))
    return img


def header():
    """150 x 57: the app icon at the right on the page's white, as Windows shows app icons."""
    img = Image.new("RGB", (150, 57), "#FFFFFF")
    icon = make_icons.render(MARK, 45)
    img.paste(icon, (150 - 45 - 6, 6), icon)
    return img


def bmp_bytes(img):
    b = io.BytesIO()
    img.convert("RGB").save(b, "BMP")       # 24 bits a pixel, no compression: what NSIS reads
    return b.getvalue()


def png_bytes(img):
    b = io.BytesIO()
    img.save(b, "PNG", optimize=False)
    return b.getvalue()


# ---------------------------------------------------------------------------------------------------- guide
def ft_icon(x, y, size):
    """The app icon (rounded charcoal square with the mark) as SVG, at (x, y), size px."""
    shapes = make_icons.mark(MARK)
    s, ox, oy = make_icons.placement(shapes)
    k = size / make_icons.SQUARE
    paths = "".join('<path fill="#%02X%02X%02X" d="%s"/>' % (col[:3] + (c.svg(),)) for col, c in shapes)
    return ('<g transform="translate(%g %g) scale(%.5f)"><rect width="512" height="512" rx="%d" fill="%s"/>'
            '<g transform="translate(%.3f %.3f) scale(%.6f)">%s</g></g>'
            % (x, y, k, make_icons.CORNER, CHARCOAL, ox, oy, s, paths))


def ring(x, y, w, h, r=8):
    return ('<rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="none" stroke="%s" stroke-width="3"/>'
            % (x, y, w, h, r, GREEN))


def pointer(x, y):
    """A mouse pointer with its tip at (x, y)."""
    return ('<path transform="translate(%g %g)" d="M0 0 L0 17 L4.5 13 L7.5 20 L10.5 18.8 L7.6 12 L13 12 Z" '
            'fill="#FFFFFF" stroke="#000000" stroke-width="1.2" stroke-linejoin="round"/>' % (x, y))


def bar(x, y, w, h=6, fill=GREY):
    """A line of text nobody needs to read, drawn as a grey bar."""
    return '<rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="%s"/>' % (x, y, w, h, h / 2, fill)


def toggle(x, y, on):
    if on:
        return ('<rect x="%g" y="%g" width="40" height="20" rx="10" fill="%s"/>'
                '<circle cx="%g" cy="%g" r="6" fill="#FFFFFF"/>' % (x, y, ACCENT, x + 30, y + 10))
    return ('<rect x="%g" y="%g" width="40" height="20" rx="10" fill="#FFFFFF" stroke="%s" stroke-width="1.2"/>'
            '<circle cx="%g" cy="%g" r="5" fill="%s"/>' % (x + 0.6, y + 0.6, GREY_DARK, x + 10, y + 10, GREY_DARK))


def chevron(x, y, down=True, color="#5F6368", size=5):
    if down:
        d = "M%g %g l%g %g l%g %g" % (x - size, y - size / 2, size, size, size, -size)
    else:
        d = "M%g %g l%g %g l%g %g" % (x - size, y + size / 2, size, -size, size, size)
    return '<path d="%s" fill="none" stroke="%s" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' % (d, color)


def tray_glyphs(x, y, scale=1.0):
    """Network, sound and battery as simple outlines, from (x, y) to the right; then the clock as two bars."""
    s = scale
    out = ['<g transform="translate(%g %g) scale(%g)" fill="none" stroke="#3C4043" stroke-width="1.5" stroke-linecap="round">' % (x, y, s),
           '<path d="M0 6 Q7 0 14 6 M3 9 Q7 6 11 9"/><circle cx="7" cy="12" r="1.2" fill="#3C4043"/>',      # network
           '<path d="M22 6 L25 6 L29 2 L29 14 L25 10 L22 10 Z M32 5 Q35 8 32 11"/>',                             # sound
           '<rect x="40" y="4" width="16" height="9" rx="2"/><path d="M58 7 L58 10"/>',                           # battery
           '</g>']
    out.append(bar(x + 70 * s, y + 1 * s, 34 * s, 5 * s, "#5F6368"))       # time
    out.append(bar(x + 66 * s, y + 10 * s, 42 * s, 5 * s, GREY_DARK))      # date
    return "".join(out)


def taskbar(y, with_ft=False):
    """The taskbar across the picture's foot, from y down (48 px)."""
    out = ['<rect x="0" y="%g" width="%d" height="48" fill="%s"/>' % (y, W, BAR),
           '<rect x="0" y="%g" width="%d" height="1" fill="%s"/>' % (y, W, BAR_LINE)]
    cy = y + 24
    # Start (four blue squares) and a few app icons in the middle.
    sx = 150
    out.append('<g fill="%s">' % ACCENT + "".join(
        '<rect x="%g" y="%g" width="7.5" height="7.5" rx="1"/>' % (sx + dx, cy - 8 + dy) for dx in (0, 8.5) for dy in (0, 8.5)) + "</g>")
    for i, col in enumerate(("#F2B300", "#2B88D8", "#5E5E5E", "#C43E1C")):
        out.append('<rect x="%g" y="%g" width="18" height="18" rx="4" fill="%s"/>' % (sx + 36 + i * 34, cy - 9, col))
    # The corner: ^, then (pinned) the Ft icon, then network, sound, battery and the clock.
    out.append(chevron(352, cy, down=False, color="#3C4043", size=4.5))
    gx = 366
    if with_ft:
        out.append(ft_icon(gx, cy - 8, 16))
        gx += 22
    out.append(tray_glyphs(gx, cy - 8, 0.8 if with_ft else 0.85))
    return "".join(out)


def wallpaper():
    return ('<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s"/>'
            '<stop offset="1" stop-color="%s"/></linearGradient></defs>'
            '<rect width="%d" height="%d" fill="url(#wall)"/>' % (WALL_TOP, WALL_BOTTOM, W, H))


def svg(body, title):
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<!-- Fresing ToolBox pinning guide: %s · a drawing, not a screenshot · made by tools/make_pictures.py -->\n'
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">\n%s\n</svg>\n'
            % (title, W, H, W, H, body))


def label(key, x, y, w, h, kind="text"):
    """Where the page puts a text from the language file on a picture: a box in the picture's pixels."""
    return {"key": key, "x": x, "y": y, "w": w, "h": h, "kind": kind}


def step_1():
    """Right-click the taskbar: a small menu with 'Taskbar settings'."""
    body = [wallpaper(), taskbar(172)]
    mx, my, mw = 236, 84, 196
    body.append('<rect x="%g" y="%g" width="%g" height="78" rx="8" fill="#000000" opacity="0.10" transform="translate(0 3)"/>' % (mx, my, mw))
    body.append('<rect x="%g" y="%g" width="%g" height="78" rx="8" fill="#F9F9F9" stroke="%s"/>' % (mx, my, mw, CARD_LINE))
    # Row 1: Task Manager (not the one), row 2: Taskbar settings (the one).
    body.append('<rect x="%g" y="%g" width="16" height="12" rx="2" fill="none" stroke="#5F6368" stroke-width="1.4"/>' % (mx + 14, my + 14))
    body.append(bar(mx + 40, my + 17, 90))
    body.append('<rect x="%g" y="%g" width="%g" height="32" rx="4" fill="#EAEAEA"/>' % (mx + 5, my + 41, mw - 10))
    body.append('<g transform="translate(%g %g)" fill="none" stroke="#3C4043" stroke-width="1.5">'
                '<circle cx="8" cy="8" r="3"/><circle cx="8" cy="8" r="6.5" stroke-dasharray="3 2.1"/></g>' % (mx + 14, my + 49))
    body.append(ring(mx + 1, my + 38, mw - 2, 38, 6))
    body.append(pointer(mx + 150, my + 60))
    labels = [label("guide.label.taskbar-settings", mx + 38, my + 41, mw - 50, 32)]
    return svg("".join(body), "step 1, the taskbar's menu"), labels


def settings_frame():
    """The Settings window: grey ground, the left-hand list with Personalization chosen."""
    out = ['<rect width="%d" height="%d" fill="%s"/>' % (W, H, PANEL)]
    for i, w in enumerate((70, 56, 80, 64, 74, 52)):
        y = 22 + i * 30
        if i == 3:      # Personalization
            out.append('<rect x="8" y="%g" width="112" height="24" rx="4" fill="#E5E7EA"/>' % (y - 9))
            out.append('<rect x="8" y="%g" width="3" height="14" rx="1.5" fill="%s"/>' % (y - 4, ACCENT))
        out.append('<rect x="18" y="%g" width="10" height="10" rx="2" fill="%s"/>' % (y - 2, GREY_DARK if i == 3 else GREY))
        out.append(bar(34, y, w * 0.9, 6, GREY_DARK if i == 3 else GREY))
    return "".join(out)


def card(x, y, w, h):
    return '<rect x="%g" y="%g" width="%g" height="%g" rx="5" fill="%s" stroke="%s"/>' % (x, y, w, h, CARD, CARD_LINE)


def step_2():
    """Settings → Personalization → Taskbar: the fold-out 'Other system tray icons'."""
    body = [settings_frame()]
    x0, w = 136, 332
    labels = [label("guide.label.taskbar-page", x0, 8, w, 26, "heading")]
    rows = [(42, 96), (84, 110), (126, None), (168, 104)]          # y, width of the grey bar (None: the one)
    for y, bw in rows:
        body.append(card(x0, y, w, 36))
        body.append('<rect x="%g" y="%g" width="14" height="14" rx="3" fill="none" stroke="%s" stroke-width="1.4"/>' % (x0 + 12, y + 11, GREY_DARK))
        body.append(chevron(x0 + w - 18, y + 18, down=True))
        if bw:
            body.append(bar(x0 + 38, y + 15, bw))
        else:
            labels.append(label("guide.label.other-icons", x0 + 36, y + 2, w - 70, 32))
            body.append(ring(x0 - 3, y - 3, w + 6, 42, 7))
            body.append(pointer(x0 + w - 40, y + 22))
    body.append(card(x0, 210, w, 20))
    return svg("".join(body), "step 2, Settings: Taskbar"), labels


def step_3():
    """'Other system tray icons' folded out: one switch per app, Fresing ToolBox's switched On."""
    body = [settings_frame()]
    x0, w = 136, 332
    labels = [label("guide.label.taskbar-page", x0, 8, w, 26, "heading")]
    body.append(card(x0, 42, w, 34))
    labels.append(label("guide.label.other-icons", x0 + 36, 43, w - 70, 32))
    body.append('<rect x="%g" y="%g" width="14" height="14" rx="3" fill="none" stroke="%s" stroke-width="1.4"/>' % (x0 + 12, 52, GREY_DARK))
    body.append(chevron(x0 + w - 18, 59, down=False))
    body.append('<rect x="%g" y="76" width="%g" height="144" fill="%s" stroke="%s"/>' % (x0, w, CARD, CARD_LINE))
    apps = [("#2B88D8", 84, False), (None, None, True), ("#C43E1C", 70, False), ("#5E5E5E", 92, False)]
    for i, (col, bw, ours) in enumerate(apps):
        y = 80 + i * 34
        if i:
            body.append('<rect x="%g" y="%g" width="%g" height="1" fill="%s"/>' % (x0 + 12, y, w - 24, CARD_LINE))
        if ours:
            body.append(ft_icon(x0 + 38, y + 8, 18))
            labels.append(label("guide.label.app", x0 + 62, y + 1, 160, 32))
            labels.append(label("guide.label.on", x0 + w - 110, y + 1, 42, 32, "switch"))
            body.append(toggle(x0 + w - 56, y + 7, True))
            body.append(ring(x0 + w - 62, y + 2, 52, 30, 15))
            body.append(pointer(x0 + w - 30, y + 20))
        else:
            body.append('<rect x="%g" y="%g" width="18" height="18" rx="4" fill="%s"/>' % (x0 + 38, y + 8, col))
            body.append(bar(x0 + 64, y + 14, bw))
            body.append(toggle(x0 + w - 56, y + 7, False))
    return svg("".join(body), "step 3, Other system tray icons"), labels


def step_4():
    """Done: the Ft icon next to the clock (the taskbar's corner, drawn larger)."""
    body = [wallpaper()]
    body.append('<g transform="translate(-480 -220) scale(2)">%s</g>' % taskbar(172, with_ft=True))
    # The Ft icon sits at x 366..382, y 188..204 of the taskbar drawing; here that is doubled and moved, so the
    # taskbar's foot is the picture's foot.
    fx, fy = 366 * 2 - 480, 188 * 2 - 220
    body.append(ring(fx - 6, fy - 6, 44, 44, 9))
    return svg("".join(body), "step 4, the icon next to the clock"), []


STEPS = [step_1, step_2, step_3, step_4]


def pictures_js(steps):
    data = [{"picture": "step-%d.svg" % (i + 1), "text": "guide.step-%d" % (i + 1), "labels": labels}
            for i, (_, labels) in enumerate(steps)]
    return ("'use strict';\n"
            "// Written by tools/make_pictures.py – do not edit. The pinning guide's pictures (app/guide/step-<n>.svg),\n"
            "// the language-file key of each step's sentence, and where the page puts a text on each picture.\n"
            "window.GUIDE_PICTURES = " + json.dumps({"width": W, "height": H, "steps": data}, indent=1) + ";\n")


def outputs():
    files = {}
    side = sidebar()
    head = header()
    files["installer/installerSidebar.bmp"] = bmp_bytes(side)
    files["installer/installerHeader.bmp"] = bmp_bytes(head)
    files["brand/installer-sidebar.png"] = png_bytes(side)
    files["brand/installer-header.png"] = png_bytes(head)
    steps = [s() for s in STEPS]
    for i, (text, _) in enumerate(steps):
        files["app/guide/step-%d.svg" % (i + 1)] = text.encode()
    files["app/guide/pictures.js"] = pictures_js(steps).encode()
    return files


def main(argv):
    check = "--check" in argv
    bad = []
    for rel, data in outputs().items():
        p = ROOT / rel
        if check:
            if not p.exists() or p.read_bytes() != data:
                bad.append(rel)
            continue
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)
    if bad:
        print("Out of date (run python3 tools/make_pictures.py):\n  " + "\n  ".join(bad))
        return 1
    print("Pictures up to date." if check else "Pictures written.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
