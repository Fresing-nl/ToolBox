// Preload of a web tool's view in the window (trial 1.1). The page keeps its own code; only a folder picker asked
// with the format's id 'toolbox' is answered by the window: it puts the real Toolbox folder into the page as a drop.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('__fresingToolbox', { folder: () => ipcRenderer.invoke('toolbox-folder') });
contextBridge.executeInMainWorld({ func: () => {
  const real = window.showDirectoryPicker;
  if (typeof real !== 'function') return;
  let waiting = null;                                   // the picker call the window is answering
  const swallow = e => { if (waiting) { e.preventDefault(); e.stopImmediatePropagation(); } };
  window.addEventListener('dragenter', swallow, true);
  window.addEventListener('dragover', swallow, true);
  window.addEventListener('drop', async e => {
    if (!waiting) return;                               // a drop of the user's: the page gets it as always
    e.preventDefault(); e.stopImmediatePropagation();
    const w = waiting; waiting = null;
    try {
      const h = await e.dataTransfer.items[0].getAsFileSystemHandle();
      if (!h || h.kind !== 'directory') throw new DOMException('no folder', 'AbortError');
      w.ok(h);
    } catch (err) { w.no(err); }
  }, true);
  const picker = function showDirectoryPicker(options) {
    if (!options || options.id !== 'toolbox') return real.apply(this, arguments);  // any other folder: the real picker
    return new Promise((ok, no) => {
      waiting = { ok, no };
      window.__fresingToolbox.folder().then(r => {
        if (r !== 'ok' && waiting) { waiting = null; no(new DOMException('The window has no Toolbox folder: ' + r, 'AbortError')); }
      });
    });
  };
  Object.defineProperty(window, 'showDirectoryPicker', { value: picker, writable: true, configurable: true });
} });
