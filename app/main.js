'use strict';
// Fresing ToolBox – the router: a tray icon with its menu, one instance only (task 0004), the Toolbox folder and a
// small drop window that shows a dropped file's type and the tools that take it (task 0005). Handing files to tools
// comes in tasks 0006–0007.
// Task 0006: the popup that asks where a file opens, the routes, "Always use", Routes… in the tray menu.
// Task 0014: the Fresing ToolBox window (app/window/): opened from the tray, the Start menu and a second start; the
// setting "Keep running when the window is closed" in the window's Settings, the tray menu and the pinning guide.

const { app, BrowserWindow, Tray, Menu, dialog, ipcMain, nativeImage, screen } = require('electron');
const { shell } = require('electron');
const fs = require('fs');
const path = require('path');
const i18n = require('./i18n');
const settingsStore = require('./settings');
const autostart = require('./autostart');
const { RouterFolder, folderPath, TF } = require('./toolbox');
const routes = require('./routes');
const programs = require('./programs');
const pinGuide = require('./pin-guide');
const toolWindow = require('./window/window');

const ICONS = path.join(__dirname, 'icons');

// For the tests only: a separate settings folder, and a file the app keeps its state in.
if (process.env.FRESING_TOOLBOX_DATA) app.setPath('userData', process.env.FRESING_TOOLBOX_DATA);
const STATUS_FILE = process.env.FRESING_TOOLBOX_STATUS || '';
// The drop window's size, with room for the popup (task 0006).
const DROP_SIZE = { width: 440, height: 620 };   // 0020: "Add a route" shows at least 5 programs; clamped to the screen
// For the tests only: a website route writes its address to this file instead of opening the browser (and so do the
// window's links to the browser, and "Open folder", as "folder:<path>").
const BROWSER_FILE = process.env.FRESING_TOOLBOX_BROWSER || '';
// A start with --quit (the installer and uninstaller do that, task 0012) asks the running copy to quit as Quit in its
// menu does, and ends at once; with no copy running it does nothing.
const QUIT_ASKED = process.argv.includes('--quit');
// For the tests only: what quitting does, step by step, appended to this file (task 0014).
const TRACE_FILE = process.env.FRESING_TOOLBOX_TRACE || '';
function trace(step) {
  if (!TRACE_FILE) return;
  try {
    fs.appendFileSync(TRACE_FILE, new Date().toISOString() + ' ' + step + '\n');
  } catch {
    // for the tests only
  }
}

const state = {
  tray: null,
  menu: null,
  dropWindow: null,
  settings: null,
  t: null,
  quitting: false,
  secondInstances: 0,
  lastDrop: null,
  lastLook: null,
  folder: null,
  current: null,       // the file shown: { id, path (as dropped), real, name, type, typeName, ext, opened, result }
  lastOpen: null,      // what the last hand-over did (for the tests)
  lastDrag: null,      // the last file dragged out of the window (for the tests)
  programList: { file: 0, list: [] },   // the "Open with" list last shown, and the file it was for
  fileCount: 0,
  guideWindow: null,
  window: null,        // the Fresing ToolBox window (task 0014)
};

function writeStatus() {
  if (!STATUS_FILE) return;
  try {
    writeStatusFile();
  } catch {
    // the status file is for the tests; the app goes on without it
  }
}

function writeStatusFile() {
  const status = {
    pid: process.pid,
    version: app.getVersion(),
    tray: !!state.tray && !state.tray.isDestroyed(),
    language: state.t ? state.t.code : null,
    startWithWindows: state.settings ? state.settings.startWithWindows : null,
    autostartRegistered: autostart.registered(app),
    dropWindowVisible: !!state.dropWindow && !state.dropWindow.isDestroyed() && state.dropWindow.isVisible(),
    secondInstances: state.secondInstances,
    lastDrop: state.lastDrop,
    lastLook: state.lastLook,
    folder: state.folder ? state.folder.summary() : null,
    lastOpen: state.lastOpen,
    lastDrag: state.lastDrag,
    routes: state.settings ? state.settings.routes : null,
    guideVisible: !!state.guideWindow && !state.guideWindow.isDestroyed() && state.guideWindow.isVisible(),
    keepRunning: state.settings ? state.settings.keepRunning : null,
    window: state.window ? state.window.status() : null,
  };
  fs.writeFileSync(STATUS_FILE + '.tmp', JSON.stringify(status, null, 2));
  // Windows refuses the rename while a reader has the file open: try a few times.
  for (let i = 0; i < 20; i += 1) {
    try {
      fs.renameSync(STATUS_FILE + '.tmp', STATUS_FILE);
      return;
    } catch {
      const until = Date.now() + 25;
      while (Date.now() < until) { /* wait a moment */ }
    }
  }
}

