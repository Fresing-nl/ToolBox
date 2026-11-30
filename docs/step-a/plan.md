# Step A – the window: plan for its first version

Written by a worker chat, 29 Nov 2026 (task 0013), for the lead. Built on four trials (`trials/README.md`, run on
Linux and on GitHub's Windows machine), seven screens (`screens/README.md`) and the profile file (`profile/`).
**The questions for the owner are at the end.**

## What the owner gets

One Fresing window for his tools. Fresing ToolBox, which already sits next to the clock, gets a window: the tools of
the Fresing profile as tiles, each web tool opening in a tab of its own (House Planner first), Fresing Render
followed in a tab while it works in its own window, all jobs in one list, and a file dropped anywhere on the window
going to the right tool. House Planner inside the window finds the Toolbox folder **by itself** – no folder to pick.
Closing the window leaves the router working in the tray.

## What the first window does

1. **Opens from the tray** ("Open Fresing ToolBox", and a click on the tray icon) and from the Start menu. One
   window; a second start brings it to the front. Closing it keeps the tray app running.
2. **The bar** (screen 2): the Ft mark, **Tools**, a tab per open tool, **+** to open one, the jobs pill (the running
   job with its progress; a click shows the latest jobs), Settings, and Windows' own buttons. Ctrl+Tab and Ctrl+1…9
   switch tabs.
3. **Tools** (screen 1): the profile's tools in its order, web tools and programs alike, with their state (open,
   running, coming, not on this PC → "Get it"); the user's own routes from the router (programs, websites); the
   Toolbox folder; the latest jobs.
4. **A web tool in a tab** (screens 2, 3): its real web address, its own storage, kept loaded while another tab is
   shown. It may only show its own site; any other link opens in the browser. A tool of the profile marked
   `toolbox_folder` gets the Toolbox folder without a picker (trial 1.1).
5. **A program in a tab** (screen 5): Fresing Render is started, not shown inside. Its tab shows what the Toolbox
   folder says about it (running or not, its inbox, the job's progress) and "Show Fresing Render".
6. **Jobs** (screen 4): everything the router and the tools hand over, with progress, "Stop", "Open in …",
   "Show in folder" – the full form of 0007's tray list.
7. **Drops** (screen 7, trial 1.4): a file dropped on the bar or the Tools page, on the strip "Open with…" that shows
   while a file is dragged over a tool, or on a tool that does nothing with files, opens the router's popup (0006). A
   file dropped on a tool that takes files goes to that tool, as in a browser.
8. **Settings → Profile** (screen 6), read only: the look and the tool set, so the place where a customer's profile
   will one day show is there. Settings also holds what the tray has today (language, start with Windows) and the
   routes.

## What it leaves out

Everything for customers and other companies: other profiles, other logos and colours, administrator settings, a
catalogue of tools, a routes file shared by a team, locking the tool set. Two tools side by side. A copy of web tools
kept by the window for offline use (House Planner has its own, see below). macOS and Linux.

## How it is built (from the trials)

- **The same app as the router** (`docs/step-b-router.md`): Electron, plain JavaScript, no build step. The window is a
  `BaseWindow` with **one `WebContentsView` per tab** plus one for the window's own pages (bar, Tools, Jobs,
  Settings, from files in the app). New files under `app/window/`; the router's files change only where the tray
  menu opens the window and where a drop hands over to the popup.
