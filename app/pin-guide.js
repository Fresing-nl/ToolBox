'use strict';
// When the pinning guide shows by itself (task 0012): once, at the first start by the user after a first install.
// The installer leaves a marker file in the app's data folder when it installs where the app has never run (no
// settings.json – an update keeps the settings, so it leaves no marker). The first start that is not Windows' start
// at login shows the guide and takes the marker away; a start at login leaves it for later. "Don't show again" is
// kept in guide.json and wins over a marker.
const fs = require('fs');
const path = require('path');

const MARKER = 'show-pin-guide';          // written by installer/installer.nsh
const FILE = 'guide.json';

function readState(dir) {
  try {
    const s = JSON.parse(fs.readFileSync(path.join(dir, FILE), 'utf8'));
    return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  } catch {
    return {};
  }
}

/** true when the guide should show by itself at this start */
function due(dir, argv = process.argv) {
  if (argv.includes('--autostart')) return false;
  if (!fs.existsSync(path.join(dir, MARKER))) return false;
  return readState(dir).dontShowAgain !== true;
}

/** the guide has shown by itself: not again */
function shown(dir) {
  try {
    fs.rmSync(path.join(dir, MARKER), { force: true });
  } catch {
    // a marker that cannot be removed now is tried again at the next start
  }
}

function dontShowAgain(dir) {
  return readState(dir).dontShowAgain === true;
}

function setDontShowAgain(dir) {
  shown(dir);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, FILE);
  fs.writeFileSync(file + '.tmp', JSON.stringify(Object.assign(readState(dir), { dontShowAgain: true }), null, 2) + '\n', 'utf8');
  fs.renameSync(file + '.tmp', file);
}

module.exports = { due, shown, dontShowAgain, setDontShowAgain, MARKER, FILE };
