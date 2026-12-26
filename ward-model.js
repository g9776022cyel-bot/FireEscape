'use strict';
// B06. All dimensions refer to the collision plan, in metres.
// Decorative edges and pipes stay within the player's wall clearance.
const wardPaint={
 steel:[.51,.54,.53], zinc:[.72,.74,.71], rubber:[.075,.091,.089],
 enamel:[.76,.77,.71], green:[.205,.30,.273], shadow:[.105,.15,.143],
 pipe:[.54,.067,.041], brass:[.62,.43,.22], trim:[.38,.42,.405]
};

// Smooth, capped cylinders. X/Y/Z use cyclically permuted right-handed frames.
function wardRod(axis,x,y,z,length,r,c,kind=2,sides=12){
 const ax='xyz'.indexOf(axis),u=(ax+1)%3,v=(ax+2)%3;
 const verts=[],center=[x,y,z];
 function vertex(i,side,cap,rad=1){
  const t=i*Math.PI*2/sides,cs=Math.cos(t),sn=Math.sin(t);
  let pos=[...center],n=[0,0,0];
  pos[ax]+=side*length*.5;pos[u]+=r*rad*cs;pos[v]+=r*rad*sn;
  if(cap)n[ax]=side;
  else{n[u]=cs;n[v]=sn;}
  verts.push(...pos,...n);
 }
 for(let i=0;i<sides;i++){
  vertex(i,-1);vertex(i+1,-1);vertex(i+1,1);
  vertex(i,-1);vertex(i+1,1);vertex(i,1);
  for(const end of [-1,1]){
   vertex(i,end,true,0);vertex(i,end,true);vertex(i+end,end,true);
  }
 }
 const size=[2*r,2*r,2*r];size[ax]=length;
 const o={x,y,z,w:size[0],h:size[1],d:size[2],verts,kind,c,visible:true};
 objects.push(o);return o;
}
function tubeHousing(x,z,i,cross=x!==0){
 const p=wardPaint;
 const block=(y,w,h,d,c)=>box(x,y,z,cross?d:w,h,cross?w:d,c,2);
 block(2.975,.32,.05,1.29,p.trim);
 block(2.939,.285,.03,1.25,p.enamel);
 for(const s of [-1,1]){
  const end=s*.617;
  box(x+(cross?end:0),2.899,z+(cross?0:end),cross?.036:.26,.09,cross?.26:.036,p.steel,2);
  const dx=cross?0:s*.074,dz=cross?s*.074:0;
  const tube=wardRod(cross?'x':'z',x+dx,2.889,z+dz,1.205,.026,[.9,1,.965],7,10);
  tube.lamp=i;
 }
 fixtures.push({x,y:2.889,z,index:i,cross});
}

// A shallow, wall-mounted cabinet. Wall normal points towards the corridor.
function wardHydrant(x,z,rot){
 const p=wardPaint,c=Math.round(Math.cos(rot)),s=Math.round(Math.sin(rot));
 function local(u,v){return [x+c*u+s*v,z-s*u+c*v];}
 function part(u,y,v,w,h,d,col){
  const [X,Z]=local(u,v);
  box(X,y,Z,c?w:d,h,c?d:w,col,2);
 }
 function disc(u,y,v,r,h,col,kind){
  const [X,Z]=local(u,v);
  wardRod(c?'z':'x',X,y,Z,h,r,col,kind,20);
 }
 const red=[.64,.052,.035],dark=[.28,.021,.013];
 part(0,1.036,.029,.756,1.46,.095,p.rubber);
 part(0,1.036,.066,.726,1.438,.076,red);
 part(0,.854,.106,.661,1.01,.012,dark);
 part(0,.854,.114,.648,.996,.011,red);
 part(.264,.87,.123,.052,.141,.012,p.steel);
 part(.263,.87,.145,.017,.106,.036,p.zinc);
 for(const y of [.48,1.24])part(-.324,y,.117,.018,.088,.014,p.trim);
 disc(-.182,1.555,.11,.121,.022,dark);
 disc(-.182,1.555,.125,.106,.029,red);
 for(let i=-3;i<=3;i++)part(-.182,1.555+i*.018,.141,.128-.006*i*i,.006,.004,dark);
 disc(.172,1.552,.113,.116,.024,p.zinc);
 disc(.172,1.552,.127,.102,.018,red);
 disc(.172,1.552,.143,.061,.018,dark);
 disc(.172,1.552,.15,.049,.012,[.84,.20,.105]);
 disc(0,1.869,.058,.081,.096,p.rubber);
 disc(0,1.869,.109,.067,.049,[1,.065,.025],9);
 disc(0,1.869,.136,.047,.018,[1,.23,.09],9);
 const [X,Z]=local(0,.121);
 const label=plate(X,.961,Z,.401,.132,'消防栓','#ab1c12','#fbeadb',rot);
 label.wardInk=true;
}

