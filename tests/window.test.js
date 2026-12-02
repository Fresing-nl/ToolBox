'use strict';
// The Fresing ToolBox window (task 0014), started as the user would (through Playwright): it opens from the tray,
// the Start menu and a second start, one window only; tabs open, switch and stay loaded; a stand-in web tool cannot
// leave its address or get a permission; the tools' storage lives outside the app's data folder; the close setting
// works from Settings, the tray menu and the pinning guide; Settings → Profile and the Tools page show the profile.
// The stand-in tools have real https addresses (https://tool-a.test/…) served from tests/data/window/sites by the
// app's test hook FRESING_TOOLBOX_TEST_SITES. On Linux under a virtual screen; on GitHub's Windows machine against
// the installed app.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const https = require('https');
const { ROOT, tempDir, launch, waitFor, clickMenu, menuItems, sampleFolder } = require('./helpers');

const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'app', 'lang', 'en.json'), 'utf8'));
const INSTALLED = !!process.env.TOOLBOX_EXE;
const W = path.join(ROOT, 'tests', 'data', 'window');
const PROFILE = path.join(W, 'profile');
const SITES = path.join(W, 'sites');
const fill = (key, vars) => en[key].replace(/\{(\w+)\}/g, (m, k) => vars[k]);
// The installed app keeps its settings in its real app-data folder; from a checkout each test has its own.
const dataDir = (name) => (INSTALLED ? undefined : tempDir(name));

async function closeApp(app) {
  try {
    await app.evaluate(() => globalThis.toolbox.quit());
  } catch {
    // already gone
  }
  await app.close().catch(() => {});
}

const status = (app) => app.evaluate(() => globalThis.toolbox.state.window && globalThis.toolbox.state.window.status());
const shown = async (app) => { const s = await status(app); return !!s && s.visible; };

/** the window's own page, loaded */
async function shellPage(app) {
  const page = await waitFor(async () => {
    for (const p of app.windows()) if ((await p.url()).endsWith('/window/shell.html')) return p;
    return null;
  }, 'the window\'s page');
  await page.waitForSelector('body[data-ready]');
  return page;
}

/** run JavaScript in a tool's tab, as from a click */
const inTab = (app, id, code) => app.evaluate((e, [i, c]) => globalThis.toolbox.state.window.tab(i).view.webContents.executeJavaScript(c, true), [id, code]);

async function tabReady(app, id, fn = 'readHouse') {
  await waitFor(async () => (await inTab(app, id, `document.readyState === 'complete' && typeof ${fn}`)) === 'function', 'the tab of ' + id);
}

function standIn(opts = {}) {
  return Object.assign({ profile: PROFILE, sites: SITES, toolsData: tempDir('tools-data') }, opts);
}

test('the window opens from the tray (menu item and click) and comes to the front again; at login it stays closed', async () => {
  const app = await launch(standIn({ data: dataDir('w-open'), args: ['--autostart'] }));
  try {
    assert.equal(await status(app), null, 'started by Windows at login: no window');
    await clickMenu(app, 'window');
    await waitFor(() => shown(app), 'the window from the tray menu');
    const page = await shellPage(app);
    assert.equal(await page.title(), 'Made-up ToolBox', 'the profile\'s window title');
    assert.equal(await page.textContent('#title'), 'Made-up ToolBox');
    assert.equal(await page.textContent('#tab-tools'), en['window.tools']);
    assert.equal(await app.evaluate(() => globalThis.toolbox.state.window.win.getTitle()), 'Made-up ToolBox');
    // closed (kept running: the default) and opened by a click on the tray icon: the same window
    await app.evaluate(() => globalThis.toolbox.state.window.win.close());
    await waitFor(async () => !(await shown(app)), 'the window to hide');
    assert.equal(await app.evaluate(() => globalThis.toolbox.state.tray.isDestroyed()), false, 'the tray stays');
    await app.evaluate(() => globalThis.toolbox.state.tray.emit('click'));
    await waitFor(() => shown(app), 'the window from a click on the tray icon');
    // minimised, the tray brings it back (Windows; the virtual screen on Linux has no window manager to minimise)
    if (process.platform === 'win32') {
      await app.evaluate(() => globalThis.toolbox.state.window.win.minimize());
      await waitFor(() => app.evaluate(() => globalThis.toolbox.state.window.win.isMinimized()), 'minimised');
      await clickMenu(app, 'window');
      await waitFor(() => app.evaluate(() => !globalThis.toolbox.state.window.win.isMinimized() && globalThis.toolbox.state.window.win.isVisible()), 'restored');
    }
    assert.equal(await app.evaluate(({ BaseWindow }) => BaseWindow.getAllWindows().filter((w) => !w.webContents).length), 1, 'one window');
  } finally {
    await closeApp(app);
  }
});

