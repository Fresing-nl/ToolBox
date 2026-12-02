'use strict';
// The app itself, started as the user would (through Playwright): tray, menu, drop window, one instance, the
// "Start with Windows" switch, the language setting, Quit. On Linux under a virtual screen; on GitHub's Windows
// machine against the installed app (TOOLBOX_EXE), where "Start with Windows" is checked in the registry too.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT, SAMPLES, tempDir, launch, runPlain, waitFor, clickMenu, menuItems, dropWindow, sampleFolder, check } = require('./helpers');
const { argsProgram, argsGot, AWKWARD, registerMadeUp, removeKeys, REG_EXT, REG_KEYS } = require('./helpers');

const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'app', 'lang', 'en.json'), 'utf8'));
const INSTALLED = !!process.env.TOOLBOX_EXE;
// The installed app keeps its settings in its real app-data folder; from a checkout each test has its own.
const dataDir = (name) => (INSTALLED ? undefined : tempDir(name));

async function closeApp(app) {
  try {
    await clickMenu(app, 'quit');
  } catch {
    // already gone
  }
  await app.close().catch(() => {});
}

test('starts with the tray icon, its menu and the window; the drop window is made, hidden', async () => {
  const data = dataDir('start');
  const app = await launch({ data });
  try {
    if (data) assert.ok(fs.existsSync(path.join(data, 'settings.json')), 'the first start writes the settings file');
    const items = await menuItems(app);
    assert.deepEqual(items.filter((i) => i.type !== 'separator').map((i) => i.id),
      ['window', 'open', 'routes', 'keep-running', 'autostart', 'language', 'about', 'pin-guide', 'quit']);
    assert.deepEqual(items.filter((i) => i.type !== 'separator').map((i) => i.label),
      [en['menu.window'], en['menu.open'], en['menu.routes'], en['menu.keep-running'], en['menu.autostart'], en['menu.language'],
        en['menu.about'], en['menu.pin-guide'], en['menu.quit']]);
    assert.deepEqual(['keep-running', 'autostart'].map((id) => [items.find((i) => i.id === id).type, items.find((i) => i.id === id).checked]),
      [['checkbox', true], ['checkbox', true]]);
    const autostartItem = items.find((i) => i.id === 'autostart');
    assert.equal(autostartItem.type, 'checkbox');
    const language = items.find((i) => i.id === 'language');
    assert.deepEqual(language.submenu.map((i) => [i.label, i.checked]), [['English', true]]);
    const tooltip = await app.evaluate(() => globalThis.toolbox.state.tray.getToolTip ? globalThis.toolbox.state.tray.getToolTip() : null);
    if (tooltip !== null) assert.equal(tooltip, en['tray.tooltip']);

    // started by the user (the Start menu): the window shows (task 0014); the drop window is there for the menu
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.window && globalThis.toolbox.state.window.visible()), 'the window to show');
    const page = await dropWindow(app);
    await waitFor(async () => (await page.textContent('#hint')) === en['drop.hint'], 'the hint text');
    assert.equal(await page.title(), en['drop.title']);
    assert.equal(await app.evaluate(() => globalThis.toolbox.state.dropWindow.isVisible()), false);
    await clickMenu(app, 'open');
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.dropWindow.isVisible()), 'the drop window from the menu');

    const about = await app.evaluate(() => globalThis.toolbox.aboutTexts());
    const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
    assert.equal(about.message, 'Fresing ToolBox ' + version);
    assert.equal(about.title, en['about.title']);
  } finally {
    await closeApp(app);
  }
});

test('the drop window shows a dropped file\'s name and size, and closing it only hides it', async () => {
  const app = await launch({ data: dataDir('drop') });
  try {
    const page = await dropWindow(app);
    await waitFor(async () => (await page.textContent('#hint')) === en['drop.hint'], 'the texts');
    const drop = (files) => page.evaluate((list) => {
      const dt = new DataTransfer();
      for (const f of list) dt.items.add(new File([new Uint8Array(f.size)], f.name));
      for (const type of ['dragenter', 'dragover', 'drop']) {
        document.getElementById('zone').dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
      }
    }, files);

    await drop([{ name: 'bracket.step', size: 1536 }]);
    assert.equal(await page.textContent('#name'), 'bracket.step');
    assert.equal(await page.textContent('#size'), '1.5 KB');
    assert.equal(await page.textContent('#more'), '');
    assert.equal(await page.isVisible('#hint'), false);
    const last = await waitFor(() => app.evaluate(() => globalThis.toolbox.state.lastDrop), 'the drop to reach the app');
    assert.deepEqual(last, [{ name: 'bracket.step', size: 1536, folder: false }]);

    await drop([{ name: 'plan <b>1</b>.json', size: 20 }, { name: 'b.txt', size: 1 }, { name: 'c.txt', size: 2 }]);
    assert.equal(await page.textContent('#name'), 'plan <b>1</b>.json', 'a name is shown as text, never as markup');
    assert.equal(await page.textContent('#size'), '20 bytes');
    assert.equal(await page.textContent('#more'), 'and 2 more');
    assert.ok((await page.url()).endsWith('drop.html'), 'the page stayed');

    // The window's close button hides it; the app keeps running.
    await app.evaluate(() => globalThis.toolbox.state.dropWindow.close());
    await waitFor(() => app.evaluate(() => !globalThis.toolbox.state.dropWindow.isVisible()), 'the window to hide');
    assert.equal(await app.evaluate(() => globalThis.toolbox.state.tray.isDestroyed()), false);
    await clickMenu(app, 'open');
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.dropWindow.isVisible()), 'the window to show again');
  } finally {
    await closeApp(app);
  }
});

// ---------------------------------------------------------------- the Toolbox folder (task 0005)
const fill = (key, vars) => en[key].replace(/\{(\w+)\}/g, (m, k) => vars[k]);
const folderState = (app) => app.evaluate(() => globalThis.toolbox.state.folder && globalThis.toolbox.state.folder.summary());

