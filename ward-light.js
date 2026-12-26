'use strict';
// A shared B06 pass on the input WebGL context. Its static props are batched;
// both online and offline players see the same materials, smoke and reflections.
// The four channels are independent bands of seamless plaster, stone and grain.
function wardNoise(){
 const {imul}=Math;
 const size=512,bytes=new Uint8ClampedArray(size*size*4);
 let seed=63001;
 const rand=()=>((seed=imul(1664525,seed)+1013904223>>>0)/4294967296-.5);
 const grids=Array.from({length:7},(_,i)=>Float32Array.from({length:(4<<i)**2},rand));
 function sample(x,y,index){
  const g=grids[index],s=4<<index,m=s-1;
  x*=s/size;y*=s/size;
  const a=x|0,b=y|0,c=(a+1)&m,d=(b+1)&m;
  let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return (g[b*s+a]*(1-u)+g[b*s+c]*u)*(1-v)+(g[d*s+a]*(1-u)+g[d*s+c]*u)*v;
 }
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++){
  const a=sample(x,y,0),b=sample(x,y,1),c=sample(x,y,2),d=sample(x,y,3);
  const e=sample(x,y,4),f=sample(x,y,5),g=sample(x,y,6),h=rand();
  bytes[i++]=128+176*a+109*b+81*c+49*d+34*e+20*f+14*g+10*h;
  bytes[i++]=128+153*d+94*e+86*f+70*g+63*h;
  bytes[i++]=128+92*f+133*g+125*h;
  bytes[i++]=128+254*h;
 }
 return new Uint8Array(bytes.buffer);
}

// Fixed occlusion, baked once from adjacent geometry. Each texel covers
// 1.56 cm. R/G store floor/ceiling, B/A store four unfolded walls each.
// Dynamic lamps and the speaker are deliberately excluded from the light bake.
function bakeWardAO(items){
 const {max,min,sqrt}=Math;
 const size=1024,tex=new Uint8Array(size*size*4).fill(255);
 function stamp(ch,u,v,w,h,spread,opacity,lo=0,hi=16){
  const x0=(u-w*.5)*64,x1=(u+w*.5)*64,y0=(v-h*.5)*64,y1=(v+h*.5)*64;
  const r=spread*64;
  const l=max(0,Math.floor(x0-r)),b=max(lo*64,Math.floor(y0-r));
  const right=min(size,Math.ceil(x1+r)),top=min(hi*64,Math.ceil(y1+r));
  for(let j=b;j<top;j++){
   const dy=max(0,y0-j-.5,j+.5-y1);
   for(let i=l;i<right;i++){
    const dx=max(0,x0-i-.5,i+.5-x1);
    const k=(j*size+i)*4+ch,falloff=max(0,1-sqrt(dx*dx+dy*dy)/r);
    tex[k]=min(tex[k],255*(1-opacity*falloff*falloff));
   }
  }
 }
 for(const o of items){
  const {x,y,z,w,h,d}=o;
  if(o.kind===1||o.h===.1&&o.y===3.05)continue;
  const near=(ch,gap,u,v,a,b,scale,slot)=>{
   if(gap<-.21||gap>.44)return;
   const g=max(0,gap);
   const r=.048+min(.38,sqrt(a*b)*.155)+g*.75;
   const alpha=scale*(1-g/.55)*min(1,.46+min(a,b)*4);
   stamp(ch,u,v,a,b,r,alpha,slot===undefined?0:slot*4,slot===undefined?16:slot*4+4);
  };
  near(0,y-h/2,x+8,z+1.5,w,d,.85);
  near(1,3-y-h/2,x+8,z+1.5,w,d,.87);
  const wall=(ch,side,gap,u,a)=>near(ch,gap,u,y+.5+4*side,a,h,.84,side);
  for(const s of [-1,1]){
   const slot=s>0?1:0;
   if(z>1.45&&x*s>0&&x*s<1.5)wall(2,slot,1.41-x*s-w/2,z+1.5,d);
   if(z*s>0&&z*s<1.5&&z<1.5)wall(2,2+slot,1.41-z*s-d/2,x+8,w);
   if(x*s>6)wall(3,slot,7.41-x*s-w/2,z+8,d);
  }
  if(z>13)wall(3,2,14.41-z-d/2,x+8,w);
 }
 return tex;
}

