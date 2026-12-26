'use strict';
// Shared scene geometry for the Three.js and WebGL renderers (metres).
const testRoute=['A05','A01','A02','A04','B02','B03'];
const extraPlans={
 B06:{rects:[[-1.5,1.5,1.5,14.5],[-7.5,7.5,-1.5,1.5]],spawn:[0,13.35],
  doors:[[-7.31,0],[7.31,0]],lamps:[[0,10.45],[0,7.0],[0,3.5],[0,0],[-3.2,0],[3.2,0],[-6.2,0],[6.2,0]],
  map:[0,-1.36],paths:[[[0,13.35],[0,0],[-7.31,0]],[[0,0],[7.31,0]]],severity:.35},
 A05:{rects:[[-1.5,1.5,2,7],[-4.5,4.5,-1,2]],spawn:[0,5.6],
  doors:[[3,-.78]],lamps:[[0,4.6],[0,.6],[-3,.5],[3,.5]],map:[0,-.86],
  paths:[[[0,5.6],[0,.5],[3,.5],[3,-.65]]],labels:[[-3,-.7,'浴室']],severity:.045},
 A02:{rects:[[-1.5,1.5,1.5,7],[-1.5,8.5,-1.5,1.5],[2.5,8.5,-4.5,-1.5]],
  spawn:[0,5.7],doors:[[4,-4.25]],lamps:[[0,4.7],[0,0],[4,0],[7,0],[4,-3.15],[7,-3.15]],
  map:[0,-1.36],paths:[[[0,5.7],[0,0],[4,0],[4,-4.12]]],labels:[[7,-4.25,'電梯']],severity:.21},
 A04:{rects:[[-1.5,1.5,1.5,8],[-8,8,-1.5,1.5]],spawn:[0,6.6],
  doors:[[-7.8,0],[7.8,0]],lamps:[[0,5],[0,0],[-3.5,0],[3.5,0],[-7,0],[7,0]],map:[0,-1.36],
  paths:[[[0,6.6],[0,0],[-7.8,0]],[[0,0],[7.8,0]]],severity:.29}
};
const extraLevels={
 B06:{name:'會說話的出口',time:25,reason:'本關兩盞都是聲光型出口標示燈。常亮、無聲的那一側，避難方向的偵煙探測器已動作，燈具停止閃滅及音聲引導。一般型出口標示燈常亮，不能據此推斷門後有煙。'},
 A05:{name:'濕毛巾的誘惑',time:30,reason:'本關門外通道仍可通行，應立即離開。濕毛巾無法有效阻隔一氧化碳，去浴室找毛巾會耽誤逃生。'},
 A02:{name:'電梯還亮著',time:30,reason:'普通電梯即使還亮著，也可能停電受困。這裡的安全梯通往下層，沒有火煙，可由此往下、往外逃生。'},
 A04:{name:'煙從轉角湧出',time:30,reason:'本關另一邊有清楚可見的替代出口。不要穿越濃煙。若兩側都被火煙阻斷，應尋找相對安全的空間關門避難並打 119 求救。'}
};

