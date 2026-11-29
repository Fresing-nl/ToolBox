# 0013 – Step A, the window: design study (findings, screens, plan – no app code)

**Who:** worker · **Status:** running · **Lane:** Window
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

- [ ] Trials 1.1–1.4 run, each with its result, where it ran, and what is still a guess
- [ ] The screens as HTML and PNG in `docs/step-a/screens/`, a `README.md` there listing them in order
- [ ] The profile schema and Fresing's profile in `docs/step-a/`
- [ ] `docs/step-a/plan.md` with 3–6 build tasks and at most five questions for the owner
- [ ] Brand needs listed for the Fresing lead (in the report)
- [ ] Report below filled in; branch pushed (lead review before merge)

## Not in this task

- Any change to `app/`, `installer/`, `tests/` (0006 and 0012 are working there on their branches).
- `smholte/toolbox-format` and neighbours' repositories (read only, and never `smholte/house-planner-dev`).
- Building the window. Customer profiles, administrator settings, a tool catalogue.

---

## Report (filled in by the chat that did the task)

**Chat / date:**

**What changed:**

**Tested and measured** (name the machine, the browser, the version):

**Open points / follow-up tasks:**
