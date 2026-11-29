# 0006 – The popup and routes: Open with, Always use, Add a route

**Who:** worker · **Status:** running · **Lane:** Router
**Repository it changes:** `smholte/ToolBox` · **Branch:** `task/0006-popup-and-routes`, **made from
`task/0005-router-folder`** (not from `main`: 0005 waits for the format's `v0.2` tag)
**Started by:** worker chat, 29 Nov 2026 · **Model:** Opus · High · **Merge:** worker stops at a pushed branch (see "Merge")

## Goal

The owner drops a file on Fresing ToolBox and it asks which tool or program should open it: the format's tools that
take that type, his own routes (a program on his PC such as Inventor, or a website), with a tick box "Always use this
for STEP models". He picks one and the file opens there. Next time it opens at once, with a small note to change it.

## Background

- The plan: `docs/step-b-router.md`, "What the first version does" points 3–7. This task is row 0006; jobs that are
  followed, started tools, the job list and results coming back are 0007; Explorer's "Open with" / "Send to" and
  updates are 0008.
- **Build on 0005's branch.** It has the folder adapter (`app/folder.js`), the router's tool folder
  (`app/toolbox.js`), the type found by content (`detectType` of the format's `toolbox-folder.js`, copied unchanged
  into `app/vendor/toolbox-format/`), the list of tools read fresh at every drop, and the drop window that shows
  type, note and "Tools that take it". Read its report (`tasks/0005-router-folder.md` on that branch) first.
- The format copy on 0005's branch is from `task/0011-format-0.2` at `8cd350b`. **Do not re-copy** in this task; the
  copy from the `v0.2` tag happens when 0005 is continued.
- Routes and settings are the router's own (its app-data folder, `app/settings.js`), **not** part of the shared
  format. Nothing in `toolbox-format` changes.
- The owner is not a programmer and uses Autodesk Inventor and Fusion: picking `Inventor.exe` deep under
  `C:\Program Files\Autodesk\…` by hand is not a fair ask. Offer what Windows already knows.

## The work

1. **Routes, stored.** A route is one of: a **tool** of the format (its id), a **program** (its path, and its name
   to show), a **website** (an `https://` address and a name). Stored in the router's settings, with a default route
   per type. The **type key is the type found by content** (`step`, `hpscene`, or `ext:xyz` for one the format does not
   know), not the file name's extension: an IFC named `.step` is not a STEP model. A settings file that is damaged
   or from an older version still loads (as `settings.js` does today); routes to a tool that is gone, or a program
   whose file is gone, are shown greyed with "not found", never silently dropped.
2. **The popup.** After a drop (or the file chooser), when the type has **no default route**: the choices, in this
   order – the format's tools whose manifest accepts the type (from the list 0005 reads), the user's own routes for
   this type, then **Add a route…**. A tick box "Always use this for <type name>". Cancel leaves everything as it
   was. Where it lives (in the drop window, or a small window of its own) is the worker's choice; it must fit at
   125 % and 150 % Windows scaling and be usable with the keyboard alone (arrows, Enter, Esc).
3. **A default route** opens the file at once, and the drop window shows one line: "Opened in Inventor · Change".
   **Change** opens the popup with the current choice marked; un-ticking "Always use" removes the default. A tray
   menu item **Routes…** lists the defaults and own routes, each with Remove.
4. **Add a route…**:
   - **A program on this PC**: first the programs **Windows already lists for this file's extension** (the
     "Open with" list: the registry's `OpenWithProgids` / `OpenWithList` for the extension, for the user and for the
     machine, resolved to a program and its display name), then **Browse…** for any `.exe`. Windows only; on Linux
     only Browse (tests).
   - **A website**: name and address; only `https://` accepted.
   - A **tool** of the format needs no adding: every tool in the folder that takes the type is offered anyway.
