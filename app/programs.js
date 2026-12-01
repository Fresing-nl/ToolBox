'use strict';
// Programs on this PC (task 0006): the programs Windows already lists for a file's extension (its "Open with" list,
// read from the registry), and starting a program with a file. The list is Windows only; elsewhere it is empty and
// the user picks a program with Browse….
//
// The registry is read by Windows PowerShell 5.1 (on every Windows 10 and 11), through .NET's registry classes: Node
// has no registry access of its own, and reg.exe writes non-English letters in the console's old code page. The
// script gets the extension only after it is checked (a dot and 1–16 letters or digits), so nothing the user typed
// reaches it as code; its answer is JSON in UTF-8, sent as base64, so no code page can change a letter. The script
// is app/openwith.ps1; what it reads is written at its top.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const EXT = /^\.[a-z0-9]{1,16}$/;
const LIST_TIMEOUT_MS = 15000;
const MAX_PROGRAMS = 50;

// Programs that are no "Open with" choice of their own: they run another program or a script, or are ToolBox itself.
const NOT_A_CHOICE = new Set(['rundll32.exe', 'explorer.exe', 'cmd.exe', 'powershell.exe', 'pwsh.exe', 'wscript.exe',
  'cscript.exe', 'msiexec.exe', 'dllhost.exe', 'openwith.exe', 'mshta.exe', 'conhost.exe', 'regsvr32.exe']);

const SCRIPT_FILE = path.join(__dirname, 'openwith.ps1');

function powershell() {
  return path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'); // not shown
}

/** the script without its comment lines (a shorter command line), the extension and the most programs to list
    filled in */
function script(ext) {
  if (!EXT.test(ext)) throw new Error('not an extension: ' + ext);  // not shown
  const lines = fs.readFileSync(SCRIPT_FILE, 'utf8').split(/\r?\n/).filter((l) => !/^\s*#/.test(l));
  return lines.join('\n').split('__EXT__').join(ext).split('__MAX__').join(String(MAX_PROGRAMS));
}

/** What the script's answer holds that can be offered: [{ name, path }], each an .exe on a drive (C:\…), once
    (Windows does not tell capitals apart in paths), never one of NOT_A_CHOICE nor ToolBox itself (`self`). That it
    exists, on a fixed drive, the script has checked (no look at a network drive from here: it could hold up the app). */
function cleanList(list, self) {
  const out = [];
  const seen = new Set();
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item.path !== 'string' || typeof item.name !== 'string') continue;
    const p = item.path;
    const key = p.toLowerCase();
    if (!/^[a-zA-Z]:\\/.test(p) || !key.endsWith('.exe') || seen.has(key)) continue;
    if (NOT_A_CHOICE.has(path.win32.basename(key)) || (self && key === self.toLowerCase())) continue;
    seen.add(key);
    out.push({ name: item.name.trim().slice(0, 200) || path.win32.basename(p, '.exe'), path: p });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** The programs Windows lists for this extension (".step"): [{ name, path }], sorted by name. Empty on other
    systems and for an extension the format would not name; null when the list could not be read (PowerShell
    missing, blocked or refused, e.g. in Constrained Language Mode, or slower than 15 s). Never throws. */
function openWithList(ext, { self = process.execPath, platform = process.platform } = {}) {
  ext = String(ext || '').toLowerCase();
  if (platform !== 'win32' || !EXT.test(ext)) return Promise.resolve([]);
  const encoded = Buffer.from(script(ext), 'utf16le').toString('base64');
  return new Promise((resolve) => {
    let child;
    try {
      const args = ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded]; // not shown
      child = spawn(powershell(), args, {
        windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      resolve(null);
      return;
    }
    const chunks = [];
    let size = 0;
    const timer = setTimeout(() => child.kill(), LIST_TIMEOUT_MS);
    child.stdout.on('data', (d) => {
      size += d.length;
      if (size <= 4 << 20) chunks.push(d);
    });
    child.on('error', () => {
      clearTimeout(timer);
      resolve(null);
    });
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const json = Buffer.from(Buffer.concat(chunks).toString('ascii').trim(), 'base64').toString('utf8');
        const list = JSON.parse(json);
        resolve(Array.isArray(list) ? cleanList(list, self) : null);
      } catch {
        resolve(null);
      }
    });
  });
}

/** Start a program with one file: the file's path is its one argument, passed as an argument list (no shell, no
    string-joining, so spaces, &, ^, % and any letter arrive as they are), detached from ToolBox, in the file's
    folder. Resolves { ok: true } once the program has started, { ok: false, code } when it could not be (EACCES on
    Windows: also a program that asks for administrator rights; ToolBox starts none that way). The file must be an
    absolute path, so it can never be read as a switch of the program. */
function startProgram(program, file) {
  return new Promise((resolve) => {
    if (typeof file !== 'string' || !path.isAbsolute(file) || typeof program !== 'string' || !path.isAbsolute(program)) {
      resolve({ ok: false, code: 'EINVAL' });
      return;
    }
    let child;
    let cwd;
    try {
      if (fs.statSync(path.dirname(file)).isDirectory()) cwd = path.dirname(file);
    } catch {
      cwd = undefined;       // then ToolBox's own; a missing folder must not stop the program
    }
    try {
      child = spawn(program, [file], { detached: true, stdio: 'ignore', shell: false, windowsHide: false, cwd });
    } catch (err) {
      resolve({ ok: false, code: (err && err.code) || 'error' });
      return;
    }
    child.once('error', (err) => resolve({ ok: false, code: (err && err.code) || 'error' }));
    child.once('spawn', () => {
      child.unref();
      resolve({ ok: true });
    });
  });
}

module.exports = { openWithList, startProgram, cleanList, script, NOT_A_CHOICE, EXT };
