// Trial 1.3: a web tool opened by its web address inside the window vs. a copy shipped with the app.
// Run: electron host.js, with TRIAL_STEP, TRIAL_DATA, TRIAL_SITE (a folder or an https address) and TRIAL_SINGLE (a file or -)
// set (not as arguments: on Windows an address as an argument stopped Electron at once). Prints "RESULT {...}" lines.
// Steps: online (first visit), offline (same run, the site stops answering), restart-offline (a new start, no site),
// update (the site has a new version), file (the one-file copy opened from disk, no site).
const { app, BrowserWindow, session } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
app.commandLine.appendSwitch('no-sandbox');
const { TRIAL_STEP: step, TRIAL_DATA: userData, TRIAL_SITE: site, TRIAL_SINGLE: single } = process.env;
app.setPath('userData', userData);
const out = v => console.log('RESULT ' + JSON.stringify({ step, ...v }));
const wait = ms => new Promise(r => setTimeout(r, ms));
const remote = /^https:/.test(site);
let srv = null, URL_ = site;

function serve(dir, marker) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
  srv = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/house-planner\//, '/');
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
    let body = fs.readFileSync(f);
    if (marker && (p === '/sw.js' || p === '/index.html')) body = Buffer.from(body.toString('utf8').replace(/hp-[0-9a-f]{6,}/g, 'hp-' + marker));
    r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); r.setHeader('cache-control', 'no-cache'); r.end(body);
  }).listen(47621, '127.0.0.1');
  URL_ = 'http://127.0.0.1:47621/house-planner/';
}
async function look(w) {
  return w.webContents.executeJavaScript(`(async () => ({
    url: location.href.replace(/[^/]*$/, ''), origin: location.origin,
    started: !!document.querySelector('#app') && document.querySelector('#app').children.length > 0,
    title: document.title,
    worker: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
    caches: (self.caches ? await caches.keys() : []).filter(k => k.startsWith('hp-')).length,
    updateBar: !!document.getElementById('update-bar'),
    folderPicker: typeof showDirectoryPicker === 'function',
  }))()`);
}
app.whenReady().then(async () => {
  const ses = session.fromPartition('persist:tools');
  const w = new BrowserWindow({ width: 1280, height: 800, show: true, webPreferences: { partition: 'persist:tools' } });
  w.webContents.on('console-message', () => {});
  const open = async u => { const t0 = Date.now(); try { await w.loadURL(u); } catch (e) { return { loadError: e.code || e.message }; } const ms = Date.now() - t0; await wait(2500); return { loadMs: ms }; };
  if (step === 'online') {
    if (!remote) serve(site);
    let r = await open(URL_); out({ what: 'first visit, online', ...r, ...(await look(w)) });
    await w.webContents.executeJavaScript('navigator.serviceWorker && navigator.serviceWorker.ready.then(() => 1)'); await wait(1500);
    r = await open(URL_); out({ what: 'second visit, online', ...r, ...(await look(w)) });
    if (srv) srv.close(); else ses.enableNetworkEmulation({ offline: true });
    r = await open(URL_); out({ what: 'same run, site not answering', ...r, ...(await look(w)) });
  } else if (step === 'restart-offline') {
    if (remote) ses.enableNetworkEmulation({ offline: true }); else URL_ = 'http://127.0.0.1:47621/house-planner/';
    const r = await open(URL_); out({ what: 'new start of the app, site not answering', ...r, ...(await look(w)) });
  } else if (step === 'update') {
    if (remote) { out({ what: 'update', skipped: 'the real site has no new version on demand' }); app.exit(0); return; }
    serve(site, 'f00d' + Date.now().toString(16).slice(-6));
    let r = await open(URL_); await w.webContents.executeJavaScript('navigator.serviceWorker.getRegistration().then(g => g && g.update())'); await wait(4000);
    out({ what: 'site has a new version', ...r, ...(await look(w)) });
  } else if (step === 'file') {
    const r = await open(require('url').pathToFileURL(path.resolve(single)).href);
    out({ what: 'one-file copy from disk, no site', ...r, ...(await look(w)) });
  }
  app.exit(0);
});