// Non-interactive service rooms have inset wired glass and numbered plaques.
// Only the two exits carry pictograms, speakers and panic bars.
function wardServiceDoor(s,z,num,center=0){
 const p=wardPaint;
 function panel(u,y,offset,w,h,depth,col,kind=2){
  box(center+s*(1.41-offset),y,z+s*u,depth,h,w,col,kind);
 }
 panel(0,1.115,.035,1.21,2.23,.076,p.trim);
 panel(0,1.09,.077,1.081,2.18,.02,p.rubber);
 panel(0,1.079,.089,1.044,2.14,.012,p.green);
 for(const i of [-1,1]){
  panel(.56*i,1.108,.088,.054,2.213,.044,p.shadow);
  panel(.594*i,1.108,.071,.014,2.213,.05,p.steel);
 }
 panel(0,2.195,.089,1.14,.047,.048,p.shadow);
 panel(-.262,1.649,.102,.29,.54,.017,p.rubber);
 panel(-.262,1.649,.113,.252,.502,.01,[.127,.176,.168],10);
 panel(.379,1.048,.099,.086,.207,.012,p.trim);
 wardRod('x',center+s*1.28,1.05,z+s*.38,.073,.025,p.steel);
 wardRod('z',center+s*1.248,1.05,z+s*.316,.142,.017,p.zinc);
 panel(0,.327,.099,.59,.234,.008,p.shadow);
 for(let j=0;j<8;j++)panel(0,.23+j*.027,.108,.566,.013,.018,p.green);
 panel(0,2.363,.044,.346,.139,.039,p.shadow);
 const sign=plate(center+s*1.342,2.363,z,.313,.113,String(num),'#d3d5c6','#232f2c',-s*Math.PI/2);
 sign.wardInk=true;
}