function trayImage() {
  if (process.platform === 'win32') return nativeImage.createFromPath(path.join(ICONS, 'tray.ico'));
  const img = nativeImage.createFromPath(path.join(ICONS, 'tray_16px.png'));
  img.addRepresentation({ scaleFactor: 2, buffer: fs.readFileSync(path.join(ICONS, 'tray_32px.png')) });
  return img;
}

function buildMenu() {
  const t = state.t;
  const languages = i18n.listLanguages().map((lang) => ({
    id: 'language-' + lang.code,
    label: lang.name,
    type: 'radio',
    checked: lang.code === t.code,
    click: () => setLanguage(lang.code),
  }));
  return Menu.buildFromTemplate([
    { id: 'window', label: t('menu.window'), click: () => showWindow() },
    { id: 'open', label: t('menu.open'), click: () => showDropWindow() },
    { id: 'routes', label: t('menu.routes'), click: () => showRoutes() },
    { type: 'separator' },
    {
      id: 'keep-running',
      label: t('menu.keep-running'),
      type: 'checkbox',
      checked: state.settings.keepRunning,
      click: (item) => setKeepRunning(item.checked),
    },
    {
      id: 'autostart',
      label: t('menu.autostart'),
      type: 'checkbox',
      checked: state.settings.startWithWindows,
      click: (item) => setStartWithWindows(item.checked),
    },
    { id: 'language', label: t('menu.language'), submenu: languages },
    { id: 'about', label: t('menu.about'), click: () => showAbout() },
    { id: 'pin-guide', label: t('menu.pin-guide'), click: () => showGuide() },
    { type: 'separator' },
    { id: 'quit', label: t('menu.quit'), click: () => quit() },
  ]);
}

function refreshMenu() {
  state.menu = buildMenu();
  if (state.tray && !state.tray.isDestroyed()) {
    state.tray.setContextMenu(state.menu);
    state.tray.setToolTip(state.t('tray.tooltip'));
  }
}

function createTray() {
  state.tray = new Tray(trayImage());
  state.tray.on('click', () => showWindow());
  refreshMenu();
}

function createDropWindow() {
  const win = new BrowserWindow({
    width: 420,
    height: 340,
    show: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: state.t('drop.title'),
    icon: path.join(ICONS, 'app_256px.png'),
    backgroundColor: '#1A2027',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  win.setMenu(null);
  win.setSize(DROP_SIZE.width, DROP_SIZE.height);   // task 0006: room for the popup; fits 150 % on a 1024 × 768 screen
  fitOnScreen(win);
  // Closing the drop window only hides it; Quit in the tray menu ends the app.
  win.on('close', (event) => {
    if (!state.quitting) {
      event.preventDefault();
      win.hide();
    }
  });
  win.on('show', writeStatus);
  win.on('hide', writeStatus);
  // A file dropped beside the drop zone must not replace the page.
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'drop.html'));
  state.dropWindow = win;
  return win;
}

function showDropWindow() {
  folderChanged();
  const win = state.dropWindow && !state.dropWindow.isDestroyed() ? state.dropWindow : createDropWindow();
  fitOnScreen(win);
  const front = () => {
    win.show();
    win.focus();
    raiseGuide();   // task 0020: the pinning guide, when open, comes forward with it – on top where they overlap
  };
  if (win.webContents.isLoading()) win.once('ready-to-show', front);
  else front();
}

/** the pinning guide, if it is open (behind other windows or minimised), to the front; neither moved nor resized */
function raiseGuide() {
  const g = state.guideWindow;
  if (!g || g.isDestroyed()) return;
  if (g.isMinimized()) g.restore();
  g.show();
  g.moveTop();
  g.focus();
}

function setStartWithWindows(on) {
  state.settings.startWithWindows = !!on;
  settingsStore.save(app.getPath('userData'), state.settings);
  autostart.apply(app, state.settings.startWithWindows);
  refreshMenu();
  if (state.window) state.window.refresh();
  writeStatus();
}

/** "Keep Fresing ToolBox running when the window is closed" (task 0014): the window's Settings, the tray menu and the
    pinning guide all set it here, and all three show it again. */
