# CLAUDE.md – how we work on ToolBox

Read this first in every chat that works on ToolBox. Then read `TASKS.md`.
The lead keeps this file current: when a rule or a way of working changes, it changes here in the same commit.
(Modelled on Fresing Render's `CLAUDE.md`, 18 Nov 2026, and fitted to this project.)

## 1. The project and the owner

**ToolBox** makes the owner's tools, and other people's, work as one set: a file made in one tool arrives in the next
without Save and Open dialogs. Every tool still works on its own. The plan has three steps, each built on the same
folder and file formats:

- **Step D – the format only, no app.** Tools find each other in a folder `C:\Users\<name>\Toolbox` and hand files
  over as jobs in each other's inbox. Repository `Fresing-nl/toolbox-format`.
- **Step B – a background router.** A small tray app: drop a file and pick a tool, routes, "Open with", starting
  tools. This repository.
- **Step A – the full window.** Web tools shown inside, a company's logo, colours and tool set. This repository.
  For **Fresing internally first**, built so it can grow later into a window for Fresing's customers: the look and
  the tool set come from one profile file (owner, 29 Nov 2026).

The whole idea in one document: https://claude.ai/artifact/TR3VKEJmoCmfdZJKcvBWbe (the design draft; where it and
`toolbox-format/FORMAT.md` differ, `FORMAT.md` wins).

**Owner: Sebastian (Fresing).** Designs machines in Autodesk Inventor and Fusion. Not a programmer. He tests on his
own Windows PC.

How to work with him:

- Plain language, short. Results first, no account of the effort. No code unless he asks.
- Anything he has to do: numbered steps, click by click, with the exact names of buttons and menus. Say what he
  should see when it worked.
- Say plainly what was tested where ("in Chrome on the test machine", "on your PC") and what is an expectation.
  Never present a guess as a result.
- He decides priorities, tests on his PC, carries messages between leads, makes tags and releases, and approves.

## 2. Who does what

**One lead chat**, in the claude.ai project "ToolBox". It plans, writes task files and briefs, answers the owner,
keeps `TASKS.md` and the status note current, and reads the reports of finished tasks.

**The lead does not build or test.** Anything expected to take more than about 5 minutes of work goes to a worker
chat: features, fixes, tests, measurements. Planning, briefs and small edits to documents stay with the lead; lead
edits to documents may go to `main` directly. (The first version of the format was built by the planning chat
itself, before these rules.)

**Worker chats** take one task each. The owner starts them by hand. The lead gives the exact sentence to paste, with
where, which model and which effort, and with the permission to push in it, for example:

> **Claude Code on the web · Opus · effort High · repositories Fresing-nl/ToolBox and Fresing-nl/toolbox-format**
> Read CLAUDE.md and TASKS.md in github.com/Fresing-nl/ToolBox and do task 0001. You have my permission to push to main
> of Fresing-nl/ToolBox for the task list and your report.

A worker that has to stop for the owner pushes its branch first and says so in one line starting
**"WAITING FOR YOU:"**.

