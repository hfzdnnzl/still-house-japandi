import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const glbPath = path.join(ROOT, 'deliverables/Kitchen_20x22_Model.glb');
const templatePath = path.join(ROOT, 'source/viewer-20x22-template.html');
const outPath = path.join(ROOT, 'deliverables/Kitchen_20x22_Interactive.html');
const bundlePath = path.join(ROOT, 'work/viewer-20x22-bundle.js');

console.log('Bundling viewer application…');
execFileSync(path.join(ROOT, 'node_modules/.bin/esbuild'), [
  'source/viewer-20x22-app.js', '--bundle', '--format=iife', '--minify',
  '--outfile=work/viewer-20x22-bundle.js', '--log-level=warning',
], { cwd: ROOT, stdio: 'inherit' });

const bundle = fs.readFileSync(bundlePath, 'utf8');
const glb64 = fs.readFileSync(glbPath).toString('base64');
const template = fs.readFileSync(templatePath, 'utf8');
// Function replacements keep any `$&`-style sequences in the bundle intact.
let html = template.replace('__GLB_BASE64__', () => glb64);
html = html.replace('/*__VIEWER_BUNDLE__*/', () => bundle);
fs.writeFileSync(outPath, html);
console.log(`Wrote ${path.relative(ROOT, outPath)} — ${(fs.statSync(outPath).size / 1024 / 1024).toFixed(1)} MB (single-file HTML, no internet needed)`);