function setKeepRunning(on) {
  state.settings.keepRunning = !!on;
  saveSettings();                  // writes the status too
  refreshMenu();
  if (state.window) state.window.refresh();
  if (state.guideWindow && !state.guideWindow.isDestroyed()) state.guideWindow.webContents.send('guide:settings-changed');
}

function setLanguage(code) {
  state.settings.language = code;
  settingsStore.save(app.getPath('userData'), state.settings);
  state.t = i18n.load(code);
  refreshMenu();
  if (state.dropWindow && !state.dropWindow.isDestroyed()) {
    state.dropWindow.setTitle(state.t('drop.title'));
    state.dropWindow.webContents.send('toolbox:texts-changed');
  }
  if (state.guideWindow && !state.guideWindow.isDestroyed()) state.guideWindow.webContents.send('guide:texts-changed');
  if (state.window) state.window.refresh();
  writeStatus();
}

function aboutTexts() {
  const t = state.t;
  return {
    title: t('about.title'),
    message: t('about.message', { version: app.getVersion() }),
    detail: t('about.detail'),
    buttons: [t('about.ok')],
  };
}

function showAbout() {
  const texts = aboutTexts();
  return dialog.showMessageBox({
    type: 'info',
    title: texts.title,
    message: texts.message,
    detail: texts.detail,
    buttons: texts.buttons,
    icon: nativeImage.createFromPath(path.join(ICONS, 'app_256px.png')),
    noLink: true,
  });
}

// ---------------------------------------------------------------- the pinning guide (task 0012)
// Windows 11 puts a new tray icon under ^; only the user can bring it out next to the clock. A small window shows how,
// by itself once after the first install (app/pin-guide.js), and from the tray menu.
const GUIDE_HEIGHT = 506;           // task 0014: 470 + the line "Keep running when the window is closed"

