// Runs host.js once per variant and prints whether the app ended within 20 s after app.quit().
const { spawn } = require('child_process');
const electron = require('electron');
const variants = ['frame', 'view', 'overlay', 'overlay-view'];
(async () => {
  for (const v of variants) {
    const t0 = Date.now();
    const args = process.platform === 'linux' ? ['--no-sandbox'] : [];
    const p = spawn(electron, [...args, __dirname + '/host.js', v], { stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', (d) => process.stdout.write(String(d)));
    const code = await new Promise((r) => {
      const timer = setTimeout(() => { p.kill(); r('HANGS (killed after 20 s)'); }, 20000);
      p.on('exit', (c) => { clearTimeout(timer); r('ended, code ' + c); });
    });
    console.log('RESULT ' + JSON.stringify({ platform: process.platform, variant: v, result: code, ms: Date.now() - t0 }));
  }
})();