let posters=[];
function poster(x,y,z,w,h,image,rot=0){
 const p={x,y,z,w,h,image,rot};posters.push(p);return p;
}
function plate(x,y,z,w,h,text,bg='#164c41',fg='#f8f9ec',rot=0){
 const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);
 const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
 g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(6,6,c.width-12,c.height-12);
 g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.floor(.63*c.height)+'px "Noto Sans TC",sans-serif';
 g.fillText(text,256,c.height*.53,466);return poster(x,y,z,w,h,c,rot);
}
function board(plan,id){
 const [x,z]=plan.map;
 box(x,1.61,z,1.40,.96,.07,[.15,.21,.21],2);
 box(x,1.61,z+.036,1.355,.913,.012,[.69,.73,.69],2);
 const p=poster(x,1.61,z+.045,1.32,.88,buildMap(plan,id));
 target(x,p.y,p.z,.55,'牆上貼著逃生避難平面圖。','查看逃生平面圖',showMap);
 return p;
}
function choice(x,y,z,r,thought,action,damage,kind){
 target(x,y,z,r,thought,action,()=>{
  if(damage)playCue(kind);
  complete(!damage,damage||[0,0,3],action);
 });
}
function home(){
 const oak=[.53,.37,.25],white=[.87,.87,.82],steel=[.54,.58,.58];
 // Recessed bathroom, porcelain basin, mirror, mixer and a striped towel.
 for(const x of [-4.18,-1.8])box(x,1.22,.29,.12,2.44,.22,oak,5,true);
 box(-2.99,2.39,.29,2.48,.12,.22,oak,5,true);
 box(-3,2.71,.29,3,.58,.14,colors.wall,0,true);
 box(-4.36,1.21,.29,.24,2.42,.14,colors.wall,0,true);
 box(-1.62,1.21,.29,.24,2.42,.14,colors.wall,0,true);
 box(-1.58,1.21,-.31,.16,2.42,1.13,colors.wall,0,true);
 box(-1.58,2.71,-.31,.16,.58,1.13,colors.wall,0,true);
 box(-3,1.25,-.86,2.34,2.50,.12,[.51,.63,.61],11);
 box(-3.25,1.58,-.765,1.01,.96,.07,steel,2);
 box(-3.25,1.58,-.72,.96,.91,.03,[.5,.63,.68],12);
 box(-3.25,2.15,-.66,.95,.045,.09,white,3);
 box(-3.25,.42,-.46,1.18,.82,.66,oak,5,true);
 for(const h of [.27,.61]){
  box(-3.25,h,-.113,1.12,.31,.035,[.62,.45,.31],5);
  box(-3.25,h+.05,-.079,.4,.023,.034,steel,2);
 }
 box(-3.25,.86,-.45,1.29,.08,.78,white,2);
 box(-3.25,.91,-.41,.78,.04,.41,[.46,.53,.53],2);
 for(const dx of [-.42,.42])box(-3.25+dx,.939,-.41,.07,.104,.53,white,2);
 for(const dz of [-.24,.24])box(-3.25,.935,-.41+dz,.83,.10,.06,white,2);
 box(-3.25,1.07,-.686,.065,.34,.06,steel,2);
 box(-3.25,1.22,-.564,.065,.06,.29,steel,2);
 box(-3.25,1.177,-.422,.059,.067,.05,steel,2);
 box(-2.36,1.69,-.69,.59,.035,.07,steel,2);
 for(let i=0;i<9;i++)box(-2.55+.047*i,1.41,-.63+.008*Math.cos(i*2),.048,.58,.064,[.82+.08*Math.cos(i*2),.78,.67],2);
 for(const y of [1.18,1.22])box(-2.36,y,-.581,.43,.018,.018,[.18,.4,.38],2);
 plate(-3,2.34,.414,.52,.175,'浴室','#594435');
 const towel=[6,26,16];
 choice(-2.36,1.44,-.55,.43,'要不要先去浴室找濕毛巾？','先找濕毛巾',towel,'water');
 choice(-3.25,1.31,-.15,.66,'水龍頭就在前面，要先弄濕毛巾嗎？','先找濕毛巾',towel,'water');
 const [x,z]=plans.A05.doors[0];door(x,z,false,false,false);
 plate(x,1.73,z+.20,.52,.18,'出入口','#493e36');
 choice(x,1.42,z+.24,.76,'現在外面還沒有煙，得趕快離開。','立即離開');
}
function liftLobby(){
 // Stainless steel split doors and a live floor indicator.
 const z=-4.25,steel=[.54,.57,.56],trim=[.23,.26,.26],x=7;
 box(x,1.2,z,2.36,2.4,.20,trim,2,true);
 for(const s of [-1,1]){
  box(x+s*.515,1.12,z+.111,1.016,2.24,.06,steel,13);
  box(x+s*1.107,1.15,z+.122,.111,2.3,.15,[.38,.42,.43],2);
  box(x+s*.484,1.10,z+.145,.87,.055,.012,[.31,.36,.34],2);
 }
 box(x,.035,z+.22,2.16,.06,.18,steel,2);
 box(x,2.52,z,.75,.25,.15,trim,2);
 plate(x,2.52,z+.08,.68,.21,'▼  03','#121915','#ffd272').backlit=true;
 box(x-.83,1.25,z+.165,.10,.12,.046,[.19,.22,.23],2);
 box(x-1.40,1.25,z,.23,.56,.115,steel,2);
 plate(x-1.40,1.25,z+.06,.16,.40,'▼','#161c1f','#ffc271').backlit=true;
 choice(x,1.39,z+.22,.95,'電梯還有電，好像能更快到一樓。','搭乘電梯',[8,24,15],'lift');
 choice(x-1.40,1.25,z+.081,.26,'電梯的按鈕還亮著。','搭乘電梯',[8,24,15],'lift');
 // Safety door built around an open vision panel. A solid invisible collision plane protects the stairwell.
 const cx=4,paint=[.25,.36,.34],rim=[.62,.64,.59];
 for(const dx of [-.77,.77])box(cx+dx,1.16,z,.10,2.32,.16,trim,2);
 box(cx,2.31,z,1.63,.075,.16,trim,2);
 for(const dx of [-.585,.585])box(cx+dx,1.13,z,.27,2.26,.105,paint,2);
 box(cx,.35,z,1.01,.70,.105,paint,2);box(cx,2.16,z,1.01,.20,.105,paint,2);
 for(const dx of [-.46,.46])box(cx+dx,1.38,z+.06,.037,1.42,.041,rim,2);
 for(const h of [.695,2.065])box(cx,h,z+.06,.95,.035,.041,rim,2);
 box(cx+.57,.99,z+.1,.21,.073,.105,steel,2);
 exitFixture(cx,-4.41);
 walls.push({x:cx,y:1.16,z,w:1.63,h:2.32,d:.17,visible:true});
 choice(cx,1.47,z+.18,.76,'安全梯裡沒有煙，樓梯往下。','進入安全梯');
 // Inset stair flight behind the vision panel, with a diagonal line of rails and lit landing.
 box(cx,1.4,-7.9,3,7,.15,[.64,.65,.6],0);
 for(const s of [-1,1])box(cx+s*1.47,1,-6.2,.1,6,3.55,[.52,.55,.53],0);
 box(cx,2.99,-6.2,3,.08,3.55,colors.ceil,6);
 tubeHousing(cx,-6.66,fixtures.length,false);
 for(let j=0;j<11;j++){
  const y=-j*.139,z0=-4.52-j*.31;
  box(cx,y-.09,z0,2.82,.18,.32,[.48,.51,.50],2);
  box(cx,y+.006,z0+.12,2.80,.014,.044,[.86,.76,.46],2);
  for(const s of [-1,1]){
   box(cx+s*.68,y+.46,z0,.032,.92,.032,steel,2);
   box(cx+s*.68,y+.92,z0,.048,.06,.32,steel,2);
  }
 }
 plate(cx,1.36,-7.80,1.5,.53,'↓  2F','#1c614d');
}
function smokeFork(){
 // Select at the threshold, before entering either wing. Both sides are marked on the static plan.
 badSide=Math.random()<.5?-1:1;
 for(const s of [-1,1]){
  const bad=s===badSide;
  for(const z of [-.93,.93])box(s*7.78,1.21,z,.10,2.42,.12,colors.frame,2);
  box(s*7.78,1.17,0,.085,2.34,1.76,[.25,.35,.31],2);
  box(s*7.68,1.05,0,.12,.085,1.58,[.58,.61,.6],2);
  exitFixture(s*7.91,0,-s*Math.PI/2);
  choice(s*2.42,1.55,0,.98,bad?'那邊都是黑煙，已看不見盡頭。':'這條路看得清楚，出口標示指向前方。','往這條走廊走',bad?[8,32,18]:null,'smoke');
 }
}
// World-space plume, shared by both renderers. The leading edge stays beyond the decision line.
function billow(i,t){
 const q=(i*.618034+t*(.105+.014*(i%4)))%1;
 return {x:badSide*(6.85-3.68*q),y:.38+(i%6)*.405+.39*q+.13*Math.sin(t*.9+i),z:Math.sin(i*1.61+t*.23)*.84,
  size:2.36+.66*q+.27*Math.cos(i),alpha:.86*Math.min(1,8*q,9*(1-q))};
}

