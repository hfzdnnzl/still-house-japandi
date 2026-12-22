import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
const ROOT = process.cwd();
const src = path.join(ROOT, 'work/floor-plan-20x22.html');
const out = path.join(ROOT, 'deliverables/Kitchen_20x22_Floor_Plan.png');
fs.mkdirSync(path.dirname(out), { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1900, height: 3050, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(src).href, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: 'png', clip: { x: 0, y: 0, width: 1900, height: 3050 } });
await browser.close();
console.log('Wrote', path.relative(ROOT, out));
