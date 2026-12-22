import puppeteer from 'puppeteer-core';
import path from 'node:path'; import {pathToFileURL} from 'node:url';
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox','--enable-webgl','--ignore-gpu-blocklist','--use-angle=metal','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const page=await browser.newPage(); await page.setViewport({width:1600,height:1000,deviceScaleFactor:1});
const errs=[]; page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){console.log('[browser '+m.type()+']',m.text()); if(m.type()==='error') errs.push(m.text());}}); page.on('pageerror',e=>{console.log('[pageerror]',e.message); errs.push(e.message);});
const t0=Date.now();
await page.goto(pathToFileURL(path.join(process.cwd(),'deliverables/Kitchen_20x22_Interactive.html')).href,{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.__VIEWER_READY === true',{timeout:120000});
console.log('viewer ready in',((Date.now()-t0)/1000).toFixed(1),'s');
await new Promise(r=>setTimeout(r,1200)); await page.screenshot({path:'work/bv_overview.png'});
for(const name of ['kitchen','laundry','entrance','cooktop','appliances','island','dining','top']){
 await page.evaluate((n)=>window.viewer.setView(n),name); await new Promise(r=>setTimeout(r,800)); await page.screenshot({path:`work/bv_${name}.png`});
 console.log('captured',name, await page.evaluate(()=>JSON.stringify(window.viewer.renderer.info.render)));
}
await page.click('#spec-reopen'); await new Promise(r=>setTimeout(r,250));
console.log('feature card visible:', await page.evaluate(()=>getComputedStyle(document.querySelector('.spec-card')).display));
await page.click('#hide-card'); await new Promise(r=>setTimeout(r,250));
console.log('feature card hidden:', await page.evaluate(()=>getComputedStyle(document.querySelector('.spec-card')).display));
console.log('errors',errs.length,errs.slice(0,5));
await browser.close();
