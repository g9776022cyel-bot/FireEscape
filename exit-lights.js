'use strict';
// The lens and the fittings have separate materials. Only a signalling lens changes brightness.
const exitArt = new Map();
function exitTexture(key, width, height, paint) {
 if (!exitArt.has(key)) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  paint(c.getContext('2d'));
  exitArt.set(key,c);
 }
 return exitArt.get(key);
}
function wash(g, size, stops) {
 const grad = g.createLinearGradient(0,0,0,size);
 for(const [y,colour] of stops)grad.addColorStop(y,colour);
 return grad;
}
function exitLens() {
 // 1:1 green lens, continuous doorway, trailing foot and the shadow across the threshold.
 return exitTexture('lens',512,512,g=>{
  g.scale(.512,.512);
  const green=wash(g,1000,[[0,'#00ad54'],[.29,'#00bf59'],[.66,'#00a747'],[1,'#008e40']]);
  g.fillStyle=green;g.fillRect(0,0,1000,1000);
  g.fillStyle=wash(g,1000,[[0,'#e2f3ec'],[.3,'#fbfffc'],[1,'#e4f5ef']]);
  g.shadowColor='rgba(184,255,218,.45)';g.shadowBlur=5;
  g.beginPath();
  g.moveTo(232,80);g.lineTo(774,80);g.lineTo(774,655);
  g.bezierCurveTo(830,662,837,691,881,768);
  g.lineTo(774,768);g.lineTo(774,888);g.lineTo(889,1000);
  g.lineTo(341,1000);g.lineTo(232,891);g.closePath();g.fill();
  g.shadowBlur=0;g.fillStyle=green;
  g.beginPath();g.arc(402,188,71,0,Math.PI*2);g.fill();
  g.beginPath();
  g.moveTo(223,367);g.lineTo(303,367);g.lineTo(385,294);
  g.quadraticCurveTo(418,265,472,265);g.lineTo(620,265);
  g.quadraticCurveTo(648,265,662,291);g.lineTo(726,389);
  g.bezierCurveTo(753,433,696,468,667,423);
  g.lineTo(611,335);g.lineTo(532,335);g.lineTo(601,477);
  g.quadraticCurveTo(611,495,612,513);g.lineTo(630,675);g.lineTo(770,675);
  g.quadraticCurveTo(804,675,823,708);g.lineTo(846,750);g.lineTo(597,750);
  g.quadraticCurveTo(561,750,558,716);g.lineTo(531,546);
  g.lineTo(395,846);g.quadraticCurveTo(386,870,362,870);
  g.lineTo(296,870);g.lineTo(453,507);g.lineTo(389,379);g.lineTo(333,427);
  g.quadraticCurveTo(323,437,303,437);g.lineTo(223,437);g.closePath();g.fill();
  g.beginPath();g.moveTo(310,891);g.lineTo(398,891);
  g.quadraticCurveTo(437,891,467,923);g.lineTo(553,1000);
  g.lineTo(421,1000);g.closePath();g.fill();
  g.strokeStyle='#006e3955';g.lineWidth=10;g.strokeRect(0,0,1000,1000);
 });
}
function speakerMesh() {
 // A single mipmapped grille with staggered perforations instead of thousands of tiny meshes.
 return exitTexture('grille',256,512,g=>{
  g.fillStyle=wash(g,512,[[0,'#b7b8b3'],[.06,'#e0e0db'],[.73,'#d2d3cc'],[1,'#bcbeb9']]);
  g.fillRect(0,0,256,512);
  const driver=g.createRadialGradient(128,256,9,128,256,113);
  for(const [r,c] of [[0,'#383e404d'],[.28,'#383e4038'],[.68,'#23242915'],[.83,'#23242955'],[.96,'#23242917'],[1,'#23242900']])driver.addColorStop(r,c);
  g.fillStyle=driver;g.fillRect(0,0,256,512);
  for(let row=0;row<64;row++){
   for(let x=5+(row%2)*4;x<254;x+=8){
    const y=4+row*8;
    g.fillStyle='#ffffffe0';g.beginPath();g.arc(x,y+1.1,2.63,0,Math.PI*2);g.fill();
    g.fillStyle='#555957';g.beginPath();g.arc(x,y,2.55,0,Math.PI*2);g.fill();
   }
  }
  g.strokeStyle='#646962';g.lineWidth=5;g.strokeRect(0,0,256,512);
 });
}
function lampCap(){
 return exitTexture('rail',512,128,g=>{
  g.fillStyle=wash(g,128,[[0,'#d4d3cd'],[.08,'#fffef8'],[.12,'#b4b5b0'],[.14,'#f4f3ef'],[.78,'#e8e8e6'],[.90,'#c2c5c3'],[1,'#676f6b']]);
  g.fillRect(0,0,512,128);
  g.fillStyle='#a6aaa3';g.beginPath();g.arc(494,33,11,0,Math.PI*2);g.fill();
  g.fillStyle='#e4e4d8';g.beginPath();g.arc(493,32,9,0,Math.PI*2);g.fill();
  g.fillStyle='#717974';g.fillRect(487,31,12,2);g.fillRect(492,26,2,12);
 });
}
// The origin is on the finished wall. u points to the viewer's right even on side walls.
function exitFixture(x,z,rot=0,voice=false,guide=false){
 const c=Math.round(Math.cos(rot)),s=Math.round(Math.sin(rot));
 // Project past the door head so it cannot hide the lower edge when viewed from below.
 const outset=voice ? .135:.185;
 const white=[.92,.92,.89],rim=[.21,.25,.24],black=[.135,.13,.15];
 const block=(u,y,n,w,h,d,colour)=>box(x+u*c+(outset+n)*s,y,z-u*s+(outset+n)*c,c?w:d,h,c?d:w,colour,2);
 const face=(u,y,n,w,h,image,part)=>{
  const p=poster(x+u*c+(outset+n)*s,y,z-u*s+(outset+n)*c,w,h,image,rot);
  p.part=part;return p;
 };
 let lens;
 block(0,voice?2.66:2.863,-outset/2,voice ? .72:.406,voice ? .46:.08,outset+.006,rim);
 if(voice){
  // Wide white unit: recessed metal speaker on the left, square lens on the right.
  block(0,2.66,.035,.78,.50,.075,rim);
  block(0,2.66,.073,.8,.522,.086,white);
  block(-.231,2.66,.117,.221,.408,.006,rim);
  const speaker=face(-.231,2.66,.121,.215,.40,speakerMesh(),'speaker');
  block(.137,2.66,.117,.409,.409,.006,[.06,.25,.17]);
  lens=face(.137,2.66,.121,.4,.4,exitLens(),'lens');
  lens.speaker=speaker;
 }else{
  // Edge-lit hanging panel with the silver extrusion, dark end caps and mounting lugs.
  block(0,2.863,.051,.432,.111,.106,white);
  face(0,2.863,.105,.432,.111,lampCap(),'cap');
  for(const k of [-1,1]){
   block(k*.223,2.863,.051,.015,.117,.107,black);
   block(k*.247,2.889,.011,.041,.054,.023,black);
   block(k*.247,2.89,.024,.012,.018,.005,[.64,.64,.62]);
  }
  block(0,2.607,.057,.402,.402,.022,[.018,.55,.27]);
  lens=face(0,2.607,.069,.4,.4,exitLens(),'lens');
 }
 lens.guide=guide;
 return lens;
}

