// Trial 1.4: a file dropped anywhere on the window reaches the router, and from there the tool shown.
// The window: a tool bar (the app's own page) on top and a web tool below, as in the screens. Drops are made with the
// DevTools protocol (Input.dispatchDragEvent with a real file path) – the renderer's own drop path, not a real Explorer drag.
const { app, BaseWindow, WebContentsView, ipcMain } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
app.commandLine.appendSwitch('no-sandbox');
const out = v => console.log('RESULT ' + JSON.stringify({ platform: process.platform, ...v }));
const wait = ms => new Promise(r => setTimeout(r, ms));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'step-a-drop-'));
const FILE = path.join(dir, process.env.TRIAL_NAME || 'Made-up part & spaces é.step');
fs.writeFileSync(FILE, 'ISO-10303-21;\nHEADER;\nFILE_SCHEMA((\'AUTOMOTIVE_DESIGN\'));\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;\n');
const pages = {
  '/takes-drops': `<!doctype html><title>Tool that takes drops</title><body style="margin:0;height:100vh"><script>
    window.got = null; document.body.addEventListener('dragover', e => e.preventDefault());
    document.body.addEventListener('drop', async e => { e.preventDefault(); const f = e.dataTransfer.files[0];
      window.got = { name: f.name, size: f.size, head: (await f.text()).slice(0, 13) }; });</script>`,
  '/no-drops': `<!doctype html><title>Tool without drops</title><body style="margin:0;height:100vh">A page that does nothing with drops`,
  '/bar': `<!doctype html><title>bar</title><body style="margin:0;height:48px;background:#1A2027">`,
};
http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(pages[q.url] || ''); }).listen(47631, '127.0.0.1');
const BASE = 'http://127.0.0.1:47631';

app.whenReady().then(async () => {
  const win = new BaseWindow({ width: 1280, height: 800, show: true });
  const routed = [];
  ipcMain.on('dropped', (e, d) => routed.push(d));      // here the router's popup (task 0006) would open with these paths
  const bar = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'bar-preload.js'), sandbox: false } });
  const tool = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'tool-preload.js'), sandbox: false, partition: 'persist:tools' } });
  win.contentView.addChildView(bar); win.contentView.addChildView(tool);
  bar.setBounds({ x: 0, y: 0, width: 1280, height: 48 }); tool.setBounds({ x: 0, y: 48, width: 1280, height: 752 });
  const navs = [];
  tool.webContents.on('will-navigate', (e, url) => { navs.push(url); if (!url.startsWith(BASE)) { e.preventDefault(); routed.push({ where: 'tool page (no drop handling): navigation stopped', paths: [url] }); } });
  await bar.webContents.loadURL(BASE + '/bar');
  const drag = async (wc, x, y, file, steps = ['dragEnter', 'dragOver', 'dragOver', 'drop']) => {
    const d = wc.debugger; if (!d.isAttached()) d.attach('1.3');
    const data = { items: [], files: [file], dragOperationsMask: 1 };
    for (const type of steps) { await d.sendCommand('Input.dispatchDragEvent', { type, x, y, data }); await wait(60); }
    await wait(400);
  };
  const check = async (what, fn) => { routed.length = 0; navs.length = 0; const extra = await fn(); out({ what, router: [...routed], ...extra }); };

  await check('dropped on the tool bar', () => drag(bar.webContents, 600, 24, FILE));
  await tool.webContents.loadURL(BASE + '/takes-drops');
  await check('dropped on a tool that takes drops, mid-page', async () => { await drag(tool.webContents, 640, 300, FILE); return { page: await tool.webContents.executeJavaScript('window.got'), stripLeft: await tool.webContents.executeJavaScript('!!document.querySelector("[data-toolbox-strip]")') }; });
  await tool.webContents.executeJavaScript('window.got = null');
  await check('dropped on the strip "Open with…" of that tool', async () => { await drag(tool.webContents, 640, 720, FILE); return { page: await tool.webContents.executeJavaScript('window.got') }; });
  await tool.webContents.executeJavaScript('window.got = null');
  await check('handed to the tool shown, by the window (a drop made for the user)', async () => { await drag(tool.webContents, 640, 300, FILE); return { page: await tool.webContents.executeJavaScript('window.got') }; });
  await tool.webContents.loadURL(BASE + '/no-drops');
  await check('dropped on a tool that does nothing with drops', async () => { await drag(tool.webContents, 640, 300, FILE); await wait(500); return { navigationsTried: [...navs].map(u => u.startsWith('file:') ? 'file:…' + path.basename(decodeURIComponent(u)) : u), toolStillShown: tool.webContents.getURL() }; });
  app.exit(0);
});
