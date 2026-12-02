'use strict';
// The router's own settings, in its app-data folder (not part of the shared format): language, Start with Windows,
// the routes (task 0006, app/routes.js), and whether the app keeps running when its window is closed (task 0014). A file that is damaged or from an older version still loads: what can
// be used is kept, the rest takes its default.
const fs = require('fs');
const path = require('path');

const DEFAULTS = Object.freeze({ language: 'en', startWithWindows: true, keepRunning: true });
const FILE = 'settings.json';

function load(dir) {
  let stored = {};
  try {
    stored = JSON.parse(fs.readFileSync(path.join(dir, FILE), 'utf8'));
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) stored = {};
  } catch {
    stored = {};
  }
  const out = Object.assign({}, DEFAULTS);
  if (typeof stored.language === 'string') out.language = stored.language;
  if (typeof stored.startWithWindows === 'boolean') out.startWithWindows = stored.startWithWindows;
  if (typeof stored.keepRunning === 'boolean') out.keepRunning = stored.keepRunning;
  out.routes = require('./routes').clean(stored.routes);
  return out;
}

/** Write through a temporary file, so a crash never leaves half a file. */
function save(dir, settings) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, FILE);
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(settings, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

function exists(dir) {
  return fs.existsSync(path.join(dir, FILE));
}

module.exports = { load, save, exists, DEFAULTS, FILE };