- **The profile** (`profile/profile.schema.json`, Fresing's own `profile/fresing/profile.json`): one file inside the
  app, read at start and checked against the schema; a broken profile is a test failure, not a crash at the user's.
  The window's own pages take every colour from it (CSS variables), the tiles and their order too. Not part of the
  shared format: nothing in it is read by another tool. A tool of the profile is matched with its manifest in the
  Toolbox folder by its id (state, the program to start, the types it takes).
- **The tools' storage** lives in a folder of its own, `session.fromPath(…)`, **not** in the app's data folder:
  `package.json` has `deleteAppDataOnUninstall: true`, so an uninstall would delete the houses saved in House
  Planner inside the window. Trial 1.2 deleted the app's data folder between two starts and the made-up house was
  still there. All tools share this one storage; each web address keeps its own part, as in a browser.
- **The Toolbox folder for a web tool** (trial 1.1, Linux and Windows, Electron 45.2.3): a preload in the tool's tab
  replaces `showDirectoryPicker` for the one call the format makes, `{ id: 'toolbox' }` (the format's `pick()` and
  House Planner both ask this way). The window then puts the real folder into the page as a **drop** made through
  Electron's own DevTools link (`Input.dispatchDragEvent` with the folder's path); the page receives an ordinary
  folder handle named `Toolbox`, without its path, exactly what a picker gives. The session's permission handlers say
  yes to that folder and everything inside it, for the profile's tools only: after a restart the remembered handle
  is `granted` without a click. Any other picker call opens the real Windows picker; a page that is not a tool of
  the profile gets nothing from the window. A folder the user picks himself there (House Planner's backup folder
  does this, `src/backup.js`) must be allowed for that run, as Chrome does – the trial refused every other folder,
  so A2 changes that rule and tests it (a native picker could not be driven in the trials: a guess until then). Fallback if a future Electron breaks the drop: let the real picker open
  once, with the permission handler accepting only the Toolbox folder – one pick ever instead of none.
