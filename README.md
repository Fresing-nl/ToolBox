# ToolBox

Make tools work as one set: a file made in one tool arrives in the next without Save and Open dialogs – for the
owner's own tools, any website and any program on the PC. Every tool still works on its own.

This repository is the **home** of the project: the rules, the task list and the task files. Later it also holds
the apps of the next steps.

| Step | What | Where | State |
| --- | --- | --- | --- |
| D | The format only, no app: tools find each other in a folder and hand files over as jobs | [`Fresing-nl/toolbox-format`](https://github.com/Fresing-nl/toolbox-format) | `v0.2` tagged; House Planner and Fresing Render connect to it |
| B | A background router: drop a file, pick a tool, routes, "Open with" | here | 0.4: tray icon, drop window, installer; the Toolbox folder and a file's type; asks where a file opens, remembers it; a guide to pin the icon |
| A | The full window: web tools shown inside, a company's logo, colours and tool set | here | 0.5: the window with Fresing's tools, House Planner in a tab, Settings |

- **CLAUDE.md** – how the work is organised (read first)
- **TASKS.md** – open and finished tasks; one file per task in `tasks/`

Tools that use the format are projects of their own: House Planner, Fresing Render, and later a bolted-joint
calculator.

The plan for step B: [`docs/step-b-router.md`](docs/step-b-router.md).

## Install Fresing ToolBox (Windows)

Version 0.5: the **Fresing ToolBox window** – Fresing's tools as tiles, House Planner in a tab at its own address (its
houses are kept in the window, and stay when ToolBox is uninstalled), Settings (language, start with Windows, keep
running when the window is closed, routes, the profile). Next to it, as in 0.4: an icon next to the clock and a drop window. Drop a file on it (or click it to choose one): it shows the
file's name, size and type – found by its content, not its name – and asks where it should open: a tool in the
Toolbox folder that takes it, a program on your PC (Windows' own "Open with" list, or any program with Browse…) or a
website. Tick **Always use this for …** and the next file of that type opens at once. Following what a tool does
with the file comes in a later version.

1. Open **github.com/Fresing-nl/ToolBox** → **Releases** (right-hand side) → the newest release → under **Assets**
   click **Fresing-ToolBox-Setup-0.5.0.exe**. Your browser downloads it.
2. Open the downloaded file. Windows shows a blue box **"Windows protected your PC"**. This is because the installer
   is **not signed yet**: Windows does not know Fresing as a publisher and warns about every unsigned program from
   the internet. Click **More info**, check that it says *Fresing-ToolBox-Setup-…exe*, then click **Run anyway**.
   (Your browser may also ask whether to keep the file: choose **Keep**.)
3. The installer's first screen (a white **Ft** on a dark strip at the left) repeats why that warning came. Click **Next**, then **Install**. It installs **for
   you only** and asks for no administrator rights. At the end leave **Run Fresing ToolBox** ticked and click
   **Finish**.
4. **Where it is:** a small dark square with a white **Ft** next to the clock, bottom right. If you do not see it,
   click the small arrow **^** next to the clock – Windows hides new icons there at first. To keep it visible, drag
   it from there onto the taskbar. After the first install a small guide, **Put the Ft icon next to the clock**,
   shows how in four steps; it comes once by itself, and again from the menu (*How to pin the icon…*). The window
   also opens once by itself after the install, and from the Start menu (**Fresing ToolBox**).
5. **The menu:** right-click the icon. *Open Fresing ToolBox* (the window) · *Open drop window* · *Routes…* (what it
   remembers, each with Remove) · *Keep running when the window is closed* (ticked = closing the window leaves the
   icon; not ticked = closing the window quits) · *Start with Windows* (ticked = it starts when you log in; click to
   switch) · *Language* · *About Fresing ToolBox* (shows the version) · *How to pin the icon…* · *Quit*. A left click
   opens the window.
6. **Opening a file:** drop it on the drop window. It asks *Open … with*: pick a choice with the arrow keys or the
   mouse and press **Enter** (or click **Open**); **Esc** cancels. **Add a route…** adds a program or a website.
   A tool gets the file as a job in its inbox (a copy; your file stays where it is). A program is started with the
   file. A website opens in your browser and the drop window shows the file to drag into the page – ToolBox never
   uploads anything itself. After a file opened by itself, **Change** in the drop window picks again.
7. **The Toolbox folder:** at its first start Fresing ToolBox makes the folder `C:\Users\<you>\Toolbox` where tools
   find each other, and puts its own small folder `tools\nl.fresing.toolbox` in it. If that folder is already there
   from an older version of the toolbox format, ToolBox marks it as its own version (the format's rule); if it is
   from a **newer** version, ToolBox leaves it alone and the drop window says that ToolBox needs an update.
8. **Uninstall:** Windows **Settings** → **Apps** → **Installed apps** → **Fresing ToolBox** → **⋯** → **Uninstall**.
   If ToolBox is running, the uninstaller closes it by itself (no question). It removes the app, its Start-menu entry,
   its start-with-Windows entry, its settings (with the routes) and its own folder `Toolbox\tools\nl.fresing.toolbox`.
   The Toolbox folder itself and other tools' folders stay (other tools use them), and so does what the web tools
   in the window saved (House Planner's houses), in `…\AppData\Local\Fresing ToolBox tools`. Installing a new version over a
   running ToolBox closes it by itself too.

What it installs: the app in `C:\Users\<you>\AppData\Local\Programs\Fresing ToolBox`, a Start-menu entry
"Fresing ToolBox", a start-with-Windows entry, its settings in `…\AppData\Roaming\Fresing ToolBox`, and the Toolbox
folder `C:\Users\<you>\Toolbox` when it is not there yet. What the web tools in the window save (House Planner's
houses) lies in `…\AppData\Local\Fresing ToolBox tools`.

## Licence

MIT, © 2026 Fresing – see [`LICENSE`](LICENSE).
