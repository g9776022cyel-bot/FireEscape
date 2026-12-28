'use strict';
// Order in the lobby is independent of material IDs in the renderer.
const pools=[['A01','A02','A03','A04'],['B01','B02','B03','B04','B05','B06','B07'],['C01','C02','C03','C04'],['D01','D02']];
const allScenes=['A05',...pools.flat()];
function challenge(random=Math.random){
 const draw=(pool,n)=>{
  const deck=pool.slice(),picks=[];
  while(picks.length<n)picks.push(deck.splice(Math.floor(random()*deck.length),1)[0]);
  return picks;
 };
 return ['A05',...pools.flatMap((pool,i)=>draw(pool,[2,4,2,1][i]))];
}
function timeLimit(id){
 if(run.length===10&&state!=='preview'&&!id.startsWith('D'))return {A:30,B:25,C:20}[id[0]];
 return levels[id].time;
}
const chapterData={
 A03:['往上或往下',30,.10,'本關下方無煙且通往一樓。路線安全時往下、往外逃生，屋頂沒有避難設施。'],
 B01:['樓梯下方冒煙',25,.25,'煙正從樓梯下方上升，不要硬闖或盲目往上。改走已確認無煙的同層通道，通過後關門。'],
 B04:['被推車擋住的出口',25,.30,'推車已卡死，旁邊還有煙。不要為了搬重物或鑽過縫隙耽誤撤離，另一個出口暢通無煙。'],
 B05:['火源旁的捷徑',25,.32,'近門旁的沙發正在燃燒，高熱與濃煙會讓人無法通過。本關可繞走無火煙的遠門。'],
 B07:['停車場的兩個出口',25,.35,'這條車道已被車火和濃煙封住。另側人行安全梯仍無煙，應依現場狀況選路。'],
 C01:['看得到的出口',20,.39,'看見出口燈，不代表能安全抵達。近門前已有濃煙，改走較遠但無煙的通道。'],
 C02:['兩個安全梯',20,.41,'敞開的安全梯門後有煙上升。應確認梯內沒有火煙再進入，通過後順手關門。'],
 C03:['安全梯被煙封住',20,.41,'下方已被煙封住，往上只通到屋頂。從同層無煙通道找另一座可用的安全梯。'],
 C04:['浴室不是避難所',20,.42,'浴室沒有外窗，塑膠門也難以阻擋火煙。有水不能防止吸入毒煙，本關應走無煙連通走廊。'],
 D01:['陽台上的緩降機',45,.26,'本關一般逃生路線與相對安全的待援空間都無法使用，緩降機和下方淨空已確認。依序掛、丟、套、束、推，實際操作須依設備說明與訓練。徒手攀爬可能致命，重傷脫出僅為遊戲結果。'],
 D02:['沒有一條路可以走',30,.28,'一扇門外是濃煙，另一扇門外有火，開任一扇都會失去防護。本關兩門關閉，室內尚無火煙，也已向 119 報明位置，應關門待援。真實救援沒有固定倒數。']
};
// Non-exit features still appear on the floor plan, but never get a green exit bar.
const landmarks={A03:1,C03:1,B07:0,C04:0,D01:0};
// The overhead map, meshes, collision edges and route markers all use these footprints.
// Each return at the ends of the cross aisle can be a different depth and width.
function landing(left,right,ld,rd,height=6,lw=3,rw=3,half=1.5){
 const spawn=[0,height-1],rects=[[-1.5,1.5,half,height],[left-lw/2,right+rw/2,-half,half]];
 const lamps=[[0,height-1.3],[0,0],[left,0],[right,0]],doors=[],paths=[[spawn,[0,0]]];
 for(const [x,d,w] of [[left,ld,lw],[right,rd,rw]]){
  if(d>0){
   rects.push([x-w/2,x+w/2,-half-d,-half]);
   if(d>=2)lamps.push([x,-half-d*.57]);
  }
  const end=[x,-half-d+.23];
  doors.push(end);paths.push([[0,0],[x,0],end]);
 }
 return {rects,spawn,doors,lamps,paths,map:[0,-half+.14],half};
}
const layouts={
 A03:landing(-2.5,2.5,3,3,5),
 B01:landing(-3,4,3,4,5.5),
 B04:landing(-4,4,2,2,6,3,3,2),
 B05:landing(-3,5.5,1,4,5.5,3,3,2),
 B07:landing(-4.5,4,5.5,2,6,5,3,2.5),
 C01:landing(-3,5.5,2,5,5),
 C02:landing(-4,4,4,4,5),
 C03:landing(-4,3.5,2,3,5,3,4),
 C04:landing(-3,4,1.5,4,5,3,3,2),
 D01:landing(-2.5,2.5,0,0,5,3,3,2),
 D02:landing(-2.5,2.5,0,0,5,3,3,2)
};
for(const [id,[name,time,severity,reason]] of Object.entries(chapterData)){
 const plan=layouts[id];plan.severity=severity;
 if(id==='C04')plan.lamps.push([-3,-2.65]);
 extraPlans[id]=plan;extraLevels[id]={name,time,reason};
 const color={A03:[.27,.39,.38],B01:[.31,.35,.39],B04:[.32,.42,.42],B05:[.45,.28,.17],B07:[.37,.31,.18],
 C01:[.27,.3,.35],C02:[.23,.36,.31],C03:[.32,.32,.41],C04:[.38,.32,.22],D01:[.24,.31,.35],D02:[.28,.33,.32]}[id];
 const warm=id==='B05'||id==='C04'||id==='D02';
 finishes[id]=[warm?[.83,.75,.624]:[.71,.738,.70],color,warm?[.52,.42,.35]:[.423,.458,.43],color.map(v=>v*.64)];
}
layouts.A03.doorNames=['1F 下行','RF 上行'];
layouts.A03.paths.pop();
layouts.B01.doorNames=['下行梯','連通走廊'];
layouts.B07.doorNames=['車道','安全梯'];
layouts.B07.paths.splice(1,1);
layouts.C02.doorNames=['西梯','東梯'];
layouts.C03.doorNames=['連通走廊','上行梯'];
layouts.C03.doors[1][0]=4.5;
layouts.C03.paths.pop();
layouts.C03.labels=[[2.45,-4.3,'下行']];
layouts.C03.paths.push([[0,0],[2.5,0],[2.5,-4.27]]);
layouts.C04.doorNames=['浴室','安全梯'];
layouts.C04.paths.splice(1,1);
layouts.D01.doorNames=['外牆','緩降機'];
layouts.D01.paths.splice(1,1);
layouts.D02.doorNames=['西門','東門'];
const dark=[.095,.115,.12],nickel=[.63,.676,.66],amber=[.94,.58,.12],bone=[.82,.826,.76];
let localHazard=null,evacStep=0,rigParts=[],rescueKit=null,cinema=null;
// These cavities are below the floor. Only the decision landing is walkable.
function stairVoid(id,x,z){
 return z< -1.5&&((id==='A03'||id==='B01')&&x<0||id==='C03'&&x>0||id==='C02'&&x*badSide>0);
}
function chapterShell(id,plan){
 const p=wardPaint,h=plan.half,depth=plan.spawn[1],west=plan.rects[1][0],east=plan.rects[1][1];
 services('z',-h+.38,depth+.91,-1.06,1);
 services('x',west+.1,east-.1,h-.4,-1);
 for(const s of [-1,1]){
  rail('z',h+.36,depth+.55,1.5*s,-s,p.steel);
  post(s*1.34,h+.19,'z',p.trim,finishes[id][1]);
 }
 wardHydrant(1.406,h+(depth+1-h)*.53,-Math.PI/2);
 // A room code fixed to the map wall, outside the map's selectable area.
 const code={A03:'03',B01:'06',B04:'05',B05:'08',B07:'B2',C01:'12',C02:'09',C03:'07',C04:'11',D01:'04',D02:'06'}[id];
 sign(-1.395,1.76,h+.84,.48,.365,code,'#223934','#eee7cf',Math.PI/2);
 sign(-1.395,1.51,h+.84,.48,.121,'F L O O R','#223934','#eee7cf',Math.PI/2);
 for(const s of [-1,1]){
  const a=s<0?west+.26:1.74,b=s<0?-1.74:east-.26;
  rail('x',a,b,h,-1,id==='B05'||id==='D02'?p.brass:p.steel);
 }
}
function steelExit(x,z,label='安全梯',lit=true){
 const p=wardPaint;
 box(x,1.17,z,1.75,2.34,.13,[.22,.33,.302],2,true);
 finishSafetyDoor(x,z);
 for(const s of [-1,1]){
  box(x+s*.751,1.164,z+.085,.02,2.29,.03,p.rubber,2);
  box(x-.67,1.08+s*.79,z+.098,.059,.136,.05,p.steel,2);
 }
 box(x+.443,2.15,z+.107,.39,.113,.081,p.zinc,13);
 box(x+.27,2.215,z+.136,.416,.035,.052,p.trim,2);
 if(label)sign(x,.72,z+.075,.59,.16,label,'#183d36','#edead6');
 if(lit)exitFixture(x,z-.137);
}
// Sloped sections keep their rail profile in both renderers.
function beam(x1,y1,z1,x2,y2,z2,r,c,kind=2){
 const len=Math.hypot(x2-x1,y2-y1,z2-z1),o=wardRod('y',0,0,0,len,r,c,kind,10);
 const sn=(x2-x1)/len,cs=(y2-y1)/len,sv=(z2-z1)/len;
 const a=1/(1+cs);
 o.x=(x1+x2)/2;o.y=(y1+y2)/2;o.z=(z1+z2)/2;
 o.w=Math.abs(x2-x1)+2*r;o.d=Math.abs(z2-z1)+2*r;o.h=Math.abs(y2-y1)+2*r;
 for(let i=0;i<o.verts.length;i+=3){
  const [x,y,z]=o.verts.slice(i,i+3),pos=i%6===0;
  o.verts[i]=x*(1-a*sn*sn)+y*sn-z*a*sn*sv+(pos?o.x:0);
  o.verts[i+1]=-x*sn+y*cs-z*sv+(pos?o.y:0);
  o.verts[i+2]=-x*a*sv*sn+y*sv+z*(1-a*sv*sv)+(pos?o.z:0);
 }
 return o;
}
function flight(x,z,up,width=2.45,steps=9){
 const step=.294,rise=up?.153:-.153,far=z-step*steps,base=steps*rise;
 for(let i=0;i<steps;i++){
  const y=(i+1)*rise,d=z-(i+.5)*step;
  box(x,y-.102,d,width,.204,step,[.49,.5,.467],2);
  box(x,y+.005,d+.111,width,.012,.062,i===0||i===steps-1?amber:nickel,2);
  // The near nosing is occluded by the preceding tread when looking down.
  // Recessed slip strips on the far half keep every step legible from the landing.
  if(!up){
   box(x,y+.004,d-.103,width*.945,.009,.045,[.267,.303,.282],3);
   box(x,y+.004,d-.065,width*.945,.009,.021,dark,2);
  }
  box(x,y+.005,d+.062,width,.012,.019,dark,2);
 }
 for(const side of [-1,1]){
  const u=x+side*(width/2-.065);
  for(let i=0;i<steps;i+=2)wardRod('y',u,.455+rise*(i+1),z-step*(i+.5),.91,.022,nickel);
  for(const h of [.52,.948])beam(u,h+rise,z-.035,u,h+base,far+.04,h>.6?.043:.018,h>.6?nickel:dark);
  box(x+side*(width/2+.08),-.66,(z+far)/2,.16,1.68,z-far,dark,2);
 }
 box(x,base-.12,far-.166,width,.24,.355,[.38,.4,.38],2);
 box(x,-.75,far-.26,width,1.7,.18,[.27,.35,.32],0);
 box(x,1.4,far-.208,width-.12,2.72,.085,[.351,.423,.383],0);
 for(const j of [-1,1])box(x+j*(width*.5-.14),1.52,far-.154,.061,2.77,.055,dark,2);
 box(x,up?2.225:1.648,far-.122,1.274,.54,.073,dark,2);
 sign(x,up?2.225:1.648,far-.081,1.208,.484,up?'↑  RF　屋頂':'↓  1F　出口','#154239','#f0f4df').backlit=!up;
 // The stair path is selected here, before the first riser.
 box(x,.007,z+.064,width,.014,.098,amber,2);
}
function plume(x,z,style='smoke'){
 localHazard={x,z,style};
 for(let i=0;i<48;i++)puffs.push({x:x+.83*Math.sin(i*2.4),y:.14+i%8*.32,z:z+.26*Math.cos(i*1.7),size:.18,seed:i/48});
}
function stairChapters(id){
 if(id==='A03'){
  flight(-2.5,-1.5,false);flight(2.5,-1.5,true);
  choice(-2.5,1.19,-1.8,1.06,'往下的樓梯沒有煙，通往一樓。','下樓');
  choice(2.5,1.21,-1.8,1.06,'這段往上，只看到屋頂的標示。','上樓',[8,20,15],'smoke');
 }else if(id==='B01'){
  flight(-3,-1.5,false);plume(-3,-2.21);
  steelExit(4,-5.27,'連通走廊');
  choice(-3,1.22,-1.78,1.04,'煙正從下面湧上來。','繼續下樓',[12,38,20],'smoke');
  choice(4,1.48,-5,.88,'同層走廊沒有煙，還有另一條路。','離開樓梯間');
 }else{
  steelExit(-4,-3.27,'連通走廊');
  flight(2.5,-1.5,false,1.86);flight(4.5,-1.5,true,1.86);
  plume(2.5,-2.18);
  target(2.5,1.19,-1.74,.91,'下方被煙封住了。','',()=>{});
  choice(4.5,1.19,-1.74,.94,'往上只通到屋頂。','繼續往上',[12,41,22],'smoke');
  choice(-4,1.47,-3,.84,'這裡能通到同層的另一座樓梯。','往同層替代路線');
 }
}

