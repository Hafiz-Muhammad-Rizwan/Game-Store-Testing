const fs = require('node:fs/promises');
const path = require('node:path');

async function htmlFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async entry => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return htmlFiles(fullPath);
    return entry.isFile() && entry.name.endsWith('.html') ? [fullPath] : [];
  }));
  return nested.flat();
}

async function main() {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH;
  if (!basePath || !basePath.startsWith('/') || basePath.endsWith('/')) {
    throw new Error('NEXT_PUBLIC_BASE_PATH must be a non-empty path such as /repository-name.');
  }
  const output = path.resolve('out');
  for (const file of await htmlFiles(output)) {
    const html = await fs.readFile(file, 'utf8');
    const fixed = html.replace(/\b(src|href)="\/_next\//g, `$1="${basePath}/_next/`);
    if (fixed !== html) await fs.writeFile(file, fixed);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