**The lead picks model, effort and place for every task** (owner's rule, 19 Nov 2026, as in Fresing Render) and
writes them in the task file's header, in the "Who" column of `TASKS.md` and above the sentence it gives the owner.
Place: workers in Claude Code on the web, environment "ToolBox"; the lead in the project chat.

- **Model.** **Sonnet** (uses less of the owner's usage) for routine work: texts, small fixes, extra tests, scripts
  and checks, work along an existing pattern. **Opus** for hard work: format rules, anything in two languages that
  must agree, Windows-only code, new designs, anything where a wrong choice is expensive.
- **Effort.** **High:** new designs, format rules, reviews. **Medium:** features along an existing pattern, small
  fixes, extra tests, the lead's own work. **Low:** texts and data. Extra high and Max are not used by default.
- **Stuck** (the same tests failing again and again): first one step more effort; still stuck: Sonnet → Opus.
  When unsure at the start: the lower choice.

**The lead tells the owner when to start a new lead chat**, unasked and every time (owner's rule, 19 Nov 2026):
long chats cost the most, because every message carries the whole conversation. When its conversation has grown
long – large documents or many files read, many tool results, or about 15–20 exchanges – it first brings
`TASKS.md` and the status note up to date, then gives this sentence for the new chat in the claude.ai project:

> You are the lead chat for ToolBox. Read CLAUDE.md and TASKS.md in github.com/Fresing-nl/ToolBox, the project note
> claude/toolbox-status.md, and your inbox in github.com/smholte/lead-post (toolbox/inbox.md). You plan, write
> tasks and briefs, and review finished tasks; you don't build or test. You have my permission to push to main of
> Fresing-nl/ToolBox and smholte/lead-post.

(The push permissions were added by the owner's decision, 20 Nov 2026: a lead chat only gets push rights to a
repository its opening sentence names.)

A worker whose session grows very long before its task is done pushes its branch, writes the state in its task
file's report and tells the owner to continue in a new session with "… and continue task NNNN from its branch".

**Chats share nothing but GitHub.** Everything another chat needs must be in a repository: this file, `TASKS.md`,
the task file, the code. (Chats inside the claude.ai project also see its documents; do not rely on them for
anything a worker needs.)

**The status note** for the owner is `claude/toolbox-status.md` in the claude.ai project: where everything is, what
is waiting for whom, open decisions. The lead updates it after every finished task and every decision.

## 3. Repositories and lanes

ToolBox is two repositories. This one is **home**: it holds these rules, `TASKS.md` and all task files, whichever
repository a task changes.

| Repository | Holds | Lanes |
| --- | --- | --- |
| `Fresing-nl/ToolBox` – **home** | the rules, `TASKS.md`, `tasks/`; later the router (step B) and the window (step A) | Router · Window |
| `Fresing-nl/toolbox-format` | the format, its checker, reference code, the trial page | Format |

**One running task per lane.** Two chats never work in the same lane at the same time – unless the owner allows
more for a day (he did on 29 Nov 2026: 0006 and 0012 side by side in the Router lane, on separate branches touching
different files). The lead says in `TASKS.md` which tasks share a lane and in what order they merge.

Both repositories moved from `smholte` to the organization `Fresing-nl` on 1 Dec 2026. GitHub forwards the old git,
web, release and API addresses; GitHub Pages it does not (the format's trial page is now
`https://fresing-nl.github.io/toolbox-format/trial/`). Write the new addresses in everything new.

`Fresing-nl/toolbox-format` keeps a `CLAUDE.md` of its own with the rules that belong to it (its tests, its "things
learned"). A worker in that repository reads both.

**Layout of this repository** (tasks 0004, 0005, 0006, 0012, 0014):

| Folder | Holds |
| --- | --- |
| `app/` | the router (Electron, plain JavaScript, no build step): `main.js` (tray, menu, drop window, one instance), `autostart.js` (Windows only), `i18n.js`, `settings.js`, `format.js` (sizes, placeholders), the drop window (`drop.html`, `drop.js`, `drop.css`, `preload.js`), `icons/` (made by `tools/make_icons.py`); the Toolbox folder: `toolbox.js` (finds or makes the folder, the router's manifest `toolbox-manifest.json`, alive.json, the tools, a dropped file's type) and `folder.js` (the adapter: browser-like folder handles over `fs`); the routes (task 0006): `routes.js` (stored in the settings, the popup's choices), `programs.js` (Windows' "Open with" list through `openwith.ps1`, Windows only; starting a program with a file); the pinning guide (task 0012): `pin-guide.js` (when it shows by itself) and `guide/` (its window: `guide.html`, `page.js`, `guide.css`, `preload.js`, and the pictures `step-<n>.svg` with `pictures.js`, made by `tools/make_pictures.py`) |
| `app/window/` | the window (task 0014, step A): `window.js` (one `BaseWindow`, the window's own page and one `WebContentsView` per open web tool; the bar's keys; closing hides or quits), `tabs.js` (the tools' session in a folder of its own outside the app's data – `%LOCALAPPDATA%\Fresing ToolBox tools`, which the uninstaller leaves – the navigation lock and the permission rules), `profile.js` (reads and checks the profile), the window's own page (`shell.html`, `shell.js`, `shell.css`, `preload.js`); `profiles/` (`profile.schema.json` and Fresing's profile `fresing/` with the files it names); `brand/` (the logo and IBM Plex with its licence, **copied unchanged**, `SOURCE.md` names each) |
| `app/vendor/toolbox-format/` | the format's `toolbox-folder.js`, **copied unchanged** with its licence and `SOURCE.md` (the commit) by `tools/copy-format.js`; never edited here |
| `app/lang/` | every text the user sees: one file per language, `en.json` complete; the installer's texts too |
| `installer/` | additions to electron-builder's Windows installer (`installer.nsh`, Windows only: closing a running app without a question, removing the router's tool folder on uninstall, the pinning guide's marker); its pictures `installerSidebar.bmp` and `installerHeader.bmp` (made by `tools/make_pictures.py`); `texts.nsh` is written at build time |
| `tests/` | the tests (section 8); `tests/windows/` runs only on GitHub's Windows machine; `tests/data/samples/` (the format's samples) and `tests/format-checker/` (its Python checker), both copied unchanged by `tools/copy-format.js` |
| `tools/` | `make_icons.py` (the icons, Python + Pillow), `make_pictures.py` (the installer's pictures and the pinning guide's, from the same mark), `installer-texts.js`, `copy-format.js` (copies the format's code, samples and checker from a checkout of `toolbox-format`: `node tools/copy-format.js <checkout> <tag>`) |
| `brand/` | the app mark "Ft": the SVG, PNGs, the `.ico`, and the drafts the owner chose from (`brand/drafts/`); `installer-sidebar.png` and `installer-header.png` (the installer's pictures, to look at) |
| `docs/`, `tasks/` | plans, task files |
| `.github/workflows/` | `test.yml` (every push), `release.yml` (by hand: installer from `main` as a draft release) |

`package.json` holds the version (the app's, `0.1.0` and up; `0.2.0` from task 0005, `0.3.0` from task 0006, `0.4.0` from task 0012, `0.5.0` from task 0014) and the installer settings (`build`).

## 4. Tasks

- A task is a file `tasks/NNNN-short-name.md` in this repository, made from `tasks/TEMPLATE.md`. Its header names
  **the repository it changes**. `TASKS.md` is the overview.
- Each task gets its own branch `task/NNNN-short-name` in the repository it changes.
- **The worker finishes the task completely:** all tests pass, also on GitHub; the report in the task file is
  filled in; then it merges into `main` and pushes. Exception: a task whose file says "lead review before merge" –
  then the worker stops at a pushed branch and the lead decides.
- `main` of every repository is always a tested, working version. A red run on `main` comes first: the chat that
  turned it red fixes it before anything else; a chat that finds `main` red at its start says so to the owner.
- A worker that starts a task sets it to "running" in `TASKS.md` and pushes that to `main` of this repository at
  once. When it finishes it moves the task to "Done" and sets the next task of its lane to "open – can start".
- A task is done when its "Done when" list is met, the tests pass (also on GitHub) and the **Report** in its task
  file is filled in (what changed, what was tested and where, what is left open).
- The lead reads every finished report and writes a follow-up task when something is off.

## 5. The neighbours

Tools that use the toolbox format. Each has its own project, its own lead and its own rules; ToolBox does not own
them.

| Neighbour | Repository | State |
| --- | --- | --- |
| House Planner | `smholte/house-planner` (public), `smholte/house-planner-dev` (private) | pins format `v0.2` (its task 0052) |
| Fresing Render | `Fresing-nl/CAD-render-animation` (page `https://fresing-nl.github.io/CAD-render-animation/`) | re-pins format `v0.2` (its task 0437) |
| Bolted-joint calculator | not made yet | a project and a repository of its own, made when its work starts |

- The ToolBox lead **never writes a task in a neighbour's repository**. It writes a **brief**, as a message in the
  **lead post**; their lead turns it into a task of their own.
- **The lead post** (`smholte/lead-post`, private; its `CLAUDE.md` has the rules) is how the leads write to each
  other. The ToolBox lead reads `toolbox/inbox.md` there at the start of a chat and whenever the owner says "check
  the post" – that one file, and only the messages it lists. A message it has dealt with moves from the inbox to
  `toolbox/closed.md`. After sending, it tells the owner in one line which lead has post, so he can nudge that
  chat. Worker chats never use the lead post.
- **Never attach or clone `smholte/house-planner-dev`.** It holds the owner's own house. Public samples only.

## 6. Changing the format

`Fresing-nl/toolbox-format` is a contract between projects, so it changes more carefully than code.

- Only by a task, on a branch. The same commit changes the text, the schemas, the samples, the checker, the
  reference code in both languages, their tests and the changelog (that repository's `CLAUDE.md` has the list).
- **The leads of the neighbours that use the format review** before a merge into `main`: such a task always says
  "lead review before merge". The owner carries each lead's OK.
- **The owner makes the tag** (GitHub → Releases → new release; the lead gives the steps and the commit). A tag is
  never moved. A chat can push branches but not tags.
- The apps pin a tag and copy its files. A fix that changes no rule (a crash in the checker, a clearer message) is
  a third number (`v0.1.1`); a change to a rule is a new version (`v0.2`), and until 1.0 a tool reads only its own.
- A rule must be one **every kind of tool can follow**: a web page, a Blender extension and a small program alike.

## 7. Rules for changes

- **Everything is public and made up.** No real house, machine, customer, path of a real PC or person. No file of
  the owner's or of his clients.
- New behaviour gets a test. A bug fix gets a test that failed before.
- What exists in two languages (JavaScript and Python) is compared case by case in a test; a change to one side
  changes the other in the same commit.
- **Independent review** by a chat that did not write it, before it is relied on: every format rule and its
  checker; all code that only runs on Windows.
- Claims about speed or size are measured, with the machine named.
- Licences: a repository says its licence before others copy from it. Nothing comes in under a licence that stops
  the owner's other apps from using it. (`toolbox-format` and this repository: MIT.)

## 8. Tests (the router)

```bash
npm ci                                    # once; Electron, electron-builder, Playwright (no browsers needed)
pip install -r tools/requirements.txt     # once; Pillow (icons) and jsonschema (the format's checker)
xvfb-run -a npm test                      # Linux: units, texts, the Toolbox folder, the app under a virtual screen
python3 tools/make_icons.py --check       # icons up to date
python3 tools/make_pictures.py --check    # installer and guide pictures up to date
```

- `tests/units.test.js` – sizes, placeholders, languages, settings, installer texts.
- `tests/routes.test.js` – routes, plain Node: saved and read back, a damaged or older settings file, a tool or
  program that is gone (kept, "not found"), the type by content as the key, the popup's order, https only, a program
  getting an awkward path whole (`tests/helpers.js` `argsProgram`: a shell script, on Windows an .exe compiled by
  PowerShell's Add-Type); on Windows the "Open with" list from made-up keys under `HKCU\Software\Classes` (removed
  after).
- `tests/texts.test.js` – **no text written straight into the code or pages**, every key of `en.json` used and every
  key used present, other language files only with English keys. A new text goes into `en.json` first.
- `tests/folder.test.js` – the Toolbox folder, plain Node (no Electron): the adapter under the format's code against
  the format's samples (every sample and damaged copies get the type the format's Python gives them), jobs and
  statuses written through it checked by the format's checker (`tests/format-checker/check.py`), links/junctions
  never followed, the router's folder (made; an older marker written again, a newer one left alone, a held one read
  again – never written over), a held manifest at a drop and at `send()` (try again, not a verdict), a dropped file's
  type and tools; on Windows also a file held open by another program (PowerShell) while the router writes over it.
- `tests/app.test.js` – the app started through Playwright: tray menu, drop window (a dropped or chosen file's name,
  size, type and the tools that take it – chosen through the window's file input, which has real paths), the
  Toolbox folder made at start and checked, a folder of a newer version left alone and an older one marked anew, one
  instance, Start with Windows off and still off after a restart, the language setting, Quit; the popup (tools, Browse…, a website, Always
  use, Change, Routes… → Remove, gone routes, 125 % and 150 % with the keyboard alone; on Windows the "Open with"
  list), every job it sends checked by the format's checker. Browse's dialog and Electron's `startDrag` are stood
  in for from the test (`app.evaluate`), the browser by `FRESING_TOOLBOX_BROWSER`; the pinning guide (once after a first
  install, not at login, from the menu, Esc, "Don't show again", fits at 125 % and 150 %), a start with `--quit`.
- `tests/profile.test.js` – the window's profile, plain Node: Fresing's profile passes the app's own check
  (`app/window/profile.js`) and Python's jsonschema on `profile.schema.json` (`tests/profile-schema.py`); both refuse
  every broken copy; files it names must be there; the brand files are the same bytes as their copies.
- `tests/window.test.js` – the window through Playwright, with a stand-in profile (`tests/data/window/profile`) whose
  web tools have real https addresses (`https://tool-a.test/…`, served from `tests/data/window/sites`): opens from the
  tray menu, a tray click and a second start, one window; tabs open, switch (Ctrl+Tab, Ctrl+1…9, +), stay loaded,
  close; a tool cannot leave its address (links to the browser, https only) or get a permission (only fullscreen and
  clipboard write); the tools' storage outside the app's data folder survives that folder's removal; the close
  setting from Settings, the tray menu and the guide; Settings (routes, profile read only, About); Tools (program
  states, "Get it", Open folder); a broken profile; House Planner at its real address (skipped where github.io does
  not answer, never on GitHub).
- `tests/windows/install-test.ps1` – GitHub's Windows machine only: builds the installer, installs it without
  questions, checks the files, Start-menu entry and autostart entry, starts the app as at login (the real
  `%USERPROFILE%\Toolbox` is made and passes the format's checker), starts it twice, shows the pinning guide once,
  closes it with `--quit`, runs `app.test.js` and `window.test.js` against the installed app (and the registry), saves
  made-up houses in the window (`tests/windows/tools-storage.js`: a stand-in tool, and House Planner at its real
  address) and finds them again after the uninstall and a new install, installs again over the
  running app, uninstalls while it runs (no question; the router's tool folder goes, another tool's folder and what
  links inside it point to stay), checks nothing is left behind, and once more with a linked `tools` folder, which
  stays.
- GitHub runs both at every push (`.github/workflows/test.yml`); the Windows job takes about 3 minutes. Both need
  Python with `jsonschema` for the format's checker.
- The app keeps test hooks that do nothing unless set: `FRESING_TOOLBOX_DATA` (settings folder),
  `FRESING_TOOLBOX_STATUS` (a file the app writes its state to), `FRESING_TOOLBOX_LANG_DIR` (language files),
  `FRESING_TOOLBOX_BROWSER` (a website route writes its address to this file instead of opening the browser),
  `FRESING_TOOLBOX_FOLDER` (the Toolbox folder; `tests/helpers.js` always sets it, so a test never touches the real
  one). The format's own `TOOLBOX_HOME` is obeyed too (FORMAT.md 2). The window (task 0014): `FRESING_TOOLBOX_TOOLS_DATA`
  (the web tools' storage; `tests/helpers.js` sets it from a checkout), `FRESING_TOOLBOX_PROFILE` (a profile folder),
  `FRESING_TOOLBOX_TEST_SITES` (a folder whose sub-folder `<name>` answers for `https://<name>.test/`),
  `FRESING_TOOLBOX_DOWNLOADS` (a tool's download is saved there without Save As), `FRESING_TOOLBOX_TRACE` (the steps of
  starting and quitting, appended to a file; the install test prints it when its tests fail);
  `FRESING_TOOLBOX_BROWSER` also gets the window's links to the browser and "Open folder" (as `folder:<path>`).
- **The format's code is copied, never edited.** A new format version: `node tools/copy-format.js <checkout> <tag>`,
  then the tests. A problem in that code goes to the Format lane as a finding, not into `app/vendor/`.

## 9. Things learned the hard way

- A chat can push branches but not tags; the owner makes tags (18 Nov 2026).
- A page on GitHub Pages only exists after the owner has turned Pages on in the repository's settings; a chat cannot
  do that and should check that the address answers before sending the owner there (18 Nov 2026).
- A chat may be refused a push to `main` of another repository by Claude's own safety check; open a pull request
  instead (GitHub REST API) and let the owner merge it (19 Nov 2026).
- A chat **can merge** a pull request through GitHub's REST API (`PUT …/pulls/N/merge`) and re-run a failed run;
  it **cannot** make a release or tag ("not permitted for this session type"). Tags stay with the owner (20 Nov 2026).
- Leads cannot reach each other's chats, and a chat only acts when the owner writes to it. The lead post carries
  the content; the owner still gives the nudge (18 Nov 2026).
- A chat gets push rights only to the repositories the owner's opening sentence names; with only ToolBox named,
  the lead post was read-only. A lead may not write a push permission into this file by itself – the owner
  decides it (20 Nov 2026).
- Chromium on Linux without a UTF-8 locale (`LANG` unset, as in a bare container) silently drops a chosen file whose
  name has a letter outside ASCII; `tests/helpers.js` starts the app with `LANG=C.UTF-8` there. GitHub's Linux has a
  UTF-8 locale; Windows is not affected (29 Nov 2026, task 0006).
- On GitHub's Windows machine `os.tmpdir()` is the short 8.3 form (`C:\Users\RUNNER~1\…`) and its screen is
  1024 × 768; compare paths with `fs.realpathSync.native`, and keep windows inside the screen's free area (29 Nov 2026).
- NSIS's `RMDir /r` goes **into** a junction or folder link and deletes what it points to. Walk a folder without
  entering links, remove each link itself, then `RMDir /r` (task 0012, found on GitHub's Windows machine, 29 Nov 2026).
- A repository move (1 Dec 2026): a chat opened with the old name (`smholte/ToolBox`) gets that name attached and
  reaches the repository through GitHub's forwarding, but is refused attaching the new name (`Fresing-nl/ToolBox`).
  Give the new address in every sentence. A web session open during a move ends; a
  run going at that moment is cancelled. A browser's folder permission and storage belong to the site, so they do
  not move with a Pages address.
- More, about the format itself: `toolbox-format/CLAUDE.md`, "Things learned".