5. **Handing over** (what "open" means per kind):
   - **A tool of the format:** send the file as a job to it with the format's `send()` (through 0005's adapter), with
     the tool's first action that accepts the type, **without** `return` (results coming back are 0007). The drop
     window says "Sent to Fresing Render" – nothing more yet (following the job is 0007). A tool with more than one
     action for the type: the popup lists each action as its own choice ("Fresing Render – Import STEP").
   - **A program:** start it with the file's path as its one argument, detached, no shell (no `cmd /c`, no quoting
     by string-joining: pass an argument list). A path with spaces, capitals, `&`, `^`, `%`, non-ASCII letters must
     arrive whole (test it).
   - **A website:** open the address in the default browser, and show the file in the drop window as an item the
     user can **drag** into the page (Electron's `startDrag`), with one line saying why ("A web page cannot be handed
     a file; drag it in"). The router never uploads anything.
6. **Texts:** every new text in `app/lang/en.json` first (`tests/texts.test.js`).
7. **Tests** (CLAUDE.md section 8), new behaviour each with a test:
   - units: route storage (save, load, damaged file, gone tool, gone program), the type key (content wins over name).
   - `app.test.js` through Playwright: a dropped `sample-part.step` with the samples' tools offers Fresing Render; a
     program route added with Browse (a small test program that writes the arguments it got to a file) opens the
     file; "Always use" then opens at once with the note; Change; Routes… → Remove; a website route opens a stub
     instead of a real browser (a test hook, like the existing `FRESING_TOOLBOX_*` hooks, that does nothing unless
     set) and shows the drag item; a job sent to a tool passes the format's checker (`tests/format-checker/`).
   - `tests/windows/`: the same against the installed app on GitHub's Windows machine, plus the "Open with" list read
     from the registry (the test writes a made-up program and ProgID under `HKCU\Software\Classes` for a made-up
     extension, and removes them after), and a path with spaces and `& ^ % é` handed to a program whole.
8. **Independent review** of the Windows-only code (the registry reading and the program start) by a helper chat
   that did not write it (CLAUDE.md section 7). Findings fixed or listed in the report.
9. App version **0.3.0** in `package.json` (0005 makes 0.2.0). `README.md` and `CLAUDE.md` section 3 (new files).

## Done when

- [ ] A dropped `.step` offers Fresing Render (when its manifest is in the folder) and a program route such as
      Inventor, and opens in the one picked; "Always use" opens it at once next time – shown on GitHub's Windows
      machine against the installed app.
- [ ] Tests added; all tests pass, also on GitHub (Linux and Windows)
- [ ] Windows-only code reviewed by a chat that did not write it
- [ ] Steps for the owner to test on his PC, click by click (in the report; he runs them after 0005 and this task are
      merged and released)
- [ ] Report below filled in

## Merge

This branch stands on `task/0005-router-folder`, which cannot merge before the owner tags `v0.2`. So: finish, push
the branch, **stop** ("WAITING FOR `v0.2`" in the report), and set this task to "done on its branch" in `TASKS.md`.
After the tag, the next chat in the Router lane continues 0005 (copy from the tag, the marker rule of 0011 round 3,
merge, release 0.2.0), then merges `main` into this branch, runs the tests, merges it and releases 0.3.0. If 0005
is continued while this task still runs, that waits until this task has pushed (one chat per lane).

## Not in this task

- Following jobs, starting a closed tool, the job list, notifications, results that come back to the router (0007).
- Explorer's "Open with Toolbox" / "Send to", start with Windows changes, updates (0008).
- The installer, the uninstaller and the pinning guide: **task 0012 runs beside this one** (owner's OK, 29 Nov 2026),
  on its own branch from `task/0005-router-folder`. Where you both touch `app/main.js` (tray menu) or
  `app/lang/en.json`, add, do not rearrange, so the later merge is small.
- Any change to `smholte/toolbox-format` or to `app/vendor/toolbox-format/` (the copy is renewed in 0005).
- Neighbours' repositories.

---

## Report (filled in by the chat that did the task)

**Chat / date:**

**What changed:**

**Tested and measured** (name the machine, the browser, the version):

**Open points / follow-up tasks:**
