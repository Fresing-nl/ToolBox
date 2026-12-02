'use strict';
// The pinning guide's only door to the app: its texts in, Close (and "Don't show again") out; and the setting "Keep
// running when the window is closed" (task 0014), which the window's Settings and the tray menu show too.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('guide', {
  texts: () => ipcRenderer.invoke('guide:texts'),
  close: (dontShowAgain) => ipcRenderer.send('guide:close', !!dontShowAgain),
  onTextsChanged: (callback) => {
    ipcRenderer.on('guide:texts-changed', () => callback());
  },
  keepRunning: () => ipcRenderer.invoke('guide:keep-running'),
  setKeepRunning: (on) => ipcRenderer.send('guide:set-keep-running', on === true),
  onSettingsChanged: (callback) => {
    ipcRenderer.on('guide:settings-changed', () => callback());
  },
});
