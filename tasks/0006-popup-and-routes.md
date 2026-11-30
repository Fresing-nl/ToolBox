# 0006 – The popup and routes: Open with, Always use, Add a route

**Who:** worker · **Status:** done (30 Nov 2026) · **Lane:** Router
**Repository it changes:** `smholte/ToolBox` · **Branch:** `task/0006-popup-and-routes`, **made from
`task/0005-router-folder`** (not from `main`: 0005 waits for the format's `v0.2` tag)
**Started by:** worker chat, 29 Nov 2026 · **Model:** Opus · High; the continuation (merge `main` in, release 0.3.0) Opus · Medium · **Merge:** worker stops at a pushed branch (see "Merge")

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

- [x] A dropped `.step` offers Fresing Render (when its manifest is in the folder) and a program route such as
      Inventor, and opens in the one picked; "Always use" opens it at once next time – shown on GitHub's Windows
      machine against the installed app.
- [x] Tests added; all tests pass, also on GitHub (Linux and Windows)
- [x] Windows-only code reviewed by a chat that did not write it
- [x] Steps for the owner to test on his PC, click by click (in the report; he runs them after 0005 and this task are
      merged and released)
- [x] Report below filled in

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

**Chat / date:** worker chat (Claude Code on the web), 29 Nov 2026. Branch `task/0006-popup-and-routes`, made from
`task/0005-router-folder` (`5c193f5`). **State: WAITING FOR `v0.2`.** Done and green on GitHub (Linux and Windows,
against the installed app); not merged, as the Merge section says.

**What changed:**

- **The popup** (in the drop window, no window of its own; the window is now 440 × 460 points and is kept inside the
  screen's free area): after a drop or a file chosen with a click, when the file's type has no default route, *"Open
  <name> with"* lists, in this order, the tools of the Toolbox folder that take the type (by name; a tool with more
  than one action for it gets one choice per action, "Two Ways – Check"), the user's own programs and websites for
  the type, a default that is gone, and **Add a route…**; then *"Always use this for STEP model"* (for an unknown type
  ".xyz files"), **Cancel** and **Open**. Keyboard: arrows, Home/End, Enter, Esc, Tab to the tick box and buttons. A
  route that is gone (a tool no longer there or no longer taking the type, a program whose file is gone) is shown
  greyed with "not found" and cannot be opened; it is never dropped.
- **A default route** opens the file at once: *"Opened in tb-echo-args · Change"* / *"Sent to Fresing Render ·
  Change"*. **Change** opens the popup with that choice marked and "Always use" ticked; un-ticking it removes the
  default (picking the same choice again does not open the file a second time). The default is set only once the
  hand-over worked.
- **Tray menu → Routes…** (new item under *Open drop window*): "Always used" (type → route) and "Your programs and
  websites" (with the types they are for), each with **Remove**; removing a program removes the defaults that used it.
- **Add a route…**: *A program on this PC* – first the programs Windows lists for the file's extension (Windows
  only), then **Browse…** (an `.exe`); *A website* – a name and an address, only `https://`.
