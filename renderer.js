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
 const hemi=new T.HemisphereLight(0xf3eee1,0x53564f,.85);scene.add(hemi);
 // Height-dependent optical depth: each ray integrates smoke along its path through the ceiling layer.
 // Shared uniform objects allow the layer to descend without recompiling any material.
 const smokeUniforms={base:{value:2.7},density:{value:.6},clock:{value:0}};
 function smokeMaterial(m){
  m.onBeforeCompile=shader=>{
   shader.uniforms.fireBase=smokeUniforms.base;shader.uniforms.fireDensity=smokeUniforms.density;shader.uniforms.fireClock=smokeUniforms.clock;
   shader.vertexShader='varying vec3 fireWorld;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nfireWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
   shader.fragmentShader=`varying vec3 fireWorld;
uniform float fireBase,fireDensity,fireClock;
float fireNoise(vec3 p){
 vec3 i=floor(vec3(p.x,0.,p.z)),f=fract(p);f=f*f*(3.0-2.0*f);
 float a=fract(sin(dot(i,vec3(12.9898,78.233,37.719)))*43758.5453);
 float b=fract(sin(dot(i+vec3(1.,0.,0.),vec3(12.9898,78.233,37.719)))*43758.5453);
 float c=fract(sin(dot(i+vec3(0.,0.,1.),vec3(12.9898,78.233,37.719)))*43758.5453);
 float d=fract(sin(dot(i+vec3(1.,0.,1.),vec3(12.9898,78.233,37.719)))*43758.5453);
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.z);
}
`+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
float fireDepth=0.0;
float fireDist=distance(fireWorld,cameraPosition);
for(int i=0;i<5;i++){
 vec3 q=mix(cameraPosition,fireWorld,(float(i)+.5)/5.0);
 float n=fireNoise(q*1.2+vec3(fireClock*.045,0.,-fireClock*.028));
 float edge=fireBase+(n-.5)*.19;
 fireDepth+=smoothstep(edge-.13,edge+.27,q.y)*(.68+.64*n);
}
float fireAlpha=1.0-exp(-fireDist*fireDensity*fireDepth/5.0);
gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.10,.105,.10),min(.93,fireAlpha));
`);
  };return m;
 }
 const pointLights=[];
 const materials=new Map(),tex={};let loaded=0,failed=0;
 const loader=new T.TextureLoader();loader.setCrossOrigin('anonymous');
 function setStatus(){const node=document.getElementById('asset-status');if(node)node.textContent='Three.js PBR · Poly Haven '+loaded+'/9 貼圖'+(failed?'（'+failed+' 張載入失敗，已使用備援）':'');}
 async function getMap(group,prop){const id=assets[group].id;let urls=LOCAL?['./assets/'+group+'-'+prop+'.jpg']:maps[prop].map(s=>assetRoot+id+'/'+id+'_'+s+'_1k.jpg');
 for(const url of urls){try{const t=await loader.loadAsync(url);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());if(prop==='map')t.colorSpace=T.SRGBColorSpace;tex[group][prop]=t;loaded++;for(const m of materials.values())if(m.userData.group===group){m[prop]=t;m.needsUpdate=true;}setStatus();return;}catch(e){}}
 failed++;setStatus();}
 for(const group of Object.keys(assets)){tex[group]={};for(const prop of Object.keys(maps))void getMap(group,prop);}
 function mat(o){const group=o.kind===1?'floor':o.kind===5?'wood':o.kind===0?'wall':null;const key=[o.kind,o.c.join(',')].join(':');if(materials.has(key))return materials.get(key);
 let color=new T.Color(...o.c).convertSRGBToLinear(),m;
 if(o.kind===7)return smokeMaterial(new T.MeshBasicMaterial({color:0xffffff}));
 if(o.kind===3)m=new T.MeshBasicMaterial({color:color.multiplyScalar(1.5)});
 else{m=new T.MeshStandardMaterial({color,roughness:o.kind===2?.38:o.kind===1?.38:.85,metalness:o.kind===2?.20:0});
 if(group){m.userData.group=group;m.color.multiplyScalar(group==='wood'?1.7:1.40);Object.assign(m,tex[group]);m.normalScale.set(.48,.48);}}
 smokeMaterial(m);materials.set(key,m);return m;}
 // Rebuild only on level change, keeping identical geometry coordinates to the game.
 function geometry(o){let g=new T.BoxGeometry(o.w,o.h,o.d);let p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;let group=o.kind===1?'floor':o.kind===5?'wood':o.kind===0?'wall':null;
 if(group){let scale=assets[group].scale;for(let i=0;i<p.count;i++){let x=p.getX(i)+o.x,y=p.getY(i)+o.y,z=p.getZ(i)+o.z;let a,b;if(Math.abs(n.getY(i))>.5){a=x;b=z;}else if(Math.abs(n.getX(i))>.5){a=z;b=y;}else{a=x;b=y;}u.setXY(i,a/scale,b/scale);}}
 return g;}
 const world=new T.Group();scene.add(world);let source=null,meshPairs=[],smokeSprites=[],extra=[],guideLight=null;
 function box(x,y,z,w,h,d,color,metalness=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.64,metalness}));m.position.set(x,y,z);smokeMaterial(m.material);m.castShadow=true;m.receiveShadow=true;world.add(m);extra.push(m);return m;}
 function label(text,w,h,fg,bg,x,y,z,rot=0){const c=document.createElement('canvas');c.width=512;c.height=256;const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,512,256);a.strokeStyle='#b0b2a5';a.lineWidth=8;a.strokeRect(7,7,498,242);a.fillStyle=fg;a.font='bold 69px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(text,256,128,470);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.55}));smokeMaterial(m.material);m.position.set(x,y,z);m.rotation.y=rot;world.add(m);extra.push(m);}
 function smokeTexture(){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');let seed=437;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<48;i++){let a=rnd()*6.283,r=rnd()*38,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,s=12+rnd()*24;let grad=ctx.createRadialGradient(x,y,0,x,y,s);grad.addColorStop(0,'rgba(255,255,255,.25)');grad.addColorStop(.55,'rgba(255,255,255,.13)');grad.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grad;ctx.fillRect(x-s,y-s,s*2,s*2);}ctx.globalCompositeOperation='destination-in';let mask=ctx.createRadialGradient(64,64,8,64,64,63);mask.addColorStop(0,'white');mask.addColorStop(.65,'rgba(255,255,255,.85)');mask.addColorStop(1,'transparent');ctx.fillStyle=mask;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);}
 const smokeTex=smokeTexture();
 function rebuild(objects,puffs,fixtures,posters,doors,id){for(const l of pointLights)scene.remove(l);pointLights.length=0;for(const [o,m] of meshPairs){world.remove(m);m.geometry.dispose();if(o.kind===7)m.material.dispose();}for(const m of extra){world.remove(m);m.geometry.dispose();if(m.material.map)m.material.map.dispose();m.material.dispose();}for(const sp of smokeSprites){scene.remove(sp);sp.material.dispose();}meshPairs=[];extra=[];smokeSprites=[];guideLight=null;
 for(const o of objects){let m=new T.Mesh(geometry(o),mat(o));m.position.set(o.x,o.y,o.z);m.receiveShadow=true;m.castShadow=o.kind!==3&&o.h<2.8&&o.y>.15;world.add(m);meshPairs.push([o,m]);}
 // Light bulbs and physical fixture positions are defined by the same floor layout as collision.
 for(const f of fixtures){const l=new T.PointLight(0xfff1da,15,6.4,2);l.position.set(f.x,f.y,f.z);scene.add(l);pointLights.push(l);}
 if(id==='A01'||id==='B03')doors.forEach(([x,z],i)=>label(String(301+i),.28,.13,'#efeee6','#464d46',x-.30,1.85,z+.166));
 for(const p of posters){
  const tex=new T.CanvasTexture(p.image);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const mat=smokeMaterial(new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  if(p.guide)guideLight={panel:p,material:mat};
  const m=new T.Mesh(new T.PlaneGeometry(p.w,p.h),mat);m.position.set(p.x,p.y,p.z);m.rotation.y=p.rot;world.add(m);extra.push(m);
 }
 const n=id==='A04'?42:id==='B03'?20:44;
 if(puffs.length||id==='A04'){for(let i=0;i<n;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:smokeTex,color:0x242626,transparent:true,opacity:.62,depthWrite:false,rotation:i*.73}));sp.renderOrder=5;scene.add(sp);smokeSprites.push(sp);}}
 source=objects;}
 let w=0,h=0;
 function render({objects,puffs,fixtures,posters,billow,cameraY,doors,env,px,pz,yaw,pitch,shake,R,V,id,t}){if(source!==objects)rebuild(objects,puffs,fixtures,posters,doors,id);
 if(guideLight)guideLight.material.color.setScalar(Math.pow(guideLight.panel.gain,2.2));
 smokeUniforms.base.value=env.layerBase;smokeUniforms.density.value=env.layerDensity;smokeUniforms.clock.value=t;
 hemi.intensity=.78-env.severity*.53;
 pointLights.forEach((l,i)=>l.intensity=.12+23*env.powers[i]);
 for(const [o,m] of meshPairs){m.visible=o.visible;if(o.kind===7)m.material.color.setScalar(.026+env.powers[o.lamp]*1.48);}
 const width=Math.max(1,inputCanvas.clientWidth),height=Math.max(1,inputCanvas.clientHeight);if(w!==width||h!==height){w=width;h=height;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 camera.position.set(px,cameraY,pz);camera.rotation.set(pitch+shake,-yaw-shake,0,'YXZ');scene.fog.color.setHex(0x333631);scene.fog.density=env.haze+.021*R/100;
 for(let i=0;i<smokeSprites.length;i++){const sp=smokeSprites[i];
  if(id==='A04'){
   const b=billow(i,t);sp.position.set(b.x,b.y,b.z);sp.scale.set(b.size*1.2,b.size,1);const gray=.013+.033*(.5+.5*Math.sin(i*1.5+t*.6));
   sp.material.color.setRGB(gray,gray*.99,gray*.96);
   sp.material.rotation=i*.73+Math.sin(t*.29+i)*.32;sp.material.opacity=b.alpha;continue;
  }
  const p=puffs[i%puffs.length];const q=(t*.35+i*.6180339)%1,small=id==='B03';const sz=(small?.13:.26)+q*(small?.22:.54);sp.position.set(p.x+Math.sin(i*2.37+q*2)*.14,p.y+q*(small?.22:.46),p.z+.045+q*(small?.19:.45));sp.scale.set(sz*1.65,sz,1);sp.material.opacity=(small?.54:.83)*(1-q*.68)*Math.min(1,q*9+.25);}
 display.style.filter='blur('+(V*.025)+'px)';renderer.render(scene,camera);}
 function activate(on=true){display.style.display=on?'block':'none';inputCanvas.style.opacity=on?'0':'1';}
 function dispose(){renderer.dispose();display.remove();inputCanvas.style.opacity='1';}
 return {render,activate,dispose,status:()=>({loaded,failed})};
}
