// Trial 5b (task 0014): the app from this checkout started as the user would, then Quit – does it end? Prints the
// app's own trace of quitting (FRESING_TOOLBOX_TRACE).
const fs = require('fs');
const path = require('path');
const h = require('../../../../tests/helpers');
(async () => {
  for (const [name, args, wait] of [['autostart, at once', ['--autostart'], 0], ['user, at once', [], 0], ['user, after 5 s', [], 5000]]) {
    const traceFile = path.join(h.tempDir('trace'), 'trace.txt');
    const app = await h.launch({ data: h.tempDir('q'), args, env: { FRESING_TOOLBOX_TRACE: traceFile } });
    const proc = app.process();
    const ended = new Promise((r) => proc.once('exit', (c) => r('ended ' + c)));
    await new Promise((r) => setTimeout(r, wait));
    const t0 = Date.now();
    await h.clickMenu(app, 'quit').catch((e) => console.log('click: ' + e.message));
    const res = await Promise.race([ended, new Promise((r) => setTimeout(() => r('STILL RUNNING'), 15000))]);
    console.log('RESULT ' + name + ': ' + res + ' after ' + (Date.now() - t0) + ' ms');
    console.log(fs.existsSync(traceFile) ? fs.readFileSync(traceFile, 'utf8') : '(no trace)');
    if (res === 'STILL RUNNING') proc.kill();
    await app.close().catch(() => {});
  }
  process.exit(0);
})();
