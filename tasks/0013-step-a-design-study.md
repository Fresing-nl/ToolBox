# 0013 – Step A, the window: design study (findings, screens, plan – no app code)

**Who:** worker · **Status:** branch pushed, waiting for the lead's review · **Lane:** Window
**Repository it changes:** `smholte/ToolBox` (only `docs/step-a/` and this task file; read-only: `smholte/Fresing`,
`smholte/toolbox-format`, `smholte/house-planner`) · **Branch:** `task/0013-step-a-design-study`
**Started by:** worker chat, 29 Nov 2026 · **Model:** Opus · High · **Merge:** lead review before merge

## Goal

The owner sees what the Fresing ToolBox window will look like and how it works – as pictures he can click through
on GitHub – and the lead gets a plan of 3–6 build tasks, with the hard technical questions answered by trials, not
guesses.

## Background

- **Who step A is for (owner, 29 Nov 2026): Fresing internally first** – one workbench for the owner's own tools,
  in the Fresing look – **built so it can grow later** into a window Fresing gives its customers (for example with a
  Fresing machine: a fixed Fresing look and a tool set chosen per customer). Not now: other companies' logos and
  colours, administrator settings, a catalogue of tools, a shared routes file for a team.
  "Grow later" means: the look and the tool set come from **one profile file**, not from code; today there is one
  profile (Fresing's own). Nothing else is built for customers yet.
- **Same app as the router** (`docs/step-b-router.md`, "How it is built"): Electron, plain JavaScript, one app from B
  to A, no rewrite. The window is a new part of Fresing ToolBox, opened from the tray; the router keeps working when
  the window is closed.
- The whole idea, older: the design draft https://claude.ai/artifact/TR3VKEJmoCmfdZJKcvBWbe (the owner can open it;
  a worker may not be able to – do not rely on it). Where it and `toolbox-format/FORMAT.md` differ, `FORMAT.md` wins.
- **The tools today:** House Planner (a web app: `smholte/house-planner`, public – read how its page uses the
  Toolbox folder, and its "More tools" fold-down; **never** attach or clone `smholte/house-planner-dev`), Fresing
  Render (a native program, Blender-based – it is started, not shown inside), Fresing Viewer (a web tool the Fresing
  Render lead is designing now, their task 0269 – not built yet), Fresing Render's exported 3D page (an offline
  file), later the bolted-joint calculator (a web page). The format: `smholte/toolbox-format`, branch
  `task/0011-format-0.2` (0.2, being finished).
- **The look:** the Fresing brand – `smholte/Fresing` `brand/` (read-only; the brand specification, colours, type,
  the app marks Fr, Ft). Task 0004 worked from it for the Ft icon (`brand/` in this repository). New brand elements
  are not invented here: what the window needs and the brand lacks goes on a list for the Fresing lead (in the
  report; the ToolBox lead sends it).
- **The router** (tasks 0005, 0006, 0012) runs on branches now; read `tasks/0005-router-folder.md` on branch
  `task/0005-router-folder` for how the app talks to the Toolbox folder (the adapter `app/folder.js`).

## The work

