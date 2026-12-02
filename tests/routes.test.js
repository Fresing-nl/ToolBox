'use strict';
// Routes and programs (task 0006), plain Node (no Electron): routes kept in the settings (saved, read back, damaged,
// older), a tool or program that is gone shown and never dropped, the type key (content wins over the name), the
// popup's choices in order, website addresses, starting a program with an awkward path, and on Windows the "Open
// with" list read from the registry (made-up keys under HKCU\Software\Classes, removed after).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { SAMPLES, tempDir, sampleFolder, argsProgram, argsGot, waitFor, AWKWARD, registerMadeUp, removeKeys, REG_EXT: EXT, REG_KEYS: KEYS } = require('./helpers');
const routes = require('../app/routes');
const settings = require('../app/settings');
const programs = require('../app/programs');
const { RouterFolder } = require('../app/toolbox');

const WINDOWS = process.platform === 'win32';
const FILES = path.join(SAMPLES, 'files');
const ICON = path.join(__dirname, '..', 'app', 'icons', 'app_256px.png');
const RENDER = 'nl.fresing.render';
const render = {
  id: RENDER, name: 'Fresing Render', open: false,
  actions: [{ id: 'import-step', label: 'Import STEP', accepts: ['step'] }, { id: 'bake-house', label: 'Bake house scene', accepts: ['hpscene'] }],
};
const twoWays = {
  id: 'nl.example.two-ways', name: 'Two Ways', open: true,
  actions: [{ id: 'view', label: 'View', accepts: ['step', 'ifc'] }, { id: 'check', label: 'Check', accepts: ['step'] }],
};

test('routes are saved and read back with the settings', () => {
  const dir = tempDir('routes');
  const s = settings.load(dir);
  const prog = path.join(dir, 'Viewer.exe');
  fs.writeFileSync(prog, '');
  const inv = routes.addOwn(s.routes, { kind: 'program', path: prog }, 'step');
  assert.equal(inv.name, 'Viewer', 'a program\'s name is its file name without .exe');
  const site = routes.addOwn(s.routes, { kind: 'website', name: 'Made-up CAD', url: 'https://cad.example.org/open' }, 'step');
  assert.ok(routes.setDefault(s.routes, 'step', { kind: 'own', id: inv.id }, 'STEP model'));
  assert.ok(routes.setDefault(s.routes, 'hpscene', { kind: 'tool', tool: RENDER, action: 'bake-house' }, 'House Planner scene'));
  assert.ok(routes.setDefault(s.routes, 'ext:xyz', { kind: 'own', id: site.id }, null));
  settings.save(dir, s);
  const back = settings.load(dir);
  assert.deepEqual(back.routes, s.routes);
  assert.deepEqual(Object.keys(back.routes.defaults).sort(), ['ext:xyz', 'hpscene', 'step']);
  assert.equal(routes.getDefault(back.routes, 'step').route.id, inv.id);
  assert.equal(routes.getDefault(back.routes, 'constructor'), null, 'no type is found on the object itself');
  // the same program added for another type is the same route
  const again = routes.addOwn(back.routes, { kind: 'program', path: prog }, 'stl');
  assert.equal(again.id, inv.id);
  assert.deepEqual(again.types, ['step', 'stl']);
  // removing a route removes the defaults that used it
  assert.equal(routes.removeOwn(back.routes, site.id), true);
  assert.equal(routes.getDefault(back.routes, 'ext:xyz'), null);
  assert.equal(routes.removeDefault(back.routes, 'hpscene'), true);
  assert.equal(routes.removeDefault(back.routes, 'hpscene'), false);
});

