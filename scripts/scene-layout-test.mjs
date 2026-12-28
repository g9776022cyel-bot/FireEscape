// Test the actual scene-building functions with a minimal DOM/WebGL stub. No network assets required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const noop=()=>{};
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,getUniformLocation:()=>({})},{get:(o,k)=>k in o?o[k]:noop});
const grad={addColorStop:noop};
const ctx=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad},{get:(o,k)=>k in o?o[k]:noop});
const els=new Map();
function el(){return {style:{setProperty:noop},firstElementChild:{style:{}},classList:{add:noop,remove:noop},getContext:t=>t==='webgl'?gl:ctx,querySelectorAll:()=>[],addEventListener:noop,hasPointerCapture:()=>false};}
const document={getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id);},createElement:()=>el(),addEventListener:noop};
const sandbox={devicePixelRatio:1,document,window:{addEventListener:noop},localStorage:{getItem:()=>null,setItem:noop},performance:{now:()=>1000},setTimeout:noop,requestAnimationFrame:noop,console};
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../exit-lights.js',import.meta.url),'utf8'),sandbox);
vm.runInContext(readFileSync(new URL('../scenes.js',import.meta.url),'utf8'),sandbox);
for(const name of ['ward-model','interiors','chapters','ward-light'])
 vm.runInContext(readFileSync(new URL('../'+name+'.js',import.meta.url),'utf8'),sandbox);