- **Real address or a copy** (trial 1.3): the tab opens the **real address**. House Planner's own service worker keeps
  it working without the site, also after a restart of the window, and it shows its own "A new version is ready"
  bar when the site has one (measured with a local copy; the real address was checked online and offline on
  GitHub's machines). A copy shipped with the app would never update by itself, would have another origin
  (`file://`) and so other storage – the houses would not be there. Copies are only right for **documents**, such
  as Fresing Render's exported 3D pages: those open in a tab from the file, read only, no Toolbox folder.
- **Drops** (trial 1.4, Linux and Windows): the window's own pages send every dropped file's path to the router; a
  tool tab's preload shows the strip while files are dragged over it, takes a drop on the strip for the router, lets
  the page have every other drop, and sends the router a drop the page ignored. The window can also **drop a file
  into a tool for the user** (the same DevTools drop with a file): a website route can open in a tab and get its
  file without dragging by hand – a browser cannot do that.
- **Safety:** tabs run sandboxed with context isolation; a tab cannot leave its own web address; new windows and
  other links go to the browser (only `https://`); every permission is refused except the folder rule above and a
  short list (fullscreen, clipboard write). The preload's helper answers only the main frame of a profile tool.
- **Tests** in the existing way (CLAUDE.md section 8): Playwright drives the app; a stand-in tool page with the
  format's `toolbox-folder.js` checks the folder (as `trials/1-folder`); the profile is checked against its schema
  with broken copies (as `profile/check.py`); Windows on GitHub's machine.

### Known limits (guesses until a build task shows otherwise)

- A real drag from Windows Explorer was not tried: the trials drop through the renderer's own drop path, which a real
  drag also ends in. To check in the first build task on GitHub's Windows machine and on the owner's PC.
- Memory: every open tab is a browser process; House Planner with a 3D view may take several hundred MB. Not measured.
- "Show Fresing Render" (bringing another program's window to the front) is not tried; Windows limits it. Fallback:
  start the program again, which brings its open window up when it allows one copy only (Fresing Render's own
  behaviour, not checked).
- A web tool **without** a service worker does not work offline in the window either; the Fresing Viewer is planned
  to work offline after its first visit (Fresing Render's task 0269), the bolted-joint calculator is not made yet.

## Tasks (lane Window, one after the other)

The first one needs none of 0007–0009. It touches `app/main.js` (the tray menu) and `package.json`, like 0006 and
0012, so it starts **after 0006 and 0012 are merged**; until then only the lead's planning goes on in this lane.

| No. | Title | Done when | Model · effort |
| --- | --- | --- | --- |
| A1 | **The window and the profile**: `BaseWindow` from the tray, the bar with tabs, Tools from the profile (schema check, broken copies refused), web tool tabs on their real address with the navigation lock and default-deny permissions, the tools' storage outside the app's data (survives uninstall), Settings → Profile read only | House Planner opens in a tab on GitHub's Windows machine and on the owner's PC; a made-up house saved in it is still there after an uninstall and reinstall | Opus · High |
| A2 | **The Toolbox folder for web tools**: the picker answer (preload + DevTools drop), the permission rule (Toolbox folder only, kept across restarts; any other folder the real picker, asked again each run), House Planner's "Connect" without a picker, tested with the format's `toolbox-folder.js`; independent review of the rule | House Planner's public build, opened in the window on the owner's PC, sends a house to Fresing Render without picking a folder, also after a restart | Opus · High |
| A3 | **Drops and handing over in the window**: drops on the bar, Tools, the strip and ignored drops go to 0006's popup; a website route opens in a tab and gets its file dropped in (if the owner says yes, question 3); a real Explorer drag on Windows | on the owner's PC a `.step` dropped on House Planner's tab via the strip opens the popup and lands in Fresing Render | Opus · Medium |
| A4 | **Jobs and programs in the window**: the Jobs page and the jobs pill (from 0007's job list), the program tab for Fresing Render (state from `alive.json` and the job's `status.json`, Start, Show), documents (exported 3D pages) opened from a file | a bake sent from House Planner shows its progress in the pill, the Jobs page and Fresing Render's tab, and the result is offered back | Opus · Medium (waits for 0007) |
| A5 | **Review and the owner's test**: independent review of the window's boundaries (permissions, the folder rule, navigation, preloads, the tools' storage on uninstall), findings fixed or listed; the owner's test list click by click | the review is done and the owner has run the list on his PC | Opus · High (review), then the owner |

## For the lead

**Format changes the window needs: none.** One small wish for a later version of `FORMAT.md` section 9: say that a
web tool asks for the folder with `showDirectoryPicker({ id: 'toolbox', … })` (the reference code's `pick()` does
already), because the window recognises the call by that id. A tool that asks another way still works – it just gets
the ordinary picker.

**For task 0012 (running now):** `deleteAppDataOnUninstall: true` is fine for the router today, but the window's
tools' storage must not live in the app's data folder (A1 keeps it outside). If 0012 adds anything that deletes more
on uninstall, it should leave that folder alone.

## Questions for the owner

1. **Where do your houses live?** House Planner inside the window keeps its own saved houses; they are not the ones
   in Edge (the same address in a browser sees none of them – trial 1.2).
   - **a) In the window from now on** (proposed): move your houses once with House Planner's own export / import;
     after that you use House Planner in the window. Costs one move; Edge's copy becomes the old one.
   - **b) Keep using Edge for House Planner**; the window's House Planner tile opens Edge. Costs: no folder without
     picking, no drops into it from the window, two places to look.
   - **c) Both, separately.** Costs: two sets of houses that drift apart – not advised.
2. **Two tools at once: tabs (proposed) or side by side?** Tabs keep every tool whole and fit 1024 px; side by side
   needs a wide screen and makes House Planner cramped. Side by side later costs one more task.
3. **A website route (a web page you added in "Open with"): in a tab of the window, or in your browser?**
   - **a) In a tab** (proposed): the window drops the file into the page for you. Costs nothing extra (part of A3);
     the page's own storage is then the window's, not Edge's.
   - **b) In your browser** (as the router does now): you drag the file in by hand.
4. **When you close the window**, should the router stay in the tray (proposed, as today), or should closing the
   window quit Fresing ToolBox? Staying costs nothing and keeps jobs and drops working.
5. **Fresing Render's exported 3D pages:** open them in a tab of the window (proposed: read only, like a document), or
   in Edge as today? A tab costs a small part of A4; Edge costs nothing.

## The owner's answers (30 Nov 2026)

1. **a) In the window from now on.** He moves his houses once (export in Edge, import in the window) and turns on
   House Planner's backup folder in the window (A1, A2 = tasks 0014, 0015).
2. **Tabs now; side by side later** as its own task A6, after he has used the window (not written yet).
3. **Both, per route:** a switch "Open in: the window / your browser" on each website route, set when adding it and
   changeable in Settings → Routes; default the window (A3 = 0016).
4. **A setting, "Keep Fresing ToolBox running when the window is closed", on by default**, in the first-start guide,
   in Settings and as a check item in the tray's right-click menu (A1 = 0014); with it off, closing while a job runs
   asks first (A4 = 0017).
5. **A setting, default a tab in the window**, with "Open in browser" on each such tab (A4 = 0017).