test('at start the Toolbox folder is made, with the router\'s manifest and alive.json; at Quit alive.json goes', async () => {
  const folder = path.join(tempDir('made'), 'Toolbox');
  const app = await launch({ data: dataDir('made'), folder, args: ['--autostart'] });
  const proc = app.process();
  try {
    const s = await waitFor(async () => { const f = await folderState(app); return f && f.state === 'ok' && f; }, 'the folder');
    assert.equal(s.path, folder);
    for (const f of ['toolbox-folder.json', 'tools/nl.fresing.toolbox/toolbox.json', 'tools/nl.fresing.toolbox/alive.json', 'tools/nl.fresing.toolbox/icon.png']) {
      assert.ok(fs.existsSync(path.join(folder, f)), f);
    }
    const r = check(folder);
    assert.ok(r.ok && !/WARNING/.test(r.out), r.out);
    const m = JSON.parse(fs.readFileSync(path.join(folder, 'tools', 'nl.fresing.toolbox', 'toolbox.json'), 'utf8'));
    const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
    assert.equal(m.app_version, version);
    assert.ok(path.isAbsolute(m.start.program) && fs.existsSync(m.start.program), m.start.program);
    if (INSTALLED) assert.equal(m.start.args, undefined, 'the installed app is started by its program alone');
  } finally {
    const ended = new Promise((resolve) => proc.once('exit', resolve));
    await clickMenu(app, 'quit').catch(() => {});
    await Promise.race([ended, new Promise((r) => setTimeout(r, 15000))]);
    await app.close().catch(() => {});
  }
  assert.equal(fs.existsSync(path.join(folder, 'tools', 'nl.fresing.toolbox', 'alive.json')), false);
  assert.ok(fs.existsSync(path.join(folder, 'tools', 'nl.fresing.toolbox', 'toolbox.json')), 'the manifest stays');
});

test('a chosen or dropped file shows its type by content and the tools that take it', async () => {
  const folder = sampleFolder(true);
  const app = await launch({ data: dataDir('types'), folder });
  try {
    const page = await dropWindow(app);
    await waitFor(async () => (await page.textContent('#hint')) === en['drop.hint'], 'the texts');
    await waitFor(async () => { const f = await folderState(app); return f && f.state === 'ok'; }, 'the folder');
    const dir = tempDir('chosen');
    const choose = async (name, from) => {
      const p = path.join(dir, name);
      fs.copyFileSync(path.join(SAMPLES, 'files', from), p);
      const before = await app.evaluate(() => globalThis.toolbox.state.lastLook);
      await page.setInputFiles('#pick', p);
      await waitFor(() => app.evaluate((b) => globalThis.toolbox.state.lastLook !== b && globalThis.toolbox.state.lastLook, before), 'the app to look at ' + name);
      await waitFor(async () => (await page.textContent('#type')) !== '', 'the type line');
      return { name: await page.textContent('#name'), type: await page.textContent('#type'), note: await page.textContent('#typenote'), tools: await page.textContent('#tools') };
    };
    assert.deepEqual(await choose('bracket.step', 'sample-part.step'),
      { name: 'bracket.step', type: fill('drop.type', { type: 'STEP model' }), note: '', tools: fill('drop.tools', { tools: 'Fresing Render' }) });
    assert.deepEqual(await choose('house.hpscene', 'sample-house.hpscene'),
      { name: 'house.hpscene', type: fill('drop.type', { type: 'House Planner scene' }), note: '', tools: fill('drop.tools', { tools: 'Fresing Render' }) });
    assert.deepEqual(await choose('notes.xyz', 'sample.unknownkind'),
      { name: 'notes.xyz', type: fill('drop.type-unknown', { ext: '.xyz' }), note: '', tools: en['drop.no-tools'] });
    assert.deepEqual(await choose('building.step', 'sample-building.ifc'),
      { name: 'building.step', type: fill('drop.type', { type: 'IFC building model' }), note: fill('drop.note-content', { type: 'IFC building model', ext: '.step' }), tools: fill('drop.tools', { tools: 'House Planner' }) });
    const look = await app.evaluate(() => globalThis.toolbox.state.lastLook);
    assert.deepEqual([look.type, look.kind], ['ifc', 'file']);
    // A file the window cannot place (made in the page, as one dragged from a browser): said plainly.
    await page.evaluate(() => {
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(10)], 'made.step'));
      document.getElementById('zone').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
    });
    await waitFor(async () => (await page.textContent('#type')) === en['drop.no-path'], 'the no-path line');
    assert.equal(await page.textContent('#name'), 'made.step');
    assert.equal(await page.isVisible('#folder'), false, 'no folder line while the folder is fine');
  } finally {
    await closeApp(app);
  }
});

test('a Toolbox folder of a newer version is left alone and the drop window says so; an older one is marked anew', async () => {
  const folder = path.join(tempDir('newer'), 'Toolbox');
  fs.mkdirSync(path.join(folder, 'tools'), { recursive: true });
  const marker = '{"format": "toolbox-folder", "version": "0.3"}\n';
  fs.writeFileSync(path.join(folder, 'toolbox-folder.json'), marker);
  let app = await launch({ data: dataDir('newer'), folder });
  try {
    const page = await dropWindow(app);
    const line = fill('folder.newer', { path: folder, version: '0.3', mine: '0.2' });
    await waitFor(async () => (await page.textContent('#folder')) === line, 'the folder line');
    assert.equal(await page.isVisible('#folder'), true);
    assert.equal(fs.readFileSync(path.join(folder, 'toolbox-folder.json'), 'utf8'), marker);
    assert.deepEqual(fs.readdirSync(path.join(folder, 'tools')), []);
  } finally {
    await closeApp(app);
  }
  // an older one (the trial's 0.1 folder): written again as 0.2, no line, the router's files there
  const old = path.join(tempDir('old'), 'Toolbox');
  fs.mkdirSync(path.join(old, 'tools'), { recursive: true });
  fs.writeFileSync(path.join(old, 'toolbox-folder.json'), '{"format": "toolbox-folder", "version": "0.1"}\n');
  app = await launch({ data: dataDir('old'), folder: old });
  try {
    const page = await dropWindow(app);
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.folder && globalThis.toolbox.state.folder.state === 'ok'), 'the folder ok');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(old, 'toolbox-folder.json'), 'utf8')), { format: 'toolbox-folder', version: '0.2' });
    assert.ok(fs.existsSync(path.join(old, 'tools', 'nl.fresing.toolbox', 'toolbox.json')));
    assert.equal(await page.isVisible('#folder'), false, 'no folder line');
  } finally {
    await closeApp(app);
  }
});

// ---------------------------------------------------------------- the popup and routes (task 0006)
const FILES = path.join(SAMPLES, 'files');
const RENDER = 'nl.fresing.render';

