# 0017 – Step A, A4: jobs, programs and documents in the window

**Who:** worker · **Status:** waiting – for 0016 and for 0007 (jobs in the router) · **Lane:** Window
**Repository it changes:** `Fresing-nl/ToolBox` · **Branch:** `task/0017-window-jobs-and-programs`, from `main` after
0016 and 0007 are merged
**Started by:** (chat / date) · **Model:** Opus · Medium · **Merge:** worker merges

## Goal

The owner follows every job in the window – the pill in the bar, the Jobs page and Fresing Render's tab – and opens
Fresing Render's exported 3D pages in a tab or in Edge, as he chooses.

## Background

- **Read first:** `docs/step-a/plan.md` (points 5 and 6 of "What the first window does", "Known limits"), screens 4
  and 5, and task 0007's report for the router's job list (the window shows the same list in full; it does not keep
  a second one).
- **Programs:** Fresing Render is started, not shown inside. Its tab shows what the Toolbox folder says (running or
  not from `alive.json`, its inbox, the job's progress from `status.json`), **Start** and **Show Fresing Render**.
  Bringing another program's window to the front is not tried (Windows limits it); fallback: start it again, which
  brings its open window up if it allows one copy only – check and report.
- **The owner's answer Q5 (30 Nov 2026): exported 3D pages – a setting "Open Fresing Render's 3D pages in: the window
  / your browser", default the window**, in Settings. In the window a page opens in a tab **from the file**, read
  only, no Toolbox folder, no network beyond what the page itself loads (check what it loads and report). Each such
  tab has an **"Open in browser"** button for once.
- **The owner's answer Q4, the part for this task:** when "Keep Fresing ToolBox running when the window is closed" is
  **off** and a job is still running or waiting, closing the window **asks first** ("A job is still running. Quit
  anyway?" – the exact text in `en.json`), because quitting stops the router's part of it.
- **The brand rules for states** are in `tasks/0014-window-and-profile.md` (Background): failed Signal Red, waiting
  Slate, amber only when the user must act, **always the state word**.

## The work

1. The jobs pill and the Jobs page (screen 4) from 0007's job list: progress, **Stop**, **Open in …**, **Show in folder**.
2. The program tab for Fresing Render (screen 5).
3. Documents: the setting, the tab from the file, "Open in browser".
4. The close warning when the setting is off and a job runs.
5. Tests (CLAUDE.md section 8); every new text in `en.json`.
6. Release the next version as a draft; the owner's steps below.

## Done when

- [ ] A bake sent from House Planner shows its progress in the pill, the Jobs page and Fresing Render's tab, and the
      result is offered back (owner's test)
- [ ] An exported 3D page opens in a tab by default, in the browser with the setting changed, and "Open in browser"
      works from the tab
- [ ] Closing with the setting off and a job running asks first
- [ ] Tests added; all tests pass, also on GitHub (Linux and Windows)
- [ ] Windows-only code reviewed by a helper chat that did not write it
- [ ] Steps for the owner, click by click
- [ ] Report below filled in

## Not in this task

The router's job handling itself (0007). The folder rule (0015) and drops (0016) beyond reusing them.

---

## Report (filled in by the chat that did the task)

**Chat / date:**

**What changed:**

**Tested and measured** (name the machine, the browser, the version):

**Open points / follow-up tasks:**
