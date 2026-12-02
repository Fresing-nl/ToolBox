'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { tempDir } = require('./helpers');
const i18n = require('../app/i18n');
const settings = require('../app/settings');
const { formatSize, fill } = require('../app/format');

const en = i18n.load('en');

test('sizes read as people say them', () => {
  assert.equal(formatSize(0, en, 'en'), '0 bytes');
  assert.equal(formatSize(1023, en, 'en'), '1,023 bytes');
  assert.equal(formatSize(1536, en, 'en'), '1.5 KB');
  assert.equal(formatSize(100 * 1024 * 1024, en, 'en'), '100 MB');
  assert.equal(formatSize(3.25 * 1024 ** 3, en, 'en'), '3.3 GB');
  assert.equal(formatSize(5 * 1024 ** 4, en, 'en'), '5,120 GB');
  assert.equal(formatSize(1536, en, 'nl'), '1,5 KB');
  assert.equal(formatSize(NaN, en, 'en'), '0 bytes');
});

test('placeholders are filled, unknown ones are left', () => {
  assert.equal(fill('{name} is a folder', { name: 'Parts' }), 'Parts is a folder');
  assert.equal(fill('{a} {b}', { a: 1 }), '1 {b}');
  assert.equal(fill('{constructor}', {}), '{constructor}');
  assert.equal(fill('plain'), 'plain');
});

test('English is the fallback; another language overrides only its own keys', () => {
  const dir = tempDir('lang');
  fs.copyFileSync(path.join(i18n.LANG_DIR, 'en.json'), path.join(dir, 'en.json'));
  fs.writeFileSync(path.join(dir, 'nl.json'), JSON.stringify({ _language: 'Nederlands', _locale: 'nl', 'menu.quit': 'Afsluiten' }));
  fs.writeFileSync(path.join(dir, 'xx.json'), '{ broken');
  fs.writeFileSync(path.join(dir, 'notes.txt'), 'not a language');
  const nl = i18n.load('nl', dir);
  assert.equal(nl('menu.quit'), 'Afsluiten');
  assert.equal(nl('menu.open'), 'Open drop window');
  assert.equal(nl.code, 'nl');
  assert.equal(nl.locale, 'nl');
  assert.equal(i18n.load('fr', dir).code, 'en', 'a missing language falls back to English');
  assert.equal(nl('no.such.key'), 'no.such.key');
  assert.deepEqual(i18n.listLanguages(dir), [{ code: 'en', name: 'English' }, { code: 'nl', name: 'Nederlands' }]);
});

test('settings: defaults, saved and read back, damaged file', () => {
  const dir = tempDir('settings');
  const none = { own: [], defaults: {} };
  assert.deepEqual(settings.load(dir), { language: 'en', startWithWindows: true, keepRunning: true, routes: none });
  settings.save(dir, { language: 'nl', startWithWindows: false, keepRunning: false, routes: none });
  assert.deepEqual(settings.load(dir), { language: 'nl', startWithWindows: false, keepRunning: false, routes: none });
  assert.deepEqual(fs.readdirSync(dir), ['settings.json'], 'no temporary file is left');
  const defaults = Object.assign({ routes: none }, settings.DEFAULTS);
  fs.writeFileSync(path.join(dir, 'settings.json'), '[1,2]');
  assert.deepEqual(settings.load(dir), defaults);
  fs.writeFileSync(path.join(dir, 'settings.json'), '{"startWithWindows": "no", "language": 7, "keepRunning": "yes"}');
  assert.deepEqual(settings.load(dir), defaults);
  fs.writeFileSync(path.join(dir, 'settings.json'), 'not json');
  assert.deepEqual(settings.load(dir), defaults);
});

test('installer texts: escaped for NSIS, taken from en.json', () => {
  const { nsisString, texts, KEYS } = require('../tools/installer-texts');
  assert.equal(nsisString('a "b" $c\nd'), 'a $\\"b$\\" $$c$\\r$\\nd');
  const nsh = texts();
  assert.ok(nsh.startsWith('﻿'), 'UTF-8 with a byte-order mark');
  const en = JSON.parse(fs.readFileSync(path.join(i18n.LANG_DIR, 'en.json'), 'utf8'));
  for (const [name, key] of Object.entries(KEYS)) {
    assert.ok(nsh.includes('!define ' + name + ' "' + nsisString(en[key]) + '"'), name);
  }
});

