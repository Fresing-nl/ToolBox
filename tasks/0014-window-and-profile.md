# 0014 – Step A, A1: the window and the profile

**Who:** worker · **Status:** running (0012 merged 1 Dec 2026; 0020 may run beside it – merge `main` into this branch before your own merge and keep both sides) · **Lane:** Window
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

**Chat / date:**

**What changed:**

**Tested and measured** (name the machine, the browser, the version):

**Open points / follow-up tasks:**