/** a made-up tool of the format in a Toolbox folder: Fresing Render's sample manifest with another id, name and actions */
function addTool(folder, id, name, actions) {
  const m = JSON.parse(fs.readFileSync(path.join(SAMPLES, 'Toolbox', 'tools', RENDER, 'toolbox.json'), 'utf8'));
  Object.assign(m, { id, name, actions });
  fs.mkdirSync(path.join(folder, 'tools', id), { recursive: true });
  fs.writeFileSync(path.join(folder, 'tools', id, 'toolbox.json'), JSON.stringify(m, null, 2));
}

/** no routes (the installed app keeps its settings between tests) */
const resetRoutes = (app) => app.evaluate(() => {
  globalThis.toolbox.state.settings.routes = { own: [], defaults: {} };
  globalThis.toolbox.saveSettings();
});
const getRoutes = (app) => app.evaluate(() => JSON.parse(JSON.stringify(globalThis.toolbox.state.settings.routes)));
const lastOpen = (app) => app.evaluate(() => globalThis.toolbox.state.lastOpen);

async function ready(app) {
  const page = await dropWindow(app);
  await waitFor(async () => (await page.textContent('#hint')) === en['drop.hint'], 'the texts');
  await waitFor(async () => { const f = await folderState(app); return f && f.state === 'ok'; }, 'the folder');
  return page;
}

/** choose a file in the drop window (as a click on it would), and wait for the popup or the result line */
async function pickFile(app, page, p) {
  const before = await app.evaluate(() => globalThis.toolbox.state.fileCount);
  await page.setInputFiles('#pick', p);
  await waitFor(() => app.evaluate((e, b) => globalThis.toolbox.state.fileCount > b, before), 'the app to take ' + path.basename(p));
  await waitFor(async () => (await page.isVisible('#choose')) || (await page.isVisible('#result')), 'the popup or the result line');
}

/** a copy of a sample file under a given path */
function copySample(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(FILES, from), to);
  return to;
}

// a path in one spelling (Windows may give the short 8.3 form of a temporary folder, or the long one)
const real = (p) => fs.realpathSync.native(p);
const ranWith = async (out, what) => (await waitFor(() => argsGot(out), what)).map(real);

const optionLabels = (page) => page.$$eval('#choices [role="option"]', (els) => els.map((e) => e.firstChild.textContent));
const marked = (page) => page.$eval('#choices', (ul) => {
  const li = ul.querySelector('[aria-selected="true"]');
  return li ? li.firstChild.textContent : null;
});
const jobsOf = (folder, tool) => {
  const inbox = path.join(folder, 'tools', tool, 'inbox');
  return fs.existsSync(inbox) ? fs.readdirSync(inbox) : [];
};

test('a dropped STEP offers the tools that take it; the one picked gets the file as a job the format\'s checker passes', async () => {
  const folder = sampleFolder(true);
  addTool(folder, 'nl.example.two-ways', 'Two Ways', [
    { id: 'view', label: 'View', accepts: ['step'] }, { id: 'check', label: 'Check', accepts: ['step', 'ifc'] }]);
  const app = await launch({ data: dataDir('tool'), folder });
  try {
    await resetRoutes(app);
    const page = await ready(app);
    const file = copySample('sample-part.step', path.join(tempDir('tool-file'), 'bracket.step'));
    await pickFile(app, page, file);
    assert.equal(await page.isVisible('#choose'), true, 'no default: the popup asks');
    assert.equal(await page.textContent('#choose-title'), fill('choose.title', { name: 'bracket.step' }));
    assert.deepEqual(await optionLabels(page), ['Fresing Render', 'Two Ways – View', 'Two Ways – Check', en['choose.add']]);
    assert.equal(await marked(page), 'Fresing Render');
    assert.equal(await page.textContent('#always-label'), fill('choose.always', { type: 'STEP model' }));
    assert.equal(await page.isChecked('#always'), false);
    await page.keyboard.press('Enter');
    const r = await waitFor(async () => { const o = await lastOpen(app); return o && o; }, 'the hand-over');
    assert.deepEqual([r.ok, r.kind, r.name, r.via], [true, 'tool', 'Fresing Render', 'popup']);
    await waitFor(async () => (await page.textContent('#result-text')) === fill('open.sent', { name: 'Fresing Render' }), 'the result line');
    assert.equal(await page.isVisible('#choose'), false);
    const jobs = jobsOf(folder, RENDER);
    assert.deepEqual(jobs, [r.job]);
    const job = JSON.parse(fs.readFileSync(path.join(folder, 'tools', RENDER, 'inbox', r.job, 'job.json'), 'utf8'));
    assert.deepEqual([job.from, job.to, job.action, job.return, job.files.map((f) => [f.name, f.type])],
      ['nl.fresing.toolbox', RENDER, 'import-step', undefined, [['bracket.step', 'step']]]);
    const c = check(folder);
    assert.ok(c.ok && !/WARNING/.test(c.out), c.out);
    assert.deepEqual((await getRoutes(app)).defaults, {}, '"Always use" was not ticked');
    // a second action of a tool: its own choice
    await pickFile(app, page, file);
    assert.equal(await page.isVisible('#choose'), true, 'still no default: the popup asks again');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    assert.equal(await marked(page), 'Two Ways – Check');
    await page.keyboard.press('Enter');
    await waitFor(async () => (await page.textContent('#result-text')) === fill('open.sent', { name: 'Two Ways' }), 'the second result');
    const two = jobsOf(folder, 'nl.example.two-ways');
    assert.equal(two.length, 1);
    assert.equal(JSON.parse(fs.readFileSync(path.join(folder, 'tools', 'nl.example.two-ways', 'inbox', two[0], 'job.json'), 'utf8')).action, 'check');
    assert.ok(check(folder).ok);
  } finally {
    await closeApp(app);
  }
});

