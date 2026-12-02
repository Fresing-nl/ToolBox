'use strict';
// The window's profile (task 0014): the look and the tool set of the Fresing ToolBox window, from one file inside
// the app (app/window/profiles/fresing/profile.json), so the window can grow later into one Fresing gives a customer.
// Not part of the toolbox format: no other tool reads it. Checked at start by the rules of profile.schema.json
// (written out here by hand, so the app needs no schema library; tests/profile.test.js checks that this check and
// Python's jsonschema on the schema agree on the profile and on broken copies of it). A broken profile is a red test,
// never a crash at the user's: the window then shows no tools and says the profile is damaged.
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, 'profiles', 'fresing');
// FRESING_TOOLBOX_PROFILE: for the tests only (a folder with a profile of stand-in tools).
const PROFILE_DIR = process.env.FRESING_TOOLBOX_PROFILE || DIR;
const FILE = 'profile.json';

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;
const NAME_OF_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const COLOUR = /^#[0-9A-F]{6}$/;
const HTTPS = /^https:\/\/[!-~]+$/;      // printable ASCII only: the same in every language
const COLOURS = ['bar', 'ground', 'surface', 'text', 'muted', 'line', 'accent', 'accent_dark'];
const COLOURS_NEEDED = ['bar', 'ground', 'surface', 'text', 'muted', 'line', 'accent'];
const TOP = ['format', 'version', 'id', 'name', 'window_title', 'look', 'tools', 'own_routes'];
const TOOL = ['id', 'name', 'line', 'kind', 'icon', 'url', 'toolbox_folder', 'download', 'state'];

const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// JSON Schema counts characters, not UTF-16 units
const chars = (s) => [...s].length;

/** The profile's problems, as [{ at, code }] – empty when it keeps every rule of profile.schema.json. The codes are
    for the log and the tests; the user sees one sentence (window.profile-broken). */
function check(doc) {
  const out = [];
  const bad = (at, code) => out.push({ at, code });
  const str = (o, k, at, { min = 0, max = Infinity, pattern = null, need = false } = {}) => {
    if (!has(o, k)) {
      if (need) bad(at, 'required');
      return;
    }
    const v = o[k];
    if (typeof v !== 'string') return bad(at, 'type');
    if (chars(v) < min || chars(v) > max) return bad(at, 'length');
    if (pattern && !pattern.test(v)) bad(at, 'pattern');
  };
  const only = (o, allowed, at) => {
    for (const k of Object.keys(o)) if (!allowed.includes(k)) bad(at + '.' + k, 'unknown');
  };
  if (!plain(doc)) return [{ at: '', code: 'type' }];
  only(doc, TOP, '');
  if (doc.format !== 'fresing-toolbox-profile') bad('format', has(doc, 'format') ? 'const' : 'required');
  if (doc.version !== 1) bad('version', has(doc, 'version') ? 'const' : 'required');
  str(doc, 'id', 'id', { max: 60, pattern: ID, need: true });
  str(doc, 'name', 'name', { min: 1, max: 60, need: true });
  str(doc, 'window_title', 'window_title', { min: 1, max: 60 });
  if (has(doc, 'own_routes') && typeof doc.own_routes !== 'boolean') bad('own_routes', 'type');

  if (!has(doc, 'look')) bad('look', 'required');
  else if (!plain(doc.look)) bad('look', 'type');
  else {
    const look = doc.look;
    only(look, ['mark', 'logo', 'colours', 'fonts'], 'look');
    str(look, 'mark', 'look.mark', { pattern: NAME_OF_FILE, need: true });
    str(look, 'logo', 'look.logo', { pattern: NAME_OF_FILE });
    if (!has(look, 'colours')) bad('look.colours', 'required');
    else if (!plain(look.colours)) bad('look.colours', 'type');
    else {
      only(look.colours, COLOURS, 'look.colours');
      for (const c of COLOURS) str(look.colours, c, 'look.colours.' + c, { pattern: COLOUR, need: COLOURS_NEEDED.includes(c) });
    }
    if (has(look, 'fonts')) {
      if (!plain(look.fonts)) bad('look.fonts', 'type');
      else {
        only(look.fonts, ['text', 'labels'], 'look.fonts');
        if (has(look.fonts, 'text') && !['IBM Plex Sans', 'system'].includes(look.fonts.text)) bad('look.fonts.text', 'enum'); // not shown: a font
        if (has(look.fonts, 'labels') && !['IBM Plex Mono', 'system'].includes(look.fonts.labels)) bad('look.fonts.labels', 'enum'); // not shown
      }
    }
  }

  if (!has(doc, 'tools')) bad('tools', 'required');
  else if (!Array.isArray(doc.tools)) bad('tools', 'type');
  else {
    if (doc.tools.length < 1 || doc.tools.length > 40) bad('tools', 'length');
    doc.tools.forEach((tool, i) => {
      const at = 'tools[' + i + ']';
      if (!plain(tool)) return bad(at, 'type');
      only(tool, TOOL, at);
      str(tool, 'id', at + '.id', { max: 60, pattern: ID, need: true });
      str(tool, 'name', at + '.name', { min: 1, max: 60, need: true });
      str(tool, 'line', at + '.line', { max: 80 });
      if (!has(tool, 'kind')) bad(at + '.kind', 'required');
      else if (!['web', 'program'].includes(tool.kind)) bad(at + '.kind', 'enum');
      str(tool, 'icon', at + '.icon', { pattern: NAME_OF_FILE });
      str(tool, 'url', at + '.url', { max: 300, pattern: HTTPS });
      str(tool, 'download', at + '.download', { max: 300, pattern: HTTPS });
      if (has(tool, 'toolbox_folder') && typeof tool.toolbox_folder !== 'boolean') bad(at + '.toolbox_folder', 'type');
      if (has(tool, 'state') && !['ready', 'coming'].includes(tool.state)) bad(at + '.state', 'enum');
      // the schema's three if/then rules
      if (tool.kind === 'web' && (tool.state === undefined || tool.state === 'ready') && !has(tool, 'url')) bad(at + '.url', 'required');
      if (tool.kind === 'program' && (has(tool, 'url') || has(tool, 'toolbox_folder'))) bad(at, 'program-web-field');
      if (tool.kind === 'web' && has(tool, 'download')) bad(at, 'web-download');
    });
  }
  return out;
}