function showGuide() {
  if (state.guideWindow && !state.guideWindow.isDestroyed()) {
    state.guideWindow.show();
    state.guideWindow.focus();
    return state.guideWindow;
  }
  // 520 × 506 fits a 1366 × 768 screen at 125 % and a 1920 × 1080 screen at 150 %; on a smaller screen the window
  // is made lower and its page scrolls (the buttons stay at the foot).
  const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
  const win = new BrowserWindow({
    width: 520,
    height: Math.min(GUIDE_HEIGHT, area.height - 48),
    useContentSize: true,
    show: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: state.t('guide.title'),
    icon: path.join(ICONS, 'app_256px.png'),
    backgroundColor: '#1A2027',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'guide', 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  win.setMenu(null);
  win.on('show', writeStatus);
  win.on('closed', () => {
    state.guideWindow = null;
    writeStatus();
  });
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.once('ready-to-show', () => {
    win.show();
    win.focus();
  });
  win.loadFile(path.join(__dirname, 'guide', 'guide.html'));
  state.guideWindow = win;
  return win;
}

function quit() {
  if (state.quitting && state.quitAsked) return;
  state.quitting = true;
  state.quitAsked = true;
  trace('quit');
  if (state.tray && !state.tray.isDestroyed()) state.tray.destroy();
  trace('tray-gone');
  // alive.json goes first (the router runs as one copy, FORMAT.md 6.4); a slow disk does not hold up quitting.
  const closing = state.folder ? state.folder.close() : Promise.resolve();
  // task 0014: the window and its pages go next – after the click or event that asked for Quit has returned (a window
  // destroyed inside a menu's or its own event ends the app on Windows with 0xC000041D)
  const windowGone = new Promise((resolve) => setImmediate(() => {
    try {
      if (state.window) state.window.destroy();
    } catch (err) {
      trace('window-error ' + (err && err.message));          // not shown
    }
    trace('window-gone');
    resolve();
  }));
  Promise.race([Promise.all([closing, windowGone]), new Promise((r) => setTimeout(r, 1500))]).finally(() => {
    trace('app.quit');
    app.quit();
    // whatever still holds the app open after that (a page that will not close) does not keep it running
    setTimeout(() => {
      trace('app.exit');
      app.exit(0);
    }, 5000);
  });
}

/** the Toolbox folder's state as the drop window shows it */
function folderView() {
  const f = state.folder ? state.folder.summary() : { path: folderPath(), state: 'unknown' };
  return Object.assign(f, { mine: TF.VERSION });
}

function folderChanged() {
  if (state.dropWindow && !state.dropWindow.isDestroyed()) state.dropWindow.webContents.send('toolbox:folder-changed');
  if (state.window) state.window.refresh();
}

/** What the drop window shows about a dropped or chosen file: the first one that is not a folder. */
async function look(files) {
  const first = files.find((f) => !f.folder);
  if (!first) return null;
  if (!first.path) return { kind: 'no-path', folder: folderView() };
  if (!path.isAbsolute(first.path)) return { kind: 'no-path', folder: folderView() };   // task 0006: never a relative one
  const seen = await state.folder.look(first.path);
  seen.folder = folderView();
  state.lastLook = seen;
  writeStatus();
  if (seen.kind === 'file') return decide(seen, first);
  return seen;
}

/** A file was looked at (task 0006): a default route that can be used opens it at once; otherwise (none, or gone)
    the popup asks. */
async function decide(seen, first) {
  state.fileCount += 1;
  const cur = {
    id: state.fileCount, path: first.path, real: seen.real, name: first.name, type: seen.type, typeName: seen.typeName,
    ext: seen.ext, opened: null, result: null,
  };
  state.current = cur;
  const out = Object.assign({}, seen, { current: cur.id });
  const d = routes.getDefault(state.settings.routes, cur.type);
  const choice = d && routes.describe(state.settings.routes, d.route, seen.allTools || [], cur.type);
  if (choice && choice.found) out.opened = await handOver(cur, choice, 'default');
  else out.choose = chooseView(cur, seen.allTools || []);
  return out;
}

// ---------------------------------------------------------------- routes and handing over (task 0006)
/** The drop window inside the free part of its screen (without the taskbar): moved in, and on a small screen at a
    large scale (1024 × 768 at 150 % leaves 480 points) made lower; the popup's list then shows fewer rows. */
function fitOnScreen(win) {
  try {
    const { screen } = require('electron');
    const b = win.getBounds();
    const a = screen.getDisplayMatching(b).workArea;
    // 2 points of margin: at 125 % Windows rounds a window as high as the screen's free area up by one
    const height = Math.min(DROP_SIZE.height, a.height - 2);
    const width = Math.min(DROP_SIZE.width, a.width);
    // placed by the size Windows reports: at 125 % it rounds 460 points up to 461
    const x = Math.max(a.x, Math.min(b.x, a.x + a.width - Math.min(Math.max(width, b.width), a.width)));
    const y = Math.max(a.y, Math.min(b.y, a.y + a.height - Math.min(Math.max(height, b.height), a.height)));
    if (x !== b.x || y !== b.y || width !== b.width || height !== b.height) win.setBounds({ x, y, width, height });
  } catch {
    // the window keeps its place
  }
}

function saveSettings() {
  try {
    settingsStore.save(app.getPath('userData'), state.settings);
  } catch {
    // kept in memory; written at the next change
  }
  writeStatus();
}

async function freshTools(orBusy = false) {
  try {
    const tools = state.folder ? await state.folder.toolsAgain() : [];
    return tools || (orBusy ? null : []);       // null: a manifest held for longer than a moment (try again)
  } catch {
    return [];
  }
}

/** the file the page asks about, when it is still the one shown */
const currentFile = (id) => (state.current && state.current.id === id ? state.current : null);

/** What the popup shows: the choices for the file's type, the one marked, and whether "Always use" is ticked. */
function chooseView(cur, tools, marked) {
  const list = routes.choices(state.settings.routes, tools, cur.type);
  const d = routes.getDefault(state.settings.routes, cur.type);
  if (!marked || !list.some((c) => c.key === marked)) {
    marked = d ? routes.keyOf(d.route) : ((list.find((c) => c.found) || {}).key || null);
  }
  return { file: cur.id, name: cur.name, type: cur.type, typeName: cur.typeName, ext: cur.ext, choices: list, marked, always: !!d };
}

async function openWebsite(url) {
  if (BROWSER_FILE) {
    fs.appendFileSync(BROWSER_FILE, url + '\n');
    return;
  }
  await shell.openExternal(url);
}

// ---------------------------------------------------------------- the window (task 0014)
/** an https address the window sends to the browser (a link out of a tool, "Get it") */
function toBrowser(url) {
  if (!/^https:\/\//i.test(url)) return;
  openWebsite(url).catch(() => {});
}

function openFolder() {
  const p = folderPath();
  if (BROWSER_FILE) fs.appendFileSync(BROWSER_FILE, 'folder:' + p + '\n');
  else shell.openPath(p).catch(() => {});
}

function windowContext() {
  return {
    tr: () => state.t,
    languages: () => i18n.listLanguages(),
    settings: () => state.settings,
    version: app.getVersion(),
    icon: path.join(ICONS, 'app_256px.png'),
    quitting: () => state.quitting,
    quit: () => quit(),
    sessionEnding: () => {
      state.quitting = true;
    },
    changed: () => writeStatus(),
    toBrowser,
    openFolder,
    openDropWindow: () => showDropWindow(),
    setLanguage,
    setStartWithWindows,
    setKeepRunning,
    folderView,
    folderTools: () => freshTools(),
    routesView,
  };
}

function showWindow() {
  if (!state.window) state.window = toolWindow.create(windowContext());
  // task 0020 kept: the pinning guide, when open, comes forward with it
  state.window.show(raiseGuide);
  writeStatus();
  return state.window;
}

/** Hand the file over as the choice says: a job for a tool, a program started with it, a website opened. */
async function handOver(cur, choice, via) {
  const out = { file: cur.id, key: choice.key, kind: choice.kind, name: choice.name, via, ok: false };
  if (!choice.found) out.code = 'not-found';
  else {
    try {
      if (choice.kind === 'tool') {
        out.job = await state.folder.send(choice.tool, choice.action, cur.real, cur.name);
        out.ok = true;
      } else if (choice.kind === 'program') {
        Object.assign(out, await programs.startProgram(choice.path, cur.path));
      } else {
        await openWebsite(choice.url);
        out.ok = true;
      }
    } catch (err) {
      out.code = (err && err.code) || 'error';
    }
  }
  if (out.ok) {
    cur.opened = choice.key;
    cur.result = out;
  }
  state.lastOpen = out;
  writeStatus();
  return out;
}

/** The popup's answer: hand the file to the choice, and keep or remove the default for its type. "Always use" set:
    this choice becomes the default (once it worked); not set: the type has no default any more. In Change, picking
    the choice the file already went to only changes the default. */
async function openChosen({ file, key, always, change }) {
  const cur = currentFile(file);
  if (!cur || typeof key !== 'string') return null;
  const tools = await freshTools(true);
  if (!tools) {                                  // held for longer: "try again", never "not found"
    state.lastOpen = { file, key, kind: 'tool', via: 'popup', ok: false, code: 'not-complete' };
    writeStatus();
    return state.lastOpen;
  }
  const choice = routes.choices(state.settings.routes, tools, cur.type).find((c) => c.key === key);
  if (!choice) return { file, key, ok: false, code: 'not-found' };
  const again = change && cur.opened === key && cur.result;
  const result = again ? cur.result : await handOver(cur, choice, 'popup');
  if (!always) routes.removeDefault(state.settings.routes, cur.type);
  else if (result.ok) routes.setDefault(state.settings.routes, cur.type, routes.routeOf(key), cur.typeName);
  saveSettings();
  return result;
}

async function addProgram(cur, p, name) {
  const route = routes.addOwn(state.settings.routes, { kind: 'program', path: p, name }, cur.type);
  if (!route) return { error: 'program' };
  saveSettings();
  return chooseView(cur, await freshTools(), routes.keyOf({ kind: 'own', id: route.id }));
}

async function browse(cur) {
  const win = state.dropWindow && !state.dropWindow.isDestroyed() ? state.dropWindow : undefined;
  const windows = process.platform === 'win32';
  const answer = await dialog.showOpenDialog(win, {
    title: state.t('add.browse-title'),
    properties: ['openFile'],
    filters: windows ? [{ name: state.t('add.exe-filter'), extensions: ['exe'] }] : [],
  });
  if (!answer || answer.canceled || !answer.filePaths || !answer.filePaths[0]) return null;
  const p = answer.filePaths[0];
  let isFile = false;
  try {
    isFile = fs.statSync(p).isFile();
  } catch {
    isFile = false;
  }
  if (!isFile || (windows && !/\.exe$/i.test(p))) return { error: 'not-exe' };
  return addProgram(cur, p);
}

async function addWebsite(cur, name, url) {
  if (!routes.websiteUrl(url)) return { error: 'url' };
  if (typeof name !== 'string' || !name.trim() || name.length > 200) return { error: 'name' };
  const route = routes.addOwn(state.settings.routes, { kind: 'website', name, url }, cur.type);
  if (!route) return { error: 'url' };
  saveSettings();
  return chooseView(cur, await freshTools(), routes.keyOf({ kind: 'own', id: route.id }));
}

/** Routes…: the defaults and own routes, and the names of the types they are for (as the folder knows them now) */
async function routesView() {
  const o = routes.overview(state.settings.routes, await freshTools());
  let types = TF.TYPES;
  try {
    if (state.folder && state.folder.box) types = await state.folder.box.types();
  } catch {
    types = TF.TYPES;
  }
  o.typeNames = {};
  for (const key of [...o.defaults.map((d) => d.type), ...o.own.flatMap((r) => r.types)]) {
    const known = types.find((x) => x.id === key);
    if (known) o.typeNames[key] = known.name;
  }
  return o;
}

let dragIcon = null;
function startDrag(event, file) {
  const cur = currentFile(file);
  const win = state.dropWindow;
  if (!cur || !win || win.isDestroyed() || event.sender.id !== win.webContents.id) return;
  if (!dragIcon) dragIcon = nativeImage.createFromPath(path.join(ICONS, 'app_256px.png')).resize({ width: 32, height: 32 });
  win.webContents.startDrag({ file: cur.path, icon: dragIcon });
  state.lastDrag = { file: cur.id, path: cur.path };
  writeStatus();
}

/** the drop window, showing Routes… */
function showRoutes() {
  showDropWindow();
  const win = state.dropWindow;
  const send = () => win.webContents.send('toolbox:show-routes');
  if (win.webContents.isLoading()) win.webContents.once('did-finish-load', send);
  else send();
}

async function connectFolder() {
  state.folder = new RouterFolder({
    path: folderPath(),
    appVersion: app.getVersion(),
    program: process.execPath,
    // From a checkout Electron needs the app's folder; the installed app is the program alone.
    args: app.isPackaged ? [] : [app.getAppPath()],
    icon: path.join(ICONS, 'app_256px.png'),
    // the folder's line in the drop window follows a change found at a tick (a held marker read again, say)
    onChange: () => {
      folderChanged();
      writeStatus();
    },
  });
  await state.folder.connect();
  state.folder.start();
  folderChanged();
  writeStatus();
}

function start() {
  trace('start ' + process.pid + ' ' + process.argv.slice(1).join(' '));        // not shown
  app.setAppUserModelId(autostart.APP_ID);
  state.settings = settingsStore.load(app.getPath('userData'));
  // The settings file marks that the app has run: from now on it alone owns "Start with Windows" (the installer
  // only sets it when there is no such file).
  if (!settingsStore.exists(app.getPath('userData'))) settingsStore.save(app.getPath('userData'), state.settings);
  state.t = i18n.load(state.settings.language);

  // Only the app's own pages are heard (task 0014, review): the drop window and the window's own page for toolbox:*,
  // the pinning guide for guide:*. A web tool's page has no door to these anyway (no preload); this is the second lock.
  const fromPage = (event, win) => !!win && !win.isDestroyed() && event.sender === win.webContents;
  const gate = (ok) => ({
    handle: (channel, fn) => ipcMain.handle(channel, (event, ...args) => (ok(event) ? fn(event, ...args) : null)),
    on: (channel, fn) => ipcMain.on(channel, (event, ...args) => {
      if (ok(event)) fn(event, ...args);
    }),
  });
  const ownIpc = gate((event) => fromPage(event, state.dropWindow) || (!!state.window && !!state.window.shell && event.sender === state.window.shell.webContents));
  const guideIpc = gate((event) => fromPage(event, state.guideWindow));
  autostart.sync(app, state.settings.startWithWindows);

  ownIpc.handle('toolbox:texts', () => ({ texts: state.t.all(), locale: state.t.locale }));
  guideIpc.handle('guide:texts', () => ({ texts: state.t.all(), locale: state.t.locale }));
  guideIpc.handle('guide:keep-running', () => state.settings.keepRunning);
  guideIpc.on('guide:set-keep-running', (event, on) => {
    if (state.guideWindow && !state.guideWindow.isDestroyed() && event.sender === state.guideWindow.webContents) setKeepRunning(on === true);
  });
  guideIpc.on('guide:close', (event, dontShowAgain) => {
    if (dontShowAgain === true) pinGuide.setDontShowAgain(app.getPath('userData'));
    if (state.guideWindow && !state.guideWindow.isDestroyed()) state.guideWindow.close();
  });
  ownIpc.handle('toolbox:folder', () => folderView());
  ownIpc.handle('toolbox:dropped', async (event, files) => {
    if (!Array.isArray(files)) return null;
    const list = files.slice(0, 100).map((f) => ({
      name: String(f && f.name),
      size: Number(f && f.size) || 0,
      folder: !!(f && f.folder),
      path: typeof (f && f.path) === 'string' ? f.path : '',
    }));
    state.lastDrop = list.map(({ name, size, folder }) => ({ name, size, folder }));
    writeStatus();
    if (!state.folder) return null;
    return look(list);
  });
  const id = (v) => (v && Number.isInteger(v.file) ? v.file : -1);
  ownIpc.handle('toolbox:open', (event, v) => openChosen({
    file: id(v), key: v && v.key, always: !!(v && v.always), change: !!(v && v.change),
  }));
  ownIpc.handle('toolbox:change', async (event, v) => {
    const cur = currentFile(id(v));
    return cur ? chooseView(cur, await freshTools(), cur.opened) : null;
  });
  ownIpc.handle('toolbox:programs', async (event, v) => {
    const cur = currentFile(id(v));
    if (!cur) return null;
    const list = await programs.openWithList(cur.ext);
    state.programList = { file: cur.id, list: list || [] };
    writeStatus();
    return { windows: process.platform === 'win32', failed: list === null, list: state.programList.list.map((p) => ({ name: p.name, path: p.path })) };
  });
  ownIpc.handle('toolbox:add-program', (event, v) => {
    const cur = currentFile(id(v));
    const p = cur && state.programList.file === cur.id && Number.isInteger(v.index) ? state.programList.list[v.index] : null;
    return p ? addProgram(cur, p.path, p.name) : null;
  });
  ownIpc.handle('toolbox:browse', (event, v) => {
    const cur = currentFile(id(v));
    return cur ? browse(cur) : null;
  });
  ownIpc.handle('toolbox:add-website', (event, v) => {
    const cur = currentFile(id(v));
    return cur ? addWebsite(cur, v.name, v.url) : null;
  });
  ownIpc.handle('toolbox:routes', () => routesView());
  ownIpc.handle('toolbox:remove-default', (event, type) => {
    if (routes.removeDefault(state.settings.routes, type)) saveSettings();
    return routesView();
  });
  ownIpc.handle('toolbox:remove-own', (event, routeId) => {
    if (routes.removeOwn(state.settings.routes, routeId)) saveSettings();
    return routesView();
  });
  ownIpc.on('toolbox:drag', (event, file) => startDrag(event, file));

  createTray();
  createDropWindow();
  // Started by Windows at login: stay in the tray. Started by the user (the Start menu): show the window.
  if (!process.argv.includes('--autostart')) showWindow();
  // Once after the first install, at the first start by the user (not at login): how to pin the icon.
  if (pinGuide.due(app.getPath('userData'))) {
    pinGuide.shown(app.getPath('userData'));
    showGuide();
  }
  writeStatus();
  connectFolder();
}

if (!app.requestSingleInstanceLock({ quit: QUIT_ASKED })) {
  // A second start: the first instance gets 'second-instance' and shows its drop window (or quits, for --quit).
  app.exit(0);
} else if (QUIT_ASKED) {
  // Asked to quit, and no copy is running: nothing to do, and nothing is started.
  app.exit(0);
} else {
  app.on('second-instance', (event, argv, workingDirectory, data) => {
    if ((data && data.quit === true) || (Array.isArray(argv) && argv.includes('--quit'))) {
      quit();
      return;
    }
    state.secondInstances += 1;
    trace('second-start');
    if (state.t) showWindow();
    writeStatus();
  });
  // The app lives in the tray: closing every window does not end it.
  app.on('window-all-closed', () => {});
  app.on('before-quit', () => {
    trace('before-quit');
    state.quitting = true;
  });
  app.on('will-quit', () => trace('will-quit'));
  app.on('quit', () => trace('quit-event'));
  app.whenReady().then(start);
}

// For the tests (they run the app through Playwright): the parts they look at.
globalThis.toolbox = { state, aboutTexts, setLanguage, setStartWithWindows, showDropWindow, quit, showGuide, showWindow, setKeepRunning };
Object.assign(globalThis.toolbox, { showRoutes, saveSettings, routes });
