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
  // Include the uploaded uniforms in CI if the camera ever loses the scene.
  console.log('B06 preview',await page.evaluate(()=>{
   const draw=gl.drawArrays.bind(gl);
   let uniforms;
   gl.drawArrays=(...args)=>{
    if(!uniforms){
     const program=gl.getParameter(gl.CURRENT_PROGRAM);
     uniforms=['vp','eye','viewport'].map(key=>[...gl.getUniform(program,gl.getUniformLocation(program,key))]);
    }
    draw(...args);
   };
   try{render(performance.now()/1000);}finally{gl.drawArrays=draw;}
   return JSON.stringify({uniforms,camera:[px,pz,yaw,pitch],err:gl.getError()});
  }));
 }
 assert.ok(litPixels>32,'The horizontal B06 preview should show the fluorescent lights before starting');
 await page.goto(base);
 await page.waitForFunction(()=>wardDisplay||wardFailed);
 assert.equal(await page.evaluate(()=>!!wardDisplay&&!wardFailed&&visualState==='local'),true);
 const shot=async name=>{console.log(name);await page.screenshot({path:'test-output/'+renderMode+'-'+name+'.png'});};
 await shot('menu');
 if(!fallback)await checkTouchControls(page);
 await page.locator('#all').click();
 await page.locator('#begin').waitFor();
 assert.equal(await page.evaluate(()=>state),'ready');
 await page.locator('#begin').click();
 assert.equal(await page.evaluate(()=>current),'A05');
 assert.deepEqual(await page.evaluate(()=>[run.length,new Set(run).size,run.map(id=>id[0]).join('')]),[10,10,'AAABBBBCCD']);
 await page.locator('#pause').click();await page.locator('#quit').click();
 for(const id of ['A05','A01','A02','A04','B02','B03','B06']){
  await page.locator('[data-id="'+id+'"]').click();
  await page.waitForFunction(()=>state==='playing');
  assert.equal(await page.locator('#pbr-view').count(),0,'renderer mismatch in '+id);
  await page.waitForFunction(()=>wardFailed||wardDisplay?.scene()===objects);
  assert.equal(await page.evaluate(()=>!wardFailed&&gl.getError()===gl.NO_ERROR&&printCache.has(floorMap)),true,id+' scene textures and buffers');
  await shot(id+'-approach');
  // Capture each pose independently. SwiftShader can spend seconds per frame on CI.
  await page.evaluate(()=>{remaining=levels[current].time;pz=floorMap.z+1.8;yaw=pitch=0;select();});
  const mapButton=page.locator('#act');
  await mapButton.waitFor({state:'visible',timeout:5000});
  assert.equal(await mapButton.textContent(),'查看逃生平面圖');
  await shot(id+'-wall-map');
  assert.equal(await page.evaluate(()=>printCache.has(floorMap)&&gl.getError()===gl.NO_ERROR),true,'map texture not bound');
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
   A01:[[0,-.5,-Math.PI/2,.1],[4.5,-2.66,0,.21],[-4.5,-2.66,0,.21]],B06:[[-6.15,0,-Math.PI/2,.65],[6.15,0,Math.PI/2,.65],[0,0,Math.PI/2,.06],[-.2,4.1,.465,.08],[.2,10.1,-.79,0],[0,13.35,0,-.13]],B02:[[0,-1.5,Math.PI/2,.1],[4.5,-5.55,0,.56],[.38,-2.275,-2.49,-.595],[.09,-.78,.95,-.073]],B03:[[4,-5.5,Math.PI/2,.1],[9,-7.7,0,.3],[-2,-7.7,0,.3]]
  };
  for(const [i,view] of views[id].entries()){
   await page.evaluate(v=>{remaining=levels[current].time;[px,pz,yaw,pitch]=v;select();},view);
   await page.waitForTimeout(200);await shot(id+'-choice-'+i);
  }
  if(id==='B02'){
   await page.evaluate(()=>{
    passed=true;px=.38;pz=-2.275;
    yaw=Math.atan2(-.75-px,1.30+pz);pitch=Math.atan2(.3-1.65,Math.hypot(-.75-px,-1.30-pz));select();
    if(active?.act!=='移除障礙物')throw Error('B02 lost box');
    interact();yaw=-Math.PI;pitch=-.16;px=.15;pz=-2.438;
   });
   await page.waitForFunction(()=>closed&&shut.visible&&!blocker.visible);
   await shot('B02-closed');
  }
  assert.equal(await page.locator('#pbr-view').count(),0);
  await page.locator('#pause').click();
  assert.equal(await page.evaluate(()=>guideSource===null),true);
  await page.locator('#quit').click();
 }
 // Inspect the newer scenes in preview mode, so slow software rendering cannot expire a timer.
 const chapters={
  A03:[-2.5,-.23,-.47],B01:[-3,.53,-.22],B04:[4,.25,-.2],B05:[-3,.98,-.14],B07:[-4.5,.515,-.14],
  C01:[-3,.41,-.11],C02:[4,.783,-.18],C03:[3.5,1,-.195],C04:[-3,.962,-.138],
  D01:[2.5,.58,-.08],D02:[-2.5,.91,0]
 };
 assert.equal(await page.locator('#levels [data-id]').count(),18);
 for(const [id,pose] of Object.entries(chapters)){
  const check=await page.evaluate(async ([id,[x,z,tilt]])=>{
   state='preview';idx=0;setup(id,true);
   px=['B04','C02'].includes(id)?x*badSide:x;pz=z;pitch=tilt;
   overlay.style.display='none';render(2.5);
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   return [wardDisplay.scene()===objects,wardFailed,printCache.has(floorMap),gl.getError(),blocked(px,pz)];
  },[id,pose]);
  assert.deepEqual(check,[true,false,true,0,false],id+' scene construction');
  await shot(id+'-decision');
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
 await page.waitForFunction(()=>state==='playing'&&wardDisplay?.scene()===objects);
 assert.equal(await page.evaluate(()=>!wardFailed&&gl.getError()===gl.NO_ERROR),true,'B06 leaked GL state');
 await shot('A01-portrait');
 // Force the existing fallback path after the local scenes.
 await page.evaluate(()=>{wardFailed=true;});
 if(fallback)await page.waitForFunction(()=>visualState==='fallback');
 else await page.waitForFunction(()=>visual?.status().loaded===9&&document.getElementById('pbr-view')?.style.display==='block',null,{timeout:90000});
 assert.equal(await page.locator('#pbr-view').count(),fallback?0:1);
 assert.equal(await page.evaluate(()=>gl.getError()===gl.NO_ERROR),true,'fallback left GL errors');
 await shot('A01-fallback');
 if(errors.length)throw Error(errors.join('\n'));
 console.log(renderMode+' checked all 18 stages and wall maps.');
}finally{if(browser)await browser.close();server.kill();}
