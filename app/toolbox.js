'use strict';
// The router's side of the Toolbox folder (task 0005): it finds or makes the folder, is a tool in it itself
// (nl.fresing.toolbox), says it is running (alive.json), knows the other tools, and tells what a dropped file is.
// Everything about the format is done by the format's own code (app/vendor/toolbox-format/toolbox-folder.js, copied
// unchanged), working on the real folder through the adapter in folder.js.
const fs = require('fs');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const vm = require('vm');
const adapter = require('./folder');

const ME = 'nl.fresing.toolbox';
const ALIVE_EVERY_MS = 10 * 1000;      // FORMAT.md 6.4: at least every 10 seconds
/** How often a drop reads the tools again when a manifest is held for a moment (then it says so) */
const LOOK_TRIES = { count: 5, pauseMs: 200 };
const VENDOR = path.join(__dirname, 'vendor', 'toolbox-format', 'toolbox-folder.js');

/** The format's code, run as it is: it hangs ToolboxFolder on the object it is given as `window`. That object has
    no `navigator`, so its "one window at a time" simply runs (the app runs as one instance only). */
function loadFormat() {
  const holder = {};
  const src = fs.readFileSync(VENDOR, 'utf8');
  vm.runInThisContext('(function (window) {' + src + '\n})', { filename: VENDOR })(holder);
  return holder.ToolboxFolder;
}
const TF = loadFormat();

/** Where the Toolbox folder is: FRESING_TOOLBOX_FOLDER (for the tests only), else TOOLBOX_HOME (the format's own
    setting, FORMAT.md 2), else "Toolbox" in the user's home folder. */
function folderPath(env = process.env) {
  if (env.FRESING_TOOLBOX_FOLDER) return path.resolve(env.FRESING_TOOLBOX_FOLDER);
  if (env.TOOLBOX_HOME) return path.resolve(env.TOOLBOX_HOME);
  return path.join(os.homedir(), 'Toolbox');           // not shown: the folder's name (FORMAT.md 2)
}

/** The router's manifest: app/toolbox-manifest.json, with what only the running app knows. Its one action takes back
    the results of jobs it sends (0007), of every built-in type: 0.2 has no "any type", and a tool's own types are
    not known in advance. */
function manifest({ appVersion, program, args }) {
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'toolbox-manifest.json'), 'utf8'));
  m.version = TF.VERSION;
  m.app_version = appVersion;
  m.start = { program };
  if (args && args.length) m.start.args = args;
  for (const a of m.actions) if (a.id === 'take-result') a.accepts = TF.TYPES.map((t) => t.id);
  return m;
}

// Errors of a write that another program refused (try again at the next tick), and of a folder that went away.
const REFUSALS = ['NoModificationAllowedError', 'InvalidModificationError', 'UnknownError', 'NotReadableError']; // not shown
const isRefusal = (err) => !!err && REFUSALS.includes(err.name);
const isGone = (err) => !!err && err.name === 'NotFoundError'; // not shown

async function writeFile(dir, name, data) {
  const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
  try {
    await w.write(data);
    await w.close();
  } catch (err) {
    await w.abort().catch(() => {});
    throw err;
  }
}

const MARKER = 'toolbox-folder.json';
/** what a crash may leave of a write of the marker: the adapter's own (.tb-….tmp) and the format's Python's */
const LEFTOVER = /^(\.tb-[0-9a-f]{12}|toolbox-folder\.json\.[0-9]+-[0-9a-f]+)\.tmp$/;
const MAX_MARKER = 1024 * 1024;   // as the format's JSON limit: larger is broken, and never read whole

/** "0.2" as [0, 2]; null when it is not such a version (as the format's Python reads it) */
function versionOf(text) {
  const m = typeof text === 'string' ? /^(0|[1-9][0-9]{0,8})\.(0|[1-9][0-9]{0,8})$/.exec(text) : null;
  return m ? [Number(m[1]), Number(m[2])] : null;
}
const compare = (a, b) => (a[0] - b[0]) || (a[1] - b[1]);

/** What toolbox-folder.json says, read as the format's ensure_folder() reads it: { state }, one of 'missing', 'ok'
    (this version, whole), 'older' and 'broken' (both written again), 'newer' (with its version: left alone), 'busy'
    (there, but cannot be read right now: never written over for that) or 'not-toolbox' (a folder or a link). */