/** Read and check the profile. { ok, profile, errors, dir }: with ok false the profile is null. Beyond the schema,
    the files it names must lie beside it, and no two tools may share an id (the window keeps a tab per tool). */
function load(dir = PROFILE_DIR) {
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(path.join(dir, FILE), 'utf8'));
  } catch {
    return { ok: false, profile: null, errors: [{ at: '', code: 'unreadable' }], dir };
  }
  const errors = check(doc);
  if (!errors.length) {
    const files = [['look.mark', doc.look.mark], ['look.logo', doc.look.logo]];
    doc.tools.forEach((tool, i) => files.push(['tools[' + i + '].icon', tool.icon]));
    for (const [at, f] of files) {
      if (f !== undefined && !fs.statSync(path.join(dir, f), { throwIfNoEntry: false })?.isFile()) errors.push({ at, code: 'missing-file' });
    }
    const seen = new Set();
    doc.tools.forEach((tool, i) => {
      if (seen.has(tool.id)) errors.push({ at: 'tools[' + i + '].id', code: 'duplicate' });
      seen.add(tool.id);
    });
  }
  if (errors.length) return { ok: false, profile: null, errors, dir };
  return { ok: true, profile: withDefaults(doc), errors: [], dir };
}

/** the schema's defaults filled in */
function withDefaults(doc) {
  const p = JSON.parse(JSON.stringify(doc));
  if (p.window_title === undefined) p.window_title = p.name;
  if (p.own_routes === undefined) p.own_routes = true;
  p.look.fonts = Object.assign({ text: 'system', labels: 'system' }, p.look.fonts || {});
  if (!p.look.colours.accent_dark) p.look.colours.accent_dark = p.look.colours.accent;
  for (const tool of p.tools) {
    if (tool.state === undefined) tool.state = 'ready';
    if (tool.toolbox_folder === undefined) tool.toolbox_folder = false;
  }
  return p;
}

/** A web tool's address as the tab keeps it: its origin and the folder of its path. The tab shows only addresses
    that start with this; https://example.com/tool/ gives https://example.com/tool/ */
function webPrefix(url) {
  const u = new URL(url);
  return u.origin + u.pathname.slice(0, u.pathname.lastIndexOf('/') + 1);
}

module.exports = { check, load, webPrefix, DIR, PROFILE_DIR, FILE, COLOURS };
