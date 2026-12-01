# 0016 – Step A, A3: drops and handing over in the window

**Who:** worker · **Status:** waiting – for 0015 · **Lane:** Window
**Repository it changes:** `Fresing-nl/ToolBox` · **Branch:** `task/0016-window-drops`, from `main` after 0015 is merged
**Started by:** (chat / date) · **Model:** Opus · Medium · **Merge:** worker merges

## Goal

A file dropped anywhere on the window reaches the right tool, and a website route can open inside the window with its
file dropped in for the owner – or in his browser, as he chooses per route.

## Background

- **Read first:** `docs/step-a/plan.md` (point 7 of "What the first window does", "Drops" in "How it is built"),
  screen 7, trial 1.4 (`docs/step-a/trials/4-drop/` and its result). Task 0006 (`tasks/0006-popup-and-routes.md`,
  `app/routes.js`) for the popup and the routes.
- **Drops:** a file dropped on the bar, the Tools page, the strip "Open with…" (shown while a file is dragged over a
  tool) or on a tool that ignores it, goes to 0006's popup. A file dropped on a tool that takes files goes to that
  tool, as in a browser.
- **The owner's answer Q3 (30 Nov 2026): each website route gets a switch "Open in: the window / your browser".**
  - Chosen when the route is added (0006's **Add a route… → A website**) and changeable later in **Settings → Routes**.
  - **Default: the window.** A route saved before this version (without the field) counts as the window too.
  - In the window: the page opens in a tab at its address and the window **drops the file into it** for the owner
    (the same DevTools drop as A2, with a file). The tab follows the window's safety rules; a route is not a profile
    tool, so it **never gets the Toolbox folder**. Its storage and sign-in are the window's, not Edge's – say so in
    one line under the switch (the owner signs in once more there).
  - In the browser: as today (0006) – the browser opens, the owner drags the file in by hand.
  - The route settings file stays the router's own (not the shared format); a missing or wrong field is read safely.
- **Not tried yet:** a real drag from Windows Explorer (the trials dropped through the renderer). Check it on GitHub's
  Windows machine as far as it can be driven, and put it in the owner's test.

## The work

1. Drops on the bar, Tools, the strip and ignored drops → 0006's popup; drops on a tool that takes files → the tool.
2. The route switch in Add a route and Settings → Routes; the setting stored and read safely; tests for both values
   and for an old route without it.
3. A website route in a tab: open, drop the file in, no Toolbox folder, navigation lock.
4. Tests (CLAUDE.md section 8); every new text in `en.json`.
5. Release the next version as a draft; the owner's steps below.

## Done when

- [ ] On the owner's PC a `.step` dropped on House Planner's tab via the strip opens the popup and lands in Fresing
      Render (owner's test)
- [ ] A website route set to "the window" opens in a tab with its file dropped in; set to "your browser" it opens the
      browser; an old route opens in the window
- [ ] A real Explorer drag checked (on GitHub's Windows machine as far as possible, and in the owner's test)
- [ ] Tests added; all tests pass, also on GitHub (Linux and Windows)
- [ ] Windows-only code reviewed by a helper chat that did not write it
- [ ] Steps for the owner, click by click
- [ ] Report below filled in

## Not in this task

Jobs, programs, documents (0017). The folder rule of 0015 (only reuse it). The shared format.

---

## Report (filled in by the chat that did the task)

**Chat / date:**

**What changed:**

**Tested and measured** (name the machine, the browser, the version):

**Open points / follow-up tasks:**
