'use strict';
// The window's profile (task 0014): Fresing's profile keeps the rules of profile.schema.json; broken copies are
// refused – by the app's own check (app/window/profile.js) and by Python's jsonschema on the schema, which must agree.
// Plain Node, no Electron. Needs Python with jsonschema (as the format's checker).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, PYTHON, tempDir } = require('./helpers');
const profiles = require('../app/window/profile');

const FRESING = path.join(ROOT, 'app', 'window', 'profiles', 'fresing');
const good = JSON.parse(fs.readFileSync(path.join(FRESING, 'profile.json'), 'utf8'));
const copy = (change) => {
  const d = JSON.parse(JSON.stringify(good));
  change(d);
  return d;
};

/** Python's jsonschema on the schema: true for each document it finds valid */
function schemaSays(docs) {
  const r = spawnSync(PYTHON, [path.join(__dirname, 'profile-schema.py')], { input: JSON.stringify(docs), encoding: 'utf8' });
  if (r.error || r.status !== 0) throw new Error(`profile-schema.py needs Python with jsonschema (${PYTHON}): ${r.error ? r.error.message : r.stderr}`);
  return JSON.parse(r.stdout);
}

// The broken copies of the design study (docs/step-a, task 0013), and more.
const BROKEN = [
  ['a web tool without an address', (d) => delete d.tools[0].url],
  ['an address that is not https', (d) => { d.tools[0].url = 'http://example.com/'; }],
  ['an address with a space', (d) => { d.tools[0].url = 'https://example.com/a b'; }],
  ['a program with an address', (d) => { d.tools[1].url = 'https://example.com/'; }],
  ['a program that asks for the Toolbox folder', (d) => { d.tools[1].toolbox_folder = true; }],
  ['a web tool with a download', (d) => { d.tools[0].download = 'https://example.com/'; }],
  ['a colour in lower case or short', (d) => { d.look.colours.accent = '#4a2'; }],
  ['a colour in lower case', (d) => { d.look.colours.bar = '#1a2027'; }],
  ['a colour missing', (d) => delete d.look.colours.line],
  ['a colour nobody knows', (d) => { d.look.colours.pink = '#FF00FF'; }],
  ['a file in a folder', (d) => { d.look.mark = '../ft.svg'; }],
  ['no mark', (d) => delete d.look.mark],
  ['a tool id with capitals', (d) => { d.tools[0].id = 'nl.Fresing.house'; }],
  ['a tool id without a dot', (d) => { d.tools[0].id = 'house'; }],
  ['a field nobody knows', (d) => { d.theme = 'dark'; }],
  ['a tool field nobody knows', (d) => { d.tools[0].colour = '#FFFFFF'; }],
  ['another version', (d) => { d.version = 2; }],
  ['another format', (d) => { d.format = 'toolbox-folder'; }],
  ['no tools', (d) => { d.tools = []; }],
  ['tools that are not a list', (d) => { d.tools = {}; }],
  ['a tool kind nobody knows', (d) => { d.tools[0].kind = 'plugin'; }],
  ['a tool state nobody knows', (d) => { d.tools[2].state = 'later'; }],
  ['an empty name', (d) => { d.name = ''; }],
  ['a name of 61 characters', (d) => { d.name = 'x'.repeat(61); }],
  ['a font that is not shipped', (d) => { d.look.fonts.text = 'Comic Sans MS'; }],
  ['own_routes that is not true or false', (d) => { d.own_routes = 'yes'; }],
  ['a profile that is a list', () => {}, []],
  // where JavaScript's and Python's patterns differ (task 0014's review): a line break at the end, other spaces
  ['an id with a line break at the end', (d) => { d.tools[0].id = 'nl.fresing.house\n'; }],
  ['a colour with a line break at the end', (d) => { d.look.colours.bar = '#1A2027\n'; }],
  ['a file name with a line break at the end', (d) => { d.look.mark = 'ft-app-icon.svg\n'; }],
  ['an address with a line break at the end', (d) => { d.tools[0].url = 'https://example.com/\n'; }],
  ['an address with U+0085', (d) => { d.tools[0].url = 'https://example.com/\u0085'; }],
  ['an address with U+001C', (d) => { d.tools[0].url = 'https://example.com/\u001c'; }],
  ['an address with U+FEFF', (d) => { d.tools[0].url = 'https://example.com/\ufeff'; }],
  ['an address with a letter outside ASCII', (d) => { d.tools[0].url = 'https://exämple.com/'; }],
];

