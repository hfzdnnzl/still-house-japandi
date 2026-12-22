import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const onlyViews = args.filter((a) => !a.startsWith('--'));
const doExport = args.includes('--export');

const outputs = {
  overview: { file: 'renders/01_overview.png', w: 2400, h: 1600 },
  kitchen: { file: 'renders/02_kitchen_view.png', w: 2400, h: 1600 },
  cooktop: { file: 'renders/03_cooktop_hood.png', w: 2200, h: 1760 },
  appliances: { file: 'renders/04_appliances.png', w: 2000, h: 1600 },
  island: { file: 'renders/05_island_seating.png', w: 2400, h: 1600 },
  dining: { file: 'renders/06_dining_zone.png', w: 2400, h: 1600 },
  laundry: { file: 'renders/07_laundry_utility.png', w: 2200, h: 1572 },
  entrance: { file: 'renders/08_entrance.png', w: 2200, h: 1572 },
  plan: { file: 'renders/09_top_plan.png', w: 2000, h: 2300 },
  techPlan: { file: 'work/tech-plan.png', w: 1500, h: 1650 },
  techEast: { file: 'work/tech-east.png', w: 1500, h: 900 },
  techNorth: { file: 'work/tech-north.png', w: 1500, h: 800 },
};

// Bundle the scene code with local Three.js so the browser does not need a dev server module graph.
console.log('Bundling render driver…');
execFileSync(path.join(ROOT, 'node_modules/.bin/esbuild'), [
  'source/render-app-20x22.js', '--bundle', '--format=iife',
  '--outfile=work/render-20x22-bundle.js', '--log-level=warning',
], { cwd: ROOT, stdio: 'inherit' });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.json': 'application/json',
};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  if (fs.existsSync(f) && fs.statSync(f).isFile()) {
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  } else {
    res.writeHead(404);
    res.end('not found: ' + u);
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: [
    '--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=metal',
    '--enable-unsafe-swiftshader', '--disable-dev-shm-usage',
  ],
});
const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 1 });
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') console.log(`[browser ${msg.type()}]`, msg.text());
});
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

console.log('Opening render driver…');
await page.goto(`http://127.0.0.1:${port}/work/render-20x22.html`, { waitUntil: 'networkidle0', timeout: 120000 });
await page.waitForFunction('window.__APP_READY === true', { timeout: 120000 });
console.log('Scene ready:', await page.evaluate(() => window.getStats()));

const viewOrder = onlyViews.length ? onlyViews : Object.keys(outputs);
for (const view of viewOrder) {
  if (view === 'export') continue;
  const spec = outputs[view];
  if (!spec) {
    console.log('Unknown view skipped:', view);
    continue;
  }
  const t0 = Date.now();
  console.log(`Rendering ${view} at ${spec.w}×${spec.h}…`);
  const dataUrl = await page.evaluate(
    (v, w, h) => window.renderView(v, w, h),
    view, spec.w, spec.h
  );
  const out = path.join(ROOT, spec.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(dataUrl.split(',')[1], 'base64'));
  console.log(`  wrote ${spec.file} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

if (doExport || onlyViews.includes('export')) {
  const t0 = Date.now();
  console.log('Exporting full GLB model…');
  const b64 = await page.evaluate(() => window.exportGLB());
  const out = path.join(ROOT, 'deliverables/Kitchen_20x22_Model.glb');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(b64, 'base64'));
  console.log(`  wrote deliverables/Kitchen_20x22_Model.glb (${(fs.statSync(out).size / 1024 / 1024).toFixed(2)} MB) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

await browser.close();
server.close();
console.log('Done.');
