// Bundle the fixed demo sources into a self-contained HTML file for local review.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const parts = ['../src/fields.js', '../src/index.js', 'listings.js', 'demo.js'];
const code = parts.map(file => read(file)
  .replace(/^(?:import .*|export \{.*)\n/gm, '')
  .replace(/^export /gm, '')).join('\n');
if (/<\/script/i.test(code)) throw new Error('Unsupported script contents');
const digest = createHash('sha256').update(code).digest('base64');
const html = read('index.html').replace("script-src 'self'", "script-src 'sha256-" + digest + "'")
  .replace('<script type="module" src="./demo.js"></script>', () => '<script type="module">' + code + '</script>');
writeFileSync(process.argv[2] || 'catalogue-demo.html', html, { flag: 'wx' });
