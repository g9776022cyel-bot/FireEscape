// Free-asset PBR renderer. Original collision and interaction geometry remains authoritative.
export const LOCAL = false;
const VERSION='0.180.0';
const assets={wall:{id:'painted_plaster_wall',scale:2},floor:{id:'tiled_floor_001',scale:1.5},wood:{id:'oak_veneer_01',scale:1.8}};
const maps={map:['diff','diffuse'],normalMap:['nor_gl','normal_gl','nor'],roughnessMap:['rough','roughness']};
const assetRoot='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/';
export async function createVisual(inputCanvas){
 const T=await import(LOCAL?'./vendor/three.module.js':'https://cdn.jsdelivr.net/npm/three@'+VERSION+'/build/three.module.js');
 const display=document.createElement('canvas');display.id='pbr-view';display.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 const renderer=new T.WebGLRenderer({canvas:display,antialias:true,powerPreference:'high-performance'});
 inputCanvas.before(display);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color(0x333630);scene.fog=new T.FogExp2(0x62635c,.025);
 const camera=new T.PerspectiveCamera(64,1,.05,35);camera.rotation.order='YXZ';
 const hemi=new T.HemisphereLight(0xf3eee1,0x53564f,1.18);scene.add(hemi);
 for(const z of [-5,-1,3,6]){const l=new T.PointLight(0xfff2db,17,12,2);l.position.set(0,2.75,z);scene.add(l);}
 const shadow=new T.SpotLight(0xfff4e3,32,15,Math.PI/3,.65,2);shadow.position.set(0,2.78,-2);shadow.target.position.set(0,.1,-5);shadow.castShadow=true;shadow.shadow.mapSize.set(1024,1024);shadow.shadow.bias=-.0004;shadow.shadow.normalBias=.025;scene.add(shadow,shadow.target);
 const materials=new Map(),tex={};let loaded=0,failed=0;
 const loader=new T.TextureLoader();loader.setCrossOrigin('anonymous');
 function setStatus(){const node=document.getElementById('asset-status');if(node)node.textContent='Three.js PBR · Poly Haven '+loaded+'/9 貼圖'+(failed?'（'+failed+' 張載入失敗，已使用備援）':'');}
 async function getMap(group,prop){const id=assets[group].id;let urls=LOCAL?['./assets/'+group+'-'+prop+'.jpg']:maps[prop].map(s=>assetRoot+id+'/'+id+'_'+s+'_1k.jpg');
 for(const url of urls){try{const t=await loader.loadAsync(url);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());if(prop==='map')t.colorSpace=T.SRGBColorSpace;tex[group][prop]=t;loaded++;for(const m of materials.values())if(m.userData.group===group){m[prop]=t;m.needsUpdate=true;}setStatus();return;}catch(e){}}
 failed++;setStatus();}
 for(const group of Object.keys(assets)){tex[group]={};for(const prop of Object.keys(maps))void getMap(group,prop);}
 function mat(o){const group=o.kind===1?'floor':o.kind===5?'wood':o.kind===0?'wall':null;const key=[o.kind,o.c.join(',')].join(':');if(materials.has(key))return materials.get(key);
 let color=new T.Color(...o.c).convertSRGBToLinear(),m;
 if(o.kind===3)m=new T.MeshBasicMaterial({color:color.multiplyScalar(1.5)});
 else{m=new T.MeshStandardMaterial({color,roughness:o.kind===2?.38:o.kind===1?.38:.85,metalness:o.kind===2?.20:0});
 if(group){m.userData.group=group;m.color.multiplyScalar(group==='wood'?1.7:1.40);Object.assign(m,tex[group]);m.normalScale.set(.48,.48);}}
 materials.set(key,m);return m;}
 // Rebuild only on level change, keeping identical geometry coordinates to the game.
 function geometry(o){let g=new T.BoxGeometry(o.w,o.h,o.d);let p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;let group=o.kind===1?'floor':o.kind===5?'wood':o.kind===0?'wall':null;
 if(group){let scale=assets[group].scale;for(let i=0;i<p.count;i++){let x=p.getX(i)+o.x,y=p.getY(i)+o.y,z=p.getZ(i)+o.z;let a,b;if(Math.abs(n.getY(i))>.5){a=x;b=z;}else if(Math.abs(n.getX(i))>.5){a=z;b=y;}else{a=x;b=y;}u.setXY(i,a/scale,b/scale);}}
 return g;}
 const world=new T.Group();scene.add(world);let source=null,meshPairs=[],smokeSprites=[],extra=[];
 function box(x,y,z,w,h,d,color,metalness=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.64,metalness}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;world.add(m);extra.push(m);return m;}
 function label(text,w,h,fg,bg,x,y,z,rot=0){const c=document.createElement('canvas');c.width=512;c.height=256;const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,512,256);a.strokeStyle='#b0b2a5';a.lineWidth=8;a.strokeRect(7,7,498,242);a.fillStyle=fg;a.font='bold 69px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(text,256,128,470);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.55}));m.position.set(x,y,z);m.rotation.y=rot;world.add(m);extra.push(m);}
 function smokeTexture(){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');let seed=437;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<48;i++){let a=rnd()*6.283,r=rnd()*38,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,s=12+rnd()*24;let grad=ctx.createRadialGradient(x,y,0,x,y,s);grad.addColorStop(0,'rgba(255,255,255,.25)');grad.addColorStop(.55,'rgba(255,255,255,.13)');grad.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grad;ctx.fillRect(x-s,y-s,s*2,s*2);}ctx.globalCompositeOperation='destination-in';let mask=ctx.createRadialGradient(64,64,8,64,64,63);mask.addColorStop(0,'white');mask.addColorStop(.65,'rgba(255,255,255,.85)');mask.addColorStop(1,'transparent');ctx.fillStyle=mask;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);}
 const smokeTex=smokeTexture();
 function rebuild(objects,puffs,id){for(const [o,m] of meshPairs){world.remove(m);m.geometry.dispose();}for(const m of extra){world.remove(m);m.geometry.dispose();if(m.material.map)m.material.map.dispose();m.material.dispose();}for(const sp of smokeSprites){scene.remove(sp);sp.material.dispose();}meshPairs=[];extra=[];smokeSprites=[];
 for(const o of objects){let m=new T.Mesh(geometry(o),mat(o));m.position.set(o.x,o.y,o.z);m.receiveShadow=true;m.castShadow=o.kind!==3&&o.h<2.8&&o.y>.15;world.add(m);meshPairs.push([o,m]);}
 // Symmetrical details: never make an unsafe door identifiable from decoration alone.
 if(id==='A01'||id==='B03'){for(const x of [-2,2]){label(x<0?'301':'302',.29,.13,'#e4e1d6','#373b37',x,2.48,-4.96);box(x,2.55,-4.98,1.65,.045,.075,0x5d5a51);}}
 for(const z of [-3,2]){box(-3.82,1.16,z,.09,.67,.05,0x575b55);box(3.82,1.16,z,.09,.67,.05,0x575b55);}
 // Small generic equipment plate on side wall, away from escape cues.
 label('消防設備',.64,.25,'#e8e2db','#863c36',3.81,1.76,1.7,-Math.PI/2);
 const n=id==='B03'?20:44;
 if(puffs.length){for(let i=0;i<n;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:smokeTex,color:0x242626,transparent:true,opacity:.62,depthWrite:false,rotation:i*.73}));sp.renderOrder=5;scene.add(sp);smokeSprites.push(sp);}}
 source=objects;}
 let w=0,h=0;
 function render({objects,puffs,px,pz,yaw,pitch,shake,R,V,id,t}){if(source!==objects)rebuild(objects,puffs,id);
 for(const [o,m] of meshPairs)m.visible=o.visible;
 const width=Math.max(1,inputCanvas.clientWidth),height=Math.max(1,inputCanvas.clientHeight);if(w!==width||h!==height){w=width;h=height;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 camera.position.set(px,1.65,pz);camera.rotation.set(pitch+shake,-yaw-shake,0,'YXZ');scene.fog.density=.022+.023*R/100;
 for(let i=0;i<smokeSprites.length;i++){const sp=smokeSprites[i],p=puffs[i%puffs.length];const q=(t*.35+i*.6180339)%1,small=id==='B03';const sz=(small?.13:.26)+q*(small?.22:.54);sp.position.set(p.x+Math.sin(i*2.37+q*2)*.14,p.y+q*(small?.22:.46),p.z+.045+q*(small?.19:.45));sp.scale.set(sz*1.65,sz,1);sp.material.opacity=(small?.54:.83)*(1-q*.68)*Math.min(1,q*9+.25);}
 display.style.filter='blur('+(V*.025)+'px)';renderer.render(scene,camera);}
 function activate(){display.style.display='block';inputCanvas.style.opacity='0';}
 function dispose(){renderer.dispose();display.remove();inputCanvas.style.opacity='1';}
 return {render,activate,dispose,status:()=>({loaded,failed})};
}
