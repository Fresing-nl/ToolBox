'use strict';
// The Fresing ToolBox window (task 0014, step A1): one BaseWindow with the window's own page (the bar, Tools,
// Settings: shell.html) and one WebContentsView per open web tool, laid over the page below the bar. Opened from the
// tray and the Start menu; one window – a second start brings it to the front. Closing it hides it while "Keep
// running when the window is closed" is on (the default), and quits the app when it is off.
const path = require('path');
const { BaseWindow, WebContentsView, Menu, ipcMain, screen, dialog } = require('electron');
const profiles = require('./profile');
const tabs = require('./tabs');

const BAR = 44;                       // the bar's height: the logo rule asks for at least 37 px
const CAPTION = 138;                  // Windows' own three buttons at the right of the bar (titleBarOverlay)
const SIZE = { width: 1280, height: 800, minWidth: 800, minHeight: 560 };
const WINDOWS = process.platform === 'win32';

/** ctx: what the window needs from the router (app/main.js) – see main.js windowContext(). */
function create(ctx) {
  const loaded = profiles.load();
  const profile = loaded.profile;
  const w = {
    win: null,
    shell: null,
    tabs: [],                 // [{ tool, view, prefix }] in the bar's order
    active: 'tools',          // 'tools' · 'settings' · a tool's id
    page: 'general',          // the part of Settings shown
    permissions: [],          // every permission and navigation a tab asked for (for the tests)
    session: null,
  };
  const webTools = () => (profile ? profile.tools.filter((x) => x.kind === 'web' && x.state === 'ready') : []);
  const log = (entry) => {
    w.permissions.push(entry);
    if (w.permissions.length > 200) w.permissions.shift();
    ctx.changed();
  };

  function ses() {
    if (!w.session) w.session = tabs.toolsSession({ profilePrefixes: () => webTools().map((x) => profiles.webPrefix(x.url)), log });
    return w.session;
  }

  // ---------------------------------------------------------------- the window
  function make() {
    const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
    const colours = profile ? profile.look.colours : null;
    const opts = {
      width: Math.min(SIZE.width, area.width),
      height: Math.min(SIZE.height, area.height),
      minWidth: Math.min(SIZE.minWidth, area.width),
      minHeight: Math.min(SIZE.minHeight, area.height),
      show: false,
      title: profile ? profile.window_title : ctx.tr()('window.title'),
      icon: ctx.icon,
      backgroundColor: colours ? colours.bar : '#1A2027',
    };
    if (WINDOWS) {
      // The bar is the window's own page; Windows draws its own minimise, maximise and close over its right end.
      opts.titleBarStyle = 'hidden';
      opts.titleBarOverlay = { color: colours ? colours.bar : '#1A2027', symbolColor: colours ? colours.line : '#D3D9DE', height: BAR };
    }
    const win = new BaseWindow(opts);
    win.setMenu(null);
    const shell = new WebContentsView({
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        spellcheck: false,
      },
    });
    shell.setBackgroundColor(colours ? colours.ground : '#F1F3F5');
    win.contentView.addChildView(shell);
    shell.webContents.on('will-navigate', (event) => event.preventDefault());
    shell.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    shell.webContents.on('before-input-event', (event, input) => {
      if (key(input)) event.preventDefault();
    });
    shell.webContents.loadFile(path.join(__dirname, 'shell.html'));
    win.on('resize', layout);
    win.on('close', (event) => {
      if (ctx.quitting()) return;
      event.preventDefault();
      win.hide();
      // Quit destroys this window: never from inside its own close event (Windows ends the app with 0xC000041D)
      if (!ctx.settings().keepRunning) setImmediate(() => ctx.quit());
    });
    // what the tools saved is written to disk when the window goes out of sight, and before Windows ends the session
    // (shut down, restart, log off) – then the window lets itself be closed, as at Quit
    win.on('hide', flush);
    win.on('query-session-end', flush);
    win.on('session-end', () => {
      flush();
      ctx.sessionEnding();
    });
    win.on('show', ctx.changed);
    win.on('hide', ctx.changed);
    // A BaseWindow does not close its views' pages by itself: they go with it
    win.on('closed', () => {
      for (const x of [w.shell, ...w.tabs.map((tab) => tab.view)]) {
        if (x && !x.webContents.isDestroyed()) x.webContents.close();
      }
      w.win = null;
      w.shell = null;
      w.tabs = [];
    });
    w.win = win;
    w.shell = shell;
    layout();
    return win;
  }

  function layout() {
    if (!w.win) return;
    const { width, height } = w.win.getContentBounds();
    w.shell.setBounds({ x: 0, y: 0, width, height });
    for (const tab of w.tabs) {
      // a tool in full screen (its own fullscreen button) gets the whole window, the bar too
      const top = tab.fullScreen ? 0 : BAR;
      tab.view.setBounds({ x: 0, y: top, width, height: Math.max(0, height - top) });
    }
  }

  function flush() {
    try {
      if (w.session) w.session.flushStorageData();
    } catch {
      // nothing to write
    }
  }

  /** a tool's page has unsaved work and asks before it closes: the user decides (true: close it anyway) */
  function leaving(tool) {
    const t = ctx.tr();
    const answer = dialog.showMessageBoxSync(w.win || undefined, {
      type: 'question',
      title: tool.name,
      message: t('window.leave-title', { name: tool.name }),
      detail: t('window.leave-detail'),
      buttons: [t('window.leave-stay'), t('window.leave-close')],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
    });
    return answer === 1;
  }

  /** a tab whose page is gone (it closed itself): out of the bar and the window */
  function gone(tab) {
    const i = w.tabs.indexOf(tab);
    if (i < 0) return;
    w.tabs.splice(i, 1);
    if (w.win) w.win.contentView.removeChildView(tab.view);
    if (w.active === tab.tool.id) select(w.tabs.length ? w.tabs[Math.min(i, w.tabs.length - 1)].tool.id : 'tools');
    else refresh();
  }

  /** to the front; `then` runs once it shows (the pinning guide comes forward with it) */
  function show(then = () => {}) {
    const win = w.win || make();
    if (win.isMinimized()) win.restore();
    const front = () => {
      win.show();
      win.focus();
      then();
    };
    if (w.shell.webContents.isLoading()) w.shell.webContents.once('did-finish-load', front);
    else front();
    return win;
  }

  const visible = () => !!w.win && w.win.isVisible();

  /** at Quit: what the tools saved to disk, then the window and its pages closed (no page is asked) */
  function destroy() {
    flush();
    if (w.win && !w.win.isDestroyed()) w.win.destroy();
  }

  // ---------------------------------------------------------------- tabs and pages
  function select(id) {
    const tab = w.tabs.find((x) => x.tool.id === id);
    w.active = tab ? id : id === 'settings' ? 'settings' : 'tools';
    for (const x of w.tabs) x.view.setVisible(x === tab);
    if (tab && !tab.view.webContents.isDestroyed()) tab.view.webContents.focus();
    else if (w.shell && !w.shell.webContents.isDestroyed()) w.shell.webContents.focus();
    refresh();
  }

  function openTool(id) {
    const tool = webTools().find((x) => x.id === id);
    if (!tool) return false;
    if (!w.win) show();
    if (!w.tabs.some((x) => x.tool.id === id)) {
      let tab = null;
      tab = tabs.makeTab({
        tool, ses: ses(), toBrowser: ctx.toBrowser, onKey: key, log,
        onGone: () => gone(tab),
        onFullScreen: (on) => {
          tab.fullScreen = on;
          layout();
        },
        onLeaving: () => leaving(tool),
      });
      w.tabs.push(tab);
      w.win.contentView.addChildView(tab.view);
      layout();
    }
    select(id);
    return true;
  }

  /** the tab's ×: its page may ask first (unsaved work); it leaves the bar once its page is gone */
  function closeTab(id) {
    const tab = w.tabs.find((x) => x.tool.id === id);
    if (!tab) return;
    if (tab.view.webContents.isDestroyed()) gone(tab);
    else tab.view.webContents.close({ waitForBeforeUnload: true });
  }

  /** The window's keys, wherever the focus is: Ctrl+Tab and Ctrl+Shift+Tab go round Tools and the open tools,
      Ctrl+1…9 go to the first … ninth open tool. True when the key was taken. */
  function key(input) {
    if (input.type !== 'keyDown' || !input.control || input.alt || input.meta) return false;
    const order = ['tools', ...w.tabs.map((x) => x.tool.id)];
    if (input.key === 'Tab') {                        // not shown: a key's name
      const at = Math.max(0, order.indexOf(w.active));
      select(order[(at + (input.shift ? order.length - 1 : 1)) % order.length]);
      return true;
    }
    if (/^[1-9]$/.test(input.key) && !input.shift) {
      const tab = w.tabs[Number(input.key) - 1];
      if (tab) select(tab.tool.id);
      return true;
    }
    return false;
  }

  /** "+": the web tools of the profile, as a menu under the button */
  function addMenu(at) {
    const items = webTools().map((x) => ({
      id: 'add-' + x.id,
      label: x.name,
      type: 'checkbox',
      checked: w.tabs.some((y) => y.tool.id === x.id),
      click: () => openTool(x.id),
    }));
    if (!items.length) items.push({ label: ctx.tr()('window.add-none'), enabled: false });
    const menu = Menu.buildFromTemplate(items);
    w.addMenu = menu;
    if (w.win) menu.popup({ window: w.win, x: Math.round(at && at.x) || 0, y: Math.round(at && at.y) || BAR });
    return menu;
  }

  // ---------------------------------------------------------------- what the page shows
  function refresh() {
    if (w.shell && !w.shell.webContents.isDestroyed()) w.shell.webContents.send('window:changed');
    ctx.changed();
  }

  function profileView() {
    if (!profile) return null;
    const file = (f) => (f ? 'file://' + path.join(loaded.dir, f).split(path.sep).join('/').replace(/^\/*/, '/') : null);
    return {
      id: profile.id,
      name: profile.name,
      title: profile.window_title,
      colours: profile.look.colours,
      fonts: profile.look.fonts,
      mark: file(profile.look.mark),
      logo: file(profile.look.logo),
      ownRoutes: profile.own_routes,
      tools: profile.tools.map((x) => ({
        id: x.id, name: x.name, line: x.line || '', kind: x.kind, state: x.state, icon: file(x.icon),
        url: x.url || null, download: x.download || null, toolboxFolder: x.toolbox_folder,
      })),
    };
  }

  function view() {
    return {
      texts: ctx.tr().all(),
      locale: ctx.tr().locale,
      version: ctx.version,
      windows: WINDOWS,
      caption: WINDOWS ? CAPTION : 0,
      bar: BAR,
      profile: profileView(),
      profileBroken: !loaded.ok,
      tabs: w.tabs.map((x) => ({ id: x.tool.id })),
      active: w.active,
      page: w.page,
      settings: {
        language: ctx.tr().code,
        languages: ctx.languages(),
        startWithWindows: ctx.settings().startWithWindows,
        keepRunning: ctx.settings().keepRunning,
      },
    };
  }

  /** the Tools page's live part: each tool's state, the Toolbox folder, the user's own routes */
  async function toolsView() {
    const folderTools = (await ctx.folderTools()) || [];
    const states = {};
    for (const x of (profile ? profile.tools : [])) {
      let s;
      if (x.state === 'coming') s = 'coming';
      else if (x.kind === 'web') s = w.tabs.some((y) => y.tool.id === x.id) ? 'open' : 'ready';
      else {
        const m = folderTools.find((y) => y.id === x.id);
        s = !m ? 'missing' : m.open ? 'running' : 'installed';
      }
      states[x.id] = s;
    }
    return { states, folder: Object.assign(ctx.folderView(), { tools: folderTools.length }), routes: await ctx.routesView() };
  }

  // ---------------------------------------------------------------- the page's requests (shell's preload)
  const fromShell = (event) => !!w.shell && event.sender === w.shell.webContents;
  const handle = (channel, fn) => ipcMain.handle(channel, (event, ...args) => (fromShell(event) ? fn(...args) : null));
  const on = (channel, fn) => ipcMain.on(channel, (event, ...args) => {
    if (fromShell(event)) fn(...args);
  });
  handle('window:view', () => view());
  handle('window:tools', () => toolsView());
  on('window:select', (id) => {
    if (id === 'settings' || id === 'tools' || w.tabs.some((x) => x.tool.id === id)) select(id);
  });
  on('window:settings-page', (page) => {
    if (['general', 'routes', 'profile', 'about'].includes(page)) w.page = page;
    select('settings');
  });
  on('window:open-tool', (id) => openTool(String(id)));
  on('window:close-tab', (id) => closeTab(String(id)));
  on('window:add-menu', (at) => addMenu(at));
  on('window:get-it', (id) => {
    const x = profile && profile.tools.find((y) => y.id === id && y.kind === 'program' && y.download);
    if (x) ctx.toBrowser(x.download);
  });
  on('window:open-folder', () => ctx.openFolder());
  on('window:open-drop', () => ctx.openDropWindow());
  on('window:set', (setting, value) => {
    if (setting === 'language' && typeof value === 'string' && ctx.languages().some((l) => l.code === value)) ctx.setLanguage(value);
    if (setting === 'startWithWindows') ctx.setStartWithWindows(!!value);
    if (setting === 'keepRunning') ctx.setKeepRunning(!!value);
  });

  return {
    show,
    visible,
    destroy,
    refresh,
    openTool,
    closeTab,
    select,
    addMenu,
    profile: loaded,
    get win() { return w.win; },
    get shell() { return w.shell; },
    get session() { return ses(); },
    tab: (id) => w.tabs.find((x) => x.tool.id === id) || null,
    status: () => ({
      visible: visible(),
      active: w.active,
      page: w.page,
      tabs: w.tabs.map((x) => x.tool.id),
      tabsShown: w.tabs.filter((x) => x.view.getVisible()).map((x) => x.tool.id),
      profile: loaded.ok ? profile.id : null,
      profileErrors: loaded.errors,
      storage: w.session ? w.session.storagePath : null,
      permissions: w.permissions.slice(),
    }),
  };
}

module.exports = { create, BAR, CAPTION };
