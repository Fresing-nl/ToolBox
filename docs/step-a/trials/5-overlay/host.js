// Trial 5 (task 0014): does closing a BaseWindow hang the app on Windows? Run: electron host.js <variant>
// variants: overlay-view (titleBarOverlay + a WebContentsView), overlay (titleBarOverlay, no view), view (a view, no
// overlay), frame (neither). The window shows, its page loads, then app.quit(); the parent measures whether it ends.
const { app, BaseWindow, WebContentsView } = require('electron');
const variant = process.argv[process.argv.length - 1];
const overlay = variant.startsWith('overlay');
const withView = variant.endsWith('view');
app.whenReady().then(() => {
  const opts = { width: 800, height: 500, show: false };
  if (overlay) { opts.titleBarStyle = 'hidden'; opts.titleBarOverlay = { color: '#1A2027', symbolColor: '#D3D9DE', height: 44 }; }
  const win = new BaseWindow(opts);
  const done = () => { win.show(); setTimeout(() => { console.log('QUIT ' + variant); app.quit(); }, 800); };
  if (withView) {
    const v = new WebContentsView();
    win.contentView.addChildView(v);
    v.setBounds({ x: 0, y: 0, width: 800, height: 500 });
    v.webContents.loadURL('data:text/html,<p>trial</p>').then(done);
  } else done();
});
app.on('window-all-closed', () => {});