const wardVertex=`
attribute vec3 pos,normal;
attribute vec4 surface;
uniform mat4 vp;
uniform highp vec3 eye;
varying vec3 p,n;
varying vec4 paint;
void main(){
 p=pos;n=normal;paint=surface;
 gl_Position=vp*vec4(pos-eye,1.);
}`;
const wardFragment=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 p,n;
varying vec4 paint;
uniform highp vec3 eye;
uniform vec2 viewport;
uniform float t,layerBase,layerDensity,haze,signalGain;
uniform vec4 lamps[8];
uniform sampler2D graphic,grit,mask;

float occ(vec3 N){
 vec4 tile=texture2D(mask,(p.xz+vec2(8.,1.5))/16.);
 if(abs(N.y)>.9){
  if(p.y<.01)return tile.r;
  if(p.y>2.994)return tile.g;
 }
 if(abs(N.x)>.99){
  if(abs(abs(p.x)-1.41)<.006&&p.z>1.44)
   return texture2D(mask,vec2(p.z+1.5,p.y+.5+step(0.,p.x)*4.)/16.).b;
  if(abs(abs(p.x)-7.41)<.006)
   return texture2D(mask,vec2(p.z+8.,p.y+.5+step(0.,p.x)*4.)/16.).a;
 }
 if(abs(N.z)>.99){
  if(abs(abs(p.z)-1.41)<.006)
   return texture2D(mask,vec2(p.x+8.,p.y+8.5+step(0.,p.z)*4.)/16.).b;
  if(abs(p.z-14.41)<.006)
   return texture2D(mask,vec2(p.x+8.,p.y+8.5)/16.).a;
 }
 return 1.;
}

float sq(float a){return a*a;}
float sat(float a){return clamp(a,0.,1.);}
float stroke(float x,float d){return 1.-smoothstep(.0,d,abs(x));}
float seam(vec2 uv,float width){
 vec2 f=abs(fract(uv+.5)-.5);
 return 1.-smoothstep(.001,width,min(f.x,f.y));
}
vec3 wetSpec(vec2 delta,float blur){
 // Reflected pair of tubes in the floor, broken up by the rough stone.
 float dx=max(abs(delta.x)-.05,0.);
 float dz=max(abs(delta.y)-.614,0.);
 float d2=dx*dx+dz*dz*.53;
 float core=sq(1./(1.+d2/(blur*blur)));
 float broad=1./(1.+d2*6.);
 return vec3(.84,1.,.945)*(1.43*core+.18*broad*broad);
}

