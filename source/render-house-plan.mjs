import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = new URL('../', import.meta.url);
const output = (filename) => fileURLToPath(new URL(`deliverables/${filename}`, root));
const executablePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 1697, deviceScaleFactor: 2.5 });
  await page.goto(new URL('work/house-plan.html', root).href, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: output('House_Plan_HD.png'), type: 'png' });
  await page.pdf({
    path: output('House_Plan_HD.pdf'), format: 'A3', printBackground: true, preferCSSPageSize: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  console.log('Wrote House_Plan_HD.png + House_Plan_HD.pdf');
} finally {
  await browser.close();
}
