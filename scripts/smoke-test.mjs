import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { checkTouchControls } from './touch-controls.mjs';
const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1','--directory','dist'],{stdio:'ignore'});
let browser;
try{
 await mkdir('test-output',{recursive:true});
 for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:8765/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:960,height:540},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('http://127.0.0.1:8765/');
 await page.waitForFunction(()=>document.querySelector('#asset-status')?.textContent.includes('9/9'),{},{timeout:90000});
 if(await page.locator('#pbr-view').count()!==1)throw Error('PBR canvas absent');
 await page.screenshot({path:'test-output/menu.png'});
 await checkTouchControls(page);
 for(const id of ['A01','B02','B03']){
  await page.locator('[data-id="'+id+'"]').click();
  await page.waitForTimeout(350);
  if(await page.locator('#pbr-view').count()!==1)throw Error('PBR fallback in '+id);
  await page.screenshot({path:'test-output/'+id+'.png'});
  await page.locator('#pause').click();await page.locator('#quit').click();
 }
 if(errors.length)throw Error(errors.join('\n'));
 console.log('PBR rendered in all three scenes; 9 local maps loaded; no browser errors.');
}finally{if(browser)await browser.close();server.kill();}
