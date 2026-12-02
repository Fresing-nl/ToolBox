// The stand-in web tool of the window's tests (task 0014). Everything in it is made up.
'use strict';
function db() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('made-up-houses', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('houses', { keyPath: 'id' });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function saveHouse(name) {
  const d = await db();
  await new Promise((resolve, reject) => {
    const tx = d.transaction('houses', 'readwrite');
    tx.objectStore('houses').put({ id: 1, name, walls: 4 });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  d.close();
  localStorage.setItem('made-up-house', name);
  return 'saved';
}
async function readHouse() {
  const d = await db();
  const house = await new Promise((resolve) => {
    const r = d.transaction('houses').objectStore('houses').get(1);
    r.onsuccess = () => resolve(r.result || null);
    r.onerror = () => resolve(null);
  });
  d.close();
  return { house: house && house.name, setting: localStorage.getItem('made-up-house') };
}
async function askPermissions() {
  const out = {};
  const settle = (p, ms = 3000) => Promise.race([p, new Promise((r) => setTimeout(() => r('no answer'), ms))]);
  out.notifications = await settle(Notification.requestPermission());
  out.geolocation = await settle(new Promise((r) => navigator.geolocation.getCurrentPosition(() => r('granted'), (e) => r('denied ' + e.code))));
  out.microphone = await settle(navigator.mediaDevices.getUserMedia({ audio: true }).then(() => 'granted', (e) => 'denied ' + e.name));
  out.midi = await settle(navigator.requestMIDIAccess ? navigator.requestMIDIAccess({ sysex: true }).then(() => 'granted', (e) => 'denied ' + e.name) : Promise.resolve('none'));
  out.clipboardWrite = await settle(navigator.clipboard.writeText('made-up text').then(() => 'granted', (e) => 'denied ' + e.name));
  out.fullscreen = await settle(document.documentElement.requestFullscreen().then(() => document.exitFullscreen()).then(() => 'granted', (e) => 'denied ' + e.name));
  return out;
}
// a file saved as House Planner saves its exports: a link to a blob with a download name
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  return 'started';
}
// unsaved work: the page asks before it closes
function unsaved(on) {
  window.onbeforeunload = on ? (event) => { event.preventDefault(); event.returnValue = ''; return ''; } : null;
  return on;
}
