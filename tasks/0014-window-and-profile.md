# 0014 – Step A, A1: the window and the profile

**Who:** worker · **Status:** done (2 Dec 2026) (0012 merged 1 Dec 2026; 0020 may run beside it – merge `main` into this branch before your own merge and keep both sides) · **Lane:** Window
**Repository it changes:** `Fresing-nl/ToolBox` (read-only: `smholte/Fresing` `brand/`, `smholte/house-planner`)
· **Branch:** `task/0014-window-and-profile`, from `main` after 0012 is merged
**Started by:** worker chat (Claude Code on the web), 2 Dec 2026 · **Model:** Opus · High · **Merge:** worker merges

## Goal

Fresing ToolBox gets its window: opened from the tray and the Start menu, the Fresing tools as tiles from one profile
file, House Planner in a tab at its real address, and the houses saved in it surviving an uninstall.

## Background

- **Read first:** `docs/step-a/plan.md` (all of it – "How it is built" is the design), `docs/step-a/screens/`
  (screens 1, 2, 3, 6 are this task), `docs/step-a/profile/`, `docs/step-a/trials/README.md` (trials 1.2 and 1.3).
- **The owner's answers (30 Nov 2026, end of `plan.md`)** that touch this task:
  - **Q1 – the houses live in the window from now on.** The owner moves them once with House Planner's own export /
    import. The steps for that go into the owner's test below (find the exact button names in `smholte/house-planner`).
  - **Q2 – tabs.** Side by side comes later as its own task (A6, not written yet). Build tabs so a second view could be
    added later, but build nothing for it now.
  - **Q4 – closing the window: a setting, "Keep Fresing ToolBox running when the window is closed", on by default.**
    The owner can change it in three places: the first-start guide (0012's `app/pin-guide.js`, one tick box added –
    not the installer, which stays silent), **Settings**, and a **check item in the tray's right-click menu**. On:
    closing hides the window, the tray stays. Off: closing the window quits the app (as tray → Quit). The warning
    when a job is still running is A4's (jobs come with 0007).
- **The brand – from `smholte/Fresing` `brand/`, not from Fresing Render's page** (the Fresing lead, 29 Nov 2026;
  `brand/Fresing-Brand-Specification.md` §2–5, `brand/logo/`). Copy what the window needs **unchanged** into
  `app/window/brand/`, with a `SOURCE.md` naming each file, the commit of `smholte/Fresing` and the date. The rules:
  - **Logo on the dark bar:** `fresing-logo_compact_reversed.svg`, never the colour logo on dark. At least **96 px
    wide** (about 26 px high), clear space 5.4 % of its width on every side, so the bar is at least about **37 px**
    high. In a lower bar: the Fresing app icon instead (at least 16 px).
  - **Marks:** Ft for the window. **House Planner** shows its current icon until its own mark (Fh) is drawn and
    approved. **Fresing Viewer** (Fv, coming) and the **bolted-joint calculator** (no Fresing name yet): grey
    placeholders. Draw no new marks.
  - **State colours** (§2, functional): failed **Signal Red `#B42318`** (on dark only as a badge: white text on red);
    waiting has no colour of its own – Slate `#5B6670` on light, Line `#D3D9DE` on dark; **Signal Amber `#E8A317`**
    only when the user must act, always with dark text. Never `#B3261E` or `#A86B00`. **Always write the state word
    – never colour alone.**
  - **IBM Plex** Sans and Mono, shipped inside the app with the OFL text (`docs/step-a/screens/fonts/` has the
    files and `OFL-IBM-Plex.txt`). The cut-corner button and the mono labels: use them (from fresing.nl; marked
    PROPOSED in the brand – they may change when the website is reworked).
- **Safety and storage** as in the plan: tabs sandboxed with context isolation; a tab cannot leave its own web
  address; other links and new windows go to the browser (only `https://`); every permission refused except a short
  list (fullscreen, clipboard write). The tools' storage in a folder of its own (`session.fromPath`), **not** in the
  app's data folder (`deleteAppDataOnUninstall: true`); 0012's uninstaller must leave it alone.