test('a program added with Browse… opens the file; "Always use" then opens at once; Change; Routes… → Remove', async () => {
  const dir = tempDir('program');
  const prog = argsProgram(path.join(dir, 'Made up Viewer'));
  const progName = path.basename(prog).replace(/\.exe$/i, '');
  const out = path.join(dir, 'args.txt');
  const app = await launch({ data: dataDir('program'), folder: sampleFolder(true), env: { TB_ARGS_OUT: out } });
  try {
    await resetRoutes(app);
    await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, prog);
    const page = await ready(app);
    const file = copySample('sample-part.step', path.join(dir, AWKWARD));
    await pickFile(app, page, file);
    await page.keyboard.press('End');
    assert.equal(await marked(page), en['choose.add']);
    await page.keyboard.press('Enter');
    await waitFor(() => page.isVisible('#add'), 'Add a route');
    assert.equal(await page.textContent('#add-title'), fill('add.title', { type: 'STEP model' }));
    await page.click('#browse');
    await waitFor(() => page.isVisible('#choose'), 'the popup again');
    assert.deepEqual(await optionLabels(page), ['Fresing Render', progName, en['choose.add']]);
    assert.equal(await marked(page), progName, 'the new route is marked');
    await page.check('#always');
    await page.focus('#choices');
    await page.keyboard.press('Enter');
    assert.deepEqual(await ranWith(out, 'the program to run'), [real(file)], 'the path arrives whole');
    await waitFor(async () => (await page.textContent('#result-text')) === fill('open.opened', { name: progName }), 'the result line');
    let rt = await getRoutes(app);
    assert.equal(rt.own.length, 1);
    assert.deepEqual([rt.own[0].kind, real(rt.own[0].path), rt.own[0].types], ['program', real(prog), ['step']]);
    assert.deepEqual(rt.defaults.step, { route: { kind: 'own', id: rt.own[0].id }, typeName: 'STEP model' });
    if (!INSTALLED) {
      const saved = JSON.parse(fs.readFileSync(path.join(await app.evaluate(({ app: a }) => a.getPath('userData')), 'settings.json'), 'utf8'));
      assert.deepEqual(saved.routes, rt, 'the routes are in the settings file');
    }

    // next time: at once, with the note
    fs.unlinkSync(out);
    await pickFile(app, page, file);
    assert.deepEqual(await ranWith(out, 'the program to run again'), [real(file)]);
    assert.equal(await page.isVisible('#choose'), false, 'no popup');
    assert.equal(await page.textContent('#result-text'), fill('open.opened', { name: progName }));
    assert.equal(await page.isVisible('#change'), true);
    assert.equal((await lastOpen(app)).via, 'default');

    // Change: the popup with the current choice marked and "Always use" ticked; un-ticking removes the default
    fs.unlinkSync(out);
    await page.click('#change');
    await waitFor(() => page.isVisible('#choose'), 'the popup from Change');
    assert.equal(await marked(page), progName);
    assert.equal(await page.isChecked('#always'), true);
    await page.uncheck('#always');
    await page.focus('#choices');
    await page.keyboard.press('Enter');
    await waitFor(async () => !(await getRoutes(app)).defaults.step, 'the default to go');
    assert.equal(argsGot(out), null, 'the same choice in Change does not open the file twice');
    await page.click('#change');
    await waitFor(() => page.isVisible('#choose'), 'the popup from Change again');
    assert.equal(await page.isChecked('#always'), false);
    await page.check('#always');
    await page.click('#choose-open');
    await waitFor(async () => !!(await getRoutes(app)).defaults.step, 'the default back');

    // Routes…: the default and the program, each with Remove
    await clickMenu(app, 'routes');
    await waitFor(() => page.isVisible('#routes'), 'Routes…');
    await waitFor(async () => (await page.$$('#defaults li')).length === 1, 'the default listed');
    assert.match(await page.textContent('#defaults li'), new RegExp('^' + fill('routes.default-line', { type: 'STEP model', route: progName })));
    assert.match(await page.textContent('#own li'), new RegExp(fill('routes.for', { types: 'STEP model' })));
    assert.equal(await page.isVisible('#defaults-none'), false);
    await page.click('#defaults li button');
    await waitFor(() => page.isVisible('#defaults-none'), 'the default removed');
    assert.deepEqual((await getRoutes(app)).defaults, {});
    assert.equal((await getRoutes(app)).own.length, 1, 'removing a default keeps the program');
    await page.click('#own li button');
    await waitFor(() => page.isVisible('#own-none'), 'the program removed');
    assert.deepEqual(await getRoutes(app), { own: [], defaults: {} });
    await page.keyboard.press('Escape');
    await waitFor(async () => !(await page.isVisible('#routes')), 'Routes… closed');
  } finally {
    await resetRoutes(app).catch(() => {});
    await closeApp(app);
  }
});

test('a website route: only https; it opens in the browser (a stand-in here) and the file is offered to drag in', async () => {
  const dir = tempDir('website');
  const browser = path.join(dir, 'browser.txt');
  const app = await launch({ data: dataDir('website'), folder: sampleFolder(true), browser });
  try {
    await resetRoutes(app);
    const page = await ready(app);
    const file = copySample('sample-house.hpscene', path.join(dir, 'Plan 3.hpscene'));
    await pickFile(app, page, file);
    await page.click('#choices [data-key="+add"]');
    await waitFor(() => page.isVisible('#add'), 'Add a route');
    await page.fill('#site-name', 'Made-up CAD');
    await page.fill('#site-url', 'http://cad.example.org/open');
    await page.click('#site-add');
    await waitFor(async () => (await page.textContent('#site-error')) === en['add.error-url'], 'the https line');
    assert.deepEqual((await getRoutes(app)).own, []);
    await page.fill('#site-url', 'https://cad.example.org/open');
    await page.keyboard.press('Enter');
    await waitFor(() => page.isVisible('#choose'), 'the popup again');
    assert.equal(await marked(page), 'Made-up CAD');
    await page.keyboard.press('Enter');
    await waitFor(() => fs.existsSync(browser), 'the browser stand-in');
    assert.equal(fs.readFileSync(browser, 'utf8'), 'https://cad.example.org/open\n');
    await waitFor(async () => (await page.textContent('#result-text')) === fill('open.website', { name: 'Made-up CAD' }), 'the result line');
    assert.equal(await page.isVisible('#dragbox'), true);
    assert.equal(await page.textContent('#drag-why'), en['open.drag']);
    assert.equal(await page.textContent('#drag-name'), 'Plan 3.hpscene');
    // dragging it hands the file itself to the drag (Electron's startDrag; stood in for: there is no mouse here)
    await app.evaluate(() => {
      globalThis.toolbox.state.dropWindow.webContents.startDrag = (item) => { globalThis.dragged = item.file; };
    });
    await page.dispatchEvent('#drag', 'dragstart');
    assert.equal(real(await waitFor(() => app.evaluate(() => globalThis.dragged), 'the drag')), real(file));
    assert.deepEqual(jobsOf(await app.evaluate(() => globalThis.toolbox.state.folder.path), RENDER), [], 'nothing was sent to a tool');
  } finally {
    await resetRoutes(app).catch(() => {});
    await closeApp(app);
  }
});