test('a damaged settings file, or one from an older version, still loads; what can be used is kept', () => {
  const dir = tempDir('routes-damaged');
  const file = path.join(dir, settings.FILE);
  // 0.2.0 wrote no routes; before 0.5.0 no keepRunning (task 0014: on)
  fs.writeFileSync(file, JSON.stringify({ language: 'en', startWithWindows: false }));
  assert.deepEqual(settings.load(dir), { language: 'en', startWithWindows: false, keepRunning: true, routes: { own: [], defaults: {} } });
  const good = { id: 'a1b2c3', kind: 'program', name: 'Viewer', path: 'C:\\Programs\\Viewer\\Viewer.exe', types: ['step', 'BAD', 7, 'step'] };
  fs.writeFileSync(file, JSON.stringify({
    language: 'en', startWithWindows: true,
    routes: {
      own: [good, { id: 'a1b2c3', kind: 'program', name: 'twice', path: '/x' }, { id: 'zz', kind: 'program', name: 'relative', path: 'Viewer.exe' },
        { id: 'yy', kind: 'website', name: 'plain http', url: 'http://example.org' }, { id: 'xx', kind: 'website', name: '', url: 'https://example.org' },
        { id: 'ww', kind: 'mail', name: 'x' }, null, 'text', { id: 'Bad Id', kind: 'program', name: 'x', path: '/x' },
        { id: 'vv', kind: 'website', name: 'with a password', url: 'https://me:secret@example.org' }],
      defaults: {
        step: { route: { kind: 'own', id: 'a1b2c3' }, typeName: 'STEP model' },
        ifc: { route: { kind: 'own', id: 'zz' } },
        'ext:xyz': { route: { kind: 'tool', tool: 'nl.example.gone', action: 'view' }, typeName: 7 },
        'Not A Type': { route: { kind: 'tool', tool: RENDER, action: 'import-step' } },
        pdf: { route: { kind: 'tool', tool: 'not a tool id', action: 'view' } },
        png: 'nothing',
      },
    },
  }));
  const r = settings.load(dir).routes;
  assert.deepEqual(r.own, [Object.assign({}, good, { types: ['step'] })]);
  assert.deepEqual(r.defaults, {
    step: { route: { kind: 'own', id: 'a1b2c3' }, typeName: 'STEP model' },
    'ext:xyz': { route: { kind: 'tool', tool: 'nl.example.gone', action: 'view' }, typeName: null },
  });
  for (const bad of ['{', '[]', '{"routes": 5}', '{"routes": {"own": {}, "defaults": []}}']) {
    fs.writeFileSync(file, bad);
    assert.deepEqual(settings.load(dir).routes, { own: [], defaults: {} }, bad);
  }
});

test('a tool that is gone and a program whose file is gone are shown, marked not found, never dropped', () => {
  const r = routes.clean({});
  const dir = tempDir('gone');
  const prog = path.join(dir, 'Viewer.exe');
  fs.writeFileSync(prog, '');
  const own = routes.addOwn(r, { kind: 'program', path: prog, name: 'Viewer' }, 'step');
  routes.setDefault(r, 'step', { kind: 'tool', tool: 'nl.example.gone', action: 'view' }, 'STEP model');
  let list = routes.choices(r, [render], 'step');
  assert.deepEqual(list.map((c) => [c.key, c.found]), [
    ['tool:nl.fresing.render:import-step', true], ['own:' + own.id, true], ['tool:nl.example.gone:view', false]]);
  fs.unlinkSync(prog);
  list = routes.choices(r, [render], 'step');
  assert.deepEqual(list.map((c) => [c.key, c.found]), [
    ['tool:nl.fresing.render:import-step', true], ['own:' + own.id, false], ['tool:nl.example.gone:view', false]]);
  // a tool that no longer takes the type is not found either
  routes.setDefault(r, 'hpscene', { kind: 'tool', tool: RENDER, action: 'import-step' }, 'House Planner scene');
  const o = routes.overview(r, [render]);
  assert.deepEqual(o.defaults.map((d) => [d.type, d.choice.found]), [['hpscene', false], ['step', false]]);
  assert.deepEqual(o.own.map((x) => [x.name, x.found, x.types]), [['Viewer', false, ['step']]]);
  // saved and read back, they are still there
  const sdir = tempDir('gone-saved');
  settings.save(sdir, { language: 'en', startWithWindows: true, routes: r });
  assert.deepEqual(settings.load(sdir).routes, r);
});