test('tabs: a tool opens in a tab at its address, stays loaded while another is shown; Ctrl+Tab, Ctrl+1…9, +, close', async () => {
  const app = await launch(standIn({ data: dataDir('w-tabs') }));
  try {
    await waitFor(() => shown(app), 'the window');
    const page = await shellPage(app);
    // the Tools page: the profile's tools in order, each with its state written
    assert.deepEqual(await page.$$eval('#grid .tile h3', (els) => els.map((e) => e.textContent)), ['Tool A', 'Tool B', 'Made-up program', 'Coming tool']);
    assert.equal(await page.textContent('#state-test\\.tool-a'), en['window.state.ready']);
    assert.equal(await page.textContent('#state-test\\.coming'), en['window.state.coming']);
    assert.equal(await page.$('#act-test\\.coming'), null, 'a coming tool cannot be opened');

    await page.click('#act-test\\.tool-a');
    await tabReady(app, 'test.tool-a');
    assert.equal(await inTab(app, 'test.tool-a', 'location.href'), 'https://tool-a.test/app/');
    let s = await status(app);
    assert.deepEqual([s.active, s.tabs, s.tabsShown], ['test.tool-a', ['test.tool-a'], ['test.tool-a']]);
    await waitFor(async () => (await page.textContent('#tab-test\\.tool-a .name')) === 'Tool A', 'its tab in the bar');
    await inTab(app, 'test.tool-a', 'window.keptHere = 42');
    // the view lies below the bar, over the page
    const b = await app.evaluate(() => globalThis.toolbox.state.window.tab('test.tool-a').view.getBounds());
    assert.equal(b.y, 44);

    // + opens a tool from a menu of the profile's web tools
    const items = await app.evaluate(() => globalThis.toolbox.state.window.addMenu().items.map((i) => [i.id, i.label, i.checked]));
    assert.deepEqual(items, [['add-test.tool-a', 'Tool A', true], ['add-test.tool-b', 'Tool B', false]]);
    await app.evaluate(() => globalThis.toolbox.state.window.addMenu().getMenuItemById('add-test.tool-b').click());
    await waitFor(async () => (await status(app)).active === 'test.tool-b', 'tool B');
    s = await status(app);
    assert.deepEqual([s.tabs, s.tabsShown], [['test.tool-a', 'test.tool-b'], ['test.tool-b']]);

    // the keys, from the window's own page and from inside a tool
    await page.bringToFront();
    const key = (k) => app.evaluate((e, kk) => {
      const w = globalThis.toolbox.state.window;
      const id = w.status().active;
      const wc = (w.tab(id) ? w.tab(id).view : w.shell).webContents;
      const [mod, keyCode] = kk.split('+');
      wc.sendInputEvent({ type: 'keyDown', keyCode, modifiers: mod.split(' ') });
      wc.sendInputEvent({ type: 'keyUp', keyCode, modifiers: mod.split(' ') });
    }, k);
    await key('control+1');
    await waitFor(async () => (await status(app)).active === 'test.tool-a', 'Ctrl+1');
    await key('control+Tab');
    await waitFor(async () => (await status(app)).active === 'test.tool-b', 'Ctrl+Tab');
    await key('control+Tab');
    await waitFor(async () => (await status(app)).active === 'tools', 'Ctrl+Tab round to Tools');
    await key('control shift+Tab');
    await waitFor(async () => (await status(app)).active === 'test.tool-b', 'Ctrl+Shift+Tab');
    await key('control+2');
    await key('control+1');
    await waitFor(async () => (await status(app)).active === 'test.tool-a', 'back to A');
    assert.equal(await inTab(app, 'test.tool-a', 'window.keptHere'), 42, 'tool A stayed loaded');
    await key('control+9');
    assert.equal((await status(app)).active, 'test.tool-a', 'no ninth tool: nothing changes');

    // a click on Tools, on a tab, and closing a tab
    await page.click('#tab-tools');
    await waitFor(async () => (await status(app)).active === 'tools', 'Tools');
    assert.deepEqual((await status(app)).tabsShown, [], 'no tool over the Tools page');
    await waitFor(async () => (await page.textContent('#state-test\\.tool-a')) === en['window.state.open'], 'A shown as open');
    await page.click('#tab-test\\.tool-b');
    await waitFor(async () => (await status(app)).active === 'test.tool-b', 'B by its tab');
    await page.click('#tab-test\\.tool-b .x');
    await waitFor(async () => (await status(app)).tabs.length === 1, 'B closed');
    assert.deepEqual([(await status(app)).active, (await status(app)).tabsShown], ['test.tool-a', ['test.tool-a']], 'the tab beside it shows');
    assert.equal(await page.$('#tab-test\\.tool-b'), null);

    // unsaved work: the page asks before its tab closes; the user decides (Windows' question stood in for here)
    await tabReady(app, 'test.tool-a', 'unsaved');
    await inTab(app, 'test.tool-a', 'unsaved(true)');
    await app.evaluate(({ dialog }) => {
      globalThis.asked = [];
      dialog.showMessageBoxSync = (win, o) => { globalThis.asked.push(o.message); return 0; };      // Stay
    });
    await page.click('#tab-test\\.tool-a .x');
    await waitFor(() => app.evaluate(() => globalThis.asked.length === 1), 'the question');
    assert.deepEqual(await app.evaluate(() => globalThis.asked), [fill('window.leave-title', { name: 'Tool A' })]);
    assert.deepEqual((await status(app)).tabs, ['test.tool-a'], 'Stay: the tab stays');
    assert.equal(await inTab(app, 'test.tool-a', 'window.keptHere'), 42, 'and its page with it');
    await app.evaluate(({ dialog }) => { dialog.showMessageBoxSync = () => 1; });               // Close anyway
    await page.click('#tab-test\\.tool-a .x');
    await waitFor(async () => (await status(app)).tabs.length === 0, 'Close anyway: the tab goes');
    assert.equal((await status(app)).active, 'tools');

    // a tool's page that is gone by itself (it closed itself, say): its tab leaves the bar, the keys still work
    await app.evaluate(() => globalThis.toolbox.state.window.openTool('test.tool-b'));
    await waitFor(async () => (await status(app)).active === 'test.tool-b', 'tool B again');
    await app.evaluate(() => globalThis.toolbox.state.window.tab('test.tool-b').view.webContents.close());
    await waitFor(async () => (await status(app)).tabs.length === 0, 'the gone tab out of the bar');
    await key('control+Tab');
    assert.equal((await status(app)).active, 'tools');
  } finally {
    await closeApp(app);
  }
});

