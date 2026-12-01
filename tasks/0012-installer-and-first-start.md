# 0012 – Installer and first start: the owner's 0004 findings, a pinning guide with pictures

**Who:** worker · **Status:** done – merged into `main` 1 Dec 2026 (version 0.4.0) · **Lane:** Router (runs **beside 0006** by the owner's OK of 29 Nov 2026)
**Repository it changes:** `Fresing-nl/ToolBox` · **Branch:** `task/0012-installer-and-first-start`, **made from
`task/0005-router-folder`** (not from `main`: 0005 waits for the format's `v0.2` tag)
**Started by:** worker chat, 29 Nov 2026 · **Model:** Opus · Medium (Windows-only installer code) · **Merge:** worker stops at a pushed branch (see "Merge")

## Goal

Installing and removing Fresing ToolBox feels finished: the installer shows Fresing pictures, uninstalling closes the
app by itself and leaves nothing of the router behind, and after the first install a short guide with pictures shows
how to put the Ft icon next to the clock.

## Background

- The owner tested 0.1.0 on his PC on 21 Nov 2026; `docs/step-b-router.md`, "Found in the owner's test of 0004",
  lists three findings, and 0005's report adds a fourth (its open point 4). In the plan they belong to 0008; they are
  pulled forward because they touch only the installer and a new guide window, not the popup (0006) or jobs (0007).
- Installer: electron-builder's NSIS, settings in `package.json` → `build.nsis`, additions in `installer/installer.nsh`
  (Windows only), texts from `app/lang/en.json` through `tools/installer-texts.js` → `installer/texts.nsh`.
- **0006 runs at the same time**, also on a branch made from `task/0005-router-folder`. It changes the drop window,
  `app/settings.js`, routes and adds a tray menu item **Routes…**. Keep out of those; where you must touch the same
  file (`app/main.js` for the tray menu, `app/lang/en.json` for texts), add, do not rearrange, so the later merge is
  small.

## The work

1. **The uninstaller closes the app by itself.** Today it asks "Fresing ToolBox is running. Click OK to close it".
   Close it without asking (as electron-builder's own app-running check can be replaced in `installer.nsh`), give it a
   few seconds to quit cleanly (so it deletes its `alive.json`, 0005), then stop it if it has not. The same for an
   update run over a running app. Test on GitHub's Windows machine: uninstall with the app running, no window, exit
   code 0.
2. **Uninstalling removes the router's own tool folder** `%USERPROFILE%\Toolbox\tools\nl.fresing.toolbox` (FORMAT.md
   section 2 at `8cd350b`: a tool removed from the PC takes its tool folder with it) – **only that folder**, never
   `Toolbox` itself, `tools\`, another tool's folder, or anything when `Toolbox` is a link or junction (0005 treats a
   linked `tools` as "leave alone"; do the same). Not on an update. `tests/windows/install-test.ps1` checks: the
   router's folder gone, a made-up second tool folder and the shared folder still there.
3. **Fresing pictures in the installer and uninstaller**: the welcome/finish side picture (164 × 314) and the header
   picture (150 × 57), made from the Ft mark and colours in `brand/` (the master is `smholte/Fresing`
   `brand/logo/app-marks/fresing-toolbox-app-icon.svg`; follow the brand's colours; no new mark). Made by a script in
   `tools/` (like `make_icons.py`, with a `--check`), as 24-bit BMP as NSIS wants. Show the owner a PNG of both in the
   report (pushed in `brand/`).
4. **The pinning guide.** Windows 11 puts a new tray icon under the ^ arrow; only the user can move it next to the
   clock (Settings → Personalization → Taskbar → Other system tray icons → Fresing ToolBox: On).
   - A small window, **once after the first install** (not after an update, not at a start with Windows), and from
     the tray menu: **How to pin the icon…**.
   - 3–5 steps, each one sentence and one picture. The pictures are **drawn** (SVG or PNG made by a script in
     `tools/`): a plain drawing of the taskbar and the Settings page with the place to click marked – not screenshots
     of anyone's PC. Say in the report how close they are to Windows 11's real screens (you cannot see the owner's).
   - "Don't show again" and **Close**; Esc closes. Texts in `en.json` first; the guide's pictures carry no text the
     language file cannot change (labels drawn as text in the page, not in the image), so another language works.
   - Fits at 125 % and 150 % Windows scaling.
5. **Tests** (CLAUDE.md section 8): units for "first start after install" (a marker the installer leaves, or the
   settings file missing – the worker picks, and an update must not trigger it); `app.test.js`: the guide opens once,
   not again after Close + restart, opens from the tray menu, "Don't show again"; `tests/texts.test.js` passes;
   Windows install test as in steps 1–2.
6. **Independent review** of the new Windows-only code (the `installer.nsh` additions: closing the app, removing the
   folder) by a helper chat that did not write it. Findings fixed or listed.
7. `docs/step-b-router.md`: mark the three findings as moved to 0012 (0008 keeps "Open with", "Send to", updates).
   `CLAUDE.md` section 3: new files in `tools/` and `brand/`.

## Done when

- [x] On GitHub's Windows machine: install, the guide shows once, uninstall with the app running closes it without a
      question and leaves no `nl.fresing.toolbox` tool folder, while the shared folder and another tool's folder stay
- [x] The installer's pictures are Fresing's (PNG previews in `brand/` and the report)
- [x] Tests added; all tests pass, also on GitHub (Linux and Windows)
- [x] Windows-only code reviewed by a chat that did not write it
- [x] Steps for the owner, click by click (he runs them with the 0.2/0.3 release after the merge)
- [x] Report below filled in

## Merge

This branch stands on `task/0005-router-folder`. Finish, push the branch, **stop** ("WAITING FOR `v0.2`" in the
report) and set this task to "done on its branch" in `TASKS.md`. Merge order after the tag: 0005, then 0006, then
this task (merge `main` into this branch, run the tests, merge). Do not change the app's version in `package.json`;
the chat that merges sets it.

## Not in this task

- The popup, routes, drop window, `app/settings.js` (0006). Jobs (0007). Explorer's "Open with" / "Send to" and
  updates from GitHub Releases (0008). Signing.
- `app/vendor/toolbox-format/` and `Fresing-nl/toolbox-format`.

---

## Report (filled in by the chat that did the task)

**Chat / date:** worker chat, Claude Code on the web, 29 Nov 2026. Branch `task/0012-installer-and-first-start`
(made from `task/0005-router-folder` `5c193f5`), last commit `2c07af8`. **WAITING FOR `v0.2`** – not merged (see "Merge").

**What changed:**

1. **Closing a running app** (`installer/installer.nsh`, `customCheckAppRunning`, replaces electron-builder's question):
   the installer and uninstaller start the app with `--quit`, which tells the running copy to quit as Quit in its
   menu does (it removes `alive.json`), then wait about 5 s, then stop it by force (up to three times). Only if even
   that fails (an app run as administrator) does electron-builder's "cannot be closed" message come; a silent run
   then ends with exit code 2. App side (`app/main.js`): `--quit` with a copy running hands it over and ends; with
   none running it ends at once and makes nothing (no settings, no Toolbox folder).
2. **Uninstalling removes `<Toolbox>\tools\nl.fresing.toolbox`** and nothing else (`toolboxRemoveRouterFolder`); not on an
   update. `<Toolbox>` = `TOOLBOX_HOME` (read as Node reads it: `/` as `\`, a trailing `\` dropped; a relative one is
   ignored) or `%USERPROFILE%\Toolbox`. Nothing is removed unless it holds `toolbox-folder.json` and the Toolbox folder,
   `tools` and the router's folder are each a plain folder (no link or junction).
   **Found on the way:** NSIS's `RMDir /r` goes *into* a junction or folder link and deletes what it points to (the
   first Windows run lost the files behind a junction and a folder link put in the router's folder). So the router's
   folder is now walked first without ever entering a link, each link is removed itself, and `RMDir /r` runs only
   when none is left. Worth a line in "Things learned" (lead).
3. **Fresing pictures** in the installer and uninstaller: `installer/installerSidebar.bmp` (164 × 314, the Ft mark on
   Deep Charcoal, a green line at the foot; also the uninstaller's) and `installer/installerHeader.bmp` (150 × 57, the
   app icon at the right), 24-bit BMP, made by the new `tools/make_pictures.py` (`--check` in CI) from
   `make_icons.py`'s own mark. Previews: `brand/installer-sidebar.png`, `brand/installer-header.png`.
4. **The pinning guide**: a small window (`app/guide/`), 4 steps, one sentence and one drawn picture each
   (`app/guide/step-1…4.svg`, by `make_pictures.py`): right-click the taskbar → Taskbar settings; Other system tray
   icons; Fresing ToolBox → On; done (and "you can also drag it from under ^"). The pictures hold no words: the few
   names a reader must find ("Taskbar settings", "Other system tray icons", "Fresing ToolBox", "On") are page text laid
   on top, from `en.json`. Back / Next, **Don't show again**, **Close**; Esc closes; tray menu **How to pin the icon…**.
   - *When it shows by itself:* the installer leaves a marker `show-pin-guide` in `%APPDATA%\Fresing ToolBox` only when
     the app never ran there (no `settings.json` – the same rule as "Start with Windows"; an update leaves none). The
     first start by the user (not at login) shows the guide and removes the marker (`app/pin-guide.js`).
   - *"Don't show again"* is kept in `guide.json`; since the guide shows by itself only once anyway, today it only
     matters if a later version shows it again (e.g. 0008 while the icon is still under ^). The lead may drop it.
   - *How close to Windows 11:* drawn from a description of Windows 11 23H2/24H2 in its light look (centred taskbar,
     ^ then network/sound/clock, the two-line taskbar menu, Settings → Personalization → Taskbar with the fold-out
     "Other system tray icons" and a switch per app). Not compared with a real screen: colours, spacing and the
     other menu line are approximations. **The owner should say whether it matches his PC** (steps below).
   - Size: 520 × 470, fits a 1366 × 768 screen at 125 % and 1920 × 1080 at 150 %; on a smaller screen it is made lower
     and scrolls, buttons stay visible.
5. Texts in `en.json` first (19 new keys). `CLAUDE.md` section 3 and 8, `docs/step-b-router.md` (findings → 0012),
   CI (`make_pictures.py --check`). Additions only to `app/main.js` (one menu item, the guide window, `--quit`) and
   `en.json`; `settings.js`, `preload.js`, the drop window untouched (0006).

**Tested and measured:**

- Linux (this cloud machine, Electron 45.2.3 under Xvfb): all 56 tests pass (`xvfb-run -a npm test`), among them new:
  units for the marker rule, the installer macros (no question before closing; one `RMDir /r`, after the link walk,
  only for the router's folder, not on an update; marker only where the app never ran), the BMPs (sizes, 24 bit), the
  guide's labels; app tests: guide once (not at login, not again after Close + restart), from the menu, Esc,
  "Don't show again", fits at 125 % and 150 % (`--force-device-scale-factor`, every step, nothing cut off), `--quit`.
- **GitHub's Windows machine** (windows-2025, run 46314702599, both jobs green; install test 75 s, 0 failed): install
  (13 s) → marker left → start at login: no guide → first start by the user: guide shows, marker gone → `--quit` ends
  it cleanly (alive.json gone) → next start: no guide → `--quit` with nothing running starts nothing → app tests
  against the installed app (also the new guide tests) → install again over the running app **with PowerShell
  blocked** (electron-builder's tasklist/taskkill way): closed cleanly, alive.json gone, router folder and settings
  kept → **uninstall with the app running**: exit code 0, app closed without a question, router folder gone, a junction
  and a folder link inside it removed while what they point to stays, a made-up second tool's folder and the shared
  folder stay, nothing of ours left → install again, `tools` made a junction → uninstall leaves it alone → install
  again, `TOOLBOX_HOME=C:/…/Toolbox/` → that folder's router folder removed, the home folder's untouched.
- Not tested anywhere: the non-silent uninstaller with the app running (a silent run never shows a question
  anyway; the macro has no question before the force-stop – a unit test holds it to that). The owner's steps cover it.

**Independent review** (helper chat that did not write the code, 29 Nov 2026; it read, could not run): nothing "must
fix". Done from it: check that the folder link is really made; check the update closed the app cleanly, not by
force; run the PowerShell-blocked path; read `TOOLBOX_HOME` as Node does; exit code 2 when the app cannot be closed.
Its belief that `RMDir /r` does not follow links was wrong – the Windows run showed it does (point 2 above). Left as
notes: an update from 0.1.0 (which does not know `--quit`) shows its drop window for a moment before it is stopped;
electron-builder's PowerShell process match is `StartsWith($INSTDIR)` without a trailing `\` (a folder named
"Fresing ToolBox 2" next to it would match – not ours to create); each process check starts PowerShell, so "about
5 s" is 8–20 s in practice.

**Open points / follow-up tasks:**

1. **WAITING FOR `v0.2`.** Merge order: 0005, 0006, then this branch (merge `main` into it, run the tests, merge). The
   chat that merges sets the version. Conflicts to expect: `app/main.js` (menu item, `--quit`), `en.json`,
   `tests/app.test.js` (the menu-id list), `CLAUDE.md` section 3.
2. For the lead: "Things learned" – NSIS `RMDir /r` follows junctions and folder links (above).
3. The owner's check of the drawings against his Windows 11 (step 3 below); differences → a small follow-up.
4. "Don't show again" has little to do while the guide shows only once (above) – keep, or drop, or let 0008 show the
   guide again while the icon is still under ^ (Windows keeps that per app in the registry; not tried).

**Steps for the owner** (with the release after the merge; the installer from GitHub → Releases):

1. Download the new `Fresing-ToolBox-Setup-….exe` and double-click it (Windows' warning: **More info** → **Run anyway**).
   *You should see:* the first page with the white **Ft** on a dark strip at the left (no longer NSIS's blue picture).
   Click through; on the inner pages the small Ft icon sits at the top right.
2. On the last page leave **Run Fresing ToolBox** ticked and click **Finish**.
   *You should see:* the drop window and, in front of it, **Put the Ft icon next to the clock**, step 1 of 4.
   (If ToolBox was already installed and had run before, this is an update and the guide does not come by itself:
   right-click the Ft icon → **How to pin the icon…**.)
3. Follow the four steps with **Next**, doing each on your PC. Tell the lead where your screens look different from
   the drawings (names, order, place). At the end the Ft icon should sit next to the clock. Click **Close**.
4. Quit ToolBox (right-click Ft → **Quit**) and start it from the Start menu. *You should see:* the drop window only,
   no guide.
5. With ToolBox running: **Settings** → **Apps** → **Installed apps** → **Fresing ToolBox** → **…** → **Uninstall** →
   **Uninstall**, then **Uninstall** in the window that opens. *You should see:* no question "Fresing ToolBox is
   running"; the Ft icon disappears by itself; the uninstaller's first and last pages show the Ft picture.
6. Open File Explorer at `C:\Users\<your name>\Toolbox\tools`. *You should see:* no folder `nl.fresing.toolbox`; the
   `Toolbox` folder itself and any other tool's folder are still there.

## Continuation after the move (lead, 1 Dec 2026)

**Model:** Opus · Medium · **Repository:** `Fresing-nl/ToolBox` (moved from `smholte` on 1 Dec 2026; GitHub forwards
the old git addresses, so an existing checkout still works, but write the new address in everything new).

0005 and 0006 are merged, so this branch continues now:

1. Merge `main` into this branch. It is about 40 commits behind; files changed on both sides: `app/main.js`,
   `package.json`, `app/lang/en.json`, the tests, `.github/workflows/test.yml`, `tests/windows/install-test.ps1`,
   `CLAUDE.md`, `docs/step-b-router.md`. Keep both sides' behaviour: every test of 0005, 0006 and this task passes.
2. Change the old addresses in the four files that ship or run (the lead did the documents on `main`):
   - `app/toolbox-manifest.json` – `homepage` → `https://github.com/Fresing-nl/ToolBox`
   - `app/lang/en.json` – `installer.welcome.text`: `github.com/smholte/ToolBox` → `github.com/Fresing-nl/ToolBox`
   - `tools/copy-format.js` – the usage text and the line it writes into `SOURCE.md` → `Fresing-nl/toolbox-format`
     (do not run it now: the copied `SOURCE.md` files keep their text until the next format copy)
   - `tools/make_icons.py` – the comment → `Fresing-nl/CAD-render-animation`

   Leave `app/vendor/`, `tests/data/` and `tests/format-checker/` alone (copied from the format, never edited here).
   `smholte/Fresing`, `smholte/house-planner` and `smholte.github.io/house-planner/` did not move.
3. Version `0.4.0` in `package.json`. `README.md`, "Install Fresing ToolBox": the version line and the file name
   `Fresing-ToolBox-Setup-0.4.0.exe`, and anything this task changed in what the owner sees.
4. All tests pass here and on GitHub (Linux and Windows). Merge into `main`, push, start the draft release
   (`release.yml`) "Fresing ToolBox 0.4.0".
5. Add a "Continuation" part to the report below (what the merge needed, what was tested where). `TASKS.md`: 0012 to
   "Done", 0014 to "open – can start".

The owner then tests **0.4.0 once** for 0005, 0006 and this task together (the steps in the three reports), instead
of 0.3.0 first.

## Lead review (29 Nov 2026)

**Approved** – merge as the report says (0005, 0006, then this). "Don't show again" stays (cheap; 0008 may show the
guide again while the icon is under ^). The `RMDir /r` finding is in `CLAUDE.md` section 9. For step A (task 0013):
the window's tools' storage will live outside the app's data folder, so `deleteAppDataOnUninstall` stays as it is;
the uninstaller must keep deleting nothing beyond the router's tool folder and the app's data.

## Report – continuation (worker chat, Claude Code on the web, 1 Dec 2026)

**What the merge needed:** `main` (0005, 0006, the lead's address changes) merged into the 0012 branch (on
`claude/task-0012-continuation-9k2hjw`, from `task/0012-installer-and-first-start` `2c07af8`). Four files had
conflicts, all "both sides added": `app/main.js` (0006's `shell`, routes, programs, popup state and status fields
next to 0012's `screen`, pin guide, `--quit` and `guideVisible`), `app/lang/en.json` (0006's popup and route texts
and 0012's guide texts), `tests/app.test.js` (the menu list is now Open drop window · Routes… · Start with Windows ·
Language · About · How to pin the icon… · Quit), `CLAUDE.md` section 3 and 8 (both descriptions kept). The rest
(`package.json`, `test.yml`, `install-test.ps1`, `units.test.js`, `docs/step-b-router.md`) merged by itself. No
behaviour of either side changed.

**Also changed:** the old addresses in the files that ship or run – `app/toolbox-manifest.json` (`homepage`),
`en.json` (`installer.welcome.text`), `tools/copy-format.js` (usage text and the `SOURCE.md` line; not run, so the
copied `SOURCE.md` files keep their text until the next format copy), `tools/make_icons.py` (a comment). Version
**0.4.0** in `package.json` and `package-lock.json`; `README.md`: version 0.4, the installer's first screen, the
pinning guide, *How to pin the icon…* in the menu, uninstall closing the app and removing `tools\nl.fresing.toolbox`.
`app/vendor/`, `tests/data/`, `tests/format-checker/` untouched.

**Tested:**

- Linux (this cloud machine, under Xvfb): `xvfb-run -a npm test` – 80 tests, 76 pass, 4 skipped (Windows only),
  0 failed; `make_icons.py --check` and `make_pictures.py --check` up to date.
- GitHub, run 46771076545 on commit `609a529`: **Linux green; Windows (windows-2025) green** – 59 of 59 tests, then the
  install test (93 s, 0 failed: install, guide once, `--quit`, the app tests against the installed app – 20 pass,
  1 skipped –, install over the running app, uninstall while running, the linked `tools` and `TOOLBOX_HOME` rounds).
- Not tested: on the owner's PC (his test of 0.4.0 follows, with the steps of 0005, 0006 and this task).

**Open points:** those of the first report stay (3: the drawings against the owner's Windows 11; 4: "Don't show
again"). Nothing new.