async function readMarker(root) {
  let bytes;
  try {
    const f = await (await root.getFileHandle(MARKER)).getFile();
    if (f.size > MAX_MARKER) return { state: 'broken' };
    bytes = new Uint8Array(await f.arrayBuffer());
  } catch (err) {
    if (err && err.name === 'NotFoundError') return { state: 'missing' };          // not shown
    if (err && err.name === 'TypeMismatchError') return { state: 'not-toolbox' };  // not shown
    return { state: 'busy' };
  }
  let doc;
  try {
    doc = TF.parseJson(bytes);
  } catch {
    return { state: 'broken' };
  }
  const found = doc.format === 'toolbox-folder' ? versionOf(doc.version) : null;
  if (!found) return { state: 'broken' };
  const order = compare(found, versionOf(TF.VERSION));
  if (order > 0) return { state: 'newer', version: doc.version };
  if (order < 0) return { state: 'older', version: doc.version };
  return { state: TF.docProblem(doc, 'folder') === null ? 'ok' : 'broken' };
}

class RouterFolder {
  /** opts: { path, appVersion, program, args, icon (a PNG file to show as the router's icon) } */
  constructor(opts) {
    this.opts = opts;
    this.path = opts.path || folderPath();
    this.box = null;
    this.state = 'unknown';      // ok · connecting · newer · busy · not-toolbox · not-a-folder · error · gone
    this.version = null;         // the version of a folder of a newer version
    this.pending = new Set();    // what could not be written yet: 'manifest', 'icon'
    this.lastError = null;       // for the log and the tests only
    this.timer = null;
    this._connecting = null;
  }

  summary() {
    return { path: this.path, state: this.state, version: this.version, pending: [...this.pending] };
  }

  /** Find the folder, make or mark it when it is missing or empty, and write the router's own files. Never throws:
      what goes wrong is in this.state. */
  connect() {
    if (!this._connecting) this._connecting = this._connect().finally(() => { this._connecting = null; });
    return this._connecting;
  }

  async _connect() {
    const before = `${this.state} ${this.version}`;
    this.box = null;
    this.version = null;
    // 'connecting' until the router's own files are written: 'ok' means they are there (or will be at the next tick)
    this.state = 'connecting';
    let found;
    try {
      found = await this._open();
    } catch (err) {
      found = 'error';
      this.lastError = String(err && err.message);
    }
    if (found === 'ok') {
      this.pending = new Set(['manifest', 'icon']);
      for (const p of [this.path, path.join(this.path, 'tools', ME)]) await adapter.removeTemps(p);
      try {
        await this._writeOwn();
        await this.alive();
      } catch (err) {
        this.lastError = String(err && err.message);
      }
    }
    if (this.state === 'connecting') this.state = found;   // else a write found the folder gone meanwhile
    if (`${this.state} ${this.version}` !== before && this.opts.onChange) {
      try { this.opts.onChange(this.summary()); } catch { /* the window is gone: nothing to tell */ }
    }
    return this.summary();
  }

