# 0015 – Step A, A2: the Toolbox folder for web tools in the window

**Who:** worker · **Status:** waiting – for 0014 · **Lane:** Window
**Repository it changes:** `Fresing-nl/ToolBox` (read-only: `Fresing-nl/toolbox-format` at tag `v0.2`, `smholte/house-planner`)
· **Branch:** `task/0015-window-toolbox-folder`, from `main` after 0014 is merged
**Started by:** (chat / date) · **Model:** Opus · High · **Merge:** lead review before merge (a safety rule)

## Goal

House Planner inside the window finds the Toolbox folder by itself: "Connect" needs no folder picking, also after a
restart, and a house goes to Fresing Render without a single dialog.

## Background

- **Read first:** `docs/step-a/plan.md` "How it is built" → "The Toolbox folder for a web tool", and
  `docs/step-a/trials/1-folder/` with its result in `docs/step-a/trials/README.md` (trial 1.1: tested on Linux and
  GitHub's Windows, Electron 45.2.3). The trial's code is the starting point; build it properly into `app/window/`.
- **How it works:** a preload in the tool's tab answers `showDirectoryPicker({ id: 'toolbox' })` – the call the
  format's `pick()` and House Planner make – by dropping the real folder into the page through Electron's DevTools
  link (`Input.dispatchDragEvent` with the folder's path). The page gets an ordinary handle named `Toolbox`, no path.
  Only for tools of the profile marked `toolbox_folder`, only the main frame, only that folder and what is inside.
  Any other picker call: the real Windows picker. A page that is not a profile tool gets nothing from the window.
- **The owner's answer Q1 (30 Nov 2026):** his houses live in the window from now on. That makes House Planner's own
  **backup folder** (`src/backup.js` in `smholte/house-planner`) important: it is a folder he picks himself. It must
  work in the window. **Try to remember that permission across restarts for that tool**, as Chrome does after
  "Allow on every visit", if it can be done without widening the rule to other pages or other folders; if not, it is
  asked once per run – say plainly in the report which one you built and why.
- **Fallback** if a future Electron breaks the drop: the real picker opens once, the permission handler accepting
  only the Toolbox folder. Keep the trial's check as a test so an Electron update that breaks it shows red.
- **Independent review** (CLAUDE.md section 7): the folder rule and the permission handlers are reviewed by a helper
  chat that did not write them, before the branch goes to the lead.

## The work

1. The picker answer (preload + DevTools drop) for profile tools with `toolbox_folder`.
2. The permission rule: the Toolbox folder kept across restarts without a click; a folder the user picks himself
   (backup) as described above; everything else refused.
3. Tests with a stand-in tool page using the format's `toolbox-folder.js` (copied from tag `v0.2`, as `app/vendor/`
   does): connect without a picker, read and write a job, restart and still `granted`; a page outside the profile and
   a sub-frame get nothing; a second folder picked by the user follows the rule you built.
4. The helper's review; findings fixed or listed in the report.
5. Release the next version as a draft; the owner's steps below.

## Done when

- [ ] House Planner's public build, opened in the window on the owner's PC, sends a house to Fresing Render without
      picking a folder, also after a restart (owner's test)
- [ ] The backup folder works in the window; the report says whether it is remembered or asked once per run
- [ ] Tests added; all tests pass, also on GitHub (Linux and Windows)
- [ ] The folder rule reviewed by a helper chat that did not write it
- [ ] Steps for the owner, click by click, including **turning on House Planner's backup folder** in the window
- [ ] Report below filled in; branch pushed for the lead

## Not in this task

Drops (0016), jobs (0017). Any change to `Fresing-nl/toolbox-format` (the wish to name `{ id: 'toolbox' }` in
`FORMAT.md` section 9 goes to a later format task). Never `smholte/house-planner-dev`.

---

## Report (filled in by the chat that did the task)

**Chat / date:**

**What changed:**

**Tested and measured** (name the machine, the browser, the version):

**Open points / follow-up tasks:**
