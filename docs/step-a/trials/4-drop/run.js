// Runs trial 1.4 and writes result-<platform>.txt.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const E = path.join(__dirname, '..', '..', '..', '..', 'node_modules', 'electron'), electron = require(E);
const lines = [`Trial 1.4 · ${new Date().toISOString()} · ${process.platform} ${os.release()} · Electron ${require(path.join(E, 'package.json')).version}`];
const o = execFileSync(electron, ['--no-sandbox', path.join(__dirname, 'host.js')], { encoding: 'utf8', timeout: 120000 });
for (const l of o.split(/\r?\n/)) if (l.startsWith('RESULT ')) lines.push(l.slice(7).replace(/"[^"]*step-a-drop-[^"\\/]*[\\/]+/g, '"<temp>/'));
const text = lines.join('\n') + '\n';
console.log(text);
fs.writeFileSync(path.join(__dirname, `result-${process.platform}.txt`), text);