// Housekeeping cart. The body is a collider, while its wheels and linen are visual trim.
function trolley(x,z){
 const p=wardPaint;
 box(x,.705,z,2.188,.937,.904,[.25,.375,.39],2,true);
 for(const j of [-1,1]){
  const u=x+j*1.036;
  for(const k of [-1,1]){
   wardRod('y',u,.814,z+k*.433,1.296,.031,nickel);
   wardRod('z',u,.131,z+k*.363,.12,.125,p.rubber,2,18);
   wardRod('z',u,.131,z+k*.363+.065,.034,.071,nickel,2,18);
   box(u,.239,z+k*.351,.085,.22,.09,p.steel,13);
  }
  wardRod('z',u,1.452,z,.876,.035,nickel);
  box(x+j*.53,.719,z+.46,.984,.858,.048,[.356,.489,.494],2);
  box(x+j*.484,1,z+.496,.39,.037,.046,p.zinc,13);
 }
 for(const y of [.283,1.183])box(x,y,z,2.24,.075,.995,p.rubber,2);
 for(let i=0;i<4;i++){
  box(x-.492,1.278+i*.105,z,.851-(i%2)*.054,.106,.725,i%2?bone:[.733,.716,.644],2);
  box(x-.492,1.26+i*.105,z+.366,.766,.011,.019,[.44,.5,.46],2);
 }
 for(let i=0;i<3;i++){
  wardRod('z',x+.478+(i===0?0:i===1?-.183:.183),i===0?1.66:1.382,z,.65,.177,[.696,.792,.744],2,18);
 }
 sign(x-.55,.685,z+.489,.571,.177,'布巾回收','#30453c','#f8e9c3');
}
function utility(id,plan){
 for(const [x,z] of plan.doors){
  const danger=Math.sign(x)===badSide;
  if(id==='C02'){
   const jamb=-1.85;
   if(!danger){
    // A real cross wall where the closed door hides the far landing.
    box(x,1.5,jamb-.22,3,3,.18,finishes[id][0],0,true);
    steelExit(x,jamb,x<0?'西側安全梯':'東側安全梯');
   }else{
    for(const j of [-1,1]){
     box(x+j*1.188,1.187,jamb-.22,.627,2.374,.18,finishes[id][0],0,true);
     box(x+j*.869,1.187,jamb-.132,.091,2.374,.133,dark,2);
    }
    box(x,2.685,jamb-.22,3,.63,.18,finishes[id][0],0,true);
    box(x,2.354,jamb-.132,1.835,.08,.133,dark,2);
    box(x-.776,1.166,jamb-.961,.101,2.332,1.641,[.18,.31,.27],2,true);
    box(x-.687,1.069,jamb-.945,.104,.09,1.34,nickel,13);
    beam(x-.784,2.284,jamb-.52,x-.538,2.23,jamb-.72,.021,nickel);
    box(x,-.1,-2.01,3,.2,1.02,finishes.C02[2],1);
    for(const j of [-1,1])box(x+j*1.208,.342,-3.963,.576,1.43,2.898,finishes.C02[1],0);
    exitFixture(x,jamb-.128);flight(x,-2.52,false,1.82);
    plume(x,-2.665);
   }
   sign(x+1.156,1.624,jamb-.098,.392,.195,x<0?'西梯':'東梯','#193930','#f1f3ed');
   choice(x,1.443,-1.59,.777,danger?'門沒關上，煙從梯間往上冒。':'門是關的，觀察窗內沒有煙。','進入這座安全梯',danger?[14,40,22]:null,'smoke');
  }else{
   steelExit(x,z,'安全門');
   if(danger){
    trolley(x,z+1.054);plume(x+.603,z+.846);
    choice(x,1.137,z+1.58,1.07,'推車卡死了，旁邊還有煙。','嘗試從堵塞處穿過',[16,20,16],'smoke');
   }else choice(x,1.45,z+.266,.872,'出口暢通，沒看到煙。','走向暢通出口');
  }
 }
}
function sofa(x,z){
 const coal=[.152,.121,.089],cloth=[.434,.263,.159];
 box(x,.286,z,1.614,.353,.794,coal,2,true);
 for(const i of [-1,1]){
  box(x+i*.427,.136,z+.3,.086,.26,.133,dark,5);
  box(x+i*.713,.533,z,.195,.399,.802,cloth,14);
  box(x+i*.309,.49,z+.094,.607,.179,.612,[.29,.182,.121],14);
  box(x+i*.309,.759,z-.284,.606,.533,.221,coal,14);
  for(let k=0;k<4;k++)box(x+i*(.108+k*.148),.502,z+.401,.021,.142,.009,coal,2);
 }
}
function garage(){
 const p=wardPaint;
 for(const j of [-1,1]){
  for(let i=0;i<6;i++){
   box(-4.5+j*1.674,.008,-i*1.21,.107,.013,.829,[.88,.8,.482],2);
  }
  box(-4.5+j*2.33,1.26,-5.48,.16,2.52,1,[.642,.566,.264],0);
  for(let i=0;i<6;i++)box(-4.5+j*2.33,.25+i*.325,-4.958,.169,.145,.05,dark,2);
 }
 for(let i=0;i<3;i++){
  const z=-1.375-2.276*i;
  box(-4.5,2.815,z,4.81,.367,.285,p.trim,0);
 }
 sign(-4.5,2.038,-7.884,2.432,.524,'車道   ↑   往地面層','#233532','#f6da94');
 // Sedan parked diagonally across the lane, bonnet on the left.
 const x=-4.457,z=-4.864,body=[.266,.325,.362],glass=[.108,.176,.201];
 box(x,.59,z,4.129,.697,1.787,body,13,true);
 box(x+.247,1.152,z,2.273,.6,1.655,glass,10);
 box(x+.247,1.488,z,2.276,.08,1.713,body,13);
 for(let i=0;i<8;i++){
  const y=.968+i*.064;
  box(x-.878-.492+i*.065,y,z,.159,.07,1.654,glass,10);
  box(x+1.389+.41-i*.055,y,z,.125,.07,1.654,glass,10);
 }
 for(const j of [-1,1]){
  for(const dx of [.201,-.854,1.348])box(x+dx,1.168,z+j*.831,.082,.559,.035,body,13);
  box(x+.107,.49,z+j*.899,1.915,.033,.043,dark,2);
  box(x+j*1.597,.745,z+.893,.264,.077,.044,nickel,2);
  box(x+j*1.914,.797,z+.896,.241,.125,.055,j<0?[1,.51,.1]:[.649,.056,.01],3);
  for(const s of [-1,1]){
   const u=x+j*1.365,v=z+s*.863;
   wardRod('z',u,.371,v,.238,.365,[.044,.049,.053],2,24);
   wardRod('z',u,.371,v+s*.125,.044,.211,p.trim,13,20);
   wardRod('z',u,.371,v+s*.155,.019,.076,dark);
   for(let k=0;k<6;k++)wardRod('z',u+.141*Math.cos(k*1.047),.371+.141*Math.sin(k*1.047),v+s*.153,.013,.035,nickel);
  }
 }
 sign(-1.643,1.751,-2.389,.551,.406,'B2','#825521','#f8ead4');
 steelExit(4,-4.27,'人行安全梯');
 plume(-5.673,-4.11,'car');
 choice(-4.52,1.4,-3.61,1.25,'車子燒起來了，看不到上坡。','沿車道離開',[22,31,20],'smoke');
 choice(4,1.44,-4,.882,'人行安全梯裡還沒有煙。','進入安全梯');
}
function washroom(){
 const x=-3,z=-3.5;
 box(x,1.352,z+.121,2.755,2.672,.073,[.63,.73,.709],11);
 for(const side of [-1,1]){
  box(x+1.269*side,1.146,-2.022,.412,2.29,.169,finishes.C04[0],0,true);
  box(x+1.022*side,1.171,-1.947,.083,2.348,.214,bone,2);
 }
 box(x,2.64,-2,3,.72,.19,finishes.C04[0],0,true);
 // Folded plastic door, vent grilles, taps and a wall-hung basin.
 for(let i=0;i<6;i++){
  const u=x+.968-i*.108;
  box(u,1.128,-1.962,.106,2.245,.062+(i%2)*.133,[.749,.74,.653],2);
  for(let j=0;j<8;j++)box(u,.27+j*.043,-1.924+.067*(i%2),.087,.019,.026,pvcGray,2);
 }
 box(x+.39,1.125,-1.926,.12,2.25,.16,bone,2,true);
 wardRod('y',x+.391,1.018,-1.809,.235,.029,nickel);
 box(x-.378,1.656,z+.212,1.136,.914,.098,dark,2);
 box(x-.378,1.656,z+.272,1.074,.865,.03,[.415,.553,.548],12);
 box(x-.378,2.164,z+.345,1.046,.041,.074,bone,3);
 box(x-.378,.782,z+.5,1.18,.234,.643,bone,2,true);
 box(x-.378,.901,z+.5,.751,.022,.442,pvcGray,2);
 wardRod('y',x-.38,1,z+.239,.283,.035,nickel);
 wardRod('z',x-.38,1.142,z+.366,.301,.027,nickel);
 wardRod('y',x-.38,.382,z+.48,.72,.051,pvcGray);
 sign(x,2.49,-1.891,.886,.274,'浴　室','#314546','#f9f5de').backlit=true;
 steelExit(4,-5.77,'安全梯');
 choice(x-.269,1.36,-1.746,.982,'浴室有水，卻沒有窗，門也是塑膠的。','躲進浴室',[20,36,22],'smoke');
 choice(4,1.42,-5.5,.89,'連通走廊沒有煙，前面是安全梯。','走連通走廊');
}
const pvcGray=[.454,.55,.539];
function chapter(id){
 const plan=layouts[id];
 if(id==='A03'||id==='B01'||id==='C03')stairChapters(id);
 else if(id==='B04'||id==='C02')utility(id,plan);
 else if(id==='B07')garage();
 else if(id==='C04')washroom();
 else if(id==='D01')balcony();
 else if(id==='D02')refuge();
 else{
  const fire=id==='B05',[[x,z],[u,v]]=plan.doors;
  steelExit(x,z,'西側出口');steelExit(u,v,'東側出口');
  if(fire){
   sofa(x-.432,z+.941);
   plume(x-.431,z+1.225,'fire');
   for(let i=0;i<10;i++)box(1.83+.231*i,.752,-1.871,.096,1.467,.083,[.431,.26,.153],5);
  }else{
   plume(x,z+1.294,'veil');
   for(let i=0;i<2;i++)wardServiceDoor(1,-2.724-1.987*i,1101+i,5.5);
  }
  choice(x,1.37,z+1.657,1.03,fire?'近門就在火旁，熱得受不了。':'出口燈就在煙裡，好像很近。',fire?'走向近門':'朝煙中的出口走',fire?[35,8,17]:[18,42,24],'smoke');
  choice(u,1.431,v+.262,.86,'路比較遠，但是看得清楚，沒有火煙。',fire?'走向遠門':'走替代通道');
 }
}
// Stop at the lip of a stairwell or the last clear floor before a hazard.
function decisionEdge(id,x,z){
 switch(id){
  case 'A03':return Math.abs(x)>1&&z< -1.34;
  case 'B01':return x< -1.5&&z< -1.34;
  case 'B05':return x< -1.5&&z< -.884;
  case 'B07':return x< -2&&z< -2.47;
  case 'C01':return x< -1.5&&z< -1.118;
  case 'C02':return z< -1.4;
  case 'C03':return x>1.5&&z< -1.34;
  case 'C04':return x< -1.5&&z< -1.661;
 }
 return false;
}


