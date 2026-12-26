import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { checkTouchControls } from './touch-controls.mjs';
const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1','--directory',process.argv.includes('--fallback')?'.':'dist'],{stdio:'ignore'});
let browser;
try{
 await mkdir('test-output',{recursive:true});
 for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:8765/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:704,height:396},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const base='http://127.0.0.1:8765/';
 const fallback=process.argv.includes('--fallback');
 if(fallback)await page.route('**/renderer.js*',route=>route.fulfill({contentType:'application/javascript',body:'throw new Error("offline test");'}));
 const renderMode=fallback?'webgl':'pbr';
 // The direct link previews the actual game with the clock and audio stopped.
 await page.goto(base+'?scene=B06');
 await page.waitForFunction(()=>wardDisplay||wardFailed);
 assert.deepEqual(await page.evaluate(()=>[state,remaining,guideSource,wardFailed]),['preview',25,null,false]);
 // A shader object exists before the compositor presents its first frame.
 // Check the actual horizontal screenshot above the menu for lit tubes.
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
 const preview=await page.screenshot({path:'test-output/'+renderMode+'-B06-preview.png'});
 const litPixels=await page.evaluate(async png=>{
  const img=new Image();
  img.src='data:image/png;base64,'+png;
  await img.decode();
  const c=document.createElement('canvas');
  c.width=img.width;c.height=img.height;
  const ctx=c.getContext('2d');
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(c.width*.4,0,c.width*.2,c.height*.47).data;
  let count=0;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i+1]>145)count++;
  return count;
 },preview.toString('base64'));
 if(litPixels<=32){
  const info=await page.evaluate(()=>{
   const stats=()=>{
    render(performance.now()/1000);
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const rgba=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    let bright=0;
    for(let i=1;i<rgba.length;i+=4)if(rgba[i]>145)bright++;
    return {w,h,bright,err:gl.getError(),start:[...rgba.slice(0,4)]};
   };
   const info={camera:[px,pz,yaw,pitch],state,objects:objects.length,buffer:stats()};
   const original=gl.drawArrays.bind(gl);
   gl.drawArrays=(...args)=>{
    if(args[1]===0&&!info.params){
     const program=gl.getParameter(gl.CURRENT_PROGRAM);
     info.params=[args,[...gl.getUniform(program,gl.getUniformLocation(program,'vp'))],gl.getParameter(gl.DEPTH_FUNC),gl.getParameter(gl.DEPTH_CLEAR_VALUE),gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)];
    }
    original(...args);
   };
   gl.depthFunc(gl.LEQUAL);info.lequal=stats();
   gl.depthFunc(gl.ALWAYS);info.always=stats();gl.depthFunc(gl.LESS);
   yaw=.15;info.turn=stats();yaw=0;
   canvas.width=352;canvas.height=198;info.resize=stats();
   objects=objects.slice();info.rebuilt=stats();
   setup('B06');info.setup=stats();
   return info;
  });
  console.log('B06 frame',JSON.stringify(info));
 }
 assert.ok(litPixels>32,'The horizontal B06 preview should show the fluorescent lights before starting');
 await page.goto(base);
 if(!fallback)await page.waitForFunction(()=>document.querySelector('#asset-status')?.textContent.includes('9/9'),{},{timeout:90000});
 else await page.waitForFunction(()=>document.querySelector('#asset-status')?.textContent.includes('備援'));
 const shot=async name=>{console.log(name);await page.screenshot({path:'test-output/'+renderMode+'-'+name+'.png'});};
 await shot('menu');
 if(!fallback)await checkTouchControls(page);
 await page.locator('#all').click();
 await page.locator('#begin').waitFor();
 assert.equal(await page.evaluate(()=>state),'ready');
 await page.locator('#begin').click();
 assert.equal(await page.evaluate(()=>current),'A05');
 assert.equal(await page.evaluate(()=>run.length),6);
 await page.locator('#pause').click();await page.locator('#quit').click();
 for(const id of ['A05','A01','A02','A04','B02','B03','B06']){
  await page.locator('[data-id="'+id+'"]').click();
  await page.waitForFunction(()=>state==='playing');
  assert.equal(await page.locator('#pbr-view').count(),fallback?0:1,'renderer mismatch in '+id);
  if(id==='B06'){
   await page.waitForFunction(()=>wardDisplay||wardFailed);
   assert.equal(await page.evaluate(()=>!!wardDisplay&&!wardFailed&&gl.getError()===gl.NO_ERROR),true,'B06 shader and textures');
  }
  await shot(id+'-approach');
  // Capture each pose independently. SwiftShader can spend seconds per frame on CI.
  await page.evaluate(()=>{remaining=levels[current].time;pz=floorMap.z+1.8;yaw=pitch=0;select();});
  const mapButton=page.locator('#act');
  await mapButton.waitFor({state:'visible',timeout:5000});
  assert.equal(await mapButton.textContent(),'查看逃生平面圖');
  await shot(id+'-wall-map');
  if(fallback)assert.equal(await page.evaluate(()=>printCache.has(floorMap)&&gl.getError()===gl.NO_ERROR),true,'map texture not bound');
  await mapButton.click();
  await page.locator('#map-close').waitFor({state:'visible'});
  await shot(id+'-map');
  const timeBefore=await page.evaluate(()=>remaining);
  await page.waitForFunction(t=>remaining<t,timeBefore);
  await page.locator('#map-close').click();
  assert.equal(await page.evaluate(()=>state),'playing');
  if(id==='B06'){
   await page.waitForFunction(()=>guideBuffer&&audioCtx.state==='running',null,{timeout:8000});
   assert.equal(await page.evaluate(()=>guideBuffer.duration>3.8&&guideBuffer.duration<4.1),true);
   assert.deepEqual(await page.evaluate(()=>{
    const side=Math.sign(guideSpeaker.x);
    px=5.85*side;pz=0;updateGuide(0);
    const near=guideSource?.loop;
    const first=guideSource;
    toggleGuide();const muted=!guideSource;
    toggleGuide();updateGuide(0);
    const resumed=!!guideSource&&guideSource!==first;
    px=-5.85*side;updateGuide(1);
    return [near,muted,resumed,!guideSource];
   }),[true,true,true,true]);
   // Run real audio and check the case where the door prompt, thought and PA subtitle coexist.
   await page.evaluate(()=>{
    const side=Math.sign(guideSpeaker.x);
    px=5.28*side;pz=0;yaw=side*Math.PI/2;pitch=.12;remaining=25;select();
   });
   await page.waitForFunction(()=>{
    if($('voice-caption').textContent!=='緊急出口在這裡'||!$('thought').textContent)return false;
    const rect=id=>$(id).getBoundingClientRect();
    const pa=rect('voice-caption'),reticle=rect('cross'),thought=rect('thought'),button=rect('act');
    return rect('stage').bottom<pa.top&&pa.left>0&&pa.right<innerWidth&&pa.bottom<reticle.top&&
     reticle.bottom<thought.top&&thought.bottom<button.top&&button.height>0;
   },null,{timeout:10000});
   await shot('B06-voice-and-thought');
   await page.waitForFunction(()=>!$('voice-caption').textContent&&!!$('thought').textContent,null,{timeout:7000});
   await page.waitForFunction(()=>!!$('voice-caption').textContent,null,{timeout:7000});
  }
  const views={
   A05:[[-2.9,1.5,0,-.12],[2.7,1.45,0,0]],
   A02:[[5.55,.20,0,0],[4,-3.39,0,-.38],[4,-3.13,0,.67]],
   A04:[[0,0,-Math.PI/2,0],[0,0,Math.PI/2,0]],
   A01:[[0,-.5,-Math.PI/2,.1]],B06:[[-6.15,0,-Math.PI/2,.65],[6.15,0,Math.PI/2,.65],[0,0,Math.PI/2,.06],[-.2,4.1,.465,.08],[.2,10.1,-.79,0],[0,13.35,0,-.13]],B02:[[0,-1.5,Math.PI/2,.1],[4.5,-5.55,0,.56]],B03:[[4,-5.5,Math.PI/2,.1]]
  };
  for(const [i,view] of views[id].entries()){
   await page.evaluate(v=>{remaining=levels[current].time;[px,pz,yaw,pitch]=v;select();},view);
   await page.waitForTimeout(200);await shot(id+'-choice-'+i);
  }
  assert.equal(await page.locator('#pbr-view').count(),fallback?0:1);
  await page.locator('#pause').click();
  assert.equal(await page.evaluate(()=>guideSource===null),true);
  await page.locator('#quit').click();
 }
 await page.goto(base+'?scene=B06');
 await page.waitForFunction(()=>wardDisplay||wardFailed);
 await page.setViewportSize({width:390,height:780});
 await page.waitForFunction(()=>canvas.width<canvas.height);
 await shot('B06-phone');
 assert.equal(await page.evaluate(()=>remaining===25&&gl.getError()===gl.NO_ERROR),true);
 await page.locator('#ward-start').click();
 await page.waitForFunction(()=>state==='playing'&&remaining<25);
 await shot('B06-portrait');
 await page.locator('#pause').click();
 await page.locator('#quit').click();
 await page.locator('[data-id="A01"]').click();
 await page.waitForFunction(()=>state==='playing'&&visualState!=='loading');
 await page.waitForFunction(()=>visualState==='fallback'||document.getElementById('pbr-view')?.style.display==='block');
 assert.equal(await page.evaluate(()=>gl.getError()===gl.NO_ERROR),true,'B06 leaked GL state');
 if(errors.length)throw Error(errors.join('\n'));
 console.log(renderMode+' checked all seven stages and wall maps.');
}finally{if(browser)await browser.close();server.kill();}