vm.runInContext(source.replace('void initVisual();',''),sandbox);
const result=vm.runInContext(`(()=>{
 const errors=[];const assert=(value,why)=>{if(!value)errors.push(why);};
 const clearPath=(points)=>{for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05);for(let j=0;j<=n;j++){const q=j/Math.max(1,n);if(blocked(a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q))return false;}}return true;};
 const envs=[];
 for(const id of ['A01','B02','B03']){
  state='playing';run=[id];idx=0;setup(id);
  const p=plans[id];assert(!blocked(px,pz),id+' spawn collision');assert(fixtures.length<=8,id+' fixture limit');
  assert(floorMap.image.width===1080,id+' map missing');
  const env=atmosphere(1);envs.push(env);
  remaining=0;const late=atmosphere(1);assert(late.layerBase<env.layerBase,id+' smoke must thicken with time');assert(late.ambient<env.ambient,id+' light must dim with time');remaining=levels[id].time;
  const routes=id==='B03'?[[[0,6.4],[0,1.5],[4,1.5],[4,-5.5],[-2,-5.5],[-2,-8.7]],[[0,6.4],[0,1.5],[4,1.5],[4,-5.5],[9,-5.5],[9,-8.7]]]:id==='A01'?[[[0,6.4],[0,-.5],[-4.5,-.5],[-4.5,-3.7]],[[0,6.4],[0,-.5],[4.5,-.5],[4.5,-3.7]]]:[[[0,6.4],[0,-1.5],[4.5,-1.5],[4.5,-5.7]]];
  routes.forEach((route,i)=>assert(clearPath(route),id+' collision on route '+i));
  for(const route of routes){[px,pz]=route.at(-1);yaw=0;pitch=0;if(id==='B02')passed=true;select();assert(active?.act==='穿過這道門',id+' door not interactable at route end');}
  // Map is close to spawn and is selectable from the approach, but not from through walls.
  px=p.spawn[0];pz=p.map[1]+1.75;yaw=0;pitch=0;select();assert(active?.act==='查看逃生平面圖',id+' map cannot be aimed at');
  if(active?.act==='查看逃生平面圖'){interact();assert(mapOpen,id+' map did not open');hideMap();}
 }
 assert(envs[0].layerBase>envs[1].layerBase&&envs[1].layerBase>envs[2].layerBase,'progressive smoke depth');
 assert(envs[0].ambient>envs[1].ambient&&envs[1].ambient>envs[2].ambient,'progressive light');
 setup('B03');let values=[];for(let t=0;t<12;t+=.15)values.push(atmosphere(t).powers[1]);assert(Math.min(...values)<Math.max(...values)*.25,'later corridor lights must occasionally go almost dark');const before=atmosphere(2);idx=2;const after=atmosphere(2);assert(after.layerBase<before.layerBase&&after.ambient<before.ambient,'later stages must increase smoke depth and dim lights');idx=0;
 setup('A01');px=0;pz=2.1;assert(blocked(1.55,2.1),'stem wall should block shortcut');assert(!targetVisible({x:2.5,y:1.65,z:2.1}),'wall should occlude target');
 setup('B02');const b=targets.find(t=>t.act==='移除障礙物');assert(!b.enabled(),'blocker cannot be removed before passage');px=0;pz=-1.95;passed=true;yaw=Math.atan2(b.x-px,-(b.z-pz));pitch=Math.atan2(b.y-1.65,Math.hypot(b.x-px,b.z-pz));assert(b.enabled()&&targetVisible(b),'blocker should be visible after passage');select();assert(active===b,'blocker should be aimable after manually looking back');interact();assert(closed&&shut.visible&&!blocker.visible,'fire door should close after removal');assert(blocked(0,0),'closed door should block return');assert(!blocked(0,-1.95),'closing door should not trap player');assert(clearPath([[0,-1.95],[4.5,-1.95],[4.5,-5.7]]),'exit reachable after closure');
 const aim=(x,z,yawInput,pitchInput=0)=>{px=x;pz=z;yaw=yawInput;pitch=pitchInput;select();return active;};
 assert(Object.keys(plans).length===18&&allScenes.length===18&&new Set(allScenes).size===18,'scene pool');
 let seed=307,rescues=0;
 for(let i=0;i<1000;i++){
  const ids=challenge(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
  assert(ids[0]==='A05'&&ids.length===10&&new Set(ids).size===10&&ids.map(s=>s[0]).join('')==='AAABBBBCCD','incorrect draw');
  if(ids[9]==='D02')rescues++;
 }
 assert(rescues>440&&rescues<560,'biased ending draw');
 for(const id of allScenes){
  start([id]);const p=plans[id];
  assert(fixtures.length>0&&fixtures.length<=8&&objects.filter(o=>o.lamp!==undefined).length===2*fixtures.length,id+' invalid tube fixtures');
  assert(objects.every(o=>o.verts.length%18===0&&o.verts.every(Number.isFinite)),id+' non-finite geometry');
  assert(objects.length>110,id+' missing scenery');
  // Collision tests alone cannot detect decorative meshes spanning a passage.
  const faces=boundaries(p.rects);
  const expectedRails={A04:4,B02:3,B03:12}[id];
  if(expectedRails){
   const rails=objects.filter(o=>o.y===.908&&o.h===.061);
   assert(rails.length===expectedRails,id+' missing or duplicate handrails');
   for(const o of rails){
    const alongZ=o.d>o.w,axis=alongZ?'x':'z',v=alongZ?o.x:o.z,u=alongZ?o.z:o.x,half=Math.max(o.d,o.w)/2;
    assert(faces.some(w=>w.axis===axis&&Math.abs(v-w.v-.203*w.side)<.001&&w.a<=u-half&&w.b>=u+half),
     id+' handrail extends beyond its wall at '+o.x+','+o.z);
   }
  }
  if(id==='B02'||id==='B06'){
   const panels=objects.filter(o=>id==='B02'?o.w===1.175&&o.h===1.624:o.w===.832&&o.h===1.01);
   assert(panels.length===(id==='B02'?1:4),id+' wrong panel count');
   for(const o of panels){
    assert(faces.some(w=>w.axis==='z'&&w.side===1&&Math.abs(o.z-o.d/2-w.v-.09)<.011&&w.a<=o.x-o.w/2&&w.b>=o.x+o.w/2),
     id+' panel missing a supporting wall at '+o.x+','+o.z);
   }
  }
  if(id==='B02'){
   assert(posters.filter(o=>o.z===-2.753).length===1,'B02 orphaned panel label');
   assert(!objects.some(o=>o.visible&&o.y+o.h/2>.32&&o.y-o.h/2<2.1&&
    o.x+o.w/2>3.35&&o.x-o.w/2<5.65&&o.z+o.d/2>-3.4&&o.z-o.d/2<-.35),
    'B02 visible object in the exit bend');
  }
  if(id!=='B06'){
   bakeInteriorAO(objects);
   for(const o of objects.filter(o=>o.wallFace)){
    const [,offset,row]=o.wallUV;
    assert(row+3<24&&o.wallFace.b+offset<24,id+' shadow coordinates');
   }
  }
  const lenses=posters.filter(p=>p.part==='lens');
  assert(lenses.length===({A02:1,A04:2,B01:1,B02:1,B04:2,B05:2,B06:2,B07:1,C01:2,C02:2,C03:1,C04:1}[id]||0),id+' exit lamp count');
  for(const lens of lenses){
   assert(lens.w===lens.h&&lens.image.width===lens.image.height,id+' non-square pictogram');
   assert((id==='B06')===!!lens.speaker,id+' wrong fixture style');
  }
  const [sx,sz]=p.spawn;
  assert(!blocked(sx,sz),id+' start inside wall');
  assert(floorMap.x===sx&&floorMap.rot===0&&posters.includes(floorMap),id+' map ahead');
  const front=boundaries(p.rects).find(w=>w.axis==='z'&&w.side===1&&w.a<sx&&w.b>sx&&Math.abs(w.v+.185-floorMap.z)<.001);
  assert(!!front,id+' plan is not mounted on the facing wall');
  const at=floorMap.z+1.8;
  assert(clearPath([[sx,sz],[sx,at]]),id+' no clear map approach');
  assert(targetVisible(floorMap),id+' map hidden at spawn');
  assert(aim(sx,at,0)?.act==='查看逃生平面圖',id+' map not selectable facing forward');
  interact();assert(mapOpen&&state==='playing',id+' failed map interaction');hideMap();
  assert(!mapOpen&&yaw===0&&pitch===0,id+' map did not return to view');
  const mapTargets=targets.filter(t=>t.act==='查看逃生平面圖');assert(mapTargets.length===1,id+' duplicate map targets');
 }
 const trials=[
  ['A05',[[0,5.6],[0,.98],[3,.98]],0,'立即離開',[0,0,3]],
  ['A05',[[0,5.6],[0,1.14],[-3.25,1.14]],0,'先找濕毛巾',[6,26,16]],
  ['A02',[[0,5.7],[0,0],[4,0],[4,-2.65]],0,'進入安全梯',[0,0,3]],
  ['A02',[[0,5.7],[0,0],[7,0],[7,-2.65]],0,'搭乘電梯',[8,24,15]]
 ];
 for(const [id,path,y,act,damage] of trials){
  start([id]);assert(clearPath(path),id+' blocked route '+act);const [x,z]=path.at(-1);
  assert(aim(x,z,y)?.act===act,id+' unavailable choice '+act);
  interact();interact();
  assert(state==='result'&&report.length===1&&report[0].pick===act,id+' bad commit '+act);
  assert([B,R,V].join()===damage.join(),id+' wrong penalty '+act);
 }
 for(const s of [-1,1])for(const side of [-1,1]){
  const random=Math.random;Math.random=()=>s<0?.05:.95;start(['A04']);Math.random=random;
  assert(badSide===s&&Math.sign(billow(2,2).x)===s,'plume mirrored incorrectly');
  assert(blocked(side*2.2,0),'A04 can cross smoke before choice');
  assert(clearPath([[0,6.6],[0,0],[side*.5,0]]),'A04 junction blocked');
  const a=aim(side*.5,0,side*Math.PI/2);
  assert(a?.act==='往這條走廊走'&&a.txt.includes(s===side?'黑煙':'看得清楚'),'A04 mismatched clue');
  interact();assert([B,R,V].join()===(s===side?'8,32,18':'0,0,3'),'A04 incorrect score');
 }
 for(const id of ['A01','B03'])for(const side of [-1,1]){
  const old=Math.random;Math.random=()=>side===1?.88:.12;start([id]);Math.random=old;
  for(const [x,z] of plans[id].doors){
   const seam=aim(x,z+1.73,0,Math.atan2(2.28-1.65,1.53));
   assert(seam?.txt.includes('滲')===(Math.sign(x)===side),id+' smoke source and thought disagree');
   const handle=aim(x+.52,z+1.73,0,Math.atan2(1.05-1.65,1.5));
   assert(handle?.txt===(id==='A01'&&Math.sign(x)===side?'溫溫的。':'門把摸起來不燙。'),id+' handle clue');
  }
 }
 assert(guideLevel(1)===1&&guideLevel(10)===0&&guideLevel(11)===0&&guideLevel(3)>guideLevel(7),'distance fade');
 assert(guideDirection(2,0,0)===1&&guideDirection(2,0,Math.PI)===-1,'pan reversal');
 for(const good of [-1,1])for(const chosen of [-1,1]){
  const random=Math.random;Math.random=()=>good===1?.1:.9;start(['B06']);Math.random=random;
  assert(remaining===25&&Math.sign(guideSpeaker.x)===good,'B06 random orientation');
  assert(fixtures.length===8&&objects.filter(o=>o.lamp!==undefined).length===16,'B06 tube count');
  assert(posters.filter(p=>p.wardInk).length===9,'B06 room, cabinet and floor signs');
  assert(targets.length===3&&plans.B06.spawn[1]>13,'B06 decorative doors must not become choices');
  assert(objects.every(o=>o.verts.length%18===0&&o.verts.every(Number.isFinite)),'invalid ward vertices');
  assert(guideLevel(Math.hypot(px-guideSpeaker.x,pz-guideSpeaker.z))===0,'B06 audio leaked into starting area');
  const faces=posters.filter(p=>p.part==='lens');
  assert(faces.filter(p=>p.guide).length===1,'one flashing lens');
  for(const p of faces){
   assert(p.speaker.part==='speaker'&&(p.speaker.z-p.z)*Math.sign(p.x)<0,'speaker on viewer left');
   assert(p.guide===(p.speaker===guideSpeaker),'sound and flashing side disagree');
  }
  const signalling=faces.find(p=>p.guide);updateGuide(0);
  const on=signalling.gain;updateGuide(.675);
  assert(signalling.gain<on&&faces.find(p=>!p.guide).gain===undefined,'only active lens should pulse');
  assert(clearPath([plans.B06.spawn,[0,0],[chosen*5.9,0]]),'ward route');
  aim(good*5.9,0,-good*Math.PI/2);updateGuide(1);
  const caption=()=>$('voice-caption').textContent;
  assert(!caption(),'caption before first spoken word');
  updateGuide(1.5);
  assert(caption()==='緊急出口在這裡','caption independent of aim');
  aim(chosen*5.9,0,chosen*Math.PI/2);updateGuide(1.6);
  assert(!!$('voice-caption').textContent===(chosen===good),'caption at wrong door');
  if(chosen===good){
   assert(caption()&&$('thought').textContent==='標示燈旁有個喇叭。','speech overwrote thoughts');
   updateGuide(3.9);assert(!caption(),'silent gap');
   updateGuide(5.6);assert(caption()==='緊急出口在這裡','second call missing');
   const t0=37.8;
   guideBuffer={duration:4.01};
   const noop=()=>{};let started;
   const node={connect:()=>node,disconnect:noop,start:t=>started=t,stop:noop,gain:{setTargetAtTime:noop}};
   audioCtx={state:'running',currentTime:t0,createBufferSource:()=>node,createGain:()=>node};
   updateGuide(7);assert(started===t0&&!caption(),'audio clock did not start in sync');
   for(const offset of [.45,1.6,2.55,4.55,8.54,18.68]){
    audioCtx.currentTime=t0+offset;updateGuide(8);assert(caption()==='緊急出口在這裡','caption drift');
   }
   px=good*4.2;updateGuide(8);assert(!caption(),'caption outside 2.5 m');
   px=good*5.9;updateGuide(8);assert(caption(),'no caption on passing during speech');
   audioCtx.currentTime=t0+19.22;updateGuide(8);assert(!caption(),'caption stuck after speech');
   stopGuide();audioCtx=null;guideBuffer=null;
  }
  assert(active?.act==='穿過這道門','same B06 prompt');interact();
  assert(state==='result'&&!$('voice-caption').textContent&&[B,R,V].join()===(chosen===good?'0,0,3':'0,30,18'),'ward result');
 }
 start(['A05']);aim(3,.98,0);remaining=0;interact();assert(report.length===0,'interaction after deadline');
 // Each decision can actually be reached at floor level and selected with a damaged reticle.
 const focus=t=>{
  yaw=Math.atan2(t.x-px,pz-t.z);pitch=Math.atan2(t.y-1.65,Math.hypot(t.x-px,t.z-pz));
  select();assert(active===t,current+' unreachable '+t.act+' at '+t.x+' / '+t.z);
 };
 const decisions={
  A03:[['下樓','上樓'],[8,20,15]],B01:[['離開樓梯間','繼續下樓'],[12,38,20]],
  B04:[['走向暢通出口','嘗試從堵塞處穿過'],[16,20,16]],B05:[['走向遠門','走向近門'],[35,8,17]],
  B07:[['進入安全梯','沿車道離開'],[22,31,20]],C01:[['走替代通道','朝煙中的出口走'],[18,42,24]],
  C02:[['進入這座安全梯','進入這座安全梯'],[14,40,22]],C03:[['往同層替代路線','繼續往上'],[12,41,22]],
  C04:[['走連通走廊','躲進浴室'],[20,36,22]]
 };
 for(const [id,[actions,penalty]] of Object.entries(decisions)){
  for(const bad of [0,1])for(const roll of id==='C02'||id==='B04'?[.1,.9]:[.1]){
   const random=Math.random;Math.random=()=>roll;start([id]);Math.random=random;
   V=85;
   const t=targets.find(o=>o.act===actions[bad]&&(id!=='C02'||(Math.sign(o.x)===badSide)===!!bad));
   px=t.x;pz=t.z+1.825;
   assert(clearPath([plans[id].spawn,[0,0],[px,0],[px,pz]]),id+' blocked approach '+t.act);
   focus(t);interact();interact();
   assert(state==='result'&&report.length===1&&report[0].ok===!bad&&report[0].delta.join()===(bad?penalty.join():'0,0,3'),id+' decision '+bad);
  }
 }
 const balconyStart=()=>{start(['D01']);px=2.33;pz=.42;V=85;};
 const step=()=>{
  const enabled=targets.filter(t=>t.enabled()&&rigActions.some(row=>t.act.startsWith(row[3]+'　')));
  assert(enabled.length===1&&enabled[0].act.startsWith(rigActions[evacStep][3]),'step order');
  focus(enabled[0]);interact();interact();
 };
 balconyStart();
 for(let i=0;i<5;i++){
  step();assert(evacStep===i+1&&report.length===(i===4?1:0),'single descent step');
 }
 assert(state==='cinema'&&report[0]?.ok,'descent ending');updateShot(3900);
 assert(state==='result'&&overlay.innerHTML.includes('逃生成功'),'descent result');
 for(let i=0;i<5;i++){
  balconyStart();for(let j=0;j<i;j++)step();frame(46100);
  assert(state==='result'&&report.length===1&&report[0].timeout&&report[0].steps===i,'descent timeout '+i);
 }
 for(const injury of [34,35]){
  start(['D01']);B=injury;px=-2.5;pz=.28;const climb=targets.find(t=>t.act==='直接攀爬');
  focus(climb);interact();assert(!report.length&&confirmClimb,'climb must be confirmed');
  focus(climb);interact();
  assert(state==='result'&&B===injury+65&&overlay.innerHTML.includes(injury===34?'重傷脫出':'逃生失敗'),'injury threshold');
 }
 for(const side of [-1,1]){
  start(['D02']);px=side*2.5;pz=.22;
  focus(targets.find(t=>t.act==='穿過這道門'&&t.x*side>0));interact();
  assert(state==='result'&&report.length===1&&!report[0].ok&&overlay.innerHTML.includes('開門遇險'),'fatal door');
 }
 start(['D02']);showMap();frame(31100);
 assert(state==='cinema'&&!mapOpen&&report[0]?.ok&&B===0&&R===0,'rescue at zero');
 updateShot(3900);assert(state==='result'&&overlay.innerHTML.includes('平安獲救'),'rescue completed');
 return errors;
})()`,sandbox);
assert.deepEqual([...result],[]);console.log('Scene geometry, all routes, target occlusion, maps, B02 closure and progressive atmosphere passed.');

