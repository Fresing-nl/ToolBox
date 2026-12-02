# Tasks

One file per task in `tasks/`. One running task per lane (CLAUDE.md section 3). Status: open – can start ·
waiting (for what) · running · done.

## Lane: Format (`Fresing-nl/toolbox-format`)

| No. | Title | Status | Who · model · effort | Branch |
| --- | --- | --- | --- | --- |
| 0001 | [Independent review of toolbox format v0.1](tasks/0001-independent-review-of-the-format.md) | done – 22 fixes as v0.1.1 ([pull request #1](https://github.com/Fresing-nl/toolbox-format/pull/1), merged by the lead 20 Nov 2026 as `cc0356c`, tagged `v0.1.1` by the owner the same evening); 29 rule findings → 0011 | worker · Opus · High | `task/0001-independent-review` |
| 0002 | Trial on the owner's PC – **done by the owner, 18 Nov 2026, Edge 157 on Windows, real folder**: round trip works (small and 100 MB: written in 0.5 s, back in 13 s with an 8 s stand-in bake); after a restart Edge keeps the folder but asks one click ("Allow again"), and after "Allow on every visit" asks nothing. Left: the same once in Chrome; the stand-in's "slowed down" line also fires for its own bake (a wrong message in `trial/`, for task 0001) | done, two small points left | owner + lead | – |
| 0010 | [Windows checks on the owner's PC (file names, long paths)](tasks/0010-windows-checks-on-the-owners-pc.md) | done – owner's output 20 Nov 2026, merged | worker · Sonnet · Medium, then owner | `task/0010-windows-checks` |
| 0011 | [Format 0.2: the rule problems the review found (P1–P29) and the neighbours' findings (P30–P32)](tasks/0011-format-0.2.md) | **done** – OKs from House Planner (29 Nov) and Fresing Render (30 Nov, its task 0418); merged as pull request #2 and **tagged `v0.2` = `7aa705c` by the owner, 30 Nov 2026**. Neighbours told (House Planner pin task 0052, Fresing Render re-pin 0437) | worker · Opus · High; round 2 Opus · Medium; round 3 Opus · High | `task/0011-format-0.2` |
| 0.3 | Wishes for format 0.3 (no task yet): Fresing Render – wording in 6.4 (`alive.json` never decides a job ended or was left; only the status), the 5-minute wait after a restart, a built-in type for its 3D page; 0013 – name `showDirectoryPicker({ id: 'toolbox' })` in section 9; the Fresing Viewer's list from its study 0269 (IGES, 3MF, video, HTML) | collecting – a task when 0269 sends its list | – | – |
| 0019 | [toolbox-format: the new addresses after the move to `Fresing-nl`](tasks/0019-format-new-addresses.md) (trial page's own address, links, its `CLAUDE.md`; no rule changes) | **done** – [pull request #3](https://github.com/Fresing-nl/toolbox-format/pull/3) merged by the owner 1 Dec 2026, trial address opened by him ("steps 1 to 3 done") | worker · Sonnet · Low; pull request, the owner merges | `task/0019-new-addresses` |

## Lane: Router (`Fresing-nl/ToolBox`)

On 29 Nov 2026 the owner allowed more than one worker at a time: 0006 and 0012 run side by side, each on its own
branch from `task/0005-router-folder`, touching different files. Otherwise one running task per lane still holds.

| No. | Title | Status | Who · model · effort | Branch |
| --- | --- | --- | --- | --- |
| 0003 | Plan step B: [docs/step-b-router.md](docs/step-b-router.md), with the owner's six answers | done (18 Nov 2026) | lead | – |
| 0004 | [The router's skeleton: tray app, drop window, installer, tests](tasks/0004-router-skeleton.md) | done – the owner's test on his PC passed (21 Nov 2026); three small findings → 0008 | worker · Opus · High | `task/0004-router-skeleton` |
| 0005 | [The folder: adapter for the format's code, the router's own manifest, the list of tools](tasks/0005-router-folder.md) | **done** (30 Nov 2026; report read and approved by the lead) – copied from tag `v0.2` (`7aa705c`), the marker rule and "try again" added, reviewed by a helper (8 points, fixed or listed); green on GitHub (Linux, Windows); merged into `main`; draft release 0.2.0 started. **Owner: test 0.2.0 on his PC** (steps in the task file's report) | worker · Opus · High | `task/0005-router-folder` |
| 0006 | [The popup and routes: Open with, Always use, Add a route (tool, program, website)](tasks/0006-popup-and-routes.md) | **done** (30 Nov 2026) – `main` merged in, "try again" for a held manifest added, green on GitHub (Linux, Windows against the installed app), merged into `main`; draft release 0.3.0. **Owner: test 0.3.0 on his PC** (steps in the task file's report) | worker · Opus · High; continuation Opus · Medium | `task/0006-popup-and-routes` |
| 0012 | [Installer and first start: uninstaller closes the app and removes its tool folder, Fresing pictures, a pinning guide with pictures](tasks/0012-installer-and-first-start.md) | **done** (1 Dec 2026) – `main` merged in (0005, 0006, the move), the old addresses changed in the app's files, version 0.4.0, green on GitHub (Linux, Windows against the installed app), merged into `main`; draft release 0.4.0 started. **Owner: test 0.4.0 on his PC** (steps in the reports of 0005, 0006 and 0012) | worker · Opus · Medium; continuation Opus · Medium | `task/0012-installer-and-first-start` |
| 0020 | [The owner's 0.4.0 findings: the guide comes forward with the drop window; a taller program list; the guide's promise of a drop on the icon](tasks/0020-owner-0.4.0-fixes.md) | **done** (2 Dec 2026) – guide comes forward with the drop window, program list shows 5+ rows, guide text fixed, version 0.4.1; green on GitHub (Linux, Windows), merged into `main`. **Owner: test 0.4.1** (steps in the report) | worker · Sonnet · Medium | `task/0020-owner-0.4.0-fixes` |
| 0007–0009 | Jobs · Windows integration and updates (with the owner's 0004 findings) · review and the owner's test list (listed in the plan) | waiting – each after the one before; its task file is written then. **For 0007 (owner's 0.4.0 test, 2 Dec 2026):** (1) Fresing Render closed → nothing happens: start it (its manifest's `start.program`, FORMAT.md 5; the plan: show the command and ask the first time); (2) it was open and took the job (its "Import now / Not now" panel), but stayed behind his other windows and nothing told him where to look – the drop window and a Windows notification say when the tool has taken the file; (3) see whether the router can let Windows hand the front to the tool right after his click. Fresing Render's own side (raise its window) asked in the lead post, 2 Dec. **For 0008 (same test):** he dropped a file on the Ft icon next to the clock – Windows refuses that for every program; give him an icon that does take a dropped file: a desktop icon (installer option), next to "Send to" | worker | – |

## Lane: Window (`Fresing-nl/ToolBox`)

Step A is for **Fresing internally first, built so it can grow later** into a window for Fresing's customers (owner,
29 Nov 2026).

| No. | Title | Status | Who · model · effort | Branch |
| --- | --- | --- | --- | --- |
| 0013 | [Step A, the window: design study – trials, screens, profile file, plan](tasks/0013-step-a-design-study.md) | **done** – approved and merged by the lead 29 Nov 2026; start at `docs/step-a/README.md`. Five questions to the owner; brand needs to the Fresing lead | worker · Opus · High | `task/0013-step-a-design-study` |
| 0014 | [A1: the window and the profile](tasks/0014-window-and-profile.md) | **done** (2 Dec 2026) – the window, tabs, Tools, Settings, the close setting, the profile checked; House Planner in a tab and its storage surviving an uninstall (GitHub's Windows machine); reviewed by a helper (11 findings fixed); `main` with 0020 merged in; version 0.5.0, draft release started. **Owner: test 0.5.0 on his PC** (steps in the report). Open: brand master not compared (`app/window/brand/SOURCE.md`) | worker · Opus · High | `task/0014-window-and-profile` |
| 0015 | [A2: the Toolbox folder for web tools](tasks/0015-window-toolbox-folder.md) | **open – can start** (0014 done) | worker · Opus · High | `task/0015-window-toolbox-folder` |
| 0016 | [A3: drops and handing over](tasks/0016-window-drops.md) | waiting – for 0015 | worker · Opus · Medium | `task/0016-window-drops` |
| 0017 | [A4: jobs, programs and documents](tasks/0017-window-jobs-and-programs.md) | waiting – for 0016 and 0007 | worker · Opus · Medium | `task/0017-window-jobs-and-programs` |
| 0018 | [A5: review and the owner's test](tasks/0018-window-review-and-owner-test.md) | waiting – for 0017 | worker · Opus · High, then owner | `task/0018-window-review` |
| A6 | Two tools side by side (owner, 30 Nov 2026: later, after he has used the window) | not written yet | – | – |

The owner's five answers (30 Nov 2026) are at the end of `docs/step-a/plan.md` and inside each task file.

## Waiting for the owner

- Test **Fresing ToolBox 0.5.0** (draft release) on his PC: install, the window, House Planner in a tab, moving the houses from Edge, the close setting – steps in the report of 0014. 0.5.0 includes 0.4.1's fixes.
- The draft release **Fresing ToolBox 0.4.1** (0020) can be skipped for 0.5.0, which has the same fixes; 0020's two checks can be done on 0.5.0.

- Optional: run the trial once in Chrome too – at its new address `https://fresing-nl.github.io/toolbox-format/trial/`.

## Done

| When | What | Where |
| --- | --- | --- |
| 2 Dec 2026 | Task 0014: the Fresing ToolBox window (step A1) – Fresing's tools from the profile, House Planner in a tab at its real address with its storage outside the app's data (survives an uninstall), Settings, "Keep running when the window is closed"; draft release 0.5.0 | `Fresing-nl/ToolBox` |
| 2 Dec 2026 | **The owner tested 0.4.0 on his PC** (Windows 11): install, pictures, pinning guide, icon next to the clock, popup, a program route (Chrome), a STEP file sent to Fresing Render (arrived in its "Import now" panel) – all worked. Two findings → 0020; one wish → 0007 | his PC |
| 1 Dec 2026 | Task 0019: the format repository's pages and texts point to the `Fresing-nl` addresses (pull request #3 merged by the owner) | `Fresing-nl/toolbox-format` |
| 1 Dec 2026 | Task 0012: installer and first start (uninstaller closes the app and removes its tool folder, Fresing pictures, the pinning guide) merged with 0005 and 0006; draft release 0.4.0 | `Fresing-nl/ToolBox` |
| 1 Dec 2026 | Moved from `smholte` to the organization `Fresing-nl` by the owner; the lead changed the addresses in the rules, the task list, the open task files and the window profile (Fresing Render's page now `https://fresing-nl.github.io/CAD-render-animation/`) | `Fresing-nl/ToolBox`, `Fresing-nl/toolbox-format` |
| 30 Nov 2026 | Task 0006: the popup and routes (Open with, Always use, Add a route: tool, program, website) merged; draft release 0.3.0 | `Fresing-nl/ToolBox` |
| 30 Nov 2026 | Task 0005: the Toolbox folder in the router on format `v0.2` (adapter, its manifest, the list of tools, the marker rule) merged; draft release 0.2.0 | `Fresing-nl/ToolBox` |
| 30 Nov 2026 | Task 0011: format 0.2 merged (pull request #2) and tagged `v0.2` = `7aa705c` by the owner; both neighbour leads told | `Fresing-nl/toolbox-format` |
| 21 Nov 2026 | Task 0004: the router's skeleton, installer 0.1.0 (draft release), icon A9; the owner's test on his PC passed | `Fresing-nl/ToolBox` |
| 20 Nov 2026 | Task 0010: Windows checks script, run by the owner; results in `toolbox-format/CLAUDE.md` | `Fresing-nl/toolbox-format` |
| 18 Nov 2026 | Toolbox format 0.1 written, reviewed by the leads of House Planner and Fresing Render, tagged `v0.1` (before these rules, by the planning chat) | `Fresing-nl/toolbox-format`, FORMAT.md section 13 |
| 18 Nov 2026 | Briefs to the leads of House Planner and Fresing Render for their side of step D | Fresing Render: its task 0217 |
| 18 Nov 2026 | Working rules, task list and template set up | this repository |
| 20 Nov 2026 | Pull request #1 of `toolbox-format` (v0.1.1) merged by the lead after a green re-run (one web test failed once: flaky, fixed in 0011) | `Fresing-nl/toolbox-format`, `cc0356c` |
| 20 Nov 2026 | `v0.1.1` tagged by the owner on `cc0356c`; House Planner and Fresing Render told through the lead post | `Fresing-nl/toolbox-format` |
| 20 Nov 2026 | Neighbours' findings added before the tasks start: 0010 W1 (`CLOCK$`, `COM²`, `COM³`, `LPT¹`, `LPT²`), 0011 P30–P32 and a wider P4 | `tasks/0010-…`, `tasks/0011-…` |
