# 0012 – Installer and first start: the owner's 0004 findings, a pinning guide with pictures

**Who:** worker · **Status:** running · **Lane:** Router (runs **beside 0006** by the owner's OK of 29 Nov 2026)
**Repository it changes:** `smholte/ToolBox` · **Branch:** `task/0012-installer-and-first-start`, **made from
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

- [ ] On GitHub's Windows machine: install, the guide shows once, uninstall with the app running closes it without a
      question and leaves no `nl.fresing.toolbox` tool folder, while the shared folder and another tool's folder stay
- [ ] The installer's pictures are Fresing's (PNG previews in `brand/` and the report)
- [ ] Tests added; all tests pass, also on GitHub (Linux and Windows)
- [ ] Windows-only code reviewed by a chat that did not write it
- [ ] Steps for the owner, click by click (he runs them with the 0.2/0.3 release after the merge)
- [ ] Report below filled in

## Merge

This branch stands on `task/0005-router-folder`. Finish, push the branch, **stop** ("WAITING FOR `v0.2`" in the
report) and set this task to "done on its branch" in `TASKS.md`. Merge order after the tag: 0005, then 0006, then
this task (merge `main` into this branch, run the tests, merge). Do not change the app's version in `package.json`;
the chat that merges sets it.

## Not in this task

- The popup, routes, drop window, `app/settings.js` (0006). Jobs (0007). Explorer's "Open with" / "Send to" and
  updates from GitHub Releases (0008). Signing.
- `app/vendor/toolbox-format/` and `smholte/toolbox-format`.

---

## Report (filled in by the chat that did the task)

**Chat / date:**

**What changed:**

**Tested and measured** (name the machine, the browser, the version):

**Open points / follow-up tasks:**