test('Fresing\'s profile keeps every rule: the app\'s check, the schema, and the files it names', () => {
  assert.deepEqual(profiles.check(good), []);
  assert.deepEqual(schemaSays([good]), [true]);
  const r = profiles.load(FRESING);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.profile.tools.map((x) => [x.id, x.kind, x.state]), [
    ['nl.fresing.house-planner', 'web', 'ready'], ['nl.fresing.render', 'program', 'ready'],
    ['nl.fresing.viewer', 'web', 'coming'], ['nl.fresing.bolted-joint', 'web', 'coming']]);
  assert.equal(r.profile.tools[0].url, 'https://smholte.github.io/house-planner/');
  assert.equal(r.profile.tools[0].toolbox_folder, true);
  assert.equal(profiles.webPrefix(r.profile.tools[0].url), 'https://smholte.github.io/house-planner/');
  assert.equal(profiles.webPrefix('https://example.com/a/index.html?x=1'), 'https://example.com/a/');
  // the test profile of tests/window.test.js keeps the rules too
  assert.equal(profiles.load(path.join(ROOT, 'tests', 'data', 'window', 'profile')).ok, true);
});

test('broken copies are refused, by the app\'s check and by the schema alike', () => {
  const docs = BROKEN.map(([, change, whole]) => (whole !== undefined ? whole : copy(change)));
  const schema = schemaSays(docs);
  const out = BROKEN.map(([why], i) => [why, profiles.check(docs[i]).length > 0, schema[i]]);
  assert.deepEqual(out.filter(([, app, py]) => !app || py), [], 'each: refused by the app (true) and by the schema (false)');
});

test('beyond the schema: a file it names must be there, no two tools share an id, and a broken file is no crash', () => {
  const write = (doc, files = ['ft-app-icon.svg', 'fresing-logo_compact_reversed.svg', 'house-planner.png', 'fresing-render.svg']) => {
    const dir = tempDir('profile');
    fs.writeFileSync(path.join(dir, 'profile.json'), typeof doc === 'string' ? doc : JSON.stringify(doc));
    for (const f of files) fs.copyFileSync(path.join(FRESING, f), path.join(dir, f));
    return profiles.load(dir);
  };
  assert.equal(write(good).ok, true);
  const missing = write(good, ['ft-app-icon.svg', 'house-planner.png', 'fresing-render.svg']);
  assert.deepEqual([missing.ok, missing.profile, missing.errors], [false, null, [{ at: 'look.logo', code: 'missing-file' }]]);
  const twice = write(copy((d) => { d.tools[3].id = d.tools[2].id; }));
  assert.deepEqual(twice.errors, [{ at: 'tools[3].id', code: 'duplicate' }]);
  assert.deepEqual(write('{ "format": ').errors, [{ at: '', code: 'unreadable' }]);
  assert.deepEqual(profiles.load(path.join(tempDir('none'), 'nothing')).errors, [{ at: '', code: 'unreadable' }]);
});

test('the brand files are copied unchanged, each named in SOURCE.md, the fonts with their licence', () => {
  const brand = path.join(ROOT, 'app', 'window', 'brand');
  const source = fs.readFileSync(path.join(brand, 'SOURCE.md'), 'utf8');
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(dir, e.name));
      else if (e.name !== 'SOURCE.md') files.push(path.relative(brand, path.join(dir, e.name)).split(path.sep).join('/'));
    }
  };
  walk(brand);
  assert.deepEqual(files.filter((f) => !source.includes('`' + f + '`')), [], 'files SOURCE.md does not name');
  assert.ok(files.includes('fonts/OFL-IBM-Plex.txt'));
  // the profile's logo is the brand's, byte for byte
  assert.ok(fs.readFileSync(path.join(brand, 'fresing-logo_compact_reversed.svg')).equals(fs.readFileSync(path.join(FRESING, good.look.logo))));
  // the window's mark is the app's Ft mark
  assert.ok(fs.readFileSync(path.join(ROOT, 'brand', 'ft-app-icon.svg')).equals(fs.readFileSync(path.join(FRESING, good.look.mark))));
});
