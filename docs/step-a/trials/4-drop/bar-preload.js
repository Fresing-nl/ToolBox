// Preload of the window's own pages (tool bar, home): every file dropped there goes to the router.
const { ipcRenderer, webUtils } = require('electron');
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => { e.preventDefault(); ipcRenderer.send('dropped', { where: 'tool bar', paths: [...e.dataTransfer.files].map(f => webUtils.getPathForFile(f)) }); });
