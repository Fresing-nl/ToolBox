# Step A – trials of the hard questions (task 0013)

Small throw-away code, one folder per question, each with its results, one JSON line per check:
`result-web-machine.txt`, `result-github-windows.txt`, `result-github-linux.txt` (a new run writes
`result-<system>.txt`). Not part of the app and not tested by `npm test`. Electron **45.2.3** (the router's), run three
ways:

| Where | What |
| --- | --- |
| **Web machine** | Claude Code on the web, Linux 6.18, a virtual screen (Xvfb); House Planner from its public build on a local server (this machine cannot reach github.io) |
| **GitHub Windows** | GitHub's `windows-2025` machine, Windows 10.0.26100 (Windows Server 2025), its real home folder; Edge as the browser; House Planner at its real address and from a local build |
| **GitHub Linux** | GitHub's `ubuntu-24.04` machine, its real home folder; House Planner at its real address |

The GitHub runs came from a workflow that lived on the task branch only (`step-a-trials.yml`, removed before the
merge; it is in the branch's history, commit `8d4820d`). The Windows and GitHub-Linux result files were copied from
those runs' logs (the run's artifacts cannot be downloaded from the web machine).

Run again (Linux needs `xvfb-run -a` in front, and a UTF-8 setting, `LANG=C.UTF-8`):

```bash
npm ci
node docs/step-a/trials/1-folder/run.js
node docs/step-a/trials/3-address/run.js https://smholte.github.io/house-planner/
node docs/step-a/trials/4-drop/run.js
```

## 1.1 – A web tool gets the Toolbox folder without a picker: **yes**

`1-folder/`. A stand-in web tool (`tool.html`) does what House Planner does, with the format's own reference code
(`vendor/toolbox-folder.js`, 0.2): `pick()`, `permission()`, `open()`, `writeManifest()`, and at the next start
`remembered()` and `permission()` without a click.

**How:** the tab's preload (`preload.js`) replaces `showDirectoryPicker` for calls with `id: 'toolbox'` only. The
window (`host.js`) then drops the real Toolbox folder into the page through Electron's DevTools link
(`Input.dispatchDragEvent` with the folder's path); the preload catches that drop before the page and hands its folder
handle to the waiting call. The session's permission handlers allow `fileSystem` only for the profile's tools and only
for the Toolbox folder and what is inside it.

| Check | Web machine | GitHub Windows | GitHub Linux |
| --- | --- | --- | --- |
| One click on Connect, no picker: the page gets a folder handle `Toolbox`, permission `granted`, writes its manifest | ✓ | ✓ | ✓ |
| A new start of the app: the remembered handle is `granted` without a click; the page reads the folder | ✓ | ✓ | ✓ |
| A picker call with another id reaches the real picker | ✓ | ✓ | ✓ |
| Another folder put in the same way: write permission `denied` | ✓ | ✓ | ✓ |
| A page that is not a tool of the profile: no answer from the window, the real picker | ✓ | ✓ | ✓ |

**What the page sees:** exactly what a picker gives – a `FileSystemDirectoryHandle` named `Toolbox`, no path; it
can be kept in IndexedDB like a picked one.

**Found on the way:** DevTools' own "intercept the file chooser" does fire for `showDirectoryPicker`, but it can only
cancel it (the page gets an AbortError), not answer it – the trials use it only to stop the real picker in tests.

**Still a guess:** a real pick in the native Windows picker (cannot be driven here) and whether a future Electron keeps
giving a dropped folder as a handle (the first build task keeps this trial as a test, so an update that breaks it shows
red). Fallback: the real picker once, with the permission rule accepting only the Toolbox folder.

## 1.2 – Each web tool keeps its own storage: **yes, in the window – not shared with Edge**

Same run. The stand-in tool saves a made-up house (IndexedDB) and a setting (localStorage).

| Check | Web machine | GitHub Windows | GitHub Linux |
| --- | --- | --- | --- |
| After a new start of the app the house and the setting are there | ✓ | ✓ | ✓ |
| The window's data folder deleted between the two starts (as the uninstaller does today): the house is still there, because the tools' storage has a folder of its own (`session.fromPath`) | ✓ | ✓ | ✓ |
| A page of another address in the same window sees none of it | ✓ | ✓ | ✓ |
| The same address in a browser (Chromium; on Windows Edge) sees none of it | ✓ | ✓ Edge | ✓ |

**What it means for the owner:** House Planner in the window and House Planner in Edge are two separate places for
houses. He picks one (question 1 of the plan); moving is House Planner's own export / import.

## 1.3 – The real web address or a copy shipped with the app: **the real address**

`3-address/`. House Planner (`smholte/house-planner` at `5907d83`, public build) in a window of its own.

| Check | Web machine (local copy) | GitHub Windows (real address · local copy) | GitHub Linux (real address) |
| --- | --- | --- | --- |
| First visit: starts, its service worker takes over | ✓ 254 ms | ✓ 1095 ms · 771 ms | ✓ 400 ms |
| The site stops answering: still starts | ✓ | ✓ · ✓ | ✓ |
| A new start of the app with no site: still starts | ✓ 267 ms | ✓ 163 ms · 246 ms | ✓ 170 ms |
| The site has a new version: House Planner shows its own "A new version is ready" | ✓ | – (real site: not on demand) · ✓ | – |
| The one-file copy from disk: starts, but no service worker, origin `file://` – so its own, separate storage | ✓ | – · ✓ | – |

Times are page load only (loadURL), on those machines.

**What the tools need:** House Planner: its real address (offline and updates are its own). Fresing Viewer: the same,
once it has a service worker (planned in Fresing Render's task 0269). Bolted-joint calculator: not made yet – it
should get a service worker too. Fresing Render's exported 3D pages are documents: opened from the file.

## 1.4 – A file dropped anywhere on the window: **yes**

`4-drop/`. The window: a bar (the app's page) above a web tool. Drops made through the DevTools link with a real file
`Made-up part & spaces é.step`.

| Dropped on | Goes to | Web machine | GitHub Windows | GitHub Linux |
| --- | --- | --- | --- | --- |
| the bar (the window's own page) | the router, with the file's full path | ✓ | ✓ | ✓ |
| a tool that takes drops, mid-page | the tool (name, size, content right) | ✓ | ✓ | ✓ |
| the strip "Open with…" shown while dragging over a tool | the router; the tool sees nothing | ✓ | ✓ | ✓ |
| a tool that does nothing with drops | the router (the preload lets every file drag drop, and passes on a drop the page left alone) | ✓ | ✓ | ✓ |
| – the window drops a file into the tool shown for the user | the tool, as if dragged in | ✓ | ✓ | ✓ |

**Found on the way:** on a Linux machine without a UTF-8 setting the DevTools drop silently loses a file whose name
has `é`; with `LANG=C.UTF-8` it works. Windows needs nothing.

**Still a guess:** a real drag from Windows Explorer (it ends in the same renderer path); the router's popup itself
(0006) – here a stand-in that records the paths.

## 5 – Does closing the window hang the app on Windows? **No – not the window itself** (task 0014)

`5-overlay/`. Found while building A1: on GitHub's Windows machine the installed app stopped answering at Quit with
the window made (two runs). `run.js` quits a bare `BaseWindow` four ways; `quit.js` quits the app from the checkout
three ways, with the app's own trace of its steps (`FRESING_TOOLBOX_TRACE`).

| Check | GitHub Windows (2 Dec 2026) | Web machine |
| --- | --- | --- |
| A BaseWindow: plain / with a WebContentsView / with `titleBarOverlay` / both – ends after `app.quit()` | ✓ ✓ ✓ ✓ (1.0–1.6 s) | ✓ ✓ ✓ ✓ |
| The app from the checkout, Quit at once (at login / by the user) and after 5 s | ✓ 312 / 286 / 170 ms | ✓ |

The cause, from the install test's trace and exit code 0xC000041D ("an exception in a user callback"): Quit destroyed
the window from inside its own close event (or the tray menu's click). On Windows that can end the app, now and then.
Quit now destroys the window after the event has returned, and ends the app by force 5 s after `app.quit()` if
anything still holds it.