test('a tool cannot leave its address or get a permission: links go to the browser (https only), every permission refused but two', async () => {
  const browser = path.join(tempDir('w-browser'), 'browser.txt');
  const downloads = tempDir('w-downloads');
  const app = await launch(standIn({ data: dataDir('w-safety'), browser, env: { FRESING_TOOLBOX_DOWNLOADS: downloads } }));
  try {
    await waitFor(() => shown(app), 'the window');
    await app.evaluate(() => globalThis.toolbox.state.window.openTool('test.tool-a'));
    await tabReady(app, 'test.tool-a', 'askPermissions');
    const asked = await inTab(app, 'test.tool-a', 'askPermissions()');
    assert.equal(asked.notifications, 'denied');
    assert.equal(asked.geolocation, 'denied 1');
    assert.match(asked.microphone, /^denied /);
    assert.match(asked.midi, /^denied /);
    assert.equal(asked.clipboardWrite, 'granted', 'writing to the clipboard is allowed');
    assert.equal(asked.fullscreen, 'granted', 'fullscreen is allowed');
    const answers = (await status(app)).permissions.filter((p) => p.permission).map((p) => [p.permission, p.answer]);
    for (const p of ['notifications', 'geolocation', 'midiSysex']) assert.deepEqual(answers.find((a) => a[0] === p), [p, false]);

    const leave = async (code) => {
      await inTab(app, 'test.tool-a', code);
      await new Promise((r) => setTimeout(r, 1100));      // the browser gets at most one address a second
      return inTab(app, 'test.tool-a', 'location.href');
    };
    assert.equal(await leave('document.getElementById("out").click()'), 'https://tool-a.test/app/', 'another site: stays');
    assert.equal(await leave('document.getElementById("up").click()'), 'https://tool-a.test/app/', 'its own site outside its folder: stays');
    assert.equal(await leave('document.getElementById("plain").click()'), 'https://tool-a.test/app/', 'not https: stays');
    assert.equal(await leave('location.href = "file:///etc/hosts"'), 'https://tool-a.test/app/', 'a file: stays');
    assert.equal(await leave('window.open("https://popup.test/x"); window.open("http://popup.test/y")'), 'https://tool-a.test/app/');
    await waitFor(() => fs.existsSync(browser) && fs.readFileSync(browser, 'utf8').split('\n').length >= 4, 'the browser file');
    assert.deepEqual(fs.readFileSync(browser, 'utf8').trim().split('\n'),
      ['https://elsewhere.test/page.html', 'https://tool-a.test/other/', 'https://popup.test/x'], 'only https goes to the browser');
    assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 1, 'no new window (only the drop window)');
    // a download (as House Planner's "Back up everything") is saved: here in the test's folder, at the user's through Save As
    await waitFor(() => fs.existsSync(downloads), 'the downloads folder');
    assert.equal(await inTab(app, 'test.tool-a', 'download("made-up-backup.json", "{\\"houses\\": 1}")'), 'started');
    await waitFor(() => fs.existsSync(path.join(downloads, 'made-up-backup.json')) && fs.readFileSync(path.join(downloads, 'made-up-backup.json'), 'utf8') === '{"houses": 1}', 'the download');
    assert.equal(await inTab(app, 'test.tool-a', 'location.href'), 'https://tool-a.test/app/', 'a download is no navigation');
    // its own pages are fine
    await inTab(app, 'test.tool-a', 'document.getElementById("own").click()');
    await waitFor(async () => (await inTab(app, 'test.tool-a', 'location.href')) === 'https://tool-a.test/app/second.html', 'its second page');
    // a flood of new windows: at most one a second reaches the browser
    await inTab(app, 'test.tool-a', 'for (let i = 0; i < 20; i += 1) window.open("https://flood.test/" + i)');
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(fs.readFileSync(browser, 'utf8').split('\n').filter((l) => l.startsWith('https://flood.test/')).length, 1);
    // full screen (allowed): the tool gets the whole window, the bar too, and gives it back
    const top = () => app.evaluate(() => globalThis.toolbox.state.window.tab('test.tool-a').view.getBounds().y);
    await inTab(app, 'test.tool-a', 'document.documentElement.requestFullscreen()');
    await waitFor(async () => (await top()) === 0, 'the tool over the whole window');
    await inTab(app, 'test.tool-a', 'document.exitFullscreen()');
    await waitFor(async () => (await top()) === 44, 'the bar back');
    // a tab has no Node and no door to the app
    assert.deepEqual(await inTab(app, 'test.tool-a', '[typeof require, typeof process, typeof window.tb]'), ['undefined', 'undefined', 'undefined']);
    const prefs = await app.evaluate(() => {
      const p = globalThis.toolbox.state.window.tab('test.tool-a').view.webContents.getLastWebPreferences();
      return [p.sandbox, p.contextIsolation, p.nodeIntegration, p.webviewTag, !!p.preload];
    });
    assert.deepEqual(prefs, [true, true, false, false, false]);
  } finally {
    await closeApp(app);
  }
});

