'use strict';
// The window's own page (shell.html) and its only door to the app. Web tools never get this preload.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tb', {
  view: () => ipcRenderer.invoke('window:view'),
  tools: () => ipcRenderer.invoke('window:tools'),
  select: (id) => ipcRenderer.send('window:select', String(id)),
  settingsPage: (page) => ipcRenderer.send('window:settings-page', String(page)),
  openTool: (id) => ipcRenderer.send('window:open-tool', String(id)),
  closeTab: (id) => ipcRenderer.send('window:close-tab', String(id)),
  addMenu: (x, y) => ipcRenderer.send('window:add-menu', { x: Number(x) || 0, y: Number(y) || 0 }),
  getIt: (id) => ipcRenderer.send('window:get-it', String(id)),
  openFolder: () => ipcRenderer.send('window:open-folder'),
  openDrop: () => ipcRenderer.send('window:open-drop'),
  set: (setting, value) => ipcRenderer.send('window:set', String(setting), value),
  // the routes, as the drop window's Routes… has them (task 0006)
  routes: () => ipcRenderer.invoke('toolbox:routes'),
  removeDefault: (type) => ipcRenderer.invoke('toolbox:remove-default', String(type)),
  removeOwn: (id) => ipcRenderer.invoke('toolbox:remove-own', String(id)),
  onChanged: (callback) => {
    ipcRenderer.on('window:changed', () => callback());
  },
});
