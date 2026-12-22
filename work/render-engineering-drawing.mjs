import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
const ROOT=process.cwd(), outDir=path.join(ROOT,'deliverables'); fs.mkdirSync(outDir,{recursive:true});
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox','--allow-file-access-from-files']});
const page=await browser.newPage();
await page.goto(pathToFileURL(path.join(ROOT,'work/engineering-drawing.html')).href,{waitUntil:'networkidle0'});
await page.pdf({path:path.join(outDir,'Kitchen_20x22_Engineering_Drawing.pdf'),format:'A3',landscape:true,printBackground:true,margin:{top:0,right:0,bottom:0,left:0},preferCSSPageSize:true});
await page.setViewport({width:1600,height:1130,deviceScaleFactor:1});
for(let i=0;i<3;i++){
 await page.evaluate((i)=>{document.querySelectorAll('.sheet').forEach((el,j)=>el.style.display=j===i?'block':'none');},i);
 await new Promise(r=>setTimeout(r,100));
 await page.screenshot({path:path.join(outDir,`Kitchen_20x22_Engineering_Drawing_Sheet${i+1}.png`),clip:{x:0,y:0,width:1600,height:1130}});
}
await browser.close(); console.log('Wrote engineering PDF + three PNG sheets');