// The sound origin belongs to the grille, not to the door centre or the player's gaze.
let guideSpeaker=null,guideBuffer=null,guidePending=false,guideSource=null;
let guideMuted=false,guideGain=null,guidePan=null;
let guideStartedAt=null, silentStartedAt=null;
// B06-this-way.mp3 is one 4 s loop. Keep the whole caption across the short
// pause between "Emergency exit" and "This way", then clear it until the next call.
function showGuideCaption(distance,elapsed,period){
 const phase=elapsed%period;
 const text=distance<=2.5&&phase>=.32&&phase<2.80?'緊急出口在這裡':'';
 const el=$('voice-caption');
 if(el.textContent!==text)el.textContent=text;
}
const lowFlash=window.matchMedia?.('(prefers-reduced-motion: reduce)');
function guideLevel(distance){
 const u=Math.max(0,Math.min(1,(10-distance)/9));
 return u*u*(3-2*u);
}
function guideDirection(dx,dz,yaw){
 return (dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(.001,Math.hypot(dx,dz));
}
function lensBrightness(t){
 const wave=.5+.5*Math.cos(t*2*Math.PI/1.35);
 if(lowFlash?.matches)return .75+.25*wave;
 return .27+.73*Math.min(1,Math.max(0,(wave-.24)/.42));
}
async function loadGuide(){
 if(!audioCtx||guideBuffer||guidePending)return;
 guidePending=true;
 try{
  const response=await fetch('./audio/B06-this-way.mp3?v=0.0.7');
  if(!response.ok)throw Error('Audio HTTP '+response.status);
  guideBuffer=await audioCtx.decodeAudioData(await response.arrayBuffer());
 }catch(e){
  $('guide-audio').textContent='僅字幕 · 重試';
  console.warn('B06 audio unavailable',e);
 }finally{guidePending=false;}
}
function toggleGuide(){
 if(!guideBuffer){enableSound();loadGuide();guideMuted=false;}
 else guideMuted=!guideMuted;
 $('guide-audio').textContent=guideMuted?'語音已關':'語音開啟';
 if(guideMuted)stopGuideAudio();
}
function stopGuideAudio(){
 if(!guideSource)return;
 guideSource.stop();guideSource.disconnect();guideGain.disconnect();guidePan?.disconnect();
 guideSource=guideGain=guidePan=null;
 guideStartedAt=null;
}
function stopGuide(){
 stopGuideAudio();
 silentStartedAt=null;
 $('voice-caption').textContent='';
}
function updateGuide(t){
 const panel=posters.find(p=>p.guide);
 panel.gain=lensBrightness(t);
 if(state!=='playing'||document.hidden){stopGuide();return;}
 const dx=guideSpeaker.x-px,dz=guideSpeaker.z-pz;
 const distance=Math.hypot(dx,dz,guideSpeaker.y-1.65);
 const volume=guideLevel(distance);
 if(!volume){stopGuide();return;}
 if(guideMuted||!guideBuffer||audioCtx?.state!=='running'){
  // Keep the same visual cue for muted devices or missing audio.
  stopGuideAudio();
  silentStartedAt??=t;
  showGuideCaption(distance,t-silentStartedAt,4);
  return;
 }
 silentStartedAt=null;
 if(!guideSource){
  guideSource=audioCtx.createBufferSource();guideSource.buffer=guideBuffer;guideSource.loop=true;
  guideGain=audioCtx.createGain();guideGain.gain.value=0;
  guidePan=audioCtx.createStereoPanner?.();
  guideSource.connect(guideGain);
  if(guidePan)guideGain.connect(guidePan).connect(audioCtx.destination);
  else guideGain.connect(audioCtx.destination);
  guideStartedAt=audioCtx.currentTime;
  guideSource.start(guideStartedAt);
 }
 // The audio clock follows looping even when a slow phone skips animation frames.
 showGuideCaption(distance,audioCtx.currentTime-guideStartedAt,guideBuffer.duration);
 guideGain.gain.setTargetAtTime(volume,audioCtx.currentTime,.045);
 guidePan?.pan.setTargetAtTime(guideDirection(dx,dz,yaw),audioCtx.currentTime,.035);
}