// Extreme deterministic draws cover both endings and every intermediate scene.
// Keep actual selection, interaction, transitions and injury rules in the loop.
sandbox.Math=Object.create(Math);
sandbox.setTimeout=cb=>cb();
const ev=script=>vm.runInContext(script,sandbox);
ev('seen.clear();menu()');
ev(`
function check(v,k){if(!v)throw Error(current+' '+k+' at '+px+','+pz)}
function choose(t,x=t?.x,z=t?.z+1.79){
 check(t,'missing target');
 px=x;pz=z;check(t.enabled(),'disabled');check(!blocked(px,pz),'colliding with geometry');
 yaw=Math.atan2(t.x-px,pz-t.z);pitch=Math.atan2(t.y-1.65,Math.hypot(t.x-px,t.z-pz));
 select();check(active===t,t.act+' failed');interact();
}
function takeRoute(){
 const by=s=>targets.find(t=>t.act===s);
 const decision={A05:'立即離開',A02:'進入安全梯',A03:'下樓',B01:'離開樓梯間',B04:'走向暢通出口',B05:'走向遠門',B07:'進入安全梯',C01:'走替代通道',C03:'往同層替代路線',C04:'走連通走廊'};
 const id=current,goal=decision[id];
 if(goal){choose(by(goal));return;}
 const good=targets.find(t=>t.act&&t.act!=='查看逃生平面圖'&&badSide*t.x<0&&t.y>1.29&&t.y<1.85);
 switch(id){
  case 'A01':case 'B03':case 'C02':choose(good);break;
  case 'A04':choose(good,-badSide*.68,0);break;
  case 'B06':choose(good,-badSide*5.85,0);break;
  case 'B02':
   passed=true;choose(by('移除障礙物'),.38,-2.275);
   check(closed,'door still open');
   choose(targets.find(t=>t.x>4));break;
  case 'D01':
   for(let k=0;k<5;k++){
    const t=targets.find(t=>t.act.startsWith(rigActions[k][3]+'　'));
    choose(t,2.3,.34);check(evacStep===k+1,'step skipped');
   }
   break;
  case 'D02':frame(31150);break;
  default:throw Error('unexpected '+id);
 }
}
`);
for (const roll of [0,.999]){
 sandbox.Math.random=()=>roll;
 ev("$('all').onclick();if(state==='ready')$('begin').onclick();");
 const path=Array.from(ev('run'));
 console.log(path.join(' '));
 assert.equal(new Set(path).size,10);
 for(let i=0;i<10;i++){
  const id=path[i];
  assert.equal(ev('current'),id);assert.equal(ev('state'),'playing');
  assert.equal(ev("remaining"),[30,30,30,25,25,25,25,20,20,id==='D01'?45:30][i]);
  ev("takeRoute()");
  assert(ev("report.at(-1).ok && !wardFailed && !B && !R"),id);
  assert.equal(ev("report.length"),i+1);
 }
 assert.equal(ev("state"),"cinema");
 ev("frame(2210);frame(3900);");
 assert.equal(ev("state"),"result");
 assert.equal(ev("report.length"),10);
 assert.equal(ev("V"),path[9]==='D01'?30:27);
 console.log(ev("overlay.innerHTML.match(/<h2>(.+?)<\\/h2>/)[1]"));
 ev("$('again').onclick()");
}
assert.equal(ev("seen.size"),18);
console.log('Both ten-stage routes passed and unlocked exactly 18 scenes.');
sandbox.Math.random=()=>.999;
ev("start([...challenge().slice(0,9),'D01']);for(let i=0;i<9;i++)if(current==='B05')choose(targets.find(t=>t.act==='走向近門'));else takeRoute();");
assert.equal(ev('B'),35);ev("choose(targets.find(t=>t.act==='直接攀爬'));choose(targets.find(t=>t.act==='直接攀爬'));");
assert(ev("state==='result'&&report.length===10&&B===100&&overlay.innerHTML.includes('逃生失敗')"));
console.log('Carried a 35-point injury into D01 and checked fatal climb.');

