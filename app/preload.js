'use strict';
// The drop window's only door to the app: texts in, dropped files out, what they are back; the popup's choices,
// routes and the drag of a file into a web page (task 0006). The page never names a path: the app keeps them.
// Where a dropped or chosen file lies is known only here (webUtils): it is taken from the same drop or choice the
// page sees, before the page's own handler runs, and sent along with the names the page passes.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

let paths = [];
function capture(list) {
  paths = Array.from(list || []).map((file) => {
    try {
      return webUtils.getPathForFile(file) || '';
    } catch {
      return '';
    }
  });
}
window.addEventListener('drop', (event) => capture(event.dataTransfer && event.dataTransfer.files), true);
window.addEventListener('change', (event) => {
  if (event.target && event.target.files) capture(event.target.files);
}, true);

contextBridge.exposeInMainWorld('toolbox', {
  texts: () => ipcRenderer.invoke('toolbox:texts'),
  folder: () => ipcRenderer.invoke('toolbox:folder'),
  onTextsChanged: (callback) => {
    ipcRenderer.on('toolbox:texts-changed', () => callback());
  },
  onFolderChanged: (callback) => {
    ipcRenderer.on('toolbox:folder-changed', () => callback());
  },
  onShowRoutes: (callback) => {
    ipcRenderer.on('toolbox:show-routes', () => callback());
  },
  open: (file, key, always, change) => ipcRenderer.invoke('toolbox:open', { file, key, always, change }),
  change: (file) => ipcRenderer.invoke('toolbox:change', { file }),
  programs: (file) => ipcRenderer.invoke('toolbox:programs', { file }),
  addProgram: (file, index) => ipcRenderer.invoke('toolbox:add-program', { file, index }),
  browse: (file) => ipcRenderer.invoke('toolbox:browse', { file }),
  addWebsite: (file, name, url) => ipcRenderer.invoke('toolbox:add-website', { file, name, url }),
  routes: () => ipcRenderer.invoke('toolbox:routes'),
  removeDefault: (type) => ipcRenderer.invoke('toolbox:remove-default', type),
  removeOwn: (id) => ipcRenderer.invoke('toolbox:remove-own', id),
  drag: (file) => ipcRenderer.send('toolbox:drag', file),
  dropped: (files) => ipcRenderer.invoke('toolbox:dropped', files.map((f, i) => ({
    name: f.name, size: f.size, folder: f.folder, path: paths[i] || '',
  }))),
});