void main(){
 float kind=floor(paint.a+.5);
 bool printFace=kind>=40.;
 vec3 N=printFace?vec3(0.,0.,1.):normalize(n);
 vec3 ray=p-eye;
 float d=length(ray);
 vec3 V=-ray/max(.001,d);
 vec2 uv=abs(N.y)>.7?p.xz:vec2(abs(N.x)>.7?p.z:p.x,p.y);
 if(abs(N.y)<.7)uv+=vec2(abs(N.x)>.7?p.x:p.z,abs(N.x)>.7?2.:1.)*vec2(.682,.83);
 vec4 a=texture2D(grit,uv*.316);
 vec4 b=texture2D(grit,uv*.937+vec2(.31,.67));
 vec4 c=texture2D(grit,uv*.142+vec2(.29,.77));
 float grain=b.b-.5;
 float dirt=(a.r-.5)*.62+(b.r-.5)*.38+(a.g-.5)*.27;
 vec3 albedo=paint.rgb;
 float ao=occ(N);
 float gloss=.0,wet=0.,grout=0.;
 float floorEdge=min(abs(p.x)-1.41,abs(p.z)-1.41);
 float edge=min(7.41-abs(p.x),min(14.41-p.z,p.z+1.41));
 edge=min(edge,-floorEdge);
 if(kind==1.){
  vec2 cell=p.xz/.606;
  vec2 id=floor(cell);
  float variation=texture2D(grit,(id+.5)/512.).a;
  grout=seam(cell,.011+.0016*d);
  vec4 stain=texture2D(grit,uv*vec2(.32,.53)+vec2(.24,.69));
  wet=smoothstep(.52,.635,.60*c.r+.40*stain.r+.135*(a.g-.5)+.072*grain);
  float scuff=texture2D(grit,uv*vec2(.13,2.51)).g;
  float stone=.94+.28*(variation-.5)+.54*dirt+.16*grain+.22*(scuff-.5);
  stone*=1.-.25*smoothstep(.56,.79,b.g*.65+a.r*.35);
  albedo*=stone*(1.-.44*grout)*(1.-.29*wet);
  ao*=.36+.64*smoothstep(-.05,.42,edge);
 }else if(kind==0.||kind==6.){
  // Exposed aggregate, runoff, chips and grime. All fixed to world coordinates.
  float streak=texture2D(grit,uv*vec2(2.63,.21)).r;
  float low=1.-smoothstep(.06,.84,p.y);
  float damp=smoothstep(.585,.74,.51*c.r+.33*a.r+.16*streak+.084*low+.19*grain);
  float chip=smoothstep(.744,.86,a.r*.57+b.g*.26+b.b*.17+.16*damp);
  albedo*=.977+.4*dirt+.25*grain+.18*(streak-.5)-.28*damp-.13*low;
  albedo=mix(albedo,vec3(.337,.316,.267)*(.72+.48*b.b),chip*.83);
  if(kind==6.){
   float joints=seam(p.xz/vec2(.76,1.22),.008+.001*d);
   albedo*=.78+.34*(c.r-.5)-.46*joints;
   ao*=.55+.45*smoothstep(.0,.47,edge);
  }else{
   ao*=.62+.38*smoothstep(0.,.31,min(p.y,3.-p.y));
   ao*=1.-.38*stroke(p.y-1.01,.115)-.27*stroke(p.y-.16,.135);
   if(abs(p.x)>1.4&&p.z>1.51)
    ao*=1.-.36*stroke(p.y-2.696,.335);
   if(p.z<-1.404)ao*=1.-.39*stroke(p.y-2.74,.256);
  }
 }else if(kind==10.){
  vec2 grid=vec2(uv.x+uv.y,uv.y-uv.x);
  albedo*=1.2+.44*a.g-.59*seam(grid/.042,.065);
  gloss=.26;
 }else if(kind==2.||kind==5.){
  float oxidized=smoothstep(.749,.866,.55*b.g+.28*a.r+.17*b.b+.095*(1.-smoothstep(0.,.48,p.y)));
  albedo*=.936+.25*dirt+.12*grain;
  if(kind==5.)albedo*=.64+.48*texture2D(grit,uv*vec2(.15,8.)).r;
  albedo=mix(albedo,vec3(.25,.135,.058),oxidized*.79);
  gloss=kind==2.?.15:.06;
 }
 vec3 cold=vec3(.865,1.,.946);
 vec3 rgb=vec3(0.);
 float diffuse=.0,shine=0.,fogLight=0.,power=0.;
 vec3 reflection=vec3(0.);
 vec2 ceiling=eye.xz+ray.xz*(1.239/max(.001,ray.y));
 vec2 mirror=eye.xz+ray.xz*(4.539/max(.001,-ray.y));
 mirror+=vec2(a.g+b.b-1.,a.b+b.g-1.)*(.052+.135*(1.-wet))*(1.+.075*d);
 // Inexpensive analytic falloff. Limit cross-wing spill through the concrete corner.
 for(int i=0;i<8;i++){
  vec4 f=lamps[i];
  if(kind==20.+float(i))power=f.w;
  vec3 L=f.xyz-p;
  bool wing=abs(f.x)>.2;
  vec2 local=wing?L.zx:L.xz;
  float strength=f.w;
  if(wing)strength*=1.-smoothstep(1.3,2.31,p.z);
  else if(f.z>1.)strength*=1.-smoothstep(1.29,2.41,abs(p.x));
  vec3 toLight=L*inversesqrt(dot(L,L)+.001);
  float ndl=max(0.,dot(N,toLight));
  float r2=sq(local.x)+sq(max(abs(local.y)-.46,0.))+.44*sq(L.y);
  float attenuation=1./(1.+.48*r2+.118*r2*r2);
  float irradiance=strength*attenuation;
  diffuse+=irradiance*(.23+1.21*ndl);
  float spec=sat(dot(reflect(-toLight,N),V));
  shine+=gloss*irradiance*pow(spec,18.);
  if(kind==1.){
   vec2 q=mirror-f.xz;
   vec2 delta=wing?q.yx:q;
   float blur=(.047+.061*(1.-wet))*(1.+.089*d);
   float match=1.-smoothstep(.5,1.4,length(vec2(delta.x,max(abs(delta.y)-.58,0.))));
   reflection+=wetSpec(delta,blur)*strength*match;
  }
  // Finite glow around a tube, cut off by foreground depth. The broad component
  // brightens only the smoke close to the fixture, not the entire corridor.
  if(ray.y>.16&&p.y>2.32){
   vec2 q=ceiling-f.xz;
   vec2 delta=wing?q.yx:q;
   float halo=sq(delta.x)+sq(max(0.,abs(delta.y)-.53));
   float glint=1./(1.+halo*26.);
   fogLight+=strength*(.58*glint+.26/(1.+halo*4.))*smoothstep(2.32,2.85,p.y);
  }
 }
 float indirect=.12+.072*sat(p.y*.42)+.024*(1.-sat(d*.1));
 float lit=indirect+diffuse*1.33;
 rgb=albedo*cold*lit*ao+shine*cold;
 if(kind==1.){
  float fresnel=.58+.42*pow(1.-sat(V.y),2.);
  rgb+=reflection*ao*fresnel*(1.01+.41*wet+.75*(b.g-.5)+.58*grain)*(1.-.75*grout);
 }
 if(kind==3.||kind==9.)rgb=paint.rgb*1.30;
 if(kind>=20.&&kind<28.)rgb=paint.rgb*(.09+power*1.72);
 if(printFace){
  vec3 ink=texture2D(graphic,n.xy).rgb;
  rgb=ink*paint.rgb;
  if(kind==40.)rgb*=mix(.82,.55,smoothstep(3.,11.,d));
  if(kind==41.)rgb*=.58;
  if(kind==44.)rgb*=signalGain;
 }
 // Red pilot lamps and a weak, cool spill over the route plan.
 float indicator=min(distance(p,vec3(-1.264,1.869,9.01)),distance(p,vec3(1.264,1.869,2.508)));
 rgb+=vec3(.33,.017,.005)/(1.+sq(indicator)*94.);
 if(p.z<-.95)rgb+=cold*.089/(1.+sq(p.x)*1.75+sq(p.y-2.36)*4.);
 float extinction=0.,swirl=0.;
 float base=layerBase-.21-.88*max(0.,layerDensity-.65);
 if(p.y>base-.52){
  for(int k=0;k<4;k++){
   vec3 at=mix(eye,p,(float(k)+.5)*.25);
   float eddy=texture2D(grit,at.xz*.169+vec2(t*.018+at.y*.16,-t*.011-at.y*.078)).r;
   float fold=texture2D(grit,at.xz*.233+vec2(-t*.023-at.y*.107,t*.012+at.y*.22)).g;
   float level=base+.85*(eddy-.5)+.37*(fold-.5);
   float density=smoothstep(level-.2,level+.23,at.y);
   extinction+=density*(1.52-.8*eddy+.35*fold);
   swirl+=density*(eddy*.275+fold*.15-.208);
  }
 }
 float alpha=1.-exp(-.245*d*layerDensity*extinction);
 float hazeMix=1.-exp(-d*haze*1.86);
 vec3 veil=vec3(.029,.043,.041);
 rgb=mix(rgb,veil,hazeMix);
 float lamp=step(20.,kind)*(1.-step(28.,kind));
 float safety=step(41.5,kind);
 vec3 smokeShade=vec3(.038,.049,.045)+cold*diffuse*.151+cold*swirl*.21;
 rgb=mix(rgb,smokeShade,alpha*(1.-.76*lamp-.84*safety));
 rgb+=cold*fogLight*(.66+.39*alpha+.28*swirl);
 // Centred pilot glow on the emergency unit's two heads.
 if(p.z<-.97&&abs(p.x)<.72&&p.y>2.18){
  float radius=length(vec2(abs(p.x)-.249,p.y-2.493));
  rgb+=vec3(.58,.64,.54)/(1.+79.*radius*radius);
 }
 rgb*=mix(1.,.53,smoothstep(4.,15.,d))+.19*safety*smoothstep(4.,15.,d);
 vec2 st=gl_FragCoord.xy/viewport-.5;
 rgb*=1.-.52*dot(st,st);
 gl_FragColor=vec4(max(vec3(0.),rgb),1.);
}`;

function wardBatch(items,signs){
 let count=0;
 for(const o of items)if(o.visible)count+=o.verts.length/6;
 const vertices=new Float32Array((count+6*signs.length)*10);
 let k=0;
 function add(list,color,kind){
  for(let j=0;j<list.length;j+=6){
   for(let i=0;i<6;i++)vertices[k++]=list[j+i];
   vertices[k++]=color[0];vertices[k++]=color[1];vertices[k++]=color[2];vertices[k++]=kind;
  }
 }
 for(const o of items)if(o.visible)add(o.verts,o.c,o.lamp===undefined?o.kind:20+o.lamp);
 for(const p of signs){
  const tag=p.guide?44:p.part==='lens'?43:p.part==='speaker'?42:p.wardInk?41:40;
  add(p.vertices,[1,1,1],tag);
 }
 return {vertices,count};
}

function createWardDisplay(gl){
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,wardVertex],[gl.FRAGMENT_SHADER,wardFragment]]){
  const sh=compile(type,src);
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const attr=['pos','normal','surface'].map(name=>gl.getAttribLocation(program,name));
 const u={};
 for(const name of ['vp','eye','viewport','t','layerBase','layerDensity','haze','graphic','grit','mask','lamps[0]','signalGain']){
  u[name]=gl.getUniformLocation(program,name);
 }
 const surfaceBuffer=gl.createBuffer(),grit=gl.createTexture(),mask=gl.createTexture();
 let lastScene=null,count=0;
 const lightData=new Float32Array(8*4);
 function upload(tex,size,data,repeat){
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
 }
 function build(){
  gl.activeTexture(gl.TEXTURE0);
  if(!lastScene){
   upload(grit,512,wardNoise(),true);
   // Neither the random choice nor the blinking state alters any fixed shape.
   upload(mask,1024,bakeWardAO(objects),false);
  }
  for(const p of posters)drawPrint(p,true);
  const batch=wardBatch(objects,posters);
  count=batch.count;
  gl.bufferData(gl.ARRAY_BUFFER,batch.vertices,gl.STATIC_DRAW);
  lastScene=objects;
 }
 function render(t,env,eyeX,eyeZ){
  // Bound fragment cost on high-DPI phones and foldables.
  const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
  const scale=Math.min(devicePixelRatio,1.5,Math.sqrt(1300000/(width*height)));
  const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
  try{
   gl.bindBuffer(gl.ARRAY_BUFFER,surfaceBuffer);
   if(lastScene!==objects)build();
   // Finish all Canvas2D texture transfers before starting the first frame.
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   gl.viewport(0,0,w,h);
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearDepth(1);
   gl.clearColor(.034,.042,.039,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(program);
   for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(attr[i]);
    gl.vertexAttribPointer(attr[i],i===2?4:3,gl.FLOAT,false,40,12*i);
   }
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,grit);gl.uniform1i(u.grit,1);
   gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,mask);gl.uniform1i(u.mask,2);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,printCache.get(floorMap));gl.uniform1i(u.graphic,0);
   const shake=cameraShake(t);
   // Project camera-relative coordinates. Translation comes from the same
   // eye uniform as reflections and smoke, including on a direct first load.
   const matrix=mult(perspective(1.12,w/h,.05,35),view(0,0,0,yaw+shake,pitch+shake));
   gl.uniformMatrix4fv(u.vp,false,matrix);
   gl.uniform3f(u.eye,eyeX,1.65,eyeZ);gl.uniform2f(u.viewport,w,h);
   gl.uniform1f(u.t,t);gl.uniform1f(u.haze,env.haze+.021*R/100);
   gl.uniform1f(u.layerBase,env.layerBase);gl.uniform1f(u.layerDensity,env.layerDensity);
   gl.uniform1f(u.signalGain,posters.find(p=>p.guide)?.gain??1);
   for(let i=0;i<fixtures.length;i++){
    const f=fixtures[i],j=i*4;
    lightData[j]=f.x;lightData[j+1]=f.y;lightData[j+2]=f.z;lightData[j+3]=env.powers[i];
   }
   gl.uniform4fv(u['lamps[0]'],lightData);
   gl.enable(gl.CULL_FACE);
   gl.drawArrays(gl.TRIANGLES,0,count);
   gl.disable(gl.CULL_FACE);
   for(let i=0;i<posters.length;i++){
    gl.bindTexture(gl.TEXTURE_2D,printCache.get(posters[i]));
    gl.drawArrays(gl.TRIANGLES,count+i*6,6);
   }
  }finally{
   // The other six rooms share this context when the CDN is unavailable.
   gl.activeTexture(gl.TEXTURE0);
   gl.disable(gl.CULL_FACE);
   for(const index of attr)if(index!==a&&index!==an)gl.disableVertexAttribArray(index);
   gl.useProgram(prog);
  }
 }
 return {render};
}
