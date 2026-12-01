# 0018 – Step A, A5: review of the window and the owner's test

**Who:** worker (review), then owner · **Status:** waiting – for 0017 · **Lane:** Window
**Repository it changes:** `Fresing-nl/ToolBox` · **Branch:** `task/0018-window-review`, from `main` after 0017 is merged
**Started by:** (chat / date) · **Model:** Opus · High · **Merge:** lead review before merge

## Goal

Someone who did not build the window checks its boundaries, and the owner runs one test list on his PC that covers
the whole window.

## Background

- The window was built in 0014–0017 by other chats. **This chat did not write it** – that is the point.
- The boundaries to check: permissions (default deny), the Toolbox-folder rule and the user's own folders (0015),
  navigation (a tab cannot leave its address; links to the browser only `https://`), the preloads (main frame of a
  profile tool only), website routes in tabs (never the folder, 0016), documents from files (0017), and the tools'
  storage on uninstall (must survive; 0014).
- The owner's answers of 30 Nov 2026 (end of `docs/step-a/plan.md`) are the behaviour to check against: houses in the
  window, tabs, the per-route switch, the close setting in three places, the documents setting.

## The work

1. Read the code of `app/window/` and the router's parts it touches; try to break each boundary above with tests
   (stand-in pages that try to navigate away, open windows, ask for permissions, reach the folder from a sub-frame or
   a route page).
2. Findings fixed on the branch with a test each, or listed with how bad they are and a proposed task.
3. **The owner's test list**: one list, click by click, covering 0014–0017, with what he should see at each step.

## Done when

- [ ] Every boundary above checked; findings fixed with a test or listed
- [ ] All tests pass, also on GitHub (Linux and Windows)
- [ ] The owner's test list in the report; the owner has run it on his PC
- [ ] Report below filled in; branch pushed for the lead

## Not in this task

New features. Side by side (A6, later). Customer profiles.

---

## Report (filled in by the chat that did the task)

**Chat / date:**

**What changed:**

**Tested and measured** (name the machine, the browser, the version):

**Open points / follow-up tasks:**