test('a tool or program that is gone is shown greyed, "not found"; the popup asks instead of opening', async () => {
  const dir = tempDir('gone');
  const app = await launch({ data: dataDir('gone'), folder: sampleFolder(true) });
  try {
    const page = await ready(app);
    await app.evaluate((e, p) => {
      globalThis.toolbox.state.settings.routes = {
        own: [{ id: 'aa11', kind: 'program', name: 'Old Viewer', path: p, types: ['step'] }],
        defaults: { step: { route: { kind: 'tool', tool: 'nl.example.gone', action: 'view' }, typeName: 'STEP model' } },
      };
      globalThis.toolbox.saveSettings();
    }, path.join(dir, 'gone', 'Old Viewer.exe'));
    await pickFile(app, page, copySample('sample-part.step', path.join(dir, 'part.step')));
    assert.equal(await page.isVisible('#choose'), true);
    assert.deepEqual(await optionLabels(page), ['Fresing Render', 'Old Viewer', 'nl.example.gone', en['choose.add']]);
    const gone = await page.$$eval('#choices .gone', (els) => els.map((e) => e.querySelector('.detail').textContent));
    assert.equal(gone.length, 2);
    for (const d of gone) assert.ok(d.startsWith(en['choose.not-found']), d);
    assert.equal(await marked(page), 'nl.example.gone', 'the default is marked');
    assert.equal(await page.isDisabled('#choose-open'), true, 'what is not found cannot be opened');
    assert.equal(await page.isChecked('#always'), true);
    await page.keyboard.press('Escape');
    assert.equal(await lastOpen(app), null, 'Cancel opened nothing');
    assert.equal((await getRoutes(app)).own.length, 1, 'and changed nothing');
    await clickMenu(app, 'routes');
    await waitFor(async () => (await page.$$('#routes li.gone')).length === 2, 'both greyed in Routes…');
  } finally {
    await resetRoutes(app).catch(() => {});
    await closeApp(app);
  }
});

for (const scale of ['1.25', '1.5']) {
  test(`the popup fits at ${scale * 100} % and works with the keyboard alone`, async () => {
    const folder = sampleFolder(true);
    for (let i = 1; i <= 9; i += 1) addTool(folder, 'nl.example.tool-' + i, 'Made-up Tool ' + i, [{ id: 'take', label: 'Take', accepts: ['step'] }]);
    const app = await launch({ data: dataDir('scale'), folder, args: ['--force-device-scale-factor=' + scale] });
    try {
      await resetRoutes(app);
      const page = await ready(app);
      const fit = await app.evaluate(({ screen }) => {
        const b = globalThis.toolbox.state.dropWindow.getBounds();
        const d = screen.getDisplayMatching(b);
        return { b, a: d.workArea, scale: d.scaleFactor };
      });
      assert.equal(fit.scale, Number(scale));
      assert.ok(fit.b.x >= fit.a.x && fit.b.y >= fit.a.y && fit.b.x + fit.b.width <= fit.a.x + fit.a.width &&
        fit.b.y + fit.b.height <= fit.a.y + fit.a.height, 'the window fits the screen: ' + JSON.stringify(fit));
      const file = copySample('sample-part.step', path.join(tempDir('scale-file'), 'part.step'));
      await pickFile(app, page, file);
      const inside = (sel) => page.$eval(sel, (el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight;
      });
      for (const sel of ['#choose-title', '#choices', '#always', '#always-label', '#choose-cancel', '#choose-open']) {
        assert.equal(await inside(sel), true, sel + ' is inside the window');
      }
      assert.ok(await page.$eval('#choices', (ul) => ul.scrollHeight > ul.clientHeight), 'eleven choices: the list scrolls');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'choices', 'the list has the keys');
      await page.keyboard.press('ArrowDown');
      assert.equal(await marked(page), 'Made-up Tool 1');
      await page.keyboard.press('ArrowUp');
      assert.equal(await marked(page), 'Fresing Render');
      await page.keyboard.press('End');
      assert.equal(await marked(page), en['choose.add']);
      assert.equal(await page.$eval('#choices', (ul) => {
        const li = ul.querySelector('[aria-selected="true"]').getBoundingClientRect();
        const box = ul.getBoundingClientRect();
        return li.top >= box.top - 1 && li.bottom <= box.bottom + 1;
      }), true, 'the marked choice is scrolled into view');
      await page.keyboard.press('Enter');
      await waitFor(() => page.isVisible('#add'), 'Add a route');
      for (const sel of ['#browse', '#site-name', '#site-url', '#add-back', '#site-add']) assert.equal(await inside(sel), true, sel + ' is inside the window');
      await page.keyboard.press('Escape');
      await waitFor(() => page.isVisible('#choose'), 'back to the popup');
      await page.keyboard.press('Escape');
      await waitFor(async () => !(await page.isVisible('#choose')), 'the popup closed');
      assert.equal(await lastOpen(app), null, 'Esc opened nothing');
      // Tab to the tick box, Space, back, Enter: opened and kept
      await pickFile(app, page, file);
      await page.keyboard.press('Home');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'always');
      await page.keyboard.press('Space');
      assert.equal(await page.isChecked('#always'), true);
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Enter');
      await waitFor(async () => (await page.textContent('#result-text')) === fill('open.sent', { name: 'Fresing Render' }), 'the result');
      assert.equal((await getRoutes(app)).defaults.step.route.tool, RENDER);
      await pickFile(app, page, file);
      assert.equal(await page.isVisible('#choose'), false, 'next time at once');
      assert.equal(jobsOf(folder, RENDER).length, 2);
    } finally {
      await resetRoutes(app).catch(() => {});
      await closeApp(app);
    }
  });
}

