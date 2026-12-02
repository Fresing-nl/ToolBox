'use strict';
// The web tools' storage survives an uninstall (task 0014). Run by install-test.ps1 against the installed app
// (TOOLBOX_EXE), with the tools' real storage folder (%LOCALAPPDATA%\Fresing ToolBox tools):
//   node tests/windows/tools-storage.js save   – before the uninstall: a made-up house saved in the stand-in tool, and
//                                                House Planner opened at its real address, a made-up house kept in its
//                                                part of the storage
//   node tests/windows/tools-storage.js find   – after installing again: both are still there
// Prints one line per check and ends with the number of failed checks.
const path = require('path');
const { ROOT, launch, waitFor } = require('../helpers');

const phase = process.argv[2];
const W = path.join(ROOT, 'tests', 'data', 'window');
const HOUSE = 'Made-up house for the install test';
const HP = 'nl.fresing.house-planner';
let failed = 0;
const check = (ok, what) => {
  console.log((ok ? 'ok    ' : 'FAIL  ') + what);
  if (!ok) failed += 1;
};

const inTab = (app, id, code) => app.evaluate((e, [i, c]) => globalThis.toolbox.state.window.tab(i).view.webContents.executeJavaScript(c, true), [id, code]);

async function withApp(opts, fn) {
  const app = await launch(Object.assign({ args: ['--autostart'] }, opts));
  try {
    await app.evaluate(() => globalThis.toolbox.showWindow());
    await waitFor(() => app.evaluate(() => globalThis.toolbox.state.window.visible()), 'the window');
    await fn(app);
  } finally {
    await app.evaluate(() => globalThis.toolbox.quit()).catch(() => {});
    await app.close().catch(() => {});
  }
}

// House Planner's own storage is its own business: a made-up record in a database of its origin that House Planner
// does not use, and one setting, so nothing of its real houses is touched.
const HP_SAVE = `new Promise((resolve, reject) => {
  const r = indexedDB.open('toolbox-install-test', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('houses', { keyPath: 'id' });
  r.onsuccess = () => { const tx = r.result.transaction('houses', 'readwrite'); tx.objectStore('houses').put({ id: 1, name: ${JSON.stringify(HOUSE)} });
    tx.oncomplete = () => { r.result.close(); localStorage.setItem('toolbox-install-test', ${JSON.stringify(HOUSE)}); resolve('saved'); }; tx.onerror = () => reject(tx.error); };
  r.onerror = () => reject(r.error);
})`;
const HP_READ = `new Promise((resolve) => {
  const r = indexedDB.open('toolbox-install-test', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('houses', { keyPath: 'id' });
  r.onsuccess = () => { const g = r.result.transaction('houses').objectStore('houses').get(1);
    g.onsuccess = () => { r.result.close(); resolve({ house: g.result ? g.result.name : null, setting: localStorage.getItem('toolbox-install-test') }); };
    g.onerror = () => resolve(null); };
  r.onerror = () => resolve(null);
})`;

async function main() {
  // 1. the stand-in tool, with its own code
  await withApp({ profile: path.join(W, 'profile'), sites: path.join(W, 'sites') }, async (app) => {
    await app.evaluate(() => globalThis.toolbox.state.window.openTool('test.tool-a'));
    await waitFor(async () => (await inTab(app, 'test.tool-a', 'document.readyState === "complete" && typeof readHouse')) === 'function', 'the stand-in tool');
    const storage = await app.evaluate(() => globalThis.toolbox.state.window.status().storage);
    check(/Fresing ToolBox tools$/.test(storage) && storage.startsWith(process.env.LOCALAPPDATA || '?'), 'the tools\' storage: ' + storage);
    if (phase === 'save') check((await inTab(app, 'test.tool-a', `saveHouse(${JSON.stringify(HOUSE)})`)) === 'saved', 'a made-up house saved in the stand-in tool');
    else {
      const got = await inTab(app, 'test.tool-a', 'readHouse()');
      check(got.house === HOUSE && got.setting === HOUSE, 'the stand-in tool finds its house again: ' + JSON.stringify(got));
    }
  });
  // 2. House Planner at its real address, from Fresing's own profile
  await withApp({}, async (app) => {
    await app.evaluate((e, id) => globalThis.toolbox.state.window.openTool(id), HP);
    await waitFor(async () => (await inTab(app, HP, 'document.readyState === "complete" && !!document.getElementById("btn-import")')) === true, 'House Planner', 90000);
    check((await inTab(app, HP, 'location.origin + location.pathname')) === 'https://smholte.github.io/house-planner/', 'House Planner opens in a tab at its real address');
    if (phase === 'save') check((await inTab(app, HP, HP_SAVE)) === 'saved', 'a made-up house kept in House Planner\'s storage');
    else {
      const got = await inTab(app, HP, HP_READ);
      check(got && got.house === HOUSE && got.setting === HOUSE, 'House Planner\'s storage still holds it: ' + JSON.stringify(got));
    }
  });
}

if (phase !== 'save' && phase !== 'find') {
  console.log('usage: node tests/windows/tools-storage.js save|find');
  process.exit(2);
}
main().then(() => process.exit(failed), (err) => {
  console.log('FAIL  ' + (err && err.stack ? err.stack : err));
  process.exit(failed + 1);
});
