import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const chrome=process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url=new URL('../../deliverables/House_Japandi_3D.html',import.meta.url);
const dest=new URL('../../work/house-3d-views/',import.meta.url);
await mkdir(dest,{recursive:true});
const software=process.env.HOUSE3D_SOFTWARE_GL?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[];
const browser=await puppeteer.launch({executablePath:chrome,headless:true,dumpio:!!process.env.CHROME_DEBUG,
  args:['--no-sandbox','--allow-file-access-from-files',...software]});
try {
  const page=await browser.newPage(), errors=[], external=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.setViewport({width:1450,height:910,deviceScaleFactor:1});
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.goto(url.href);
  await page.waitForFunction('window.houseViewer?.inspect().calls > 100',{timeout:20000});
  await page.click('[data-lighting="evening"]');
  const overviewLights=await page.evaluate(()=>houseViewer.inspect().activeLights);
  assert(overviewLights>8);
  assert.equal(await page.$eval('[data-lighting="evening"]',e=>e.getAttribute('aria-pressed')),'true');
  const start=await page.evaluate(()=>houseViewer.inspect().camera);
  const point=await page.$eval('canvas',e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
  await page.mouse.move(...point); await page.mouse.down(); await page.mouse.move(point[0]+63,point[1]-31,{steps:4}); await page.mouse.up();
  await page.waitForFunction(before=>houseViewer.inspect().camera.some((v,i)=>Math.abs(v-before[i])>.1),{},start);
  await page.click('[data-view="se"]');
  assert.equal(await page.$eval('[data-title]',e=>e.textContent),'Bedroom SE');
  await page.click('[data-wall="room"]');
  assert.equal(await page.evaluate(()=>houseViewer.inspect().mode),'room');
  const studyLights=await page.evaluate(()=>houseViewer.inspect().activeLights);
  assert(studyLights>0&&studyLights<overviewLights);
  assert.equal(await page.evaluate(()=>houseViewer.inspect().lighting),'evening');
  await page.click('[data-wall="full"]');
  await page.click('[data-doors]');
  assert.deepEqual(await page.evaluate(()=>{const {mode,open,rooms}=houseViewer.inspect();return {mode,open,rooms};}),{mode:'full',open:false,rooms:9});
  await page.click('[data-reset]');
  assert.equal(await page.$eval('[data-view="se"]',e=>e.getAttribute('aria-pressed')),'true');
  await page.click('[data-lighting="daylight"]');
  assert.equal(await page.evaluate(()=>houseViewer.inspect().activeLights),0);
  await page.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await page.waitForFunction(()=>{const c=document.querySelector('canvas');return c.width===c.clientWidth;});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  const info=await page.evaluate(()=>houseViewer.inspect());
  console.log('Verified desktop controls and mobile width:',info);
  assert.deepEqual(errors,[]); assert.deepEqual(external,[]);

  await page.setViewport({width:1500,height:1170,deviceScaleFactor:1});
  await page.goto(url.href+'?render=1');
  await page.waitForFunction('window.houseViewer?.inspect().calls > 100',{timeout:20000});
  const list=['overview','kitchen','living','nw','west','se','northBath','southBath','utility'];
  for(const view of list) {
    if(view==='kitchen') await page.setViewport({width:1100,height:800,deviceScaleFactor:1});
    await page.evaluate(view=>{houseViewer.select(view);houseViewer.walls(view==='overview'?'cutaway':'room');houseViewer.snapshot();},view);
    await page.screenshot({path:fileURLToPath(new URL(`${view}.png`,dest))});
  }
  await page.setViewport({width:1500,height:1170,deviceScaleFactor:1});
  await page.evaluate(()=>{houseViewer.select('overview');houseViewer.lighting('evening');houseViewer.snapshot();});
  await page.screenshot({path:fileURLToPath(new URL('../../deliverables/House_Japandi_Evening.jpg',import.meta.url)),type:'jpeg',quality:94});
  await page.evaluate(()=>{houseViewer.select('kitchen');houseViewer.walls('room');houseViewer.snapshot();});
  await page.screenshot({path:fileURLToPath(new URL('kitchen-evening.png',dest))});
  assert.deepEqual(errors,[]); assert.deepEqual(external,[]);
  console.log(`Rendered ${list.length} daylight views and two evening views without external requests`);
} finally { await browser.close(); }