test('Windows: Add a route offers the programs Windows lists for the extension, and the one picked opens the file', { skip: process.platform !== 'win32' && 'Windows only' }, async () => {
  const dir = tempDir('openwith-app');
  const out = path.join(dir, 'args.txt');
  const app = await launch({ data: dataDir('openwith'), folder: sampleFolder(true), env: { TB_ARGS_OUT: out } });
  try {
    await resetRoutes(app);
    const { one, expected } = registerMadeUp(dir);
    const page = await ready(app);
    const file = path.join(dir, AWKWARD.replace(/\.step$/, REG_EXT));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'made-up content');
    await pickFile(app, page, file);
    assert.deepEqual(await optionLabels(page), [en['choose.add']]);
    assert.equal(await page.isVisible('#choose-none'), true);
    await page.keyboard.press('Enter');
    await waitFor(() => page.isVisible('#add'), 'Add a route');
    await waitFor(() => page.isVisible('#programs'), 'the "Open with" list', 30000);
    const names = await page.$$eval('#programs [role="option"]', (els) => els.map((e) => e.firstChild.textContent));
    assert.deepEqual(names, expected.map((p) => p.name));
    await page.focus('#programs');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await waitFor(() => page.isVisible('#choose'), 'the popup again');
    assert.equal(await marked(page), 'Made-up Viewer é');
    await page.keyboard.press('Enter');
    assert.deepEqual(await ranWith(out, 'the program to run'), [real(file)], 'the path arrives whole');
    assert.equal((await getRoutes(app)).own[0].path, fs.realpathSync.native(one));
  } finally {
    removeKeys();
    for (const k of REG_KEYS) assert.notEqual(require('child_process').spawnSync('reg.exe', ['query', k]).status, 0, k + ' is removed');
    await resetRoutes(app).catch(() => {});
    await closeApp(app);
  }
});

test('one instance only: a second start ends and brings up the first one\'s window', async () => {
  const data = dataDir('single');
  const app = await launch({ data, args: ['--autostart'] });
  try {
    assert.equal(await app.evaluate(() => globalThis.toolbox.state.dropWindow.isVisible()), false,
      'started by Windows at login: no window');
    assert.equal(await app.evaluate(() => globalThis.toolbox.state.window), null, 'not even the window');
    const code = await runPlain({ data });
    assert.equal(code, 0);
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.secondInstances === 1), 'the first to hear of it');
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.window && globalThis.toolbox.state.window.visible()), 'the window');
    // hidden by its close button, a second start brings the same window back: one window only
    await app.evaluate(() => globalThis.toolbox.state.window.win.close());
    await waitFor(() => app.evaluate(() => !globalThis.toolbox.state.window.visible()), 'the window to hide');
    assert.equal(await runPlain({ data }), 0);
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.window.visible()), 'the window again');
    assert.equal(await app.evaluate(({ BaseWindow }) => BaseWindow.getAllWindows().filter((w) => !w.webContents).length), 1,
      'one window of the kind (the drop window and the guide are BrowserWindows)');
  } finally {
    await closeApp(app);
  }
});

test('Start with Windows can be switched off and stays off after a restart', async () => {
  const data = dataDir('autostart');
  let app = await launch({ data, args: ['--autostart'] });
  try {
    let item = (await menuItems(app)).find((i) => i.id === 'autostart');
    assert.equal(item.checked, true, 'on after install');
    if (INSTALLED) {
      assert.equal(await app.evaluate(({ app: a }) => a.getLoginItemSettings({ args: ['--autostart'] }).openAtLogin), true,
        'the Run entry is there');
    }
    await clickMenu(app, 'autostart');
    item = (await menuItems(app)).find((i) => i.id === 'autostart');
    assert.equal(item.checked, false);
    if (INSTALLED) {
      assert.equal(await app.evaluate(({ app: a }) => a.getLoginItemSettings({ args: ['--autostart'] }).openAtLogin), false,
        'the Run entry is gone');
    }
  } finally {
    await closeApp(app);
  }
  app = await launch({ data, args: ['--autostart'] });
  try {
    const item = (await menuItems(app)).find((i) => i.id === 'autostart');
    assert.equal(item.checked, false, 'still off after a restart');
    if (INSTALLED) {
      assert.equal(await app.evaluate(({ app: a }) => a.getLoginItemSettings({ args: ['--autostart'] }).openAtLogin), false);
      // Back on, as the installer left it, for the uninstall test that follows.
      await clickMenu(app, 'autostart');
      assert.equal(await app.evaluate(({ app: a }) => a.getLoginItemSettings({ args: ['--autostart'] }).openAtLogin), true);
    }
  } finally {
    await closeApp(app);
  }
});

test('the language setting lists the language files and switches every text', { skip: INSTALLED && 'needs a second language file' }, async () => {
  const langDir = tempDir('lang');
  fs.copyFileSync(path.join(ROOT, 'app', 'lang', 'en.json'), path.join(langDir, 'en.json'));
  const zz = { _language: 'Zz test', _locale: 'de', 'menu.quit': 'ZZ quit', 'drop.hint': 'ZZ drop', 'size.kb': '{n} ZK' };
  fs.writeFileSync(path.join(langDir, 'zz.json'), JSON.stringify(zz));
  const data = dataDir('language');
  let app = await launch({ data, langDir });
  try {
    const page = await dropWindow(app);
    await waitFor(async () => (await page.textContent('#hint')) === en['drop.hint'], 'English first');
    await clickMenu(app, 'language-zz');
    const items = await menuItems(app);
    assert.equal(items.find((i) => i.id === 'quit').label, 'ZZ quit');
    assert.equal(items.find((i) => i.id === 'open').label, en['menu.open'], 'a key the language lacks stays English');
    assert.deepEqual(items.find((i) => i.id === 'language').submenu.map((i) => [i.label, i.checked]),
      [['English', false], ['Zz test', true]]);
    await waitFor(async () => (await page.textContent('#hint')) === 'ZZ drop', 'the drop window to switch');
  } finally {
    await closeApp(app);
  }
  app = await launch({ data, langDir });
  try {
    const items = await menuItems(app);
    assert.equal(items.find((i) => i.id === 'quit').label, 'ZZ quit', 'kept after a restart');
    const page = await dropWindow(app);
    await waitFor(async () => (await page.textContent('#hint')) === 'ZZ drop', 'the drop window in the language');
    await page.evaluate(() => {
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(1536)], 'a.step'));
      document.getElementById('zone').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
    });
    assert.equal(await page.textContent('#size'), '1,5 ZK', 'numbers in the language\'s own way');
  } finally {
    await closeApp(app);
  }
});