- **Handing over:** a tool gets a job through the format's `send()` (0005's adapter), with the chosen action, no
  `return`, the file's dropped name, title = the name; a program is started with the file's path as its one argument
  (argument list, no shell, detached, in the file's folder; the path must be absolute); a website opens in the
  default browser and the drop window shows the file as an item to **drag** into the page (Electron's `startDrag`),
  with the line "A web page cannot be handed a file; drag it in". Nothing is ever uploaded.
- **Routes are stored** in the router's settings file (`routes.own`, `routes.defaults`), keyed by the type found by
  content (`step`, `hpscene`, a tool's own type, `ext:xyz`), never by the name's extension. A damaged settings file or
  one from 0.2.0 still loads: what can be used is kept, the rest is left out.
- New files: `app/routes.js` (storage, choices, Routes…), `app/programs.js` (the "Open with" list, starting a
  program), `app/openwith.ps1` (the registry reading, Windows PowerShell 5.1, its rules written at its top),
  `tests/routes.test.js`. Changed: `main.js` (**only lines added**, as the owner asked because of 0012), `drop.*`,
  `preload.js`, `settings.js`, `toolbox.js` (`send()`, the full tool list for the routes), `en.json` (50 new keys; two
  existing texts changed because they said "handing it over comes later": `about.detail`, `drop.note`),
  `package.json` **0.3.0**, `README.md`, `CLAUDE.md` sections 3 and 8, the Windows job runs `routes.test.js`, the
  install test watches the registry keys the tests use. Test hook `FRESING_TOOLBOX_BROWSER` (a website's address is
  written to that file instead of opening the browser).
- **How Windows' "Open with" list is read** (`app/openwith.ps1`): ProgIDs from `Classes\<ext>\OpenWithProgids` (user
  and machine), the extension's own ProgID, `SystemFileAssociations\<ext>`, Explorer's `FileExts\<ext>` (UserChoice,
  UserChoiceLatest, OpenWithProgids); program names from `OpenWithList` (all three places); a ProgID through its
  default verb's command, a program name through `Applications\<name>` (not with NoOpenWith), else App Paths. Only a
  command that is the program and the file and nothing else is used (ToolBox passes the file as the one argument, so
  `-jar …`, `/dde` or a launcher's switches would not do what Windows does). Only an `.exe` on a fixed local drive.
  Name: FriendlyAppName, else the program's file description, else its product name, else its file name.

**Tested and measured:**

- Here (Linux container, Node 22.23, Electron 45.2.3, under Xvfb): `xvfb-run -a npm test` – 57 pass, 4 skipped
  (Windows only); icons up to date. The two scale tests also on a 1024 × 768 virtual screen.
- **GitHub, `ubuntu-24.04` and `windows-2025`** (Node 22, Python 3.12): **all green at the last commit `8d5330b`**
  (run 46315037674). On Windows: `routes.test.js` as plain Node, and `app.test.js` **against the installed app**
  (built, installed, tested, uninstalled, nothing left behind). Found there and fixed: GitHub's temporary folder has
  a short 8.3 name (the test compared paths in two spellings), and its screen is 1024 × 768 – centred, the window
  reached past the taskbar at 125 % (by 1 point: Windows rounds 460 to 461) and at 150 %; it is now kept inside.
- `tests/routes.test.js`: routes saved and read back; a 0.2.0 settings file and ten kinds of damage; a gone tool and
  gone program kept and marked; the popup's order; content wins over the name (an IFC named `.step` does not get the
  STEP default); https only (13 bad addresses); a program gets `…/Parts & Más/Bracket v2 & Co ^ 100% é.step` whole
  (a shell script on Linux; on Windows an `.exe` compiled by PowerShell's Add-Type, in a folder with spaces); a
  relative path is refused. **On Windows:** seven made-up programs registered under `HKCU\Software\Classes` and
  Explorer's `FileExts`/`App Paths` for a made-up extension `.tbsix`, every way the list reads (quoted and unquoted
  command, `REG_EXPAND_SZ` with `%TEMP%`, a named verb with its own name, OpenWithList, App Paths, an "@dll,-id" name);
  the five that should be listed are, with the right names, the command with `-jar` and the NoOpenWith one are not;
  **measured on GitHub's Windows Server 2025: 1.2–1.3 s** for the list (PowerShell's start). The keys are removed
  after and the test checks it.
- `tests/app.test.js` (Linux, and Windows against the installed app): a dropped `sample-part.step` with the samples'
  tools offers Fresing Render; Enter sends the job; **the format's checker passes the folder** with the job (also a
  second tool's second action); a program added with Browse (the dialog stood in for) opens the file with the awkward
  path; "Always use" → next time at once with the note; Change; un-tick; Routes… → Remove both; a website: `http://`
  refused, `https://` added, the browser stand-in gets the address, the drag item shows and hands the file to
  `startDrag` (stood in for: no mouse there); gone routes greyed, Cancel changes nothing; **125 % and 150 %** with
  eleven choices: window inside the screen's free area, every control inside the window, the list scrolls, keyboard
  only (arrows, Home/End, Enter, Esc, Tab, Space, Shift+Tab); **on Windows** Add a route shows the registry's
  programs and the one picked opens the file.
- Not tested: a real drag into a real web page (needs a mouse and a browser); real Inventor or Fusion; a real
  Windows display at 125 %/150 % (GitHub's has 1024 × 768; tested with Chromium's scale switch); the owner's PC.
- **Independent review** of the Windows-only code (registry reading, program start) by a helper chat that did not
  write it: 12 findings. **Fixed:** short 8.3 paths in the test (it failed on GitHub for that reason); commands with
  more than the file in them no longer listed, and only the default verb; ProgIDs and Applications looked up in
  HKEY_CLASSES_ROOT (user and machine merged) so a partial user key no longer hides the machine's; network drives not
  looked at by the script; no `-ExecutionPolicy Bypass`, and a list that cannot be read says so ("use Browse…");
  every registry read starts from nothing (PowerShell kept an old value after a refused read); an absolute path only
  (a relative one could read as a program's switch); the list tied to its file; `SystemFileAssociations` and
  `UserChoiceLatest` read; `C:foo.exe`-style paths refused; a program that needs administrator rights gets its own
  line; the install test watches the keys the tests write; more registry cases tested. **Listed, not changed:** see
  open points 3–5.

**Open points / follow-up tasks:**

1. **WAITING FOR `v0.2`.** After 0005 is continued (copy from the tag, merge, 0.2.0): merge `main` into this branch,
   run the tests, merge, start the release workflow for **0.3.0**, the owner's test below. 0012 also adds lines to
   `app/main.js` and `app/lang/en.json`: where both add at the same place, keep both.
2. **For 0007:** a tool gets the job whether it runs or not ("Sent to …" only); a closed tool is not started; no
   `return`. A file name the format refuses (e.g. starting with a space) cannot go to a tool: the drop window says to
   rename it. Only the first of several dropped files is handled.
3. A program route on a **network drive**: whether it is still there is checked when the popup is shown, in the
   app's main process; a share that does not answer could hold the app up for a while. The "Open with" list itself
   never looks at network drives.
4. A **console program** started from a route gets no window (detached). A program that asks for **administrator
   rights** is not started (no UAC question); the drop window says so.
5. Not read from the registry: 32-bit App Paths (`WOW6432Node`), the lists by kind of file (`PerceivedType`),
   `*\OpenWithList`. Old programs that read their arguments in the old Windows way get `?` for letters outside the
   PC's code page (that is those programs). The "file description" name is not tested (the test program has none).
6. **Inventor and Fusion are expectations, not results:** if Inventor registers its STEP command with more than the
   file in it, it is not in the list – then **Browse…** is the way (step 4 below says how).
7. Learned: Chromium on Linux **without a UTF-8 locale** drops a chosen file whose name has `é`; `tests/helpers.js`
   now starts the app with `LANG=C.UTF-8` there (GitHub's Linux has it already).

**Steps for the owner** (after 0005 and this task are merged and **0.3.0** is released; the chat that merges says when):

1. Install 0.3.0 the same way as 0.2.0: **github.com/smholte/ToolBox** → **Releases** → **Fresing ToolBox 0.3.0** →
   **Fresing-ToolBox-Setup-0.3.0.exe** → open it → **More info** → **Run anyway** → **Next** → **Install** →
   **Finish**. Right-click the **Ft** icon → **About Fresing ToolBox**: "Fresing ToolBox 0.3.0".
2. Drop a **STEP file** of yours on the drop window. You should see **"Open <your file> with"**, a list, and under it
   *Always use this for STEP model*, **Cancel**, **Open**. (If Fresing Render has already written its own folder in
   the Toolbox folder, "Fresing Render" is in the list.)
3. Press **Esc**: the popup closes, nothing opens.
4. Drop it again → click **Add a route…** → under **A program on this PC** you should see the programs Windows offers
   for STEP files. **Click Autodesk Inventor** (its name may read e.g. "Autodesk Inventor Professional"). If it is
   not in the list: click **Browse…** → go to `C:\Program Files\Autodesk\` → the Inventor folder → `Bin` →
   **Inventor.exe** → **Open**.
5. You are back in the list with Inventor marked. Tick **Always use this for STEP model** → click **Open**. Inventor
   opens your file; the drop window says **"Opened in … · Change"**.
6. Drop another STEP file: it opens in Inventor **at once**, no question.
7. Click **Change** in the drop window → the popup, Inventor marked, the tick set. Un-tick → **Open** (the file does
   not open a second time). Drop a STEP file again: it asks again.
8. **A website:** drop a file → **Add a route…** → under **A website** type a name and an address of a web tool you
   use (it must start with `https://`) → **Add website** → **Open**. Your browser opens the page; the drop window
   shows the file with a green border: **drag it** from there into the page.
9. Right-click the icon → **Routes…**: what you added, each with **Remove**. Remove what you do not want → **Close**.
10. Tell the lead which programs the list in step 4 showed for STEP files, and whether Inventor was among them.

## Lead review (29 Nov 2026)

**Approved** – merge as the report says, after 0005 is continued. Read: the report. When merging `main` in: format 0.2
round 3 lets `send()` throw `not-complete` when a manifest is held for a moment – the hand-over to a tool then says
"try again" (and tries once more), never "cannot be sent" (task 0005, "Continuation"). Open points 2–5 go to 0007 and
0008 as written; point 3 (a network-drive route that does not answer) is 0008's.

## Continuation (30 Nov 2026, worker chat, Claude Code on the web)

**What changed:** `main` (0005 on format `v0.2`, 0.2.0) merged into the branch; two text conflicts (README, CLAUDE.md)
settled by keeping both sides. `drop.js` already uses 0005's states `newer` / `busy` (the merge took them; no
`other-version` is left). New for format 0.2's "try again":

- **Handing a file to a tool** (`RouterFolder.send()`): a manifest held for a moment by another program
  (`not-complete`) is read again, up to 5 times 200 ms (the same `LOOK_TRIES` as a drop). Still held: the drop
  window says *"Another program is using the Toolbox folder just now. Wait a moment, then click Change and Open
  again."* – never "not found" or "could not be sent", and the default route is left as it was.
- **The popup's tools** (`toolsAgain()`, used for Open, Change, Add a route and Routes…) are read the same way, so a
  tool whose manifest is held for a moment is not shown as "not found".
- Test: `tests/folder.test.js` "the router hands a file to a tool while its manifest is held" (held 4 times: sent;
  held for longer: `not-complete`, nothing written, tools `null`).

**Tested:** here (Linux, Xvfb) `xvfb-run -a npm test` 64 pass, 4 skipped (Windows only), 0 fail – 4 of 5 runs; the
first run had one failure whose name was cut off in the output and did not come back in 4 more runs (flaky, not
found). Icons up to date. **GitHub: green at `28e10e6`** (run 46370335750: Linux, and Windows with `app.test.js`
against the installed app, the registry's "Open with" list and the awkward path – 3.5 min). Merged into `main`;
release workflow started for **0.3.0** (draft release "Fresing ToolBox 0.3.0").

**Left open:** the drop window's "try again" line itself is only checked by `texts.test.js` (key used), not shown in
an app test – the retry under it is tested in plain Node. Open points 2–7 above stand. **Next in the lane: 0012**
(merge `main` into it; it adds lines to `main.js` and `en.json` next to this task's).

**For the owner:** the steps above, with the draft release **"Fresing ToolBox 0.3.0"**: open it on
github.com/smholte/ToolBox → **Releases**, download **Fresing-ToolBox-Setup-0.3.0.exe** under **Assets**, then step 1.