  async _open() {
    try {
      await fsp.mkdir(this.path);                      // only the last part: the user's home folder is there
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
    const st = await fsp.stat(this.path);              // the Toolbox folder itself may be a link (moved elsewhere)
    if (!st.isDirectory()) return 'not-a-folder';
    const root = adapter.directory(this.path);
    // The marker (FORMAT.md 2): an older one is written again with this version, a newer one is left as it is (this
    // router needs an update), one that cannot be read right now is read again shortly – never written over for that.
    const marker = await readMarker(root);
    if (marker.state === 'busy' || marker.state === 'not-toolbox') return marker.state;
    if (marker.state === 'newer') {
      this.version = marker.version;
      return 'newer';
    }
    if (marker.state === 'missing' && !await this._empty(root)) return 'not-toolbox';  // a folder of the user's own
    if (marker.state !== 'ok') {
      // missing (in an empty folder), older, broken or not of this format: a native tool writes it (FORMAT.md 2)
      try {
        await writeFile(root, MARKER, TF.toJson({ format: 'toolbox-folder', version: TF.VERSION }));
      } catch (err) {
        if (isRefusal(err)) return 'busy';
        throw err;
      }
    }
    try {
      this.box = await TF.open(root, ME);
    } catch (err) {
      if (!(err instanceof TF.TbError)) throw err;
      // 'not-complete': held for a moment; 'version': another tool wrote the marker just now – look again shortly
      if (err.code === 'not-complete' || err.code === 'version') return 'busy';
      return 'not-toolbox';
    }
    // tools/ that is a link (or a file) is not followed: the format's code then has no tools folder
    return this.box.tools ? 'ok' : (this.box = null, 'not-toolbox');
  }

  /** true while toolbox-folder.json is still of this version; a held one says nothing (true: no change seen) */
  async _markerStillMine() {
    const m = await readMarker(adapter.directory(this.path));
    return m.state === 'ok' || m.state === 'busy';
  }

  async _empty(root) {
    for await (const [name, h] of root.entries()) {
      if (name.endsWith('.crswap') || LEFTOVER.test(name)) continue;   // half writes a crash left (here or elsewhere)
      if (name.toLowerCase() === 'tools' && h.kind === 'directory') {
        for await (const inner of h.entries()) if (inner) return false;
        continue;
      }
      return false;
    }
    return true;
  }

  /** the manifest and the icon; what is refused now (another program reads it) is written at the next tick */
  async _writeOwn() {
    if (!this.box) return;
    if (this.pending.has('manifest')) {
      try {
        await this.box.writeManifest(manifest(this.opts));
        this.pending.delete('manifest');
      } catch (err) {
        this._failed(err);
      }
    }
    if (this.pending.has('icon') && !this.pending.has('manifest')) {
      try {
        const me = await (await this.box.root.getDirectoryHandle('tools')).getDirectoryHandle(ME);
        await writeFile(me, 'icon.png', fs.readFileSync(this.opts.icon));
        this.pending.delete('icon');
      } catch (err) {
        this._failed(err);
      }
    }
  }

  _failed(err) {
    this.lastError = String(err && err.message);
    // The folder, tools/ or the router's own folder was deleted (the format's code then meets a missing handle):
    // made again at the next tick.
    if (isGone(err) || err instanceof TypeError) this.state = 'gone';
    else if (!isRefusal(err)) throw err;
  }

  /** alive.json (FORMAT.md 6.4); a refused write is simply written at the next tick */
  async alive() {
    if (!this.box) return;
    try {
      await this.box.alive(this.opts.appVersion);
    } catch (err) {
      this._failed(err);
    }
  }

  /** every 10 seconds: alive.json, what is still to write, and a folder that was not usable or went away */
  async tick() {
    try {
      // not usable before, or deleted meanwhile (the format's code then fails without a clear error): look again
      const own = path.join(this.path, 'tools', ME, 'toolbox.json');
      if (this.state !== 'ok' || !fs.existsSync(path.join(this.path, 'toolbox-folder.json')) || !fs.existsSync(own)) {
        return await this.connect();
      }
      // another tool may have moved the folder to a newer version meanwhile (the router runs for days): look again
      if (!await this._markerStillMine()) return await this.connect();
      await this._writeOwn();
      await this.alive();
    } catch (err) {
      this.lastError = String(err && err.message);
    }
    return this.summary();
  }

  start() {
    this.stop();
    this.timer = setInterval(() => { this.tick(); }, ALIVE_EVERY_MS);
    if (this.timer.unref) this.timer.unref();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** At quit: the router runs as one copy only, so it may say it is gone (6.4). */
  async close() {
    this.stop();
    if (!this.box) return;
    try {
      await this.box.notAlive();
    } catch {
      // still there: it is old after 30 seconds anyway
    }
  }

  /** The other tools of the folder, read fresh: [{ id, name, open, actions }]. TbError 'not-complete' when a
      manifest cannot be read right now (another program holds it): try again – the tool is there. */
  async tools(box = this.box) {
    if (!box) return [];
    const all = await box.all(true);
    return all.filter((t) => t.manifest.id !== ME).map((t) => ({
      id: t.manifest.id, name: t.manifest.name, open: t.open, actions: t.manifest.actions,
    }));
  }

  /** Hand a file to a tool of the format (task 0006): a job in its inbox (FORMAT.md 6.2), with the action given,
      without asking for a result back (that is 0007). `name` is the name the file was dropped with. Returns the job
      id; throws TbError when the tool would not take it (gone, no such action, wrong type, a name the format
      refuses) or the folder cannot be used. A manifest held for a moment by another program ('not-complete', format
      0.2) is no verdict: tried again a few times (LOOK_TRIES); still held, the TbError 'not-complete' says "try
      again" to the drop window – never "cannot be sent". */
  async send(to, action, filePath, name = path.basename(filePath)) {
    if (this.state !== 'ok') await this.connect();
    if (!this.box) throw new TF.TbError('not-toolbox', 'the Toolbox folder cannot be used');   // not shown
    const file = await adapter.fileAt(filePath).getFile();
    for (let i = 0; ; i += 1) {
      try {
        return await this.box.send({ to, action, files: [{ name, blob: file }], title: name });
      } catch (err) {
        if (!(err instanceof TF.TbError && err.code === 'not-complete') || i + 1 >= LOOK_TRIES.count) throw err;
        await new Promise((ok) => setTimeout(ok, LOOK_TRIES.pauseMs));
      }
    }
  }

  /** The tools for the routes (task 0006): as tools(), but a manifest held for a moment is read again a few times;
      still held, null (the caller says "try again" – a tool that is there is never left out as gone). */
  async toolsAgain() {
    for (let i = 0; ; i += 1) {
      try {
        return await this.tools();
      } catch (err) {
        if (!(err instanceof TF.TbError && err.code === 'not-complete')) return [];
        if (i + 1 >= LOOK_TRIES.count) return null;
        await new Promise((ok) => setTimeout(ok, LOOK_TRIES.pauseMs));
      }
    }
  }

  /** What a file on disk is, for the drop window: its type by content (FORMAT.md 5.3) and the tools that take it.
      The tools are read again at every look, so a tool added a moment ago is there. */
  async look(filePath) {
    if (this.state !== 'ok' || !await this._markerStillMine()) await this.connect();
    const box = this.box;                              // the same one for the whole look: a tick may connect anew
    const name = path.basename(filePath);
    const out = { name, kind: 'file', size: 0, type: null, typeName: null, note: null, tools: [], folder: this.summary() };
    let real;
    try {
      real = await fsp.realpath(filePath);
      const st = await fsp.stat(real);
      if (st.isDirectory()) return Object.assign(out, { kind: 'folder' });
      if (!st.isFile()) return Object.assign(out, { kind: 'unreadable' });
    } catch (err) {
      return Object.assign(out, { kind: err && err.code === 'ENOENT' ? 'missing' : 'unreadable' });
    }
    let types = TF.TYPES;
    let tools = [];
    if (this.state === 'busy') out.busy = true;        // the marker is held: the tools' own types cannot be read
    if (box) {
      // A manifest held for a moment by another program ('not-complete') says nothing about the tool: read again
      // shortly, a few times; then say so – never a type list without that tool's own types, never "no tool".
      for (let i = 0; ; i += 1) {
        try {
          types = await box.types();
          tools = await this.tools(box);
          break;
        } catch (err) {
          this.lastError = String(err && err.message);
          if (!(err instanceof TF.TbError && err.code === 'not-complete')) {
            types = TF.TYPES;
            tools = [];
            break;
          }
          if (i + 1 >= LOOK_TRIES.count) {
            out.busy = true;
            types = TF.TYPES;
            tools = [];
            break;
          }
          await new Promise((ok) => setTimeout(ok, LOOK_TRIES.pauseMs));
        }
      }
    }
    let found;
    try {
      const file = await adapter.fileAt(real).getFile();
      out.size = file.size;
      if (out.busy) return out;                       // the type could be one of the tool's own: not said yet
      found = await TF.detectType(file, types, name);
    } catch (err) {
      return Object.assign(out, { kind: 'unreadable' });
    }
    const ext = path.extname(name).toLowerCase();
    const known = types.find((t) => t.id === found.type);
    out.type = found.type;
    out.typeName = known ? known.name : null;
    out.ext = ext;
    if (found.note && known) out.note = { kind: 'content', typeName: known.name };
    else if (found.note) {
      const other = types.find((t) => t.extensions.includes(ext));
      out.note = { kind: 'name', typeName: other ? other.name : '' };
    }
    out.tools = tools.filter((t) => t.actions.some((a) => a.accepts.includes(found.type))).map((t) => ({ id: t.id, name: t.name, open: t.open }));
    // every tool with its actions, for the routes (not enumerable: the status file and the page need only the above)
    Object.defineProperty(out, 'allTools', { value: tools, enumerable: false });
    Object.defineProperty(out, 'real', { value: real, enumerable: false });
    return out;
  }
}

module.exports = { TF, ME, folderPath, manifest, RouterFolder, loadFormat, readMarker, LOOK_TRIES };