test('the tools\' storage lives outside the app\'s data folder: a saved house survives that folder\'s removal', { skip: INSTALLED && 'the install test checks this on the installed app' }, async () => {
  const data = tempDir('w-storage');
  const toolsData = tempDir('w-storage-tools');
  let app = await launch(standIn({ data, toolsData }));
  try {
    await waitFor(() => shown(app), 'the window');
    await app.evaluate(() => globalThis.toolbox.state.window.openTool('test.tool-a'));
    await tabReady(app, 'test.tool-a');
    assert.equal(await inTab(app, 'test.tool-a', 'saveHouse("Made-up house with four walls")'), 'saved');
    const s = await status(app);
    assert.equal(fs.realpathSync(s.storage), fs.realpathSync(toolsData), 'the tools\' storage folder');
    assert.ok(!fs.realpathSync(s.storage).startsWith(fs.realpathSync(data) + path.sep), 'not inside the app\'s data folder');
  } finally {
    await closeApp(app);
  }
  fs.rmSync(data, { recursive: true, force: true });     // as the uninstaller does (deleteAppDataOnUninstall)
  app = await launch(standIn({ data, toolsData }));
  try {
    await waitFor(() => shown(app), 'the window');
    await app.evaluate(() => globalThis.toolbox.state.window.openTool('test.tool-a'));
    await tabReady(app, 'test.tool-a');
    assert.deepEqual(await inTab(app, 'test.tool-a', 'readHouse()'), { house: 'Made-up house with four walls', setting: 'Made-up house with four walls' });
    // another address in the same window sees none of it
    await app.evaluate(() => globalThis.toolbox.state.window.openTool('test.tool-b'));
    await waitFor(async () => (await inTab(app, 'test.tool-b', 'document.readyState')) === 'complete', 'tool B');
    assert.equal(await inTab(app, 'test.tool-b', 'localStorage.getItem("made-up-house")'), null);
  } finally {
    await closeApp(app);
  }
});