test('Quit really quits', async () => {
  const app = await launch({ data: dataDir('quit') });
  const proc = app.process();
  const ended = new Promise((resolve) => proc.once('exit', (code) => resolve(code)));
  await clickMenu(app, 'quit');
  const code = await Promise.race([ended, new Promise((r) => setTimeout(() => r('still running'), 15000))]);
  assert.equal(code, 0);
  await app.close().catch(() => {});
});

// ---------------------------------------------------------------- task 0012: the pinning guide, --quit
const MARKER = 'show-pin-guide';     // app/pin-guide.js, left by the installer
// The installed app keeps its data in the real app-data folder, where the installer left the marker.
const guideData = (name) => (INSTALLED ? path.join(process.env.APPDATA, 'Fresing ToolBox') : tempDir(name));
const guideOpen = (app) => app.evaluate(() => { const w = globalThis.toolbox.state.guideWindow; return !!w && !w.isDestroyed() && w.isVisible(); });

async function guidePage(app) {
  return waitFor(async () => {
    for (const page of app.windows()) {
      if ((await page.url()).endsWith('guide.html')) return page;
    }
    return null;
  }, 'the guide window');
}

test('the pinning guide shows by itself once after a first install: not at login, not again after Close', async () => {
  const data = guideData('guide-once');
  fs.mkdirSync(data, { recursive: true });
  fs.rmSync(path.join(data, 'guide.json'), { force: true });
  fs.writeFileSync(path.join(data, MARKER), '');
  let app = await launch({ data: INSTALLED ? undefined : data, args: ['--autostart'] });
  try {
    await new Promise((r) => setTimeout(r, 1500));
    assert.equal(await guideOpen(app), false, 'started by Windows at login: no guide');
    assert.ok(fs.existsSync(path.join(data, MARKER)), 'and it is kept for the first start by the user');
  } finally {
    await closeApp(app);
  }
  app = await launch({ data: INSTALLED ? undefined : data });
  try {
    await waitFor(() => guideOpen(app), 'the guide to show by itself');
    assert.equal(fs.existsSync(path.join(data, MARKER)), false, 'the marker is gone');
    const page = await guidePage(app);
    await waitFor(async () => (await page.textContent('#text')) === en['guide.step-1'], 'step 1');
    assert.equal(await page.title(), en['guide.title']);
    assert.equal(await page.textContent('#count'), fill('guide.step-count', { n: 1, count: 4 }));
    assert.deepEqual(await page.$$eval('#picture .label', (els) => els.map((e) => e.textContent)), [en['guide.label.taskbar-settings']]);
    assert.equal(await page.isDisabled('#back'), true);
    for (let n = 2; n <= 4; n += 1) {
      await page.click('#next');
      assert.equal(await page.textContent('#text'), en['guide.step-' + n]);
    }
    assert.equal(await page.isDisabled('#next'), true, 'the last step');
    assert.match(await page.getAttribute('#image', 'src'), /step-4\.svg$/);
    await waitFor(() => page.evaluate(() => { const i = document.getElementById('image'); return i.complete && i.naturalWidth === 480; }), 'the picture to load');
    await page.click('#close').catch(() => {});        // the page closes under the click
    await waitFor(async () => !(await guideOpen(app)), 'Close to close the guide');
    assert.equal(await app.evaluate(() => globalThis.toolbox.state.tray.isDestroyed()), false, 'the app keeps running');
  } finally {
    await closeApp(app);
  }
  app = await launch({ data: INSTALLED ? undefined : data });
  try {
    await new Promise((r) => setTimeout(r, 1500));
    assert.equal(await guideOpen(app), false, 'not again after a restart');
  } finally {
    await closeApp(app);
  }
});

test('the pinning guide opens from the tray menu; Esc closes it; "Don\'t show again" is kept', async () => {
  const data = guideData('guide-menu');
  fs.mkdirSync(data, { recursive: true });
  fs.rmSync(path.join(data, 'guide.json'), { force: true });
  fs.rmSync(path.join(data, MARKER), { force: true });
  let app = await launch({ data: INSTALLED ? undefined : data, args: ['--autostart'] });
  try {
    assert.equal(await guideOpen(app), false);
    await clickMenu(app, 'pin-guide');
    let page = await guidePage(app);
    await waitFor(() => guideOpen(app), 'the guide from the menu');
    await waitFor(async () => (await page.textContent('#text')) === en['guide.step-1'], 'its texts');
    await page.keyboard.press('Escape').catch(() => {});
    await waitFor(async () => !(await guideOpen(app)), 'Esc to close it');
    await clickMenu(app, 'pin-guide');
    await waitFor(() => guideOpen(app), 'the guide again');
    page = await guidePage(app);
    await waitFor(async () => (await page.textContent('#dont-show')) === en['guide.dont-show'], 'its texts');
    await page.click('#dont-show').catch(() => {});
    await waitFor(async () => !(await guideOpen(app)), '"Don\'t show again" to close it');
    assert.equal(JSON.parse(fs.readFileSync(path.join(data, 'guide.json'), 'utf8')).dontShowAgain, true);
  } finally {
    await closeApp(app);
  }
  fs.writeFileSync(path.join(data, MARKER), '');      // even a marker does not bring it back
  app = await launch({ data: INSTALLED ? undefined : data });
  try {
    await new Promise((r) => setTimeout(r, 1500));
    assert.equal(await guideOpen(app), false, '"Don\'t show again" wins');
    await clickMenu(app, 'pin-guide');
    await waitFor(() => guideOpen(app), 'the menu still opens it');
  } finally {
    await closeApp(app);
    fs.rmSync(path.join(data, MARKER), { force: true });
    fs.rmSync(path.join(data, 'guide.json'), { force: true });
  }
});