- **Not in A1:** the Toolbox folder for web tools (A2 – in A1 House Planner just opens; its own "Connect" may show
  the ordinary picker), drops (A3), jobs and programs (A4).

## The work

1. **The profile** moves to `app/window/profiles/fresing/` (from `docs/step-a/profile/fresing/`, the files it names
   beside it). Read at start, checked against `profile.schema.json`; the broken copies of `check.py` become a test in
   the existing tests (a broken profile is a red test, never a crash at the user's).
2. **The window:** a `BaseWindow` with one `WebContentsView` per tab plus one for the window's own pages, new files
   under `app/window/`. One window; a second start brings it to the front. Opens from the tray ("Open Fresing
   ToolBox" and a click on the icon) and from the Start menu. All colours from the profile (CSS variables).
3. **The bar** (screen 2): logo or Ft mark by the rules above, **Tools**, a tab per open tool, **+**, Settings,
   Windows' own buttons; Ctrl+Tab and Ctrl+1…9. The jobs pill is drawn as an empty place (A4 fills it).
4. **Tools** (screen 1): the profile's tools in order, with their state (open, coming, not on this PC → "Get it");
   the user's own routes from 0006 as a list; the Toolbox folder (opens it in Explorer).
5. **A web tool in a tab** at its real address, kept loaded while another tab is shown, with the safety rules above
   and the tools' own storage folder.
6. **Settings:** Language and Start with Windows (as in the tray today), **Keep running when the window is closed**
   (on by default), Routes (0006's list), **Profile** read only (screen 6).
7. **Closing:** the setting above in the first-start guide, Settings and the tray's right-click menu (a check item),
   all three showing the same value.
8. **Tests** (CLAUDE.md section 8): the window opens from the tray, one window only, tabs open and switch, a stand-in
   web tool cannot navigate away or get a permission, the profile and its broken copies, the close setting (on:
   the app keeps running; off: it quits; the tray item and Settings agree), storage outside the app's data folder.
   Windows: the install test installs, saves something in a stand-in tool, uninstalls, reinstalls, and finds it again.
9. **Release** the next version as a draft (`release.yml`), then the owner's steps below.

## Done when

- [ ] House Planner opens in a tab on GitHub's Windows machine; a made-up house saved in it is still there after an
      uninstall and reinstall (Windows test)
- [ ] Profile checked at every test run; broken copies refused
- [ ] The close setting works from all three places, on by default
- [ ] The brand files copied unchanged with `SOURCE.md`; no state shown by colour alone; every text in `en.json`
- [ ] Tests added; all tests pass, also on GitHub (Linux and Windows)
- [ ] Windows-only code reviewed by a helper chat that did not write it (CLAUDE.md section 7)
- [ ] Steps for the owner, click by click, including **moving his houses from Edge into the window** (House Planner's
      export in Edge → import in the window's tab) and what he should see
- [ ] Report below filled in

## Not in this task

The Toolbox folder for web tools (0015), drops (0016), jobs, programs, documents (0017). Side by side (A6, later).
Anything for customers or other profiles. `Fresing-nl/toolbox-format`. Never `smholte/house-planner-dev`.

---

## Report (filled in by the chat that did the task)

**Chat / date:** worker chat, Claude Code on the web, 2 Dec 2026. Branch `task/0014-window-and-profile` (from `main`
after 0012; `main` with 0020 merged in before the merge into `main`). Version **0.5.0**.

**What changed:**

- **The window** (`app/window/window.js`): one `BaseWindow`, the window's own page (`shell.html/.js/.css`, its own
  preload) and one `WebContentsView` per open web tool, laid over the page below the 44 px bar. Opens from the tray
  (**Open Fresing ToolBox**, and a click on the icon – the pinning guide comes forward with it, as 0020 made it do for
  the drop window), from the Start menu and from a second start (one window). Started at login it stays closed; started
  by the user it opens. On Windows the bar is the window's own (`titleBarStyle: hidden`), with Windows' own three
  buttons over its right end (`titleBarOverlay`).
- **The bar:** the Ft mark and the profile's window title, **Tools**, a tab per open tool (icon, name, ×; middle
  click closes), **+** (a menu of the profile's web tools, the open ones ticked), an empty place for the jobs pill
  (A4), Settings. Ctrl+Tab / Ctrl+Shift+Tab go round Tools and the open tools, Ctrl+1…9 to the first … ninth tool –
  also while the focus is inside a tool.
- **Tools:** the profile's tools in order, each with its state **written**: web – *Not open* / *Open in a tab*
  (Open / Show); program – *On this PC* / *Running* (its manifest in the Toolbox folder, `open`) / *Not on this PC*
  (**Get it** opens its download page); *Coming* (greyed, no button). Your own routes from 0006 (**Change them** →
  Settings → Routes). The Toolbox folder: version, path, how many tools have a manifest, its state line when it is not
  fine, **Open folder**. Beside it a card **Hand a file to a tool → Open drop window** until drops on the window come
  (0016). The Viewer and the calculator have plain grey placeholders – no marks drawn.
- **A web tool in a tab** (`app/window/tabs.js`): its real address, kept loaded while another tab is shown. Sandboxed,
  context isolation, no Node, no preload, no webview. It shows only addresses under its own (origin + folder of the
  profile's `url`); a link or new window elsewhere opens in the browser when it is https – at most one a second – and
  is dropped otherwise. Every permission refused except fullscreen and clipboard write, only for the profile's tools
  (so House Planner's own folder picker is refused until 0015 – see open points). Web Bluetooth gets no device. A
  download (House Planner's exports) gets Windows' Save As, starting in Downloads. A page with unsaved work asks before
  its tab closes (**Stay** / **Close anyway**). In full screen the tool takes the whole window. A page that is gone
  by itself leaves the bar.
- **The tools' storage:** `session.fromPath` in `%LOCALAPPDATA%\Fresing ToolBox tools` – not in the app's data folder,
  which the uninstaller deletes; written to disk when the window hides and before Windows ends the session.
- **Settings:** General (Language, Start with Windows, **Keep Fresing ToolBox running when the window is closed**),
  Routes (0006's list with Remove), **Profile** read only (name and id, window title, mark, the logo on the dark
  ground, fonts, the eight colours with their codes, the tool set in order with web address / "started from its
  manifest" / coming and the Toolbox-folder tag), About.
- **Closing:** the setting (on by default) in Settings, as a check item in the tray menu (**Keep running when the
  window is closed**) and as a tick box in the pinning guide; all three show the same value at once and it is kept in
  `settings.json` (`keepRunning`). On: closing hides the window, the icon stays, the tabs stay loaded. Off: closing
  quits as Quit does. Windows' shut-down / log-off is not held up by it.
- **The profile** moved to `app/window/profiles/` (schema and `fresing/`), read and checked at start by
  `app/window/profile.js` (the schema's rules by hand, plus: the files it names exist, no two tools share an id). A
  broken profile is no crash: the window says so and shows no tools. The schema's web-address pattern is now
  printable ASCII only (`[!-~]`), the same in JavaScript and Python. `docs/step-a/profile/check.py` became
  `tests/profile.test.js`.
- **The brand** in `app/window/brand/` (logo, IBM Plex Sans/Mono with the OFL text) with `SOURCE.md` – see open point 1.
  All colours of the window's page come from the profile (CSS variables); state colours only as the brand's functional
  ones, every state written.
- **Router changes:** tray menu: *Open Fresing ToolBox* added first, *Keep running when the window is closed* added;
  a click on the icon and a second start open the window (the drop window stays on *Open drop window*); `toolbox:*`
  IPC only from the drop window and the window's own page, `guide:*` only from the guide (review finding); the guide's
  content height 470 → 506 px for its new tick box; `guide.intro` now says a click opens the window.
- **Texts:** all new texts in `en.json` (`menu.window`, `menu.keep-running`, `window.*`, `settings.*`,
  `guide.keep-running`). The tools' names and lines come from the profile (its own data, as a customer's would).
- `README.md` (0.5.0, the window, where the houses are kept), `CLAUDE.md` (layout, tests, test hooks).

**Tested and measured:**

- **Web machine** (Claude Code on the web, Linux 6.18, Node 22, Electron 45.2.3 under Xvfb): `xvfb-run -a npm test`
  **90 pass, 0 fail, 5 skipped** (Windows-only cases, and House Planner's real address, which this machine cannot
  reach); icons and pictures up to date. Screens looked at at 1280 × 800 and 1024 × 700.
- **New tests:** `tests/profile.test.js` (Fresing's profile; 35 broken copies refused by the app's check *and* by
  Python's jsonschema – they agree on every one, also a line break at the end and non-ASCII in an address; missing
  file, duplicate id, a broken file; the brand files the same bytes as their copies). `tests/window.test.js` (8 tests:
  opening from the tray, a tray click and a second start, one window; tabs, the keys, +, ×, unsaved work asking,
  a gone page; a stand-in tool at `https://tool-a.test/app/` cannot navigate away, open windows, flood the browser or
  get notifications / geolocation / microphone / MIDI, gets clipboard write and full screen, has no Node; a download
  saved; the tools' storage outside the app's data folder survives that folder's removal; the close setting from all
  three places, off → closing quits, kept after a restart; Settings; Tools states, Get it, Open folder; a broken
  profile; **House Planner at its real address** – passed on GitHub's Linux machine). Existing tests changed where the
  start now shows the window; 0020's guide-forward test also checks a click on the icon.
- **GitHub** (`test.yml`): Linux job green; Windows job: see the last line of this report.
- **Windows install test** (`install-test.ps1`, GitHub's Windows machine): also runs `window.test.js` against the
  installed app; `tests/windows/tools-storage.js` saves a made-up house in a stand-in tool **and** in House Planner's
  storage at its real address, then after the uninstall (the storage folder is checked to stay; nothing else of ours is
  left) and a new install finds both again.
- **Independent review** of the Windows-only code and the tab boundaries by a helper agent that did not write it:
  11 findings; fixed: the install test's broken quote (it would not have run), a tab whose page is gone, unsaved work
  lost on ×, storage not flushed before log-off, IPC handlers that did not check the sender, browser flooding, full
  screen under the bar, Bluetooth device choice, the test site's host check, the schema's pattern differences
  (Python's `$`). Its "fine" list: the drag region in a WebContentsView (Electron 30+), the 138 px for Windows'
  buttons, close/quit/`--quit`, the uninstaller leaving the storage, the navigation lock, the test hooks.
- **Not tested:** dragging the window by its bar and Windows' own buttons on a real screen (Playwright cannot); a real
  Save As / Open dialog in House Planner's tab; House Planner's 3D view's memory use; Quit while a tool has unsaved
  work (the question shows for ×; at Quit the page may be closed without asking – not checked).

**Open points / follow-up tasks:**

1. **Brand master not compared.** `smholte/Fresing` could not be attached to this session (refused, as for 0004 and
   0013). The logo and fonts are the copies 0013 took from Fresing Render's public page; `SOURCE.md` gives their
   SHA-256 so the Fresing lead (or a chat that can read `smholte/Fresing`) can compare with `brand/logo/` and copy the
   master over if it differs.
2. **House Planner's folders in the window:** "Connect" (the Toolbox folder) and "Automatic backup into a folder" are
   refused in the window until **0015** (A2 owns the folder rule). Moving the houses (below) does not need them.
   Until 0015: in the window use **Back up everything** now and then.
3. Quit (tray) while a tool has unsaved work: not asked – for A4 (0017), with the "job still running" question.
4. 0016 replaces the "Open drop window" card; 0017 fills the jobs place in the bar.
5. Watch for the Quit problem above coming back on the owner's PC: if Fresing ToolBox stays in Task Manager after
   Quit, tell the lead.
6. `tests/windows/tools-storage.js` waits for House Planner's `#btn-import`: a change there would turn this test red
   (then look at House Planner's start screen, not at ToolBox).

### Steps for the owner (Windows, your PC)

**A. Install 0.5.0**

1. Open **github.com/Fresing-nl/ToolBox** → **Releases** → **Fresing ToolBox 0.5.0** → under **Assets** click
   **Fresing-ToolBox-Setup-0.5.0.exe**.
2. Open it. **Windows protected your PC** → **More info** → **Run anyway**. **Next** → **Install** → leave **Run
   Fresing ToolBox** ticked → **Finish**. (A running ToolBox is closed by the installer by itself.)
3. *You should see* the **Fresing ToolBox window**: a dark bar at the top with the Ft mark, "Fresing ToolBox", a tab
   **Tools**, a **+**, a gear, and Windows' own – ☐ × at the right. Below: four tiles – **House Planner** (*Not open*,
   green **Open**), **Fresing Render** (*On this PC*, or *Running* if it is open), **Fresing Viewer** and
   **Bolted-joint calculator** (both *Coming*, greyed) – your own routes (your Chrome route) and the Toolbox folder.
4. Drag the dark bar: the window moves. Double-click it: the window fills the screen; again: back. *(Not tested on a
   real screen – tell me if it does not move.)*

**B. House Planner in the window**

5. Click **Open** on the House Planner tile. *You should see* a tab **House Planner** in the bar and House Planner's
   start screen – **without your houses** (they are in Edge; step C moves them).
6. Click **Tools** in the bar, then the House Planner tab again: it is as you left it. **Ctrl+Tab** switches too.

**C. Move your houses from Edge into the window (once)**

7. In **Edge**, open House Planner as always (`smholte.github.io/house-planner`). On its start screen (the list of your
   houses) click **Back up everything** (small button with a download arrow). Edge saves a file named
   **house-planner-backup_** followed by today's date in your **Downloads** folder.
8. In the **Fresing ToolBox window**, House Planner tab, start screen: click **Import house file**. In Windows' Open
   box go to **Downloads**, click that file, click **Open**. *You should see* "… houses imported." and your houses in
   the list. Open one and check it.
9. From now on use House Planner in the window. Edge keeps its own copy (it is not deleted); it simply stops being
   the one you work in. In this version House Planner in the window cannot use a folder yet (connecting to the
   Toolbox folder, automatic backup into a folder) – that comes with the next task. Until then click **Back up
   everything** in the window now and then (Windows asks where to save it).

**D. Closing the window**

10. Click Windows' **×** at the top right. *You should see* the window go, and the Ft icon stay next to the clock.
    Click the Ft icon: the window is back, House Planner still open.
11. Right-click the Ft icon: **Keep running when the window is closed** is ticked. Click the gear → **General**: the
    same tick. Untick it there, then right-click the Ft icon: unticked there too. Now click **×**: ToolBox quits (the
    icon goes). Start it again from the Start menu (**Fresing ToolBox**) and tick the setting again (gear → General, or
    the tray menu), if you want it on.

**E. Settings and the houses after an uninstall (optional)**

12. Gear → **Profile**: Fresing's look and tool set, read only. Gear → **Routes**: your routes, each with Remove.
13. Uninstall (Windows Settings → Apps → Fresing ToolBox → Uninstall), install 0.5.0 again, open House Planner in the
    window: your houses are still there.

Tell me: whether the bar moves the window (step 4), and anything in House Planner that works in Edge but not in the
window.

**GitHub:** run 46791522685 (before the merge into `main`; the fix for the crash below was checked by the runs after it) – Linux green; Windows green: 63 unit/text/folder/
route/profile tests, the installer built, the install test **0 failed** (app tests 22 pass / 1 skipped, window tests
8 pass / 1 skipped against the installed app; House Planner opened at its real address; the made-up houses found again
after the uninstall and a new install; the storage kept on purpose, nothing else left behind).

**Found on GitHub's Windows machine on the way:** two runs where the installed app did not end at Quit once the window
had been made (and the window tests then waited for it). A trial (`docs/step-a/trials/5-overlay/`, trial 5 in
`trials/README.md`) showed it is not the window itself: a BaseWindow with and without Windows' button overlay and the
app from the checkout all quit at once on Windows. The cause showed in the next red run on `main` (the app's trace and
its exit code **0xC000041D**, "an exception in a user callback"): Quit destroyed the window from inside the window's
own close event (keep running off) and from inside the tray menu's click – Windows ends the app for that, and it did
so only now and then. Quit now destroys the window after that event has returned (`setImmediate`), and ends the app
by force 5 s after `app.quit()` if anything still holds it. The install test prints the app's trace
(`FRESING_TOOLBOX_TRACE`) when its tests fail.