test('one name for the app: AppUserModelId, Run value, installer, settings folder', () => {
  const autostart = require('../app/autostart');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.equal(autostart.APP_ID, pkg.build.appId);
  assert.equal(autostart.RUN_NAME, autostart.APP_ID, 'Electron finds the Run value by the AppUserModelId');
  const nsh = fs.readFileSync(path.join(__dirname, '..', 'installer', 'installer.nsh'), 'utf8');
  const runValues = [...nsh.matchAll(/CurrentVersion\\(?:Explorer\\StartupApproved\\)?Run" "([^"]+)"/g)].map((m) => m[1]);
  assert.equal(runValues.length, 3);
  for (const v of runValues) assert.equal(v, autostart.RUN_NAME);
  assert.ok(nsh.includes('" ' + autostart.ARGS.join(' ') + "'"), 'the installer starts it with the same arguments');
  // The installer looks for the app's settings file in the folder Electron uses: %APPDATA%\<productName>.
  assert.ok(nsh.includes('$APPDATA\\' + pkg.productName + '\\' + settings.FILE));
});

// ---------------------------------------------------------------- task 0012: the pinning guide, the installer
test('the pinning guide is due once after a first install: a marker, not at login, not after "Don\'t show again"', () => {
  const pinGuide = require('../app/pin-guide');
  const dir = tempDir('guide');
  assert.equal(pinGuide.due(dir, []), false, 'no marker (an update, or a start from a checkout): not due');
  fs.writeFileSync(path.join(dir, pinGuide.MARKER), '');
  assert.equal(pinGuide.due(dir, ['--autostart']), false, 'Windows\' start at login: not now');
  assert.ok(fs.existsSync(path.join(dir, pinGuide.MARKER)), 'a start at login leaves the marker for later');
  assert.equal(pinGuide.due(dir, []), true, 'the first start by the user');
  pinGuide.shown(dir);
  assert.equal(pinGuide.due(dir, []), false, 'shown once: not again');
  assert.deepEqual(fs.readdirSync(dir), []);
  fs.writeFileSync(path.join(dir, pinGuide.MARKER), '');
  pinGuide.setDontShowAgain(dir);
  assert.equal(pinGuide.dontShowAgain(dir), true);
  fs.writeFileSync(path.join(dir, pinGuide.MARKER), '');
  assert.equal(pinGuide.due(dir, []), false, '"Don\'t show again" wins over a marker');
  assert.deepEqual(fs.readdirSync(dir).sort(), [pinGuide.FILE, pinGuide.MARKER].sort(), 'no temporary file is left');
  fs.writeFileSync(path.join(dir, pinGuide.FILE), '[1]');
  assert.equal(pinGuide.due(dir, []), true, 'a damaged guide.json counts as no choice made');
});

const NSH = () => fs.readFileSync(path.join(__dirname, '..', 'installer', 'installer.nsh'), 'utf8');
/** the text of one !macro … !macroend of installer.nsh */
function macro(name) {
  const m = NSH().match(new RegExp('!macro ' + name + '\\b[\\s\\S]*?!macroend'));
  assert.ok(m, 'installer.nsh has !macro ' + name);
  return m[0].split('\n').filter((l) => !/^\s*;/.test(l)).join('\n');   // without comment lines
}

test('installer: the pinning guide\'s marker is left only where the app has never run', () => {
  const pinGuide = require('../app/pin-guide');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  const install = macro('customInstall');
  const block = install.match(/\$\{IfNot\} \$\{FileExists\} "\$APPDATA\\Fresing ToolBox\\settings\.json"([\s\S]*?)\$\{EndIf\}/);
  assert.ok(block, 'the "never ran here" block');
  assert.ok(block[1].includes('"$APPDATA\\' + pkg.productName + '\\' + pinGuide.MARKER + '"'), 'the marker, in the app\'s data folder');
  assert.equal(install.split(pinGuide.MARKER).length - 1, 1, 'written in that block only');
});

test('installer: a running app is closed without a question – asked to quit first, stopped only if it does not', () => {
  const check = macro('customCheckAppRunning');
  const quitAt = check.indexOf('--quit');
  const killAt = check.indexOf('KILL_PROCESS');
  assert.ok(quitAt > 0 && killAt > quitAt, 'first --quit (Quit as in the menu), then stop it');
  assert.ok(/KILL_PROCESS "\$\{APP_EXECUTABLE_FILENAME\}" 1/.test(check), 'stopped by force when it does not quit');
  assert.equal(check.slice(0, killAt).includes('MessageBox'), false, 'no question before closing');
  const boxes = [...check.matchAll(/MessageBox[^\n]*/g)].map((m) => m[0]);
  assert.deepEqual(boxes.map((b) => /\$\(appCannotBeClosed\)/.test(b) && /\/SD IDCANCEL/.test(b)), boxes.map(() => true),
    'only when it cannot be stopped at all (e.g. run as administrator), and never in a silent run');
});

test('installer: uninstalling removes only the router\'s own tool folder, never through a link, not on an update', () => {
  const un = macro('customUnInstall');
  const notUpdate = un.match(/\$\{ifNot\} \$\{isUpdated\}([\s\S]*?)\$\{endIf\}\s*!macroend/);
  assert.ok(notUpdate && notUpdate[1].includes('toolboxRemoveRouterFolder'), 'only when it is not an update');
  const remove = macro('toolboxRemoveRouterFolder');
  const rmdirs = [...remove.matchAll(/RMDir[^\n]*/g)].map((m) => m[0].trim());
  assert.deepEqual(rmdirs, ['RMDir /r "$R6\\tools\\nl.fresing.toolbox"'], 'one RMDir: the router\'s folder');
  assert.equal(/\bDelete\b/.test(remove), false, 'no other deletion');
  const walk = remove.indexOf('!insertmacro toolboxRemoveLinks');
  assert.ok(walk > 0 && walk < remove.indexOf('RMDir /r'), 'the links in it are removed first (RMDir /r would go into them)');
  assert.ok(/\$\{If\} \$R7 == "yes"\s*RMDir \/r/.test(remove), 'RMDir /r only when no link is left');
  const links = macro('toolboxRemoveLinks');
  assert.equal(/RMDir|\bDelete\b/.test(links), false, 'the walk removes links only through RemoveDirectoryW / DeleteFileW');
  const pushes = [...links.matchAll(/Push "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(pushes, ['|toolbox-walk-end|', '${_ROOT}', '$R0\\$R2'], 'walks only the root and the folders it finds');
  assert.ok(/\$\{ElseIf\} \$R5 <> 0\s*Push "\$R0\\\$R2"/.test(links), 'a folder is walked into only when it is not a reparse point');
  for (const p of ['"$R6"', '"$R6\\tools"', '"$R6\\tools\\nl.fresing.toolbox"']) {
    assert.ok(remove.includes('toolboxPlainFolder ' + p), p + ' is looked at (a plain folder, not a link)');
  }
  assert.ok(remove.includes('"$R6\\toolbox-folder.json"'), 'only in a Toolbox folder');
  assert.ok(remove.includes('ReadEnvStr $R6 TOOLBOX_HOME') && remove.includes('"$PROFILE\\Toolbox"'),
    'the folder where the app finds it (app/toolbox.js folderPath)');
  const plain = macro('toolboxPlainFolder');
  assert.ok(/0x410/.test(plain) && /= 16/.test(plain), 'a folder (0x10) that is not a reparse point (0x400)');
});

test('installer pictures: 24-bit BMPs of the sizes NSIS wants, named in package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  const sizes = { installerSidebar: [164, 314], uninstallerSidebar: [164, 314], installerHeader: [150, 57] };
  for (const [key, [w, h]] of Object.entries(sizes)) {
    const rel = pkg.build.nsis[key];
    assert.ok(rel, 'build.nsis.' + key);
    const b = fs.readFileSync(path.join(__dirname, '..', rel));
    assert.equal(b.toString('latin1', 0, 2), 'BM', rel);
    assert.deepEqual([b.readInt32LE(18), b.readInt32LE(22), b.readUInt16LE(28), b.readUInt32LE(30)], [w, h, 24, 0], rel + ': size, 24 bits, not compressed');
  }
});

test('the guide\'s pictures: every label is a key of en.json and lies on its picture', () => {
  const en = JSON.parse(fs.readFileSync(path.join(i18n.LANG_DIR, 'en.json'), 'utf8'));
  const src = fs.readFileSync(path.join(__dirname, '..', 'app', 'guide', 'pictures.js'), 'utf8');
  const holder = {};
  new Function('window', src)(holder);
  const p = holder.GUIDE_PICTURES;
  assert.ok(p.steps.length >= 3 && p.steps.length <= 5, '3–5 steps');
  for (const s of p.steps) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'app', 'guide', s.picture)), s.picture);
    assert.equal(typeof en[s.text], 'string', s.text);
    const svg = fs.readFileSync(path.join(__dirname, '..', 'app', 'guide', s.picture), 'utf8');
    assert.equal(/<text\b/.test(svg), false, s.picture + ' carries no words');
    for (const l of s.labels) {
      assert.equal(typeof en[l.key], 'string', l.key);
      assert.ok(l.x >= 0 && l.y >= 0 && l.x + l.w <= p.width && l.y + l.h <= p.height, l.key + ' on ' + s.picture);
    }
  }
});
