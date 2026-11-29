'use strict';
// The pinning guide's only door to the app: its texts in, Close (and "Don't show again") out.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('guide', {
  texts: () => ipcRenderer.invoke('guide:texts'),
  close: (dontShowAgain) => ipcRenderer.send('guide:close', !!dontShowAgain),
  onTextsChanged: (callback) => {
    ipcRenderer.on('guide:texts-changed', () => callback());
  },
});
