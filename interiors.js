'use strict';
// World coordinates are metres. New trim never adds interaction or collision targets.
const finishes={
 // plaster, dado, stone, trim
 A05:[[.91,.822,.666],[.454,.302,.185],[.58,.487,.365],[.31,.185,.107]],
 A01:[[.835,.736,.599],[.31,.206,.154],[.503,.443,.369],[.204,.157,.124]],
 A02:[[.73,.756,.661],[.245,.36,.323],[.39,.472,.409],[.164,.257,.216]],
 A04:[[.644,.636,.565],[.359,.367,.345],[.448,.427,.401],[.819,.556,.155]],
 B02:[[.73,.701,.613],[.403,.265,.202],[.39,.399,.367],[.229,.166,.135]],
 B03:[[.754,.782,.735],[.249,.374,.408],[.433,.486,.494],[.15,.249,.258]]
};
function acrossHall(id,x,z){
 if(layouts[id])return z===0;
 if(id==='B06'||id==='A04')return x!==0;
 if(id==='B02')return z===-1.6||z===-1.5;
 if(id==='B03')return z===-5.5||z===1.5;
 if(id==='A02')return z===0;
 return id==='A05'?z<2:z===-.5;
}
function sign(x,y,z,w,h,copy,bg,fg,rot=0){
 const print=plate(x,y,z,w,h,copy,bg,fg,rot);
 print.wardInk=true;return print;
}
function emergencyHeads(x,z){
 const p=wardPaint;
 box(x,2.44,z,.38,.154,.13,p.trim,2);
 box(x,2.44,z+.064,.354,.13,.02,p.enamel,2);
 wardRod('z',x+.112,2.434,z+.08,.018,.009,[.2,.95,.33],3);
 for(const s of [-1,1]){
  wardRod('x',x+s*.201,2.486,z,.11,.016,p.steel);
  wardRod('z',x+s*.249,2.493,z+.044,.135,.081,p.trim);
  wardRod('z',x+s*.249,2.493,z+.115,.026,.07,[.87,.95,.81],3);
 }
}
function detector(x,z){
 const p=wardPaint;
 for(const [y,r,h,col] of [[2.979,.089,.035,p.enamel],[2.949,.072,.027,p.shadow],[2.928,.07,.018,p.enamel],[2.915,.059,.01,p.zinc]])
  wardRod('y',x,y,z,h,r,col,2,18);
 wardRod('y',x+.034,2.907,z,.009,.006,[1,.11,.06],9);
}
function services(axis,start,end,v,side=1){
 const p=wardPaint,L=end-start,m=(start+end)/2;
 const pt=(u,d=0)=>axis==='z'?[v+side*d,u]:[u,v+side*d];
 function rod(dir,u,y,d,len,r,c,n=10){
  const [x,z]=pt(u,d);wardRod(dir,x,y,z,len,r,c,2,n);
 }
 rod(axis,m,2.735,0,L,.045,p.pipe,16);
 for(const d of [.159,.245])rod(axis,m,2.81,d,L,.024,p.trim);
 for(let u=start+.59,j=0;u<end-.2;u+=1.87,j++){
  rod(axis,u,2.735,0,.063,.06,p.steel);
  rod('y',u,2.87,0,.274,.008,p.steel);
  rod(axis,u,2.81,.159,.043,.034,p.zinc);
  if(j%2===0){
   rod(axis==='z'?'x':'z',u,2.735,-.223,.46,.018,p.pipe);
   rod('y',u,2.685,-.45,.096,.022,p.brass);
   rod('y',u,2.615,-.45,.052,.009,p.pipe);
   for(const k of [-1,1])rod('y',u+k*.02,2.615,-.45,.06,.004,p.brass);
   rod('y',u,2.588,-.45,.012,.038,p.brass);
  }
 }
}
// Low wall protection follows the perimeter, with breaks at doorways and equipment.
function rail(axis,start,end,v,inward,c){
 // The rail runs along axis, while wallFace.axis is the fixed coordinate.
 const alongZ=axis==='z',normal=alongZ?'x':'z',p=wardPaint;
 function piece(u,offset,y,width,h,dep,color){
  box(alongZ?v+offset*inward:u,y,alongZ?u:v+offset*inward,alongZ?dep:width,h,alongZ?width:dep,color,2);
 }
 // Clip the backing, handrail and brackets together at each corridor opening.
 for(const {wallFace:w} of walls){
  if(!w||w.axis!==normal||w.v!==v||w.side!==inward)continue;
  const a=Math.max(start,w.a+.12),b=Math.min(end,w.b-.12),l=b-a;
  if(l<.2)continue;
  piece((a+b)/2,.12,.854,l,.142,.074,p.shadow);
  piece((a+b)/2,.203,.908,l,.061,.055,c);
  const spans=Math.ceil(l/1.45);
  for(let i=0;i<=spans;i++)piece(a+.09+(l-.18)*i/spans,.175,.856,.041,.14,.062,p.trim);
 }
}
// Shallow pilasters stand proud of the wall but inside the player's collision radius.
function post(x,z,axis,c,band){
 for(const [y,h,t,col] of [[1.5,3,.155,c],[.52,.909,.16,band],[.08,.16,.183,wardPaint.rubber],[1.02,.054,.168,band],[2.867,.265,.18,c]])
  box(x,y,z,axis==='z'?t:.227,h,axis==='z'?.227:t,col,0);
}
function sconce(x,z,s){
 const p=wardPaint;
 box(x,1.85,z,.049,.445,.185,p.rubber,2);
 box(x-s*.055,1.85,z,.087,.34,.118,[1,.775,.477],3);
 for(const d of [-.175,.175])box(x-s*.064,1.85+d,z,.12,.049,.155,p.brass,2);
 for(const d of [-.052,.052])box(x-s*.102,1.85,z+d,.011,.36,.01,p.brass,2);
}
function plant(x,y,z,r){
 const p=wardPaint;
 wardRod('y',x,y+.119,z,.237,r,[.69,.58,.458],2,24);
 wardRod('y',x,y+.226,z,.028,r*1.07,p.enamel,2,24);
 wardRod('y',x,y+.239,z,.012,r*.95,[.125,.088,.052],2);
 // Folded lanceolate leaves. Each curved ribbon has a lit front and a darker reverse.
 for(let i=0;i<23;i++){
  const a=i*2.4,cs=Math.cos(a),sn=Math.sin(a),h=.28+.365*((i*13)%23)/23;
  const verts=[],l=.41-.38*h+.047*Math.cos(i);
  function edge(k,j){
   const f=k/6,w=.035*Math.pow(Math.sin(Math.PI*f),.65),d=f*f*l;
   return [x+cs*d-sn*j*w,y+.24+h*(1.45*f-.59*f*f)-.42*w*Math.abs(j),z+sn*d+cs*j*w];
  }
  for(let k=0;k<6;k++)for(const j of [-1,1])for(const side of [-1,1]){
   const n=[cs*.72*side,.64*side,sn*.72*side];
   for(const a of (j*side===1?[0,2,1,1,2,3]:[0,1,2,1,3,2]))verts.push(...edge(k+(a>>1),j*(a%2)),...n);
  }
  objects.push({x,y:y+.55,z,w:.04,h:.5,d:.04,c:[.16+.06*Math.sin(i),.29+.1*Math.cos(i),.128],kind:2,visible:true,verts});
 }
}
function lobbyBoxes(x,z,side,cols,rows){
 const p=wardPaint,rot=-side*Math.PI/2;
 const width=.366*cols;
 box(x,1.431,z,.116,.209*rows+.062,width+.062,p.rubber,2);
 for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
  const u=z+side*(k-(cols-1)/2)*.366,y=1.43+(j-(rows-1)/2)*.209;
  const t=.41+.046*Math.sin(j*6+k*1.7);
  box(x-side*.067,y,u,.048,.198,.355,[t,t+.014,t-.063],13);
  box(x-side*.094,y+.044,u,.013,.039,.255,p.rubber,2);
  box(x-side*.103,y+.061,u,.022,.012,.263,p.steel,2);
  box(x-side*.095,y-.032,u-side*.047,.008,.051,.134,p.enamel,2);
  wardRod('x',x-side*.104,y-.039,u+side*.115,.027,.021,p.trim);
  box(x-side*.121,y-.039,u+side*.115,.01,.018,.005,p.rubber,2);
 }
 sign(x-side*.099,1.431+.1045*rows+.087,z,.4,.102,'信 件 箱','#383831','#e4dbb8',rot);
}
function homeTrim(){
 const p=wardPaint,wood=[.5,.31,.178];
 // Timber slats with narrow dark reveals, console and plant.
 box(-1.386,1.5,3.975,.052,2.99,2.97,[.163,.104,.069],5);
 for(let i=0;i<34;i++)box(-1.344,1.5,2.57+.085*i,.052,2.985,.062,[.52+.052*Math.sin(i*8),.315,.17],5);
 box(-1.297,.675,4.12,.205,.58,1.69,wood,5);
 box(-1.266,.986,4.12,.258,.046,1.75,[.81,.754,.614],2);
 for(let j=0;j<3;j++){
  box(-1.184,.699,3.58+j*.54,.034,.506,.527,[.659,.436,.243],5);
  box(-1.155,.847,3.58+j*.54,.036,.026,.16,p.brass,2);
 }
 plant(-1.217,1.01,3.72,.104);
 for(const i of [-1,1]){
  const x=i*1.34;
  box(x,2.898,4.48,.185,.201,4.90,[.774,.684,.558],0);
  box(x-i*.102,2.894,4.48,.017,.034,4.84,[1,.792,.468],3);
 }
 // Round, brass-framed ribbed feature on the opposite wall.
 wardRod('x',1.343,1.648,3.61,.098,.468,p.brass,2,48).roundBack=true;
 wardRod('x',1.287,1.648,3.61,.038,.436,[.44,.49,.47],12,48).roundBack=true;
 box(1.289,.89,3.59,.232,.06,1.45,wood,5);
 for(const z of [3.03,4.095])box(1.319,.493,z,.129,.74,.071,wood,5);
 sconce(1.356,4.715,1);sconce(1.356,2.56,1);
 // Bathroom ceramics, soap, drain and a toothbrush tumbler.
 for(const [x,h,c] of [[-3.735,.214,[.36,.55,.51]],[-2.767,.16,[.93,.85,.684]]]){
  wardRod('y',x,.905+h/2,-.551,h,.056,c,2,18);
  wardRod('y',x,.91+h,-.551,.026,.038,p.zinc);
  wardRod('y',x,.961+h,-.551,.075,.012,p.steel);
  wardRod('x',x+.026,1+h,-.551,.078,.012,p.steel);
 }
 wardRod('y',-3.25,.934,-.42,.021,.05,p.trim,2,24);
 for(let j=0;j<9;j++)wardRod('y',-2.55+.047*j,1.396,-.607,.546,.022,[.904,.812,.652],14);
 for(const h of [1.18,1.22])box(-2.36,h,-.579,.429,.016,.008,[.148,.361,.359],2);
 sign(-3,2.65,.386,.74,.166,'BATH','#392d23','#e7d3b0');
 // Entrance side. Narrow shoe cabinet recessed into the end wall.
 for(let j=0;j<5;j++){
  box(4.354,.195+j*.21,.24,.124,.194,1.568,wood,5);
  box(4.28,.212+j*.21,.24,.024,.017,.405,p.brass,2);
 }
 box(4.328,1.17,.24,.18,.063,1.63,p.enamel,2);plant(4.289,1.21,.18,.098);
}
function hotelTrim(){
 const p=wardPaint;
 for(const s of [-1,1]){
  for(const z of [1.28,3.968,6.82])post(s*1.343,z,'z',[.52,.357,.22],p.rubber);
  for(const z of [2.6,5.45])sconce(s*1.36,z,s);
  box(s*1.327,2.797,4.51,.19,.11,6.946,[.433,.252,.147],5);
  box(s*1.312,2.743,4.51,.198,.018,6.946,p.brass,2);
  // Raised wainscot panels and inlaid timber battens.
  for(let i=0;i<9;i++){
   const z=1.47+i*.74;
   box(s*1.359,.536,z,.05,.743,.68,[.39,.245,.155],5);
   for(const j of [-1,1])box(s*1.329,.536,z+j*.302,.012,.69,.018,p.brass,2);
  }
  for(const z of [-3.511,-1.728])post(s*5.826,z,'z',[.588,.42,.275],p.trim);
  sign(s*3.44,1.57,-4.881,.382,.196,s===1?'302':'301','#31271b','#e4cca2');
  box(s*3.45,1.892,-4.83,.36,.054,.133,[1,.804,.493],3);
 }
 for(const z of [1.25,3.972,6.81])box(0,2.91,z,2.822,.171,.189,[.409,.245,.132],5);
}
function elevatorTrim(){
 const p=wardPaint;
 lobbyBoxes(-1.334,3.7,-1,6,5);lobbyBoxes(1.334,3.49,1,5,5);
 for(const s of [-1,1])for(const z of [1.715,5.22])post(s*1.34,z,'z',p.trim,p.shadow);
 // Wide stone architrave and stainless fluting around the lift.
 for(const x of [5.755,8.253]){
  box(x,1.47,-4.28,.173,2.94,.245,[.368,.418,.371],15);
  box(x,1.465,-4.148,.043,2.93,.026,p.brass,2);
 }
 box(7,2.781,-4.27,2.42,.257,.168,[.418,.472,.425],15);
 for(let j=0;j<5;j++)box(7,.076,-4.075+.028*j,2.071,.022,.012,p.rubber,2);
 wardRod('z',5.6,1.518,-4.186,.028,.054,p.zinc,2,24);
 wardRod('z',5.6,1.518,-4.166,.019,.038,[1,.469,.077],9,24);
 for(const s of [-1,1]){
  box(7+s*1.06,1.163,-4.041,.022,2.214,.019,p.zinc,2);
  for(let j=0;j<7;j++)box(7+s*1.111,2.343+j*.014,-4.14,.082,.006,.019,p.rubber,2);
 }
 sign(5.23,1.742,-4.378,.451,.325,'3F','#283b36','#eceee0');
 sign(5.23,1.467,-4.378,.449,.15,'三　樓','#283b36','#eceee0');
 sign(2.879,1.537,-4.391,.493,.169,'安全梯','#234a43','#d8eeec');
 for(const y of [.735,2.014])box(4,y,-4.14,.902,.022,.093,p.steel,2);
 for(let j=0;j<4;j++){
  box(8.332,1.451,-3.81+.862*j,.179,2.89,.845,[.476,.549,.509],15);
  box(8.235,.816,-3.81+.862*j,.044,.055,.84,p.zinc,2);
 }
 box(8.267,.13,-2.416,.163,.247,3.68,p.rubber,2);
 detector(6.079,-1.44);
}
function hazard(x,z,axis,side){
 const v=axis==='z',p=wardPaint;
 post(x,z,axis,[.545,.526,.481],p.trim);
 for(let i=0;i<10;i++)box(x+(v?side*.089:0),.198+i*.103,z+(v?0:side*.089),v?.017:.204,.102,v?.204:.017,i%2?p.rubber:[.887,.585,.102],2);
}
function forkTrim(){
 const p=wardPaint;
 services('z',-1.39,7.46,-1.022,-1);services('x',-7.412,7.412,-1.093,-1);
 for(const s of [-1,1]){
  for(const z of [1.734,4.161,6.721])hazard(s*1.339,z,'z',-s);
  for(const x of [2.149,4.882,7.131]){
   hazard(x*s,-1.335,'x',1);
   box(x*s,2.894,0,.205,.198,2.832,[.47,.444,.395],6);
  }
  for(const j of [-1,1])rail('x',s<0?-7.51:1.7,s<0?-1.7:7.51,1.5*j,-j,p.steel);
  // Both wings use identical steel double leaves and surround.
  box(s*7.665,1.176,0,.026,2.318,.018,p.rubber,2);
  for(const j of [-1,1]){
   box(s*7.688,.183,j*.439,.071,.316,.842,p.trim,2);
   box(s*7.706,1.667,j*.489,.071,.573,.312,p.rubber,2);
   box(s*7.661,1.667,j*.489,.048,.525,.265,[.182,.244,.225],10);
  }
  box(s*1.322,2.285,4.17,.157,.254,.255,p.rubber,2);
  wardRod('x',s*1.212,2.284,4.17,.126,.076,[1,.112,.049],9);
 }
 wardHydrant(-1.403,2.946,Math.PI/2);
 sign(1.042,1.635,-1.394,.522,.362,'B1','#2c3231','#ffcb56');
}
function plantRoom(){
 const p=wardPaint;
 services('z',.18,7.417,-1.101,-1);services('x',-1.415,5.91,-2.556,-1);
 services('z',-6.922,-2.605,5.612,1);
 wardHydrant(1.401,3.165,-Math.PI/2);
 for(const s of [-1,1]){
  for(const z of [.55,4.25,6.955])post(s*1.341,z,'z',p.trim,[.434,.258,.157]);
  rail('z',4.415,6.827,1.5*s,-s,p.steel);
 }
 // The wall beside the map ends at x=3. Keep the exit passage clear.
 const x=1.856;
 box(x,1.407,-2.86,1.175,1.624,.119,p.shadow,2);
 box(x,1.407,-2.787,1.126,1.579,.048,[.425,.433,.416],2);
 for(let i=0;i<8;i++)box(x,.735+.033*i,-2.755,.92,.016,.027,p.trim,2);
 box(x+.434,1.371,-2.746,.052,.23,.04,p.rubber,2);
 sign(x,1.8,-2.753,.52,.133,'配 電 盤','#36413f','#e9e3cb');
 rail('z',-6.82,-3.259,3,1,p.brass);
}
function clinicTrim(){
 const p=wardPaint;
 services('x',-3.418,10.42,-6.574,-1);
 services('z',-5.661,2.91,5.117,1);
 wardServiceDoor(-1,4.401,501);wardServiceDoor(1,5.044,502);
 wardServiceDoor(1,-2.008,503,4);
 for(const s of [-1,1]){
  rail('z',5.83,7.81,1.5*s,-s,p.steel);
  rail('z',-3.832,-2.805,4+1.5*s,-s,p.steel);
  for(const x of [-2,9])rail('z',-9.81,-7.102,x+1.5*s,-s,p.steel);
 }
 for(const j of [-1,1]){
  rail('x',-3.254,2.21,-5.5+j*1.5,-j,p.steel);
  rail('x',5.742,10.247,-5.5+j*1.5,-j,p.steel);
 }
 for(const x of [-.322,2.057,5.937,7.211]){
  post(x,-6.826,'x',[.573,.667,.683],p.shadow);
  box(x,2.912,-5.5,.187,.177,2.81,p.trim,6);
 }
 wardHydrant(3.047,-6.898,0);
 detector(4.571,-3.491);
 sign(4.324,1.796,-6.884,1.445,.39,'←　防火區劃　→','#203d47','#f4f4e9');
 sign(1.036,1.654,.117,.486,.27,'5F','#233f4b','#e8ebe2');
 for(const x of [-2,9]){
  // Both doors have the same lighting, rating and hardware.
  sign(x-1.108,1.58,-9.875,.457,.149,'防火門','#2b464a','#e5ede8');
  box(x,2.687,-9.771,.75,.043,.161,p.trim,2);
  box(x,2.675,-9.683,.658,.036,.045,[.813,.964,1],3);
 }
}
function dressInterior(id,plan){
 const [top,base,stone,trim]=finishes[id];
 for(const o of objects){
  if(o.kind===1)o.c=stone;
  if(o.kind===0)o.c=o.h<1?base:top;
  if(o.kind===6)o.c=id==='A05'?[.794,.74,.613]:[.532,.55,.508];
  if(o.y===.08)o.c=wardPaint.rubber;
  if(o.y===1.02)o.c=trim;
 }
 const [x,z]=plan.map;
 emergencyHeads(x,z+.029);
 detector(.518,plan.spawn[1]-.919);
 if(layouts[id])return chapterShell(id,plan);
 ({A05:homeTrim,A01:hotelTrim,A02:elevatorTrim,A04:forkTrim,B02:plantRoom,B03:clinicTrim})[id]();
}
function finishDoor(x,z,steel){
 const p=wardPaint;
 const brass=steel?p.zinc:[.805,.605,.321];
 wardRod('z',x+.532,1.048,z+.208,.064,.067,p.rubber,2,24);
 wardRod('z',x+.532,1.048,z+.242,.041,.048,brass,2,24);
 wardRod('x',x+.468,1.048,z+.261,.184,.021,brass,2,14);
 for(const s of [-1,1]){
  box(x+s*.714,1.13,z+.164,.011,2.232,.031,p.rubber,2);
  if(!steel){
   box(x+s*.538,1.356,z+.158,.024,1.56,.02,[.43,.277,.154],5);
   box(x+s*.486,.372,z+.16,.024,.403,.02,[.32,.189,.091],5);
  }
 }
 if(steel){
  box(x,.187,z+.165,1.382,.237,.03,p.trim,13);
  box(x+.514,1.054,z+.17,.115,.289,.032,p.steel,13);
 }else{
  for(const y of [.171,.574])box(x,y,z+.16,.983,.021,.02,[.36,.218,.109],5);
  wardRod('z',x,1.524,z+.163,.021,.026,brass);
  wardRod('z',x,1.524,z+.176,.014,.014,p.rubber);
 }
}
function finishSafetyDoor(x,z){
 const p=wardPaint;
 for(const s of [-1,1]){
  box(x+s*.866,1.171,z+.071,.081,2.352,.108,p.shadow,2);
  box(x+s*.661,1.071,z+.131,.115,.136,.133,p.trim,2);
 }
 box(x,2.341,z+.073,1.777,.082,.112,p.trim,2);
 box(x,1.071,z+.194,1.312,.082,.067,p.zinc,13);
 box(x,.171,z+.084,1.607,.256,.02,p.trim,13);
 box(x,1.67,z+.09,.316,.516,.053,p.rubber,2);
 box(x,1.67,z+.123,.27,.471,.025,[.166,.227,.239],10);
}
function fireBarrier(caseBox){
 const p=wardPaint;
 for(const s of [-1,1]){
  box(s*1.173,1.209,0,.077,2.422,.263,p.trim,2);
  box(0,2.386,.11*s,2.356,.079,.068,p.trim,2);
  box(s*1.189,.042,0,.038,.071,.314,p.steel,2);
 }
 box(0,.012,0,2.344,.023,.215,p.zinc,2);
 sign(0,2.685,.116,.798,.21,'防 火 門','#712719','#f6dfc2');
 sign(0,2.685,-.116,.798,.21,'防 火 門','#712719','#f6dfc2',Math.PI);
 const begin=objects.length;
 box(-1.144,1.081,-.85,.073,.082,1.432,p.zinc,2);
 box(-1.159,.147,-.86,.047,.262,1.55,p.trim,2);
 box(-1.156,2.122,-.417,.059,.173,.311,p.steel,2);
 box(-1.16,1.681,-.98,.052,.525,.332,p.rubber,2);
 box(-1.125,1.681,-.98,.022,.492,.283,[.181,.242,.257],10);
 caseBox.c=[.756,.532,.307];caseBox.kind=14;
 for(const s of [-1,1]){
  box(-.78,.22,-1.35+s*.252,.079,.44,.009,[.879,.704,.481],2);
  for(const dx of [-.178,-.112]){
   box(-.78+dx,.253,-1.35+s*.26,.014,.111,.01,p.rubber,2);
   box(-.78+dx,.294,-1.35+s*.26,.041,.019,.01,p.rubber,2);
  }
  box(-.636,.216,-1.35+s*.26,.138,.118,.014,p.enamel,2);
  for(let i=0;i<10;i++)box(-.692+i*.011,.213,-1.35+s*.269,.003+i%2*.003,.073,.006,p.rubber,2);
 }
 box(-.78,.444,-1.35,.079,.011,.509,[.879,.704,.481],2);
 box(-.646,.455,-1.373,.129,.009,.17,p.enamel,2);
 for(let j=0;j<11;j++)box(-.697+.01*j,.461,-1.406,.004+.003*(j%2),.006,.068,p.rubber,2);
 box(-.646,.461,-1.327,.105,.006,.014,p.trim,2);
 box(-.498,.244,-1.296,.015,.178,.245,p.enamel,2);
 for(const z of [-1.342,-1.25]){
  box(-.486,.247,z,.01,.103,.022,p.rubber,2);
  box(-.486,.298,z,.01,.027,.046,p.rubber,2);
 }
 const open=objects.slice(begin);
 const end=objects.length;
 finishSafetyDoor(0,0);
 for(const o of objects.slice(end)){
  // The double-width leaf in the doorway has a wider frame than the far exit.
  if(Math.abs(o.x)>.85){
   const offset=.255*Math.sign(o.x);o.x+=offset;
   for(let k=0;k<o.verts.length;k+=6)o.verts[k]+=offset;
  }
 }
 for(const o of objects.slice(end))box(-o.x,o.y,-o.z,o.w,o.h,o.d,o.c,o.kind);
 const shut=objects.slice(end);
 for(const o of shut)o.visible=false;
 return ()=>{for(const o of open)o.visible=false;for(const o of shut)o.visible=true;};
}
