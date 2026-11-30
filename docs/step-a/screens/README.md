# Step A – the screens of the Fresing ToolBox window

Drawings, not the app (task 0013, 29 Nov 2026). Each screen is an HTML page here and a picture in `png/`, at
**1280 × 800** and at a narrow **1024 × 700**. Everything in them is made up, except House Planner itself (its public
build with its made-up example house, "Testhuis") and Fresing's look and profile. Every picture says in its bottom
corner what is a guess.

The look is Fresing Render's landing page, palette A: the Deep Charcoal bar (`#1A2027`), a light ground, Fresing Green
(`#479B29`) for what is chosen, IBM Plex Sans and Mono, the cut corner of the main button. The bar is drawn by the app
itself (Windows' own minimise, maximise, close at the right), so tools, jobs and settings sit in one line.

| # | Screen | 1280 × 800 | 1024 × 700 | What is a guess |
| --- | --- | --- | --- | --- |
| 1 | **Home – the tools.** The profile's tools as tiles (web tools, the program Fresing Render, the two that are coming), your own routes from the router, the Toolbox folder, a drop area, the latest jobs | [png](png/01-home-1280x800.png) | [png](png/01-home-1024x700.png) | the layout; the marks "Fv" and "Bj" are placeholders, not brand marks |
| 2 | **A web tool inside – House Planner**, with the bar to switch tools and the jobs at a glance (opened from the green pill) | [png](png/02-web-tool-1280x800.png) | [png](png/02-web-tool-1024x700.png) | the bar and the jobs panel; House Planner is the real app |
| 3 | **Two tools: tabs.** A second web tool in its own tab, and the switcher (Ctrl+Tab). Why tabs, not side by side: on the screen | [png](png/03-tabs-1280x800.png) | [png](png/03-tabs-1024x700.png) | the bolted-joint calculator is a stand-in page (it is not made yet) |
| 4 | **The job list**: working with progress, waiting, done, failed – the format's states; what task 0007 shows in the tray, here in full | [png](png/04-jobs-1280x800.png) | [png](png/04-jobs-1024x700.png) | the jobs and texts; the columns |
| 5 | **A program – Fresing Render.** Its tab while it works in its own window: started by ToolBox, watching its inbox, the bake with progress, the result going back | [png](png/05-native-1280x800.png) | [png](png/05-native-1024x700.png) | "Show Fresing Render" (bringing another program's window to the front is not tried); times and path made up |
| 6 | **Settings – the profile**, read only: name, mark, logo, colours, fonts, the tool set in order. The "grow later" place | [png](png/06-settings-1280x800.png) | [png](png/06-settings-1024x700.png) | the settings layout; the values are Fresing's real profile (`../profile/fresing/profile.json`) |
| 7 | **A file dropped on the window**: the strip "Open with…" while dragging over a tool, then the router's popup | [png](png/07-drop-1280x800.png) | [png](png/07-drop-1024x700.png) | the popup's look is task 0006's; the four ways a drop goes are trial 1.4 (tested) |

Not drawn: the window's first start, an empty Toolbox folder, a tool that is offline and has no offline copy, and the
"Open beside" of two tools (later, if at all).

## Remaking the pictures

```bash
pip install playwright && python -m playwright install chromium
python3 docs/step-a/screens/make_pngs.py            # all screens, or name some: make_pngs.py 01 07
```

`img/house-planner-*.png` are pictures of House Planner's public build (`smholte/house-planner` at `5907d83`, built
with its `build.py`, example house opened, Chromium through Playwright). The fonts are IBM Plex (SIL Open Font
License, `fonts/OFL-IBM-Plex.txt`), copied from Fresing Render's landing page; the Fresing logo and the Fr mark from
there too (`smholte/CAD-render-animation`, `site/brand/`), the Ft mark from this repository's `brand/`.
