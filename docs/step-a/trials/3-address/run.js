// Runs trial 1.3. Arguments: <site folder | https address> <one-file copy>. Writes result-<platform>.txt.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const E = path.join(__dirname, '..', '..', '..', '..', 'node_modules', 'electron'), electron = require(E);
const [site, single = '-'] = process.argv.slice(2).map(a => /^https:/.test(a) || a === '-' ? a : path.resolve(a));
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'step-a-trial3-'));
const lines = [`Trial 1.3 · ${new Date().toISOString()} · ${process.platform} ${os.release()} · Electron ${require(path.join(E, 'package.json')).version}`,
  `Site: ${/^https:/.test(site) ? site : 'a copy of House Planner\'s web build served on this machine'}`];
for (const step of ['online', 'restart-offline', 'update', ...(single === '-' ? [] : ['file'])]) {
  try {
    const o = execFileSync(electron, ['--no-sandbox', path.join(__dirname, 'host.js')], { encoding: 'utf8', timeout: 120000,
      env: { ...process.env, TRIAL_STEP: step, TRIAL_DATA: data, TRIAL_SITE: site, TRIAL_SINGLE: single } });
    for (const l of o.split(/\r?\n/)) if (l.startsWith('RESULT ')) lines.push(single === '-' ? l.slice(7) : l.slice(7).split(require('url').pathToFileURL(path.dirname(single)).href).join('file:///<copy>'));
  } catch (e) { lines.push(JSON.stringify({ step, error: String(e.message).split('\n').slice(0, 4).join(' | '), stderr: String(e.stderr || '').split('\n').filter(l => !/dbus|DEP0169/.test(l)).slice(0, 6).join(' | ') })); }
}
const text = lines.join('\n') + '\n';
console.log(text);
fs.writeFileSync(path.join(__dirname, `result-${process.platform}${/^https:/.test(site) ? '-real-address' : ''}.txt`), text);