test('"Keep running when the window is closed": on by default; Settings, the tray menu and the guide agree; off, closing quits', async () => {
  const data = dataDir('w-keep');
  const app = await launch(standIn({ data }));
  const proc = app.process();
  const ended = new Promise((resolve) => proc.once('exit', (code) => resolve(code)));
  try {
    await waitFor(() => shown(app), 'the window');
    const page = await shellPage(app);
    const tray = async () => (await menuItems(app)).find((i) => i.id === 'keep-running').checked;
    assert.equal(await tray(), true, 'on by default');
    await page.click('#settings-btn');
    await waitFor(async () => (await status(app)).active === 'settings', 'Settings');
    assert.equal(await page.isChecked('#keep-running'), true);
    assert.equal(await page.textContent('#set-general label:has(#keep-running) > span > span:first-child'), en['window.keep-running']);
    // off in the tray menu: Settings and the guide show it
    await clickMenu(app, 'keep-running');
    await waitFor(async () => !(await page.isChecked('#keep-running')), 'Settings to follow the tray');
    await clickMenu(app, 'pin-guide');
    const guide = await waitFor(async () => {
      for (const p of app.windows()) if ((await p.url()).endsWith('guide.html')) return p;
      return null;
    }, 'the guide');
    await waitFor(async () => (await guide.textContent('#keep-row')) === en['guide.keep-running'], 'the guide\'s texts');
    assert.equal(await guide.isChecked('#keep-running'), false, 'the guide follows the tray');
    // on in the guide: the tray and Settings follow
    await guide.click('#keep-running');
    await waitFor(() => tray(), 'the tray to follow the guide');
    await waitFor(() => page.isChecked('#keep-running'), 'Settings to follow the guide');
    if (data) assert.equal(JSON.parse(fs.readFileSync(path.join(data, 'settings.json'), 'utf8')).keepRunning, true);
    // off in Settings: the tray and the guide follow; kept in the settings file
    await page.click('#keep-running');
    await waitFor(async () => !(await tray()), 'the tray to follow Settings');
    await waitFor(async () => !(await guide.isChecked('#keep-running')), 'the guide to follow Settings');
    if (data) assert.equal(JSON.parse(fs.readFileSync(path.join(data, 'settings.json'), 'utf8')).keepRunning, false);
    await app.evaluate(() => globalThis.toolbox.state.guideWindow.close());
    // off: closing the window quits the app, as Quit does
    await app.evaluate(() => globalThis.toolbox.state.window.win.close());
    const code = await Promise.race([ended, new Promise((r) => setTimeout(() => r('still running'), 15000))]);
    assert.equal(code, 0, 'the app quit');
  } finally {
    await app.close().catch(() => {});
  }
  // kept after a restart; back on for the tests that follow on the installed app
  const again = await launch(standIn({ data, args: ['--autostart'] }));
  try {
    assert.equal((await menuItems(again)).find((i) => i.id === 'keep-running').checked, false, 'still off after a restart');
    await clickMenu(again, 'keep-running');
  } finally {
    await closeApp(again);
  }
});

