'use strict';
// Starting the app for the tests: from this checkout with Electron (Linux, under a virtual screen), or the installed
// app when TOOLBOX_EXE names its .exe (the Windows run on GitHub).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

function tempDir(name) {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'toolbox-' + name + '-'));
}

function command() {
  if (process.env.TOOLBOX_EXE) return { exe: process.env.TOOLBOX_EXE, args: [] };
  const args = [ROOT];
  if (process.platform === 'linux') args.push('--no-sandbox', '--disable-gpu');
  return { exe: require('electron'), args };
}

/** Environment for a run: its own settings folder (unless installed: the real one), a status file. */
function env(opts = {}) {
  const e = Object.assign({}, process.env);
  delete e.NODE_OPTIONS;            // Electron refuses some Node options of the test runner
  delete e.ELECTRON_RUN_AS_NODE;
  // Chromium on Linux without a UTF-8 locale drops a chosen file whose name has letters outside ASCII (task 0006)
  if (process.platform === 'linux' && !/utf-?8/i.test(e.LC_ALL || e.LANG || '')) e.LANG = 'C.UTF-8';
  if (opts.data) e.FRESING_TOOLBOX_DATA = opts.data;
  if (opts.status) e.FRESING_TOOLBOX_STATUS = opts.status;
  if (opts.langDir) e.FRESING_TOOLBOX_LANG_DIR = opts.langDir;
  if (opts.browser) e.FRESING_TOOLBOX_BROWSER = opts.browser;
  Object.assign(e, opts.env || {});
  // Never the real Toolbox folder of the machine the tests run on: one of the test's own, or a new empty one.
  e.FRESING_TOOLBOX_FOLDER = opts.folder || path.join(tempDir('folder'), 'Toolbox');
  delete e.TOOLBOX_HOME;
  return e;
}

async function launch(opts = {}) {
  const { _electron } = require('playwright');
  const c = command();
  const app = await _electron.launch({
    executablePath: c.exe,
    args: c.args.concat(opts.args || []),
    env: env(opts),
    timeout: 60000,
  });
  await waitFor(() => app.evaluate(() => !!(globalThis.toolbox && globalThis.toolbox.state.tray)), 'the tray');
  return app;
}

/** Start a plain second process (not through Playwright) and wait for it to end. */
function runPlain(opts = {}, timeoutMs = 30000) {
  const c = command();
  return new Promise((resolve, reject) => {
    const child = spawn(c.exe, c.args.concat(opts.args || []), { env: env(opts), stdio: 'ignore' });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('the second start did not end within ' + timeoutMs / 1000 + ' s'));
    }, timeoutMs);
    child.on('exit', (code) => {
      clearTimeout(timer);
      resolve(code);
    });
  });
}

async function waitFor(fn, what, timeoutMs = 20000) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    try {
      last = await fn();
      if (last) return last;
    } catch (err) {
      last = err;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('waited ' + timeoutMs / 1000 + ' s for ' + what + (last instanceof Error ? ': ' + last.message : ''));
}

/** Click a tray-menu item by id, as the user would. */
function clickMenu(app, id) {
  return app.evaluate((electron, itemId) => {
    const item = globalThis.toolbox.state.menu.getMenuItemById(itemId);
    if (!item) throw new Error('no menu item ' + itemId);
    item.click();
  }, id);
}

function menuItems(app) {
  return app.evaluate(() => {
    const walk = (items) => items.map((i) => ({
      id: i.id, type: i.type, label: i.label, checked: i.checked,
      submenu: i.submenu ? walk(i.submenu.items) : undefined,
    }));
    return walk(globalThis.toolbox.state.menu.items);
  });
}

async function dropWindow(app) {
  return waitFor(async () => {
    for (const page of app.windows()) {
      if ((await page.url()).endsWith('drop.html')) return page;
    }
    return null;
  }, 'the drop window');
}

// ---------------------------------------------------------------- the format's samples and checker (task 0005)
const SAMPLES = path.join(ROOT, 'tests', 'data', 'samples');
const CHECKER = path.join(ROOT, 'tests', 'format-checker', 'check.py');
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

/** a copy of the format's sample Toolbox folder (or of only its manifests), in a new temporary folder */
function sampleFolder(manifestsOnly = false) {
  const to = path.join(tempDir('samples'), 'Toolbox');
  fs.cpSync(path.join(SAMPLES, 'Toolbox'), to, {
    recursive: true,
    filter: (src) => !manifestsOnly || !/[\\/]inbox[\\/]|alive\.json$/.test(src),
  });
  return to;
}

/** the format's own checker (Python) on a folder, a job or a manifest: { ok, out } – ok when it found no ERROR */
function check(...paths) {
  const { spawnSync } = require('child_process');
  const r = spawnSync(PYTHON, [CHECKER, ...paths], { encoding: 'utf8' });
  if (r.error) throw new Error(`the format's checker needs Python with jsonschema (${PYTHON}): ${r.error.message}`);
  return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') };
}

// ---------------------------------------------------------------- a test program (task 0006)
/** A small program that writes the arguments it got to the file named by TB_ARGS_OUT: their number, then each on a
    line (UTF-8). On Linux a shell script; on Windows a real .exe, compiled from C# by Windows PowerShell (Add-Type),
    so it parses its command line as Windows programs do. `dir` may hold spaces. Returns its path. */