function furnishWard(){
 const p=wardPaint;
 // Replace the bright plaster dado and trims of the base kit.
 for(const o of objects){
  if(o.kind===1)o.c=[.385,.421,.410];
  if(o.kind===6)o.c=[.456,.469,.432];
  if(o.kind===0)o.c=o.h<1?[.228,.305,.28]:[.735,.718,.643];
  if(o.y===.08)o.c=p.rubber;
  if(o.y===1.02)o.c=p.shadow;
 }
 for(const s of [-1,1]){
  [3.76,7.75,11.84].forEach((z,i)=>wardServiceDoor(s,z,601+i*2+(s>0?1:0)));
  for(const z of [1.62,5.68,9.76,13.82]){
   box(s*1.343,1.48,z,.151,2.96,.202,[.455,.47,.423],0);
   box(s*1.332,.076,z,.158,.152,.218,p.rubber,2);
  }
  // Conduits turn the corner with the tee.
  wardRod('x',s*4.19,2.73,-1.189,6.48,.044,p.pipe);
  wardRod('x',s*4.19,2.809,1.175,6.48,.032,p.steel);
  for(const x of [1.95,3.95,5.95]){
   wardRod('x',s*x,2.73,-1.189,.061,.058,p.steel);
   wardRod('y',s*x,2.869,-1.189,.26,.009,p.zinc);
  }
  // Side corridor handrails have brackets and a shadowed wall plate.
  for(const j of [-1,1]){
   box(s*4.33,.861,j*1.388,5.57,.153,.043,p.shadow,2);
   for(const x of [2.66,4.28,5.9]){
    box(s*x,2.87,j*1.366,.215,.26,.12,p.trim,0);
   }
  }
  // Service access panels, each with a lock, grille and lower kickplate.
  for(const x of [3.35,5.22]){
   box(s*x,1.62,-1.367,.832,1.01,.086,p.shadow,2);
   box(s*x,1.62,-1.316,.803,.983,.028,[.47,.5,.456],2);
   for(let i=0;i<6;i++)box(s*x,1.237+i*.027,-1.298,.588,.011,.012,p.trim,2);
   wardRod('z',s*x+.317,1.67,-1.293,.02,.023,p.rubber);
  }
 }
 wardHydrant(-1.403,9.01,Math.PI/2);
 wardHydrant(1.403,2.508,-Math.PI/2);
 // Run the main across the T, join the conduit to the ceiling and terminate
 // the service pipes against walls instead of in free space.
 wardRod('x',0,2.73,-1.189,2.025,.044,p.pipe);
 wardRod('z',-.997,2.73,-1.189,.155,.066,p.pipe);
 wardRod('y',-1.232,2.797,-.957,.423,.029,p.steel);
 for(const x of [1.108,1.202,1.296])wardRod('y',x,2.845,1.106,.325,.028,p.trim);
 for(const s of [-1,1]){
  wardRod('y',s*1.031,2.90,1.175,.206,.032,p.steel);
  wardRod('x',s*7.387,2.73,-1.189,.058,.082,p.trim);
  wardRod('x',s*7.387,2.809,1.175,.058,.065,p.trim);
 }
 // Segmented soffit, expansion joints and pipe hangers.
 for(const z of [1.62,5.68,9.76,13.82]){
  box(0,2.911,z,2.82,.188,.202,[.383,.405,.383],6);
 }
 wardRod('z',-.997,2.73,6.634,15.74,.053,p.pipe,2,16);
 wardRod('z',-1.232,2.592,6.72,15.41,.029,p.steel);
 for(const x of [1.108,1.202,1.296])wardRod('z',x,2.691,7.788,13.405,.028,p.trim);
 for(let z=1.94;z<14.4;z+=1.98){
  wardRod('z',-.997,2.73,z,.052,.065,p.steel);
  wardRod('z',-.997,2.73,z+.138,.068,.064,p.pipe);
  wardRod('y',-.997,2.866,z,.268,.007,p.steel);
  box(1.197,2.642,z,.412,.032,.047,p.steel,2);
  wardRod('y',1.046,2.813,z,.36,.009,p.steel);
 }
 // Pendant sprinklers, with a short branch off the main.
 for(const z of [2.79,6.26,9.045,12.63]){
  wardRod('x',-.723,2.73,z,.565,.021,p.pipe);
  wardRod('y',-.444,2.704,z,.101,.026,p.brass);
  for(const x of [-.464,-.424])wardRod('y',x,2.633,z,.047,.004,p.brass);
  wardRod('y',-.444,2.632,z,.047,.007,p.pipe);
  wardRod('y',-.444,2.607,z,.011,.04,p.brass);
 }
 // Disc detectors with a vent ring and status indicator.
 for(const [x,z] of [[.417,4.82],[.417,11.42],[-2.16,.32],[2.16,.32]]){
  for(const [y,r,h,col] of [[2.979,.089,.035,p.enamel],[2.949,.072,.027,p.shadow],[2.928,.07,.018,p.enamel],[2.915,.059,.01,p.zinc]])
   wardRod('y',x,y,z,h,r,col,2,20);
  wardRod('y',x+.034,2.907,z,.009,.006,[1,.11,.06],9);
 }
 // Twin emergency heads and a location stencil beside the evacuation plan.
 box(0,2.44,-1.328,.38,.154,.147,p.steel,2);
 box(0,2.44,-1.25,.34,.126,.02,p.trim,2);
 wardRod('z',.126,2.434,-1.235,.018,.009,[.2,.95,.33],3);
 for(const s of [-1,1]){
  wardRod('x',s*.201,2.486,-1.328,.11,.016,p.steel);
  wardRod('z',s*.249,2.493,-1.289,.135,.081,p.trim);
  wardRod('z',s*.249,2.493,-1.215,.025,.07,[.87,.95,.81],3);
 }
 const stencil=plate(1.018,1.659,-1.401,.36,.237,'6F','#344b43','#dadbd0');
 stencil.wardInk=true;
}