test('the popup\'s choices: the tools that take the type (one per action), then the user\'s own routes', () => {
  const r = routes.clean({});
  const site = routes.addOwn(r, { kind: 'website', name: 'Made-up CAD', url: 'https://cad.example.org' }, 'step');
  routes.addOwn(r, { kind: 'website', name: 'Other', url: 'https://other.example.org' }, 'ifc');
  const list = routes.choices(r, [render, twoWays], 'step');
  assert.deepEqual(list.map((c) => [c.key, c.name, c.actionLabel || null, c.several || false]), [
    ['tool:nl.fresing.render:import-step', 'Fresing Render', 'Import STEP', false],
    ['tool:nl.example.two-ways:view', 'Two Ways', 'View', true],
    ['tool:nl.example.two-ways:check', 'Two Ways', 'Check', true],
    ['own:' + site.id, 'Made-up CAD', null, false],
  ]);
  assert.deepEqual(routes.routeOf(list[1].key), { kind: 'tool', tool: 'nl.example.two-ways', action: 'view' });
  assert.deepEqual(routes.routeOf('own:' + site.id), { kind: 'own', id: site.id });
  assert.equal(routes.routeOf('nonsense'), null);
  assert.deepEqual(routes.choices(r, [render, twoWays], 'ext:xyz'), []);
});

test('the type key is the type found by content, not the name: an IFC named .step is no STEP model', async () => {
  const root = sampleFolder(true);
  const r = new RouterFolder({ path: root, appVersion: '0.3.0', program: process.execPath, icon: ICON });
  await r.connect();
  const dir = tempDir('typekey');
  const look = async (name, from) => {
    fs.copyFileSync(path.join(FILES, from), path.join(dir, name));
    return r.look(path.join(dir, name));
  };
  const ifc = await look('building.step', 'sample-building.ifc');
  assert.equal(ifc.type, 'ifc');
  assert.ok(routes.isTypeKey(ifc.type));
  const rt = routes.clean({});
  routes.setDefault(rt, 'step', { kind: 'tool', tool: RENDER, action: 'import-step' }, 'STEP model');
  assert.equal(routes.getDefault(rt, ifc.type), null, 'the STEP default is not used for an IFC named .step');
  assert.deepEqual(routes.choices(rt, ifc.allTools, ifc.type).map((c) => c.key), ['tool:nl.fresing.house-planner:import-model']);
  const step = await look('part.stp', 'sample-part.step');
  assert.equal(step.type, 'step');
  assert.equal(routes.getDefault(rt, step.type).route.tool, RENDER);
  const unknown = await look('notes.xyz', 'sample.unknownkind');
  assert.equal(unknown.type, 'ext:xyz');
  const none = await look('README', 'sample.unknownkind');
  assert.equal(none.type, 'ext:');
  assert.ok(routes.isTypeKey('ext:') && routes.isTypeKey('nl.example.own-type') && !routes.isTypeKey('.step') && !routes.isTypeKey('ext:x y'));
  // the tool gets the file as a job (the job itself is checked by the app tests and by folder.test.js)
  const job = await r.send(RENDER, 'import-step', path.join(dir, 'part.stp'), 'part.stp');
  assert.ok(fs.existsSync(path.join(root, 'tools', RENDER, 'inbox', job, 'job.json')));
  await assert.rejects(r.send(RENDER, 'import-step', path.join(dir, 'building.step'), 'building.step'), (e) => e.code === 'wrong-type');
  await r.close();
});

test('website addresses: only https with a host, no name and password in it', () => {
  assert.equal(routes.websiteUrl('https://cad.example.org/a b?x=1'), 'https://cad.example.org/a%20b?x=1');
  assert.equal(routes.websiteUrl('  https://example.org  '), 'https://example.org/');
  for (const bad of ['http://example.org', 'file:///C:/x', 'javascript:alert(1)', 'https://', 'example.org', '', 'https://me:pw@example.org',
    'ftp://example.org', 'HTTPS:/', 7, null, 'https://' + 'a'.repeat(3000) + '.org']) {
    assert.equal(routes.websiteUrl(bad), null, String(bad).slice(0, 40));
  }
  const r = routes.clean({});
  assert.equal(routes.addOwn(r, { kind: 'website', name: 'x', url: 'http://example.org' }, 'step'), null);
  assert.equal(routes.addOwn(r, { kind: 'website', name: '  ', url: 'https://example.org' }, 'step'), null);
  assert.equal(routes.addOwn(r, { kind: 'program', path: 'relative.exe' }, 'step'), null);
  assert.equal(routes.addOwn(r, { kind: 'program', path: '/x' }, 'not a type'), null);
  assert.deepEqual(r.own, []);
});