// B06 uses the same equipment at both doors. Only the output state changes.
function wardJunction(){
 if(typeof furnishWard==="function")furnishWard();
 badSide=Math.random()<.5?-1:1;
 for(const s of [-1,1]){
  const good=s!==badSide;
  const x=s*7.31,rot=-s*Math.PI/2;
  const steel=[.66,.69,.67],edge=[.19,.26,.25];
  box(x,1.17,0,.105,2.34,1.71,edge,2,true);
  box(x-s*.072,1.14,0,.063,2.28,1.55,[.25,.39,.36],2);
  for(const j of [-1,1])box(x-s*.122,1.05,j*.59,.063,.16,.125,edge,2);
  box(x-s*.163,1.05,0,.047,.092,1.31,steel,2);
  box(x-s*.107,.15,0,.009,.235,1.52,steel,2);
  box(x-s*.12,2.12,-s*.46,.072,.091,.37,steel,2);
  box(x-s*.16,2.18,-s*.24,.028,.026,.42,edge,2);
  // Continuous handrails on the two walls stop before the door frames.
  for(const j of [-1,1]){
   box(4.32*s,.86,j*1.32,5.46,.085,.086,[.69,.57,.41],5);
   for(const n of [2.0,4.32,6.64])box(n*s,.80,j*1.34,.046,.11,.106,steel,2);
  }
  const lens=exitFixture(s*7.41,0,rot,true,good);
  if(good)guideSpeaker=lens.speaker;
  target(x-s*.20,1.44,0,.78,'標示燈旁有個喇叭。','穿過這道門',()=>{
   if(!good)playCue('smoke');
   complete(good,good?[0,0,3]:[0,30,18],good?'通過閃滅並播音的出口':'通過常亮無聲的出口');
  });
 }
}
