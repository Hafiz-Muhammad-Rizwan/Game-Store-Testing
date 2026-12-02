const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const args = process.argv.slice(2);
const stdin = readFileSync(0, 'utf8').trim();
const changed = args.length ? args : stdin ? stdin.split(/\r?\n/) : execFileSync('git', ['diff', '--name-only', 'HEAD^', 'HEAD'], { encoding: 'utf8' }).trim().split(/\r?\n/);
const suites = new Set();
for (const f of changed) {
  if (!f) continue;
  // Styling-only edits use the quick smoke checks, even when CSS lives beside components.
  if (/\.css$/i.test(f)) { suites.add('smoke'); continue; }
  if (f.startsWith('python_tests/') || f.startsWith('app/components/') || f.startsWith('database/') || f === 'requirements-test.txt' || f === 'pytest.ini') { suites.add('all'); break; }
  if (/^app\/(login|signup|cart|forgot-password|verify-otp|reset-password)\//.test(f)) suites.add('account');
  else if (/^app\/admin\//.test(f)) suites.add('admin');
  else if (/^app\/(page\.|products\/|about\/|game\/)/.test(f)) suites.add('store');
  else if (/^app\/layout\./.test(f)) { suites.add('all'); break; }
  else if (/^(package(-lock)?\.json|next\.config|src\/|server\.js|database\/)/.test(f)) { suites.add('all'); break; }
}
if (!suites.size || suites.has('all')) console.log('all');
else console.log([...suites].join(','));