test('Settings: language and Start with Windows as in the tray, the routes, the profile read only, About', async () => {
  const data = dataDir('w-settings');
  const app = await launch(standIn({ data }));
  try {
    await waitFor(() => shown(app), 'the window');
    const page = await shellPage(app);
    await page.click('#settings-btn');
    await waitFor(async () => (await status(app)).active === 'settings', 'Settings');
    assert.deepEqual(await page.$$eval('#language option', (els) => els.map((e) => [e.value, e.textContent, e.selected])), [['en', 'English', true]]);
    // Start with Windows, both ways
    assert.equal(await page.isChecked('#start-with-windows'), true);
    await page.click('#start-with-windows');
    await waitFor(async () => !(await menuItems(app)).find((i) => i.id === 'autostart').checked, 'the tray to follow');
    await clickMenu(app, 'autostart');
    await waitFor(() => page.isChecked('#start-with-windows'), 'Settings to follow the tray');

    // Routes: 0006's list, with Remove
    await app.evaluate(() => {
      const r = globalThis.toolbox.routes;
      const s = globalThis.toolbox.state.settings;
      const own = r.addOwn(s.routes, { kind: 'website', name: 'Made-up viewer', url: 'https://viewer.example/' }, 'step');
      r.setDefault(s.routes, 'step', { kind: 'own', id: own.id }, 'STEP model');
      globalThis.toolbox.saveSettings();
    });
    await page.click('.nav > [data-page=routes]');
    await waitFor(async () => (await page.textContent('#default-0 .what')).startsWith(fill('routes.default-line', { type: 'STEP model', route: 'Made-up viewer' })), 'the default');
    assert.match(await page.textContent('#own-0 .detail'), /https:\/\/viewer\.example\//);
    await page.click('#default-0 button');
    await waitFor(async () => (await page.$('#default-0')) === null, 'the default removed');
    assert.equal(await page.isVisible('#defaults-none'), true);
    await page.click('#own-0 button');
    await waitFor(async () => (await page.$('#own-0')) === null, 'the route removed');
    assert.deepEqual(await app.evaluate(() => globalThis.toolbox.state.settings.routes.own), []);

    // Profile, read only
    await page.click('.nav > [data-page=profile]');
    await waitFor(() => page.isVisible('#set-profile'), 'Profile');
    assert.equal(await page.textContent('#p-name-line'), 'Made-up · test.made-up');
    assert.equal(await page.textContent('#p-title'), 'Made-up ToolBox');
    assert.equal(await page.textContent('#p-fonts'), en['settings.font-system'] + ' · ' + en['settings.font-system']);
    assert.equal(await page.isVisible('#p-logo-box'), false, 'no logo in this profile');
    assert.deepEqual(await page.$$eval('#p-colours code', (els) => els.map((e) => e.textContent)),
      ['#202830', '#F0F2F4', '#FFFFFF', '#222222', '#5B6670', '#D3D9DE', '#479B29', '#479B29']);
    assert.deepEqual(await page.$$eval('#p-tools tr', (rows) => rows.map((r) => [...r.querySelectorAll('td')].map((td) => td.textContent))), [
      ['1', '', 'Tool A', en['window.kind.web'], 'https://tool-a.test/app/', ''],
      ['2', '', 'Tool B', en['window.kind.web'], 'https://tool-b.test/', ''],
      ['3', '', 'Made-up program', en['window.kind.program'], fill('settings.from-manifest', { id: 'test.program' }), ''],
      ['4', '', 'Coming tool', en['window.kind.web'], en['window.state.coming'], ''],
    ]);
    assert.equal(await page.$$eval('#set-profile input, #set-profile select, #set-profile button', (els) => els.length), 0, 'nothing to change');
    // the profile's colours are the page's
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('bar')).backgroundColor), 'rgb(32, 40, 48)');
    // About
    await page.click('.nav > [data-page=about]');
    const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
    await waitFor(async () => (await page.textContent('#about-version')) === fill('about.message', { version }), 'About');
  } finally {
    await closeApp(app);
  }
});