1. **Trials of the hard questions** (small throw-away code in `docs/step-a/trials/`, each with a short result and the
   machine it ran on; run on GitHub's Windows machine where Windows matters):
   1. **A web tool inside the window gets the Toolbox folder without a folder picker.** House Planner, opened inside
      the window, uses the File System Access API (`showDirectoryPicker`) for the Toolbox folder. Can Electron hand a
      web page in a `WebContentsView` / `<webview>` the folder `%USERPROFILE%\Toolbox` – by granting the permission
      itself, or by answering the picker for it – so that the user never picks it, and only for that folder? What
      does the page see, and does the permission last across restarts? If not possible: the next best way, and what
      it costs the web tools.
   2. **Each web tool keeps its own origin and storage** (House Planner's saved houses stay where they are when the
      same page is opened in a browser – or say plainly that they don't and what that means for the owner).
   3. **Opening a tool's real web address inside the window** versus a copy shipped with the app: which works
      offline, which updates itself; what the owner's tools need.
   4. **A file dropped anywhere on the window** reaches the router's popup (0006) and from there the tool shown.
2. **Screens** (drawn as HTML pages in `docs/step-a/screens/`, plus a PNG of each made with Playwright, so the owner
   can look at them on GitHub without running anything; made-up content only):
   - the window's home: the tools as tiles (web tools, native programs, the router's recent jobs);
   - a web tool open inside (House Planner), with a tool bar to switch tools and the jobs at a glance;
   - two tools side by side, or tabs – pick one and say why;
   - the job list (waiting, working with progress, done, failed – what 0007 will show in the tray, here in full);
   - a native tool (Fresing Render): what the window shows when it starts it and while it works;
   - settings: the profile (look, tool set) shown read-only, so the "grow later" place is visible.
   In the Fresing look. 1280 × 800 and a narrow 1024 × 700 each. Say for every screen what is a guess.
3. **The profile file**: its fields (name, logo, colours, the tool set with each tool's address or program, the
   order), a JSON schema, and Fresing's own profile as the one example. Not part of the shared format (it is the
   window's own), unless a reason shows up – then it goes on a list for the lead.
4. **The plan** `docs/step-a/plan.md`, in the style of `docs/step-b-router.md`: what the first window does, what it
   leaves out (the customer and company parts), how it is built (from the trials), and **3–6 build tasks** with "Done
   when", each one the size of a worker task, the first one buildable without waiting for 0007–0009 where possible.
   Format changes the window needs: a list for the lead (none expected).
5. **Questions for the owner**, at most five, each with the choices and what each choice costs, at the end of the
   plan (the lead puts them to him).

## Done when

- [x] Trials 1.1–1.4 run, each with its result, where it ran, and what is still a guess
- [x] The screens as HTML and PNG in `docs/step-a/screens/`, a `README.md` there listing them in order
- [x] The profile schema and Fresing's profile in `docs/step-a/`
- [x] `docs/step-a/plan.md` with 3–6 build tasks and at most five questions for the owner
- [x] Brand needs listed for the Fresing lead (in the report)
- [x] Report below filled in; branch pushed (lead review before merge)

## Not in this task

- Any change to `app/`, `installer/`, `tests/` (0006 and 0012 are working there on their branches).
- `smholte/toolbox-format` and neighbours' repositories (read only, and never `smholte/house-planner-dev`).
- Building the window. Customer profiles, administrator settings, a tool catalogue.

---

## Report (filled in by the chat that did the task)

**Chat / date:** worker, Claude Code on the web, 29 Nov 2026. Branch `task/0013-step-a-design-study` (lead review
before merge). Start here: [`docs/step-a/README.md`](../docs/step-a/README.md) – all seven screens on one page.

**What changed** (only `docs/step-a/` and this file; nothing in `app/`, `installer/`, `tests/`):

- **Trials** `docs/step-a/trials/` – four small Electron programs with their results ([README](../docs/step-a/trials/README.md)):
  - **1.1 Toolbox folder without a picker: yes.** The tab's preload answers `showDirectoryPicker({ id: 'toolbox' })`
    (the format's `pick()` and House Planner ask exactly this); the window drops the real folder into the page
    through Electron's own DevTools link; the page gets an ordinary `Toolbox` folder handle, no path. Permission
    only for the profile's tools and only inside the Toolbox folder; after a restart `granted` without a click. Other
    picker calls and other pages get the real picker.
  - **1.2 Own storage per tool: yes in the window, not shared with Edge.** A house saved in the window is not in the
    same address opened in Edge (and the other way round). **Found:** `package.json` has
    `deleteAppDataOnUninstall: true` – the window's tools' storage must therefore live in a folder of its own
    (`session.fromPath`); the trial deleted the app's data folder between two starts and the house survived.
  - **1.3 Real address, not a copy.** House Planner's own service worker keeps it working with the site gone, also
    after a restart, and shows its own update bar for a new version. A one-file copy never updates and has other
    storage (`file://`); copies only for documents (Fresing Render's exported 3D pages).
  - **1.4 Drop anywhere: yes.** The bar, the strip "Open with…" shown while dragging over a tool, and a tool that
    ignores files all hand the file's path to the router; a tool that takes files gets them as in a browser. The
    window can also drop a file into a tool for the user (a website route in a tab gets its file without dragging).
- **Screens** `docs/step-a/screens/` – seven HTML pages with PNGs at 1280 × 800 and 1024 × 700 (home, House Planner
  in a tab with the jobs at a glance, tabs and why, the job list, Fresing Render as a program, Settings → Profile, a
  drop with the popup); each says what is a guess. House Planner is its real public build with the made-up example
  house. Chose **tabs** over side by side (reason on screen 3).
- **Profile** `docs/step-a/profile/` – `profile.schema.json`, Fresing's `fresing/profile.json` with its files, and
  `check.py` (the example valid; 11 broken copies refused).
- **Plan** `docs/step-a/plan.md` – what the first window does and leaves out, how it is built (from the trials), five
  build tasks A1–A5 (A1 needs none of 0007–0009, but starts after 0006 and 0012 are merged: same `main.js` and
  `package.json`), notes for the lead, **five questions for the owner**.

**Tested and measured** (name the machine, the browser, the version):

- Electron 45.2.3 throughout. **Web machine:** Claude Code on the web, Linux 6.18, Xvfb, Chromium 1243 (Playwright)
  for the browser comparison; House Planner built locally from `smholte/house-planner` `5907d83` (github.io is not
  reachable from it). **GitHub Windows:** `windows-2025`, Windows 10.0.26100, the runner's real home folder, Edge;
  House Planner at its real address and from a local build. **GitHub Linux:** `ubuntu-24.04`, real address. All
  checks of 1.1–1.4 passed on all three (tables in the trials README; runs 46316012985 and 46316295265 of the
  workflow `step-a-trials`, which lived on the branch only and is removed again).
- Page loads of House Planner (loadURL only): first visit 0.25–1.1 s, a restart without the site 0.16–0.27 s.
- Not tested, said as guesses in the plan: a real drag from Windows Explorer; the real Windows folder picker (cannot be
  driven); memory of several open tabs; bringing Fresing Render's own window to the front.
- After the last Windows run one line of trial 1.3 changed (how the one-file copy's address is written, for Windows);
  that was run again on the web machine only.

**Open points / follow-up tasks:**

- **Brand needs, for the Fresing lead** (this chat could not read `smholte/Fresing`: attaching it was refused in this
  session; the look comes from Fresing Render's public landing page, palette A, as task 0004 did):
  1. App marks for **Fresing Viewer** and the **bolted-joint calculator** (the F + initial rule) – the screens use grey
     placeholders "Fv" and "Bj".
  2. **House Planner's icon** is outside the F-mark family: keep it, or does it get a Fresing mark?
  3. **State colours** for an app: failed and waiting are not in palette A (stand-ins `#B3261E` red, `#A86B00`
     amber).
  4. Are the landing page's elements right for an **app window** too: the cut-corner main button, the mono labels,
     IBM Plex shipped inside the app (SIL OFL)?
  5. A rule for the **logo on the dark bar** (smallest height, clear space); the screens show it only in Settings.
- **For the lead / task 0012:** the window's tools' storage must not be where the uninstaller deletes
  (`deleteAppDataOnUninstall`); A1 keeps it outside the app's data folder.
- **Format:** no change needed. Wish for a later `FORMAT.md` section 9: name `showDirectoryPicker({ id: 'toolbox' })`
  as the way a web tool asks, since the window recognises that id.
- A2 must allow a folder the user picks himself in the real picker (House Planner's backup folder); the trial refused
  every other folder.
- The first build task keeps trial 1.1 as a test, so an Electron update that changes the dropped-folder behaviour
  shows red.

## Lead review (29 Nov 2026)

**Approved and merged into `main`** by the lead. Trials, screens, profile and plan as asked; every guess is named.
The five questions went to the owner; the brand needs to the Fresing lead (lead post, 29 Nov). A1–A5 become tasks
0014–0018; their files are written when the owner has answered, and A1 starts after 0006 and 0012 are merged. The
format wish (name `showDirectoryPicker({ id: 'toolbox' })` in section 9) is kept for format 0.3.