// Balcony. Opening, guard wall and view are separate, so the player cannot walk off the edge.
function skyline(){
 box(0,1,-22,51,34,.15,[.088,.147,.21],3);
 for(let j=0;j<11;j++){
  const x=(j-5)*3.75,y=4.23+Math.sin(j*31.11)*2.86,z=-10.1-(j%3)*2.73;
  box(x,y-6,z,3.665,12,1.3,[.066,.134,.17],2);
  box(x,y+.36,z,1.48,.72,.92,[.08,.12,.13],2);
  for(let k=0;k<12;k++)for(const s of [-1,0,1]){
   const lit=Math.sin(154.1*j+k*43.5+s*21.17);
   if(lit>-.19)box(x+s*1.12,y-.624-k*.932,z+.66,.615,.37,.047,lit>.64?[.87,.596,.288]:[.24,.416,.51],3);
  }
 }
}
const rigActions=[
 [2.05,2.17,'固定架','掛','展開固定架，掛妥緩降機並鎖緊掛環。'],
 [2.91,1.184,'繩盤','丟','確認下方無人、無障礙，將繩盤往外丟。'],
 [1.711,1.222,'套環','套','將套環從頭套下，放到兩側腋下。'],
 [2.086,1.146,'束環','束','把束環收緊至胸前，確認不會滑脫。'],
 [2.474,.981,'陽台矮牆','推','面向牆面，雙手輕推牆壁下降。']
];
function kitVisibility(items,on){for(const o of items)o.visible=on;}
function updateRig(){
 const [loaded,arm,drum,belt,clip,rope]=rigParts;
 kitVisibility(loaded,evacStep===0);kitVisibility(arm,evacStep>0);
 kitVisibility(drum,evacStep<2);kitVisibility(belt,evacStep<3);
 kitVisibility(clip,evacStep===3);kitVisibility(rope,evacStep>=2);
 // The batched renderer uploads static geometry only when the reference changes.
 objects=objects.slice();
 $('task').textContent=evacStep<5?'緩降機　'+(evacStep+1)+' / 5　對準'+rigActions[evacStep][2]:'';
}
function balcony(){
 const p=wardPaint;
 skyline();
 for(const s of [-1,1]){
  const x=s*2.5;
  box(x,.492,-2,3,.984,.185,[.289,.368,.36],0,true);
  box(x,.992,-1.995,3,.075,.256,p.zinc,13);
  box(x,2.845,-2,3,.31,.18,p.trim,0);
  for(const j of [-1,1])box(x+j*1.421,1.8,-2,.164,1.8,.19,p.steel,2);
 }
 sign(-2.49,.67,-1.889,1.46,.205,'外 牆　｜　小 心 墜 落','#523821','#f8d687');
 target(-2.49,1.414,-1.68,.872,'直接爬下去太危險了……','直接攀爬',()=>{
  if(!confirmClimb||performance.now()>=noteUntil){confirmClimb=true;independent='可能失足墜落。確定要直接攀爬？';noteUntil=performance.now()+3600;return;}
  playCue('smoke');complete(false,[65,0,20],'直接攀爬');
 });
 box(2.084,1.341,-1.811,.146,2.676,.178,p.steel,13);
 for(const y of [.267,2.411]){
  box(2.084,y,-1.702,.266,.268,.068,nickel,13);
  for(const j of [-1,1])wardRod('z',2.084+j*.076,y,-1.659,.039,.034,p.shadow);
 }
 // Open case, folded arm and safety harness.
 box(2.357,.637,-1.766,1.691,.718,.218,[.698,.172,.098],2,true);
 box(2.357,.623,-1.634,1.571,.572,.058,[.137,.183,.162],2);
 sign(2.38,.662,-1.595,1.306,.281,'緩 降 機　｜　4F','#942d1c','#ffefcf').backlit=true;
 for(let i=0;i<5;i++)box(2.381,.433+i*.016,-1.597,1.237,.007,.01,p.trim,2);
 const group=build=>{const from=objects.length;build();rigParts.push(objects.slice(from));};
 group(()=>{
  box(2.321,2.087,-1.638,.082,.871,.094,amber,2);
  beam(2.132,1.803,-1.68,2.302,2.415,-1.67,.027,nickel);
  wardRod('z',2.061,2.153,-1.575,.14,.125,amber,2,20);
  wardRod('z',2.061,2.153,-1.492,.055,.064,dark);
 });
 group(()=>{
  box(2.086,2.406,-2.174,.132,.127,1.237,amber,2);
  beam(2.087,1.824,-1.802,2.087,2.405,-2.737,.046,nickel);
  wardRod('y',2.087,2.247,-2.692,.202,.028,nickel);
  wardRod('z',2.087,2.106,-2.692,.153,.138,amber,2,20);
  beam(1.731,1.61,-1.472,2.049,2.128,-2.617,.015,bone);
 });
 group(()=>{
  wardRod('z',2.91,1.251,-1.731,.288,.229,p.rubber,2,28);
  for(let i=0;i<10;i++)wardRod('z',2.91,1.251,-1.842+i*.024,.016,.233,bone,2,26);
  for(const s of [-1,1])wardRod('z',2.91,1.251,-1.731+.154*s,.024,.249,amber,2,28);
  wardRod('z',2.91,1.251,-1.566,.048,.089,dark,2,24);
 });
 group(()=>{
  for(let j=0;j<18;j++){
   const node=i=>[1.721+.195*Math.cos(i*Math.PI/9),1.413+.372*Math.sin(i*Math.PI/9),-1.482];
   const [a,b]=[node(j),node(j+1)].sort((a,b)=>a[1]-b[1]);
   beam(...a,...b,.033,amber);
  }
  box(1.728,1.071,-1.456,.175,.129,.071,p.rubber,2);
 });
 group(()=>{
  box(2.078,1.164,-1.468,.596,.107,.057,amber,2);
  for(const y of [1.094,1.23])box(2.078,y,-1.412,.193,.023,.058,nickel,13);
  for(const s of [-1,0,1])box(2.078+s*.085,1.161,-1.412,.022,.159,.058,nickel,13);
 });
 group(()=>{wardRod('y',2.124,-3.46,-2.712,11.17,.018,bone);});
 for(const [i,[x,y,part,action,why]] of rigActions.entries()){
  target(x,y,-1.353,i===4?.751:.427,why,action+'　'+part,()=>{
   if(evacStep!==i)return;
   evacStep++;confirmClimb=false;noteUntil=0;updateRig();
   if(evacStep===5)complete(true,[0,0,3],'掛、丟、套、束、推');
   else{independent='已完成「'+action+'」，接著對準'+rigActions[evacStep][2]+'。';noteUntil=performance.now()+1300;}
  },()=>evacStep===i);
 }
 independent='樓梯和待援空間都不能用。陽台有緩降機，下方淨空。';noteUntil=performance.now()+4800;
 updateRig();
}
let confirmClimb=false;
function refuge(){
 const p=wardPaint;
 const leaves=[];
 for(const x of [-2.5,2.5]){
  const smoke=badSide*x>0,z=-1.776;
  const start=objects.length;
  steelExit(x,z,'',false);
  box(x,1.67,z+.144,.271,.474,.016,smoke?[.172,.182,.175]:[1,.314,.062],smoke?15:16);
  if(!smoke)box(x,.027,z+.104,1.37,.013,.027,[1,.274,.032],3);
  leaves.push(objects.slice(start));
  target(x,1.469,z+.282,.929,smoke?'觀察窗外全是濃煙，走不出去。':'門板很燙，外面有火光。','穿過這道門',()=>{
   complete(false,[0,0,0],smoke?'打開濃煙側的門':'打開高溫側的門');
  });
 }
 // The interior remains clear. Only the protected viewing panes show the exterior.
 rescueKit=leaves[0];
 sign(1.139,1.668,-1.878,.505,.288,'6F　602','#143733','#f2f6d9');
 independent='已向 119 報了「六樓 602 室」。兩門已關，屋內沒煙。';noteUntil=performance.now()+6000;
}
// Brief noninteractive shots after a committed ending. No climb path is shown.
function rescueFigure(){
 kitVisibility(rescueKit,false);
 const x=-2.5,z=-1.387,coat=[.588,.376,.146],black=[.093,.116,.108],band=[.884,.957,.403];
 box(x,1.166,-1.846,1.75,2.331,.029,black,2);
 for(const s of [-1,1]){
  box(x+s*.851,1.19,-1.789,.101,2.37,.122,nickel,2);
  const leg=x+s*.119;
  wardRod('y',leg,.531,z,.731,.108,coat,2,14);
  wardRod('y',leg,.359,z,.07,.113,band,3);
  wardRod('y',leg,.171,z,.326,.11,black);
  box(leg,.085,z+.062,.202,.16,.336,black,2);
 }
 wardRod('y',x,1.116,z-.25,.684,.166,nickel);
 for(const [y,h,r,c] of [[1.1,.63,.252,coat],[.906,.074,.257,band],[1.24,.062,.262,band],[1.03,.077,.266,black],[1.566,.311,.165,black],[1.762,.141,.197,amber],[1.701,.04,.231,amber]])wardRod('y',x,y,z,h,r,c,c===band?3:2,20);
 box(x,1.59,z+.157,.23,.112,.074,[.171,.263,.255],10);
 box(x,1.747,z+.195,.089,.075,.019,band,3);
 box(x,1.115,z+.263,.112,.109,.036,black,2);
 for(const side of [-1,1]){
  box(x+side*.145,1.125,z+.222,.133,.144,.035,coat,2);
  box(x+side*.145,1.175,z+.243,.134,.035,.017,black,2);
  box(x+side*.193,.751,z+.014,.116,.14,.166,coat,2);
  wardRod('y',x+side*.295,1.256,z+.015,.071,.103,band,3);
 }
 wardRod('z',x,1.48,z+.197,.107,.071,black);
 beam(x+.216,1.06,z+.187,x,1.46,z+.243,.024,black);
 for(const s of [-1,1]){
  beam(x+s*.318,1.083,z+.061,x+s*.233,1.366,z,.098,coat);
  beam(x+s*.318,1.083,z+.061,x+s*.244,s>0?1.246:1.061,z+.322,.087,coat);
  wardRod('z',x+s*.244,s>0?1.246:1.061,z+.331,.158,.073,black);
  beam(x+s*.117,1.038,z+.215,x+s*.167,1.391,z+.137,.031,black);
 }
 wardRod('z',x+.249,1.313,z+.406,.298,.058,dark);
 wardRod('z',x+.249,1.313,z+.561,.035,.062,[.9,1,1],3);
 objects=objects.slice();px=x;pz=1.635;yaw=0;pitch=-.16;
}
function endingShot(title,rescued){
 resetControls();hideMap();state='cinema';$('hud').style.display='none';
 if(rescued)rescueFigure();
 else{
  px=2.49;pz=-3.23;yaw=Math.PI;pitch=-.28;
  for(let i=0;i<3;i++){
   box(2.54,-1.5-3*i,-1.91,5,3,.21,[.571,.563,.466],0);
   box(2.6,-.167-3*i,-2.044,4.94,.222,.233,nickel,2);
   box(3.47,-1.597-3*i,-2.023,1.295,1.926,.104,dark,2);
   box(3.47,-1.597-3*i,-2.088,1.162,1.761,.036,[.206,.35,.4],3);
   box(3.47,-1.597-3*i,-2.114,.063,1.761,.028,nickel,2);
   box(3.47,-1.567-3*i,-2.114,1.171,.061,.028,nickel,2);
   box(3.47,-2.554-3*i,-2.112,1.44,.103,.206,nickel,2);
   for(const k of [-1,1])wardRod('y',1.762+.132*k,-1.5-i*3,-2.129,3,.045,pvcGray);
   box(1.762,-1.13-3*i,-2.18,.538,.045,.086,nickel,2);
  }
  box(2.6,-9.196,-3.7,7,.281,4,[.348,.4,.359],2);
  objects=objects.slice();
 }
 cinema={rescued,title,start:performance.now()};
 $('story').textContent=rescued?'消防隊到了！跟著我走。':'面向牆壁，緩緩下降。';
 $('story').style.display='block';
}
function eyeHeight(){return cinema?.height??1.65;}
function updateShot(now){
 const q=Math.min(1,Math.max(0,(now-cinema.start)/2700));
 if(cinema.rescued)pz=1.635-q*.97;
 else{pitch=-.28-.38*q;cinema.height=1.65-9*q*q*(3-2*q);}
 $('fade').style.background=cinema.rescued?'#e3fff9':'#051416';
 $('fade').style.opacity=String(Math.max(0,(q-.81)*5));
 if(q===1){const title=cinema.title;cinema=null;$('story').style.display='none';finish(title);}
}

