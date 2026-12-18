// Test the actual scene-building functions with a minimal DOM/WebGL stub. No network assets required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const noop=()=>{};
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,getUniformLocation:()=>({})},{get:(o,k)=>k in o?o[k]:noop});
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:noop});
const els=new Map();
function el(){return {style:{setProperty:noop},firstElementChild:{style:{}},classList:{add:noop,remove:noop},getContext:t=>t==='webgl'?gl:ctx,querySelectorAll:()=>[],addEventListener:noop,hasPointerCapture:()=>false};}
const document={getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id);},createElement:()=>el(),addEventListener:noop};
const sandbox={document,window:{addEventListener:noop},localStorage:{getItem:()=>null,setItem:noop},performance:{now:()=>1000},setTimeout:noop,requestAnimationFrame:noop,console};
vm.createContext(sandbox);
vm.runInContext(source.replace('void initVisual();',''),sandbox);
const result=vm.runInContext(`(()=>{
 const errors=[];const assert=(value,why)=>{if(!value)errors.push(why);};
 const clearPath=(points)=>{for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05);for(let j=0;j<=n;j++){const q=j/Math.max(1,n);if(blocked(a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q))return false;}}return true;};
 const envs=[];
 for(const id of ['A01','B02','B03']){
  state='playing';run=[id];idx=0;setup(id);
  const p=plans[id];assert(!blocked(px,pz),id+' spawn collision');assert(fixtures.length<=8,id+' fixture limit');
  assert(floorMap.image.width===720,id+' map missing');
  const env=atmosphere(1);envs.push(env);
  remaining=0;const late=atmosphere(1);assert(late.layerBase<env.layerBase,id+' smoke must thicken with time');assert(late.ambient<env.ambient,id+' light must dim with time');remaining=levels[id].time;
  const routes=id==='B03'?[[[0,6.4],[0,1.5],[4,1.5],[4,-5.5],[-2,-5.5],[-2,-8.7]],[[0,6.4],[0,1.5],[4,1.5],[4,-5.5],[9,-5.5],[9,-8.7]]]:id==='A01'?[[[0,6.4],[0,-.5],[-4.5,-.5],[-4.5,-3.7]],[[0,6.4],[0,-.5],[4.5,-.5],[4.5,-3.7]]]:[[[0,6.4],[0,-1.5],[4.5,-1.5],[4.5,-5.7]]];
  routes.forEach((route,i)=>assert(clearPath(route),id+' collision on route '+i));
  for(const route of routes){[px,pz]=route.at(-1);yaw=0;pitch=0;if(id==='B02')passed=true;select();assert(active?.act==='穿過這道門',id+' door not interactable at route end');}
  // Map is close to spawn and is selectable from the approach, but not from through walls.
  px=p.spawn[0];pz=p.map[1];yaw=p.map[2]===-Math.PI/2?Math.PI/2:-Math.PI/2;pitch=0;select();assert(active?.act==='查看逃生平面圖',id+' map cannot be aimed at');
  if(active?.act==='查看逃生平面圖'){interact();assert(mapOpen,id+' map did not open');hideMap();}
 }
 assert(envs[0].layerBase>envs[1].layerBase&&envs[1].layerBase>envs[2].layerBase,'progressive smoke depth');
 assert(envs[0].ambient>envs[1].ambient&&envs[1].ambient>envs[2].ambient,'progressive light');
 setup('B03');let values=[];for(let t=0;t<12;t+=.15)values.push(atmosphere(t).powers[1]);assert(Math.min(...values)<Math.max(...values)*.25,'later corridor lights must occasionally go almost dark');const before=atmosphere(2);idx=2;const after=atmosphere(2);assert(after.layerBase<before.layerBase&&after.ambient<before.ambient,'later stages must increase smoke depth and dim lights');idx=0;
 setup('A01');px=0;pz=2.1;assert(blocked(1.55,2.1),'stem wall should block shortcut');assert(!targetVisible({x:2.5,y:1.65,z:2.1}),'wall should occlude target');
 setup('B02');const b=targets.find(t=>t.act==='移除障礙物');assert(!b.enabled(),'blocker cannot be removed before passage');px=0;pz=-1.95;passed=true;yaw=Math.atan2(b.x-px,-(b.z-pz));pitch=Math.atan2(b.y-1.65,Math.hypot(b.x-px,b.z-pz));assert(b.enabled()&&targetVisible(b),'blocker should be visible after passage');select();assert(active===b,'blocker should be aimable after manually looking back');interact();assert(closed&&shut.visible&&!blocker.visible,'fire door should close after removal');assert(blocked(0,0),'closed door should block return');assert(!blocked(0,-1.95),'closing door should not trap player');assert(clearPath([[0,-1.95],[4.5,-1.95],[4.5,-5.7]]),'exit reachable after closure');
 return errors;
})()`,sandbox);
assert.deepEqual([...result],[]);console.log('Scene geometry, all routes, target occlusion, maps, B02 closure and progressive atmosphere passed.');