function argsProgram(dir, name = 'tb-echo-args') {
  const { spawnSync } = require('child_process');
  fs.mkdirSync(dir, { recursive: true });
  if (process.platform !== 'win32') {
    const p = path.join(dir, name);
    fs.writeFileSync(p, '#!/bin/sh\nout="$TB_ARGS_OUT"\nprintf \'%s\\n\' "$#" > "$out.tmp"\n' +
      'for a in "$@"; do printf \'%s\\n\' "$a" >> "$out.tmp"; done\nmv "$out.tmp" "$out"\n', { mode: 0o755 });
    return p;
  }
  const p = path.join(dir, name + '.exe');
  const cs = 'using System; using System.IO; using System.Text; public static class EchoArgs { public static void Main(string[] a) {' +
    ' string o = Environment.GetEnvironmentVariable("TB_ARGS_OUT"); StringBuilder sb = new StringBuilder();' +
    ' sb.Append(a.Length).Append("\\n"); foreach (string x in a) sb.Append(x).Append("\\n");' +
    ' File.WriteAllText(o + ".tmp", sb.ToString(), new UTF8Encoding(false)); if (File.Exists(o)) File.Delete(o); File.Move(o + ".tmp", o); } }';
  const ps = "$ErrorActionPreference = 'Stop'; Add-Type -OutputType ConsoleApplication -OutputAssembly $env:TB_EXE -TypeDefinition $env:TB_CS";
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
    env: Object.assign({}, process.env, { TB_EXE: p, TB_CS: cs }), encoding: 'utf8',
  });
  if (r.status !== 0 || !fs.existsSync(p)) throw new Error('could not make the test program: ' + r.stdout + r.stderr);
  return p;
}

/** what the test program wrote: the arguments it got, or null when it has not run */
function argsGot(file) {
  if (!fs.existsSync(file)) return null;
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const n = Number(lines[0]);
  return lines.slice(1, 1 + n);
}

// a path a program must get whole: spaces, capitals, & ^ % and a letter outside ASCII
const AWKWARD = path.join('Parts & Más', 'Bracket v2 & Co ^ 100% é.step');

// ---------------------------------------------------------------- Windows: made-up "Open with" entries (task 0006)
const EXT = '.tbsix';
const KEYS = ['HKCU\\Software\\Classes\\' + EXT, 'HKCU\\Software\\Classes\\FresingTest.TbSix', 'HKCU\\Software\\Classes\\FresingTest.TbSixTwo',
  'HKCU\\Software\\Classes\\Applications\\tb-echo-three.exe', 'HKCU\\Software\\Classes\\Applications\\tb-echo-args.exe'];

function reg(...args) {
  const { spawnSync } = require('child_process');
  const r = spawnSync('reg.exe', args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('reg ' + args.join(' ') + ': ' + r.stdout + r.stderr);
}

function removeKeys() {
  const { spawnSync } = require('child_process');
  for (const k of KEYS) spawnSync('reg.exe', ['delete', k, '/f'], { encoding: 'utf8' });
}

/** made-up programs registered for a made-up extension, three ways: a ProgID with a quoted command and a
    FriendlyAppName on Applications\<exe>, a ProgID with an unquoted command, and an OpenWithList entry */
function registerMadeUp(dir) {
  const one = argsProgram(path.join(dir, 'Made up Viewer'), 'tb-echo-args');
  const two = argsProgram(path.join(dir, 'Second & Viewer'), 'tb-echo-two');
  const three = argsProgram(path.join(dir, 'Third'), 'tb-echo-three');
  removeKeys();
  reg('add', 'HKCU\\Software\\Classes\\' + EXT + '\\OpenWithProgids', '/v', 'FresingTest.TbSix', '/t', 'REG_NONE', '/f');
  reg('add', 'HKCU\\Software\\Classes\\' + EXT + '\\OpenWithProgids', '/v', 'FresingTest.TbSixTwo', '/t', 'REG_NONE', '/f');
  reg('add', 'HKCU\\Software\\Classes\\FresingTest.TbSix\\shell\\open\\command', '/ve', '/d', '"' + one + '" "%1"', '/f');
  reg('add', 'HKCU\\Software\\Classes\\Applications\\tb-echo-args.exe', '/v', 'FriendlyAppName', '/d', 'Made-up Viewer é', '/f');
  reg('add', 'HKCU\\Software\\Classes\\FresingTest.TbSixTwo\\shell\\open\\command', '/ve', '/d', two + ' %1', '/f');
  reg('add', 'HKCU\\Software\\Classes\\' + EXT + '\\OpenWithList\\tb-echo-three.exe', '/f');
  reg('add', 'HKCU\\Software\\Classes\\Applications\\tb-echo-three.exe\\shell\\open\\command', '/ve', '/d', '"' + three + '" "%1"', '/f');
  return { one, two, three };
}

module.exports = { AWKWARD, registerMadeUp, removeKeys, REG_EXT: EXT, REG_KEYS: KEYS, argsProgram, argsGot, ROOT, tempDir, launch, runPlain, waitFor, clickMenu, menuItems, dropWindow, SAMPLES, CHECKER, PYTHON, sampleFolder, check };