test('Tools: a program not on this PC offers "Get it"; with its manifest in the Toolbox folder it is on this PC; the folder opens', async () => {
  const browser = path.join(tempDir('w-tools-browser'), 'browser.txt');
  const folder = sampleFolder(true);
  const app = await launch(standIn({ data: dataDir('w-tools'), browser, folder }));
  try {
    await waitFor(() => shown(app), 'the window');
    const page = await shellPage(app);
    await waitFor(async () => (await page.textContent('#state-test\\.program')) === en['window.state.missing'], 'not on this PC');
    await page.click('#act-test\\.program');
    await waitFor(() => fs.existsSync(browser) && fs.readFileSync(browser, 'utf8').includes('https://tool-c.test/download/'), 'Get it to open the browser');
    await waitFor(async () => (await page.textContent('#folder-path')) === folder, 'the folder\'s path');
    assert.match(await page.textContent('#folder-kicker'), /0\.2/);
    // the samples hold House Planner and Fresing Render; a made-up manifest for the program
    const n = Number((await page.textContent('#folder-count')).match(/\d+/)[0]);
    assert.ok(n >= 2, 'tools with a manifest: ' + n);
    const dir = path.join(folder, 'tools', 'test.program');
    fs.mkdirSync(dir, { recursive: true });
    const render = JSON.parse(fs.readFileSync(path.join(folder, 'tools', 'nl.fresing.render', 'toolbox.json'), 'utf8'));
    fs.writeFileSync(path.join(dir, 'toolbox.json'), JSON.stringify(Object.assign({}, render, { id: 'test.program', name: 'Made-up program' }), null, 2));
    await page.click('#tab-tools');            // the page reads the folder again when it is shown
    await waitFor(async () => (await page.textContent('#state-test\\.program')) === en['window.state.installed'], 'on this PC');
    assert.equal(await page.$('#act-test\\.program'), null, 'no Get it any more');
    await page.click('#open-folder');
    await waitFor(() => fs.readFileSync(browser, 'utf8').includes('folder:' + folder), 'Open folder');
    // the drop window, until drops on the window come (task 0016)
    await page.click('#open-drop');
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.dropWindow.isVisible()), 'the drop window');
  } finally {
    await closeApp(app);
  }
});

test('a broken profile is no crash: the window says so and shows no tools', async () => {
  const broken = tempDir('w-broken');
  fs.writeFileSync(path.join(broken, 'profile.json'), JSON.stringify({ format: 'fresing-toolbox-profile', version: 2 }));
  const app = await launch({ data: dataDir('w-broken'), profile: broken });
  try {
    await waitFor(() => shown(app), 'the window');
    const page = await shellPage(app);
    assert.equal(await page.isVisible('#profile-broken'), true);
    assert.equal(await page.textContent('#profile-broken'), en['window.profile-broken']);
    assert.equal(await page.$$eval('#grid .tile', (els) => els.length), 0);
    assert.equal(await page.title(), en['window.title']);
    const s = await status(app);
    assert.equal(s.profile, null);
    assert.ok(s.profileErrors.length > 0);
  } finally {
    await closeApp(app);
  }
});

// ---------------------------------------------------------------- House Planner at its real address
function reachable(url) {
  return new Promise((resolve) => {
    const req = https.get(url, { timeout: 8000 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

test('House Planner opens in a tab at its real address (Fresing\'s own profile)', async (t) => {
  const url = 'https://smholte.github.io/house-planner/';
  if (!(await reachable(url))) {
    if (process.env.CI) assert.fail('House Planner\'s address does not answer on GitHub\'s machine');
    t.skip('this machine cannot reach ' + url);
    return;
  }
  const app = await launch({ data: dataDir('w-house') });
  try {
    await waitFor(() => shown(app), 'the window');
    const page = await shellPage(app);
    await page.click('#act-nl\\.fresing\\.house-planner');
    const id = 'nl.fresing.house-planner';
    await waitFor(async () => (await inTab(app, id, 'document.readyState')) === 'complete', 'House Planner to load', 60000);
    await waitFor(async () => !!(await inTab(app, id, '!!document.getElementById("btn-import")')), 'House Planner\'s own page', 60000);
    assert.equal(await inTab(app, id, 'location.origin + location.pathname'), url);
    assert.equal(await inTab(app, id, 'window.isSecureContext'), true);
    assert.deepEqual((await status(app)).tabs, [id]);
  } finally {
    await closeApp(app);
  }
});
