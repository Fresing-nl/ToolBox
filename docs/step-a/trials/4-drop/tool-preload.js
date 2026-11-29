// Preload of a web tool's view (trial 1.4): while a file is dragged over the tool, a strip at the bottom offers
// "Open with… (Fresing ToolBox)". A drop on the strip goes to the router; a drop anywhere else goes to the page as always,
// and to the router when the page does nothing with it.
const { ipcRenderer, webUtils } = require('electron');
let strip = null;
function show() {
  if (strip) return;
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:64px;z-index:2147483647';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = '<div style="height:100%;display:flex;align-items:center;justify-content:center;gap:10px;' +
    'background:#1A2027;color:#fff;border-top:3px solid #479B29;font:600 15px system-ui">Open with… · Fresing ToolBox</div>';
  host.dataset.toolboxStrip = '1';
  document.documentElement.appendChild(host); strip = host;
}
function hide() { if (strip) { strip.remove(); strip = null; } }
const onStrip = e => strip && e.composedPath().includes(strip);
window.addEventListener('dragenter', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) show(); }, true);
// every drag of files may drop anywhere (else a page without drop handling gets no drop event at all); the page still
// sees the dragover, except over the strip
window.addEventListener('dragover', e => { if (!strip) return; e.preventDefault(); if (onStrip(e)) e.stopImmediatePropagation(); }, true);
window.addEventListener('dragleave', e => { if (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= innerWidth || e.clientY >= innerHeight) hide(); }, true);
window.addEventListener('drop', e => {
  const mine = onStrip(e); hide();
  const paths = [...e.dataTransfer.files].map(f => webUtils.getPathForFile(f));   // only readable while the drop runs
  if (!mine) {                                         // the page's own drop; one the page ignores goes to the router
    setTimeout(() => { if (!e.defaultPrevented && paths.length) ipcRenderer.send('dropped', { where: 'tool page that ignored it', paths }); }, 0);
    return;
  }
  e.preventDefault(); e.stopImmediatePropagation();
  ipcRenderer.send('dropped', { where: 'tool strip', paths });
}, true);
