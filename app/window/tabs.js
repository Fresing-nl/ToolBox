'use strict';
// The web tools' tabs (task 0014): their storage, and what a tab may do.
// - Storage: one session for every tool, in a folder of its own (session.fromPath), NOT in the app's data folder –
//   the uninstaller deletes that one (package.json deleteAppDataOnUninstall), and the houses saved in House Planner
//   must survive an uninstall (trial 1.2). Each web address keeps its own part, as in a browser.
// - A tab is sandboxed, with context isolation and no Node. It shows only its own web address (the profile's url:
//   its origin and the folder of its path); a link elsewhere opens in the browser when it is https, and is dropped
//   otherwise. New windows go to the browser the same way. Every permission is refused except fullscreen and
//   writing to the clipboard, and those only for a tool of the profile.
const fs = require('fs');
const path = require('path');
const { app, session, WebContentsView } = require('electron');
const { webPrefix } = require('./profile');

// FRESING_TOOLBOX_TOOLS_DATA: for the tests only (the tools' storage in a folder of the test's own).
// FRESING_TOOLBOX_TEST_SITES: for the tests only – a folder whose sub-folder <name> answers for https://<name>.test/,
//   so a stand-in web tool has a real https address without a server.
// FRESING_TOOLBOX_DOWNLOADS: for the tests only – a tool's download is saved in this folder without Windows' Save As.
const TEST_SITES = process.env.FRESING_TOOLBOX_TEST_SITES || '';
const DOWNLOADS = process.env.FRESING_TOOLBOX_DOWNLOADS || '';
const ALLOWED = new Set(['fullscreen', 'clipboard-sanitized-write']);
const TEST_HOST = /^[a-z0-9-]+\.test$/;
const BROWSER_EVERY_MS = 1000;      // a tool sends at most one address a second to the browser
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

/** The tools' storage folder: beside the app's data, never inside it. Windows: %LOCALAPPDATA%\Fresing ToolBox tools. */
function toolsDataPath() {
  if (process.env.FRESING_TOOLBOX_TOOLS_DATA) return process.env.FRESING_TOOLBOX_TOOLS_DATA;
  const base = process.platform === 'win32' && process.env.LOCALAPPDATA ? process.env.LOCALAPPDATA : app.getPath('appData');
  return path.join(base, app.getName() + ' tools');
}

const startsWith = (url, prefix) => typeof url === 'string' && url.startsWith(prefix);
const isHttps = (url) => {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
};

/** The tools' session, made once: permissions, and the stand-in sites of the tests. `profilePrefixes()` gives the
    addresses of the profile's web tools; `log` hears every permission asked (for the tests). */
function toolsSession({ profilePrefixes, log }) {
  const ses = session.fromPath(toolsDataPath());
  const fromProfile = (url) => profilePrefixes().some((p) => startsWith(url, p));
  ses.setPermissionRequestHandler((wc, permission, callback, details) => {
    const url = (details && details.requestingUrl) || (wc && wc.getURL()) || '';
    const ok = ALLOWED.has(permission) && fromProfile(url);
    log({ permission, url, answer: ok });
    callback(ok);
  });
  ses.setPermissionCheckHandler((wc, permission, origin, details) => {
    const url = (details && (details.requestingUrl || details.embeddingOrigin)) || origin || '';
    return ALLOWED.has(permission) && fromProfile(url.endsWith('/') ? url : url + '/');
  });
  ses.setDevicePermissionHandler(() => false);
  // A tool's download (House Planner's "Back up everything", an export): Windows' Save As, starting in Downloads.
  ses.on('will-download', (event, item) => {
    const name = path.basename(item.getFilename() || 'download');
    log({ download: name });
    if (DOWNLOADS) item.setSavePath(path.join(DOWNLOADS, name));
    else item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), name) });
  });
  ses.setDisplayMediaRequestHandler((request, callback) => callback({}));
  if (TEST_SITES) {
    ses.protocol.handle('https', (request) => {
      const u = new URL(request.url);
      if (!TEST_HOST.test(u.hostname)) return ses.fetch(request, { bypassCustomProtocolHandlers: true });
      const root = path.join(TEST_SITES, u.hostname.slice(0, -5));
      const file = path.join(root, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return new Response('', { status: 404 });
      return new Response(fs.readFileSync(file), { headers: { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' } });
    });
  }
  return ses;
}

/** A tab for a web tool of the profile. `toBrowser(url)` opens an address in the browser; `onKey(input)` hears the
    window's keys first (Ctrl+Tab, Ctrl+1…9) and returns true when it took one; `onGone()` hears that the tab's page
    is gone (it closed itself); `onFullScreen(on)` that it asks for the whole window; `onLeaving()` asks the user
    whether a page with unsaved work may close (true: close it). */
function makeTab({ tool, ses, toBrowser, onKey, log, onGone = () => {}, onFullScreen = () => {}, onLeaving = () => true }) {
  const prefix = webPrefix(tool.url);
  const view = new WebContentsView({
    webPreferences: {
      session: ses,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      webviewTag: false,
      navigateOnDragDrop: false,
      spellcheck: false,
    },
  });
  const wc = view.webContents;
  let lastBrowser = 0;
  const outside = (url) => {
    if (!isHttps(url)) return 'refused';
    const now = Date.now();
    if (now - lastBrowser < BROWSER_EVERY_MS) return 'too-often';
    lastBrowser = now;
    toBrowser(url);
    return 'browser';
  };
  const leave = (event, url) => {
    if (startsWith(url, prefix)) return;
    event.preventDefault();
    log({ navigation: url, answer: outside(url) });
  };
  wc.on('will-navigate', (event) => leave(event, event.url));
  wc.on('will-redirect', (event) => {
    if (event.isMainFrame) leave(event, event.url);
  });
  wc.setWindowOpenHandler(({ url }) => {
    log({ newWindow: url, answer: outside(url) });
    return { action: 'deny' };
  });
  // a page that has unsaved work asks before it closes (the tab's ×, Quit): the user decides
  wc.on('will-prevent-unload', (event) => {
    if (onLeaving()) event.preventDefault();
  });
  wc.on('destroyed', () => onGone());
  wc.on('enter-html-full-screen', () => onFullScreen(true));
  wc.on('leave-html-full-screen', () => onFullScreen(false));
  // Web Bluetooth: never a device chosen for the page
  wc.on('select-bluetooth-device', (event, devices, callback) => {
    event.preventDefault();
    callback('');
  });
  wc.on('before-input-event', (event, input) => {
    if (onKey(input)) event.preventDefault();
  });
  wc.loadURL(tool.url).catch(() => {
    // offline and no copy of its own: the page shows Chromium's own error; the tab stays
  });
  return { tool, view, prefix };
}

module.exports = { toolsSession, makeTab, toolsDataPath, isHttps };