test('a program gets the file\'s path whole as its one argument (spaces, capitals, & ^ % é)', async () => {
  const dir = tempDir('start');
  const prog = argsProgram(path.join(dir, 'Made up Viewer'));
  const file = path.join(dir, AWKWARD);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'ISO-10303-21;\n');
  const out = path.join(dir, 'args.txt');
  process.env.TB_ARGS_OUT = out;
  try {
    assert.deepEqual(await programs.startProgram(prog, file), { ok: true });
    assert.deepEqual(await waitFor(() => argsGot(out), 'the program to run'), [file]);
    const gone = await programs.startProgram(path.join(dir, 'gone.exe'), file);
    assert.equal(gone.ok, false);
    assert.equal(gone.code, 'ENOENT');
    // never a relative path: a program could take it for one of its switches
    assert.deepEqual(await programs.startProgram(prog, '--flag=1'), { ok: false, code: 'EINVAL' });
    assert.deepEqual(await programs.startProgram('viewer', file), { ok: false, code: 'EINVAL' });
  } finally {
    delete process.env.TB_ARGS_OUT;
  }
});

test('the "Open with" list: checked extension, cleaned answer, empty off Windows', async () => {
  assert.throws(() => programs.script('.st"ep'));
  assert.throws(() => programs.script("'; Remove-Item x; '"));
  const s = programs.script('.step');
  assert.ok(s.includes("$ext = '.step'") && !s.includes('__EXT__') && !s.includes('__MAX__') && !/^\s*#/m.test(s));
  assert.ok(Buffer.from(s, 'utf16le').toString('base64').length < 30000, 'fits a Windows command line');
  if (!WINDOWS) assert.deepEqual(await programs.openWithList('.step'), []);
  assert.deepEqual(await programs.openWithList('not an ext', { platform: 'win32' }), []);
  assert.deepEqual(programs.cleanList([
    { name: 'Viewer', path: 'C:\\Programs\\Viewer.exe' },
    { name: 'Viewer again', path: 'c:\\programs\\VIEWER.exe' },
    { name: 'Run a DLL', path: 'C:\\Windows\\System32\\rundll32.exe' },
    { name: 'ToolBox', path: 'C:\\Apps\\Fresing ToolBox.exe' },
    { name: 'A script', path: 'C:\\Programs\\x.cmd' },
    { name: 'Relative', path: 'Viewer.exe' },
    { name: 'Network', path: '\\\\server\\share\\v.exe' },
    { name: '  Ändern  ', path: 'D:\\Ändern\\ä.exe' },
    { name: 7, path: 'C:\\x.exe' }, null,
  ], 'C:\\apps\\fresing toolbox.exe'), [
    { name: 'Ändern', path: 'D:\\Ändern\\ä.exe' },
    { name: 'Viewer', path: 'C:\\Programs\\Viewer.exe' },
  ]);
  assert.deepEqual(programs.cleanList([{ name: '', path: 'C:\\Tools\\v.exe' }], ''), [{ name: 'v', path: 'C:\\Tools\\v.exe' }]);
});

// ---------------------------------------------------------------- Windows: the registry
test('Windows: the "Open with" list is read from the registry, with names, for the user', { skip: !WINDOWS && 'Windows only' }, async () => {
  const dir = tempDir('openwith');
  try {
    const { expected } = registerMadeUp(dir);
    const started = Date.now();
    const list = await programs.openWithList(EXT);
    const ms = Date.now() - started;
    console.log(`# the "Open with" list took ${ms} ms: ${JSON.stringify(list)}`);
    assert.deepEqual(list, expected);
    assert.deepEqual(await programs.openWithList('.tbnone'), [], 'an extension nobody registered: an empty list');
    // the program found there gets the file whole
    const file = path.join(dir, AWKWARD.replace('.step', EXT));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'x');
    const out = path.join(dir, 'args.txt');
    process.env.TB_ARGS_OUT = out;
    try {
      assert.deepEqual(await programs.startProgram(list[4].path, file), { ok: true });
      assert.deepEqual(await waitFor(() => argsGot(out), 'the program to run'), [file]);
    } finally {
      delete process.env.TB_ARGS_OUT;
    }
  } finally {
    removeKeys();
  }
  for (const k of KEYS) assert.notEqual(spawnSync('reg.exe', ['query', k]).status, 0, k + ' is removed');
});

