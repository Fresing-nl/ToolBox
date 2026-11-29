// Runs trial 1.1/1.2: first start, then a new start of the app (same data folder). Writes result-<platform>.txt.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const E = path.join(__dirname, '..', '..', '..', '..', 'node_modules', 'electron'), electron = require(E);
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'step-a-trial1-'));
const lines = [`Trial 1.1/1.2 · ${new Date().toISOString()} · ${process.platform} ${os.release()} · Electron ${require(path.join(E, 'package.json')).version}`,
  `Toolbox folder: ${process.env.TRIAL_HOME ? '(a made-up home folder)' : '<home folder>'}${path.sep}Toolbox`];
for (const phase of ['first', 'again']) {
  if (phase === 'again') {   // as the uninstaller does today (deleteAppDataOnUninstall): the app's data folder goes
    fs.rmSync(data, { recursive: true, force: true });
    lines.push(JSON.stringify({ step: 'between the two starts', check: "the app's data folder deleted, as the uninstaller does", gone: !fs.existsSync(data), toolsDataKept: fs.existsSync(data + '-tools') }));
  }
  const o = execFileSync(electron, ['--no-sandbox', path.join(__dirname, 'host.js'), phase, data], { encoding: 'utf8', env: process.env, timeout: 90000 });
  for (const l of o.split(/\r?\n/)) if (l.startsWith('RESULT ')) lines.push(l.slice(7));
}
// 1.2: the same address opened in a browser of its own (Chromium through Playwright, a fresh profile) after the window saved a house
(async () => {
  const http = require('http');
  const vendor = fs.readFileSync(path.join(__dirname, '..', 'vendor', 'toolbox-folder.js')), page = fs.readFileSync(path.join(__dirname, 'tool.html'));
  const srv = http.createServer((q, r) => { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(q.url.endsWith('.js') ? vendor : page); }).listen(47611, '127.0.0.1');
  try {
    const { chromium } = require(path.join(__dirname, '..', '..', '..', '..', 'node_modules', 'playwright'));
    const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'step-a-browser-')), process.platform === 'win32' ? { headless: true, channel: 'msedge' } : { headless: true, executablePath: process.env.TRIAL_CHROME || '/opt/pw-browsers/chromium' });
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:47611/');
    lines.push(JSON.stringify({ phase: 'browser', browser: process.platform === 'win32' ? 'Edge' : 'Chromium', check: 'same address in a browser', ...(await p.evaluate('atStart()')) }));
    await ctx.close();
  } catch (e) { lines.push(JSON.stringify({ phase: 'browser', error: e.message.split('\n')[0] })); }
  srv.close();
  const text = lines.join('\n') + '\n';
  console.log(text);
  fs.writeFileSync(path.join(__dirname, `result-${process.platform}.txt`), text);
})();
