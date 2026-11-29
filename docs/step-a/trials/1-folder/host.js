// Trial 1.1 and 1.2: the window gives a web tool the Toolbox folder without a picker; each tool keeps its own storage.
// Run: electron host.js <phase> <userData> (phase: first | again). Prints one JSON line per check, "RESULT {...}".
const { app, BaseWindow, WebContentsView, session, ipcMain } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
app.commandLine.appendSwitch('no-sandbox');
const [phase, userData] = process.argv.slice(-2);
app.setPath('userData', userData);
const HOME = process.env.TRIAL_HOME || os.homedir();
const BOX = path.join(HOME, 'Toolbox');
const OTHER = path.join(HOME, 'Not-the-Toolbox');
const TOOL = 'http://127.0.0.1:47611', STRANGER = 'http://127.0.0.1:47612';   // a tool of the profile, and a page that is not
const PROFILE_ORIGINS = new Set([TOOL]);
const out = (check, v) => console.log('RESULT ' + JSON.stringify({ phase, platform: process.platform, check, ...v }));

const same = (a, b) => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
const inBox = p => { if (!p) return false; const r = path.resolve(p); return same(r, BOX) || same(r.slice(0, BOX.length + 1), BOX + path.sep); };

const vendor = fs.readFileSync(path.join(__dirname, '..', 'vendor', 'toolbox-folder.js'));
const page = fs.readFileSync(path.join(__dirname, 'tool.html'));
for (const port of [47611, 47612]) http.createServer((q, r) => {
  if (q.url === '/toolbox-folder.js') { r.setHeader('content-type', 'text/javascript'); return r.end(vendor); }
  r.setHeader('content-type', 'text/html'); r.end(page);
}).listen(port, '127.0.0.1');

app.whenReady().then(async () => {
  if (phase === 'first') {
    fs.mkdirSync(path.join(BOX, 'tools'), { recursive: true });
    fs.writeFileSync(path.join(BOX, 'toolbox-folder.json'), '{"format": "toolbox-folder", "version": "0.2"}\n');
    fs.mkdirSync(OTHER, { recursive: true });
  }
  // the tools' storage in a folder of its own, beside the app's data folder (which the uninstaller deletes)
  const TOOLS_DATA = userData + '-tools';
  const ses = session.fromPath(TOOLS_DATA);
  const asked = [];
  ses.setPermissionRequestHandler((wc, perm, cb, d) => {
    const origin = d.requestingUrl ? new URL(d.requestingUrl).origin : '';
    const ok = perm === 'fileSystem' && PROFILE_ORIGINS.has(origin) && inBox(d.filePath);
    asked.push({ perm, origin, path: d.filePath, answer: ok }); cb(ok);
  });
  ses.setPermissionCheckHandler((wc, perm, origin, d) => perm === 'fileSystem' && PROFILE_ORIGINS.has(new URL(origin).origin) && inBox(d.filePath));
  ses.on('file-system-access-restricted', (e, d, cb) => { out('restricted', { path: d.path }); cb('deny'); });

  const win = new BaseWindow({ width: 900, height: 600, show: true });
  const view = (origin) => {
    const v = new WebContentsView({ webPreferences: { session: ses, preload: PROFILE_ORIGINS.has(origin) ? path.join(__dirname, 'preload.js') : undefined, contextIsolation: true, sandbox: true } });
    win.contentView.addChildView(v); v.setBounds({ x: 0, y: 0, width: 900, height: 600 }); return v;
  };
  const drop = async (wc, folder) => {
    const dbg = wc.debugger; if (!dbg.isAttached()) dbg.attach('1.3');
    const data = { items: [], files: [folder], dragOperationsMask: 1 };
    for (const type of ['dragEnter', 'dragOver', 'drop']) await dbg.sendCommand('Input.dispatchDragEvent', { type, x: 200, y: 200, data });
  };
  ipcMain.handle('toolbox-folder', async e => {
    const origin = new URL(e.senderFrame.url).origin;
    if (!PROFILE_ORIGINS.has(origin)) return 'not a tool of the profile';
    if (!fs.existsSync(path.join(BOX, 'toolbox-folder.json'))) return 'no Toolbox folder';
    await drop(e.sender, BOX); return 'ok';
  });
  const js = (wc, code) => wc.executeJavaScript(code, true);   // true = as from a click
  const intercept = async wc => { const d = wc.debugger; if (!d.isAttached()) d.attach('1.3'); await d.sendCommand('Page.enable'); await d.sendCommand('Page.setInterceptFileChooserDialog', { enabled: true }); };

  const t = view(TOOL); await t.webContents.loadURL(TOOL + '/');
  out('at start', await js(t.webContents, 'atStart()'));
  if (phase === 'first') {
    out('storage folder', { separate: !TOOLS_DATA.startsWith(userData + path.sep), exists: fs.existsSync(TOOLS_DATA) });
    out('connect (one click, no picker)', await js(t.webContents, 'connect()'));
    out('on disk', { tools: fs.readdirSync(path.join(BOX, 'tools')).sort(), manifest: fs.existsSync(path.join(BOX, 'tools', 'nl.fresing.trial-tool', 'toolbox.json')) });
  } else {
    // the real picker is reached for any other folder; DevTools intercepts it here so no dialog blocks the test
    await intercept(t.webContents);
    out('picker with another id', { page: await js(t.webContents, 'otherPicker()') });
    // a folder that is not the Toolbox, dropped by the window's way: refused by the permission handler
    asked.length = 0; await js(t.webContents, 'window.dropped = null');
    await drop(t.webContents, OTHER); await new Promise(r => setTimeout(r, 800));
    out('another folder dropped in', { page: await js(t.webContents, 'window.dropped'), asked: [...asked] });
    // a page that is not in the profile: no answer from the window, the real picker opens
    const s = view(STRANGER); await s.webContents.loadURL(STRANGER + '/'); await intercept(s.webContents);
    out('page not in the profile', { atStart: await js(s.webContents, 'atStart()'), picker: await js(s.webContents, 'toolboxPicker()') });
  }
  app.exit(0);
});