test('0020: Open (and a click on the icon) brings the pinning guide forward with the drop window', async () => {
  const app = await launch({ data: INSTALLED ? undefined : tempDir('guide-front'), args: ['--autostart'] });
  try {
    await clickMenu(app, 'pin-guide');
    await waitFor(() => guideOpen(app), 'the guide');
    const state = () => app.evaluate(() => {
      const g = globalThis.toolbox.state.guideWindow;
      return { minimized: g.isMinimized(), visible: g.isVisible() };
    });
    // hidden stands in for "minimised or behind another window" (the test screen has no window manager to minimise)
    await app.evaluate(() => globalThis.toolbox.state.guideWindow.hide());
    await waitFor(async () => !(await state()).visible, 'the guide out of sight');
    await clickMenu(app, 'open');
    await waitFor(async () => { const s = await state(); return s.visible && !s.minimized; }, 'the guide back in front');
    // task 0014: a click on the icon opens the window; the guide comes forward with it too
    await app.evaluate(() => globalThis.toolbox.state.guideWindow.hide());
    await waitFor(async () => !(await state()).visible, 'the guide out of sight again');
    await app.evaluate(() => globalThis.toolbox.state.tray.emit('click'));
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.window.visible()), 'the window');
    await waitFor(async () => { const s = await state(); return s.visible && !s.minimized; }, 'the guide in front with the window');
    // closed guide: nothing opens by itself
    await app.evaluate(() => globalThis.toolbox.state.guideWindow.close());
    await waitFor(async () => !(await guideOpen(app)), 'the guide closed');
    await clickMenu(app, 'open');
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(await guideOpen(app), false, 'a closed guide stays closed');
  } finally {
    await closeApp(app);
  }
});

test('0020: "Add a route" shows at least five programs at once, and its buttons stay inside the window', async () => {
  const app = await launch({ data: dataDir('five-programs'), folder: sampleFolder(true) });
  try {
    await resetRoutes(app);
    const page = await ready(app);
    const file = copySample('sample-part.step', path.join(tempDir('five-programs-file'), 'part.step'));
    await pickFile(app, page, file);
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await waitFor(() => page.isVisible('#add'), 'Add a route');
    // made-up rows with the page's own look (the real list comes from Windows only)
    await page.evaluate(() => {
      const ul = document.getElementById('programs');
      ul.textContent = '';
      for (let i = 0; i < 9; i += 1) {
        const li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.append('Made-up Program ' + i);
        const d = document.createElement('span');
        d.className = 'detail';
        d.textContent = 'C:\\Programs\\Made up ' + i + '\\program.exe';
        li.appendChild(d);
        ul.appendChild(li);
      }
      ul.hidden = false;
    });
    const m = await page.evaluate(() => {
      const ul = document.getElementById('programs');
      const rows = [...ul.children];
      const box = ul.getBoundingClientRect();
      const fits = rows.filter((li) => { const r = li.getBoundingClientRect(); return r.top >= box.top - 1 && r.bottom <= box.bottom + 1; }).length;
      const btn = document.getElementById('site-add').getBoundingClientRect();
      return { fits, btnBottom: btn.bottom, inner: window.innerHeight };
    });
    assert.ok(m.fits >= 5, 'rows fully shown: ' + m.fits);
    assert.ok(m.btnBottom <= m.inner, 'Add website is inside the window');
  } finally {
    await resetRoutes(app).catch(() => {});
    await closeApp(app);
  }
});

for (const scale of [1.25, 1.5]) {
  test(`the pinning guide fits at ${scale * 100} % scaling: on the screen, nothing cut off`, async () => {
    const app = await launch({ data: INSTALLED ? undefined : tempDir('guide-scale'), args: ['--autostart', '--force-device-scale-factor=' + scale] });
    try {
      await clickMenu(app, 'pin-guide');
      await waitFor(() => guideOpen(app), 'the guide');
      const page = await guidePage(app);
      await waitFor(async () => (await page.textContent('#text')) === en['guide.step-1'], 'its texts');
      const fit = await app.evaluate(({ screen }) => {
        const w = globalThis.toolbox.state.guideWindow;
        const b = w.getBounds();
        const area = screen.getDisplayMatching(b).workArea;
        return { scale: screen.getDisplayMatching(b).scaleFactor, b, area, full: w.getContentBounds().height >= 506 };
      });
      assert.equal(fit.scale, scale);
      for (let n = 1; n <= 4; n += 1) {
        const cut = await page.evaluate((full) => {
          const out = [];
          const main = document.querySelector('main');
          if (full && main.scrollHeight > main.clientHeight + 1) out.push('the page scrolls: ' + main.scrollHeight + ' > ' + main.clientHeight);
          for (const el of document.querySelectorAll('button, #picture .label > span, h1, p')) {
            if (el.scrollWidth > el.clientWidth + 1) out.push((el.id || el.textContent) + ' is cut off');
          }
          const r = document.querySelector('footer').getBoundingClientRect();
          if (r.bottom > window.innerHeight + 1 || r.right > window.innerWidth + 1) out.push('the buttons are outside the window');
          return out;
        }, fit.full);
        assert.deepEqual(cut, [], 'step ' + n);
        if (n < 4) await page.click('#next');
      }
      // The window fits on a 1366 × 768 screen at 125 % and a 1920 × 1080 screen at 150 % (work area ≥ 566 px high);
      // on a smaller screen (as a test machine's) it is made lower, inside the work area, and its page scrolls.
      assert.ok(fit.b.height <= 566 && fit.b.width <= 1000, JSON.stringify(fit.b));
      assert.ok(fit.full || fit.b.height <= fit.area.height, 'lower on a small screen: ' + JSON.stringify(fit));
    } finally {
      await closeApp(app);
    }
  });
}

test('a start with --quit closes the running copy as Quit does; with none running it starts nothing', async () => {
  const data = dataDir('quit-arg');
  const folder = path.join(tempDir('quit-arg'), 'Toolbox');
  const app = await launch({ data, folder, args: ['--autostart'] });
  const proc = app.process();
  const ended = new Promise((resolve) => proc.once('exit', (code) => resolve(code)));
  await waitFor(async () => { const f = await folderState(app); return f && f.state === 'ok'; }, 'the folder');
  assert.ok(fs.existsSync(path.join(folder, 'tools', 'nl.fresing.toolbox', 'alive.json')));
  assert.equal(await runPlain({ data, folder, args: ['--quit'] }), 0, 'the start with --quit ends');
  const code = await Promise.race([ended, new Promise((r) => setTimeout(() => r('still running'), 15000))]);
  assert.equal(code, 0, 'the running copy quit');
  await app.close().catch(() => {});
  assert.equal(fs.existsSync(path.join(folder, 'tools', 'nl.fresing.toolbox', 'alive.json')), false, 'as Quit: alive.json is gone');

  const empty = dataDir('quit-none');
  const none = path.join(tempDir('quit-none'), 'Toolbox');
  assert.equal(await runPlain({ data: empty, folder: none, args: ['--quit'] }), 0);
  assert.equal(fs.existsSync(none), false, 'no Toolbox folder made');
  if (empty) assert.equal(fs.existsSync(path.join(empty, 'settings.json')), false, 'no settings written');
});
