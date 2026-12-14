const screenCanvas=document.querySelector('canvas'), ctx=screenCanvas.getContext('2d',{alpha:false});
const {PI,sin,cos,abs,min,max,sqrt,floor,round,atan2,hypot}=Math, tau=2*PI;
const clamp=(v,a,b)=>max(a,min(v,b)),mix=(a,b,f)=>a+(b-a)*f;
let seed=63471;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const R=(a,b)=>mix(a,b,rand()),pick=a=>a[floor(rand()*a.length)];
function surface(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
let g=ctx;
const X0=1760,Y0=1130,land={height:2850};
// Entry, enemy bearings, bridge centres and slopes, dry islands.
const regions=[null,
 [[0,0],[0,2,3,5],[[570,.35]],[]],
 [[-515,321],[0,.5,5.6,3],[[ -510,0],[515,-.47]],[[80,208,190,109]]],
 [[456,79],[1.6,2.5,3.3,4.3],[[395,.73],[-600,-.25]],[]],
 [[-325,475],[4,5,0,3.1],[[200,-.58]],[[ -363,285,150,95],[530,114,120,79]]],
 [[0,388],[0,3.14,4.7],[[0,0]],[[0,207,303,192]]]
];
const shore=x=>wave===1?94+55*sin(x*.0037)+32*sin(x*.008+1.9)+10*sin(x*.024)+4*sin(x*.053):
 wave===2?178-149*cos((x-40)*.0029)+14*sin(x*.019):
 wave===3?clamp(159-.36*x,-79,438)+22*sin(x*.01):
 wave===4?173+176*sin(x*.008)+29*cos(x*.021):
 188-256*sqrt(max(0,1-(x/642)**2))+8*cos(.045*x);
const farBank=x=>wave===1?355+56*sin(x*.004-.4)+19*sin(x*.013+1)+7*cos(x*.054):
 wave===2?352+178*cos((x-40)*.0029)+16*cos(x*.023):
 wave===3?shore(x)+127+40*sin(.007*x):
 wave===4?shore(x)+196+36*cos(x*.011):
 188+376*sqrt(max(0,1-(x/642)**2))+9*sin(x*.045);
function crossing(x,y){
 for(let [a,s] of regions[wave][2])if(abs(x-a-s*(y-200))<53)return true;
 return false
}
function dry(x,y){
 if(crossing(x,y))return true;
 for(let [a,b,w,h] of regions[wave][3])if(((x-a)/w)**2+((y-b)/h)**2<1)return true;
 return false
}
const wet=(x,y)=>y>shore(x)&&y<farBank(x)&&!dry(x,y);

const arsenal=[
 {name:'Sunfire',color:'#ffad45',cd:.18,damage:17,speed:850,spread:0,count:1,icon:null},
 {name:'Glacier',color:'#52e4ff',cd:.59,damage:16,speed:760,spread:.135,count:5,icon:null},
 {name:'Eclipse',color:'#de82ff',cd:.92,damage:67,speed:510,spread:0,count:1,icon:null}
];
const white='#fff5d9',gold='#f4c77e',teal='#6ff4db',muted='#b6c6bf';
let time=0,W,H,zoom,px,cx=0,cy=0,player,mobs,shots,drops,fx,rings,wave,kills,total,spawned,score,best=0,clock,shake,hurt,mode,ready,autofire,mutedAudio=false,ac,master,btns=[],choices=[],touch=navigator.maxTouchPoints>0;
let closeView=false,focus=1,queued=false,nextNote=0,beat=0;
let mouse={x:0,y:0,fire:false,used:false},keys={},joy=null,stick=null;
try{best=+localStorage.duskmireBest||0;mutedAudio=localStorage.duskmireMuted==='true'}catch{}
const counts=[12,18,24,30,1],names=['','The shallows','Amberwood','Frost Chasm','Cinder Rift','The Violet Keep'];
const stats=[[42,67,31,12,100],[31,107,27,9,150],[86,51,31,13,250],[4620,63,77,21,4200],[34,96,29,10,135],[63,64,33,13,220],[154,46,54,18,340]];

// Each wave has a guaranteed rotation so every species appears.
const roster=[[0,1,4,0,1],[4,1,5,4,0,1],[2,5,6,4,0,5],[6,4,2,5,1,6,0]];
const feetOffset=[52,38,79,128,32,44,64];
const fields=['','The Shallows','Amberwood','Frost Chasm','Cinder Rift','The Violet Keep'];
const phases=['','Awakening','Nightfall','Eclipse'];
let marks=[],biome=0;
function warning(x,y,r,t,d,c='#d093ff'){
 marks.push({x,y,r,t,max:t,d,c})
}
function tickMarks(dt){
 for(let m of marks){
  m.t-=dt;
  if(m.t<=0){
   ring(m.x,m.y,m.c,m.r,.34);burst(m.x,m.y,m.c,21,195);
   if(wet(m.x,m.y))ring(m.x,m.y,m.c,m.r*2,1.33,true);
   if(hypot(m.x-player.x,m.y-player.y)<m.r)damage(m.d)
  }
 }
 marks=marks.filter(m=>m.t>0)
}
function attack(m,p,d,a,s,dt){
 if(m.k===2||m.k===5){
 let watcher=m.k===5;
 if(d<(watcher?380:305)){a+=PI*.5+clamp(((watcher?295:205)-d)*.008,-.6,.7);s*=.75}
 if(m.act<=0){
 if(watcher)warning(p.x,p.y,77,.98,15,'#ffae62');
 else for(let i=-1;i<=1;i++)bullet(m.x,m.y,a+i*.21,208,m.d,-1);
 sound(450,120,.24,'triangle');m.act=watcher?2.65:2.8
 }
 }else if(m.k===4){
 a+=.72*sin(m.phase+time*5);
 if(m.act<=0&&d<285){m.act=2.4;m.sprint=.32;m.lock=a}
 if(m.sprint>0){m.sprint-=dt;s=345;a=m.lock}
 }else if(m.k===6){
 if(d<215&&m.act<=0){m.act=3;warning(m.x,m.y,157,.79,21,'#ff7052')}
 if(m.act>2.1)s=0
 }else if(m.k===3){
 let stage=m.hp>m.max*.67?1:m.hp>m.max*.34?2:3;
 if(stage!==m.stage){
  m.stage=stage;m.act=1.1;m.barrage=0;
  chime([196,147,98]);ring(m.x,m.y,'#bd7bff',175,.55);
  if(stage>1)for(let side of [-1,1])summon(stage===2?4:5,clamp(m.x+side*185,-1020,1020),clamp(m.y+122,-169,635),false,true)
 }
 if(m.act<=0){
 let pattern=m.barrage++%4,dir=atan2(p.y-m.y,p.x-m.x);
 if(pattern===0){
 let n=11+stage*3;
 for(let i=0;i<n;i++)bullet(m.x,m.y,dir+tau*i/n,147+stage*22,16,-2)
 }else if(pattern===1){
 for(let i=1-stage;i<=stage-1;i++)warning(clamp(p.x+cos(dir+PI/2)*i*125,-1040,1040),clamp(p.y+sin(dir+PI/2)*i*125,-174,653),87,.98-stage*.07,19);
 }else if(pattern===2){
 m.charge=.98;m.lock=dir;
 }else{
 for(let i=-stage-1;i<=stage+1;i++)bullet(m.x,m.y,dir+i*.17,260+stage*18,15,-2);
 if(stage>1)warning(p.x,p.y,99,.95,18)
 }
 sound(118,47,.48,'triangle',.5);m.act=2.06-stage*.28
 }
 if(m.charge>0){m.charge-=dt;a=m.lock;s=m.charge>.39?0:840}
 else if(d<228){a+=PI*.55;s*=.64}
 }
 return [a,s]
}
function drawWarnings(){
 for(let m of marks){
 let n=round(m.r*.72);
 for(let i=0;i<n;i++){let a=tau*i/n;text(i%3?'x':'+',m.x+cos(a)*m.r,m.y+sin(a)*m.r,16,m.c)}
 text('['+'!'.repeat(1+floor(4*(1-m.t/m.max)))+']',m.x,m.y,22,m.c)
 }
 for(let m of mobs)if(m.charge>.39){
 for(let i=55;i<=331;i+=17)text(i%2?'X':'+',m.x+cos(m.lock)*i,m.y+sin(m.lock)*i,20,'#edabff')
 }
}
// Reduce backing resolution only after sustained frame misses, preserving
// the camera, input coordinates, simulation rate and CSS layout.
let quality=1,windowTime=0,frames=0,fastWindows=0;
function adapt(dt){
 if(dt<=0||dt>.1||document.hidden)return;
 windowTime+=dt;frames++;
 if(windowTime<1.5)return;
 let avg=windowTime/frames,old=quality;
 frames=windowTime=0;
 fastWindows=avg<.018?fastWindows+1:0;
 if(avg>.022)quality=max(.76,quality-.12);
 else if(fastWindows>=5){quality=min(1,quality+.12);fastWindows=0}
 if(quality!==old)setBackingSize()
}
function setBackingSize(){
 let w=innerWidth,h=innerHeight;
 px=min(devicePixelRatio||1,1.65,max(.65,sqrt(2200000/(w*h))))*quality;
 screenCanvas.width=round(w*px);screenCanvas.height=round(h*px)
}
function resize(){
 let w=innerWidth,h=innerHeight;setBackingSize();
 zoom=min(w/1190,h/790,max(w/1536,h/950));
 if(w/h<1.15)zoom=w/950;
 W=w/zoom;H=h/zoom;ctx.imageSmoothingEnabled=false;mouse.x=W*.68;mouse.y=H*.5;mouse.used=false
}
function audioStart(){
 if(!ac){try{ac=new AudioContext();master=ac.createGain();master.gain.value=mutedAudio?0:.25;master.connect(ac.destination)}catch{return}}
 if(ac.state==='suspended')ac.resume()
}
function sound(a,b,d,type='sine',vol=.3,delay=0){
 if(!ac||mutedAudio)return;
 let t=ac.currentTime+delay,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
 v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(vol,t+.005);v.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(v);v.connect(master);o.start(t);o.stop(t+d+.01)
}
function chime(notes){notes.forEach((a,i)=>sound(a,a*.99,.52,'triangle',.45,i*.115))}
function toggleSound(){mutedAudio=!mutedAudio;try{localStorage.duskmireMuted=mutedAudio}catch{};if(master)master.gain.value=mutedAudio?0:.25;else audioStart();chime([495,660])}
function ambience(){
 if(!ac||mutedAudio||time<nextNote)return;
 nextNote=time+.44;
 let root=[146.83,110,130.81,98][(beat>>3)%4];
 if(beat%8===0){sound(root/2,root/2,4.25,'sine',.19);sound(root*.75,root*.75,3.8,'sine',.08)}
 if(beat%2===0||beat%7===0){
  let note=root*[2,3,2.5,4,3,2,4.5,3,2,3,4,3,4,2.5,2,1.5][beat%16];
  sound(note,note*.999,1.8,'sine',.062);sound(note*2,note*2,1.28,'sine',.017,.19)
 }
 beat++
}
function clearInput(){queued=false;keys={};mouse.fire=false;joy=stick=null}
function halt(){if(mode==='run'){mode='pause';clearInput()}else if(mode==='pause')mode='run'}
function start(){
 clearInput();cx=cy=0;focus=1;closeView=false;player={x:0,y:0,r:21,hp:100,max:100,inv:0,dash:0,dashTime:0,dashCD:2.1,dx:1,dy:0,step:0,angle:0,gun:0,cd:0,force:1,rate:1,speed:242,recoil:0};
 wave=1;score=0;shake=hurt=0;fx=[];rings=[];drops=[];autofire=false;mode='run';newWave();
 for(let [kind,x,y] of [[0,395,1],[0,-338,-73],[1,-503,112],[1,248,-118],[0,-303,131],[2,520,144],[4,-147,-152]])summon(kind,x+R(-65,65),clamp(y+R(-44,44),-173,637),true);
 ready=true;mouse.used=false
}
function newWave(){
 let [x,y]=regions[wave][0];cx=player.x=x;cy=player.y=y;
 player.dash=player.dashTime=player.cd=0;player.splash=0;player.muzzle=null;
 marks=[];rings=[];fx=[];drops=[];if(biome!==wave){biome=wave;buildLand()}
 mobs=[];shots=[];spawned=kills=0;clock=0;total=counts[wave-1];ready=false;
 if(wave===5)summon(3,clamp(player.x+(player.x>0?-357:357),-940,940),clamp(player.y-48,-140,594))
}
function summon(k,x,y,initial=false,extra=false){
 let [hp,s,r,d,v]=stats[k];hp=round(hp*(k===3?1:1+.1*(wave-1)));
 mobs.push({x,y,k,hp,max:hp,speed:s*R(.91,1.08)*(1+.08*(wave-1)),r,d,v,phase:R(0,tau),flash:0,act:R(1.5,2.7),age:initial?2:0,barrage:0,extra,leap:0,step:0});
 if(!extra)spawned++
}
function spawn(){
 let x,y;
 for(let i=0;i<32;i++){
  let a=i<14?pick(regions[wave][1])+R(-.39,.39):R(0,tau),d=R(410,630);
  x=clamp(player.x+cos(a)*d,-1010,1010);y=clamp(player.y+sin(a)*d*.79,-173,637);
  if(hypot(player.x-x,player.y-y)>335&&!mobs.some(m=>hypot(m.x-x,m.y-y)<91)&&abs(x-cx)<W*.46&&abs(y-cy)<H*.46)break
 }
 let types=roster[wave-1],k=types[spawned%types.length];
 summon(k,x,y)
}
function ring(x,y,col,rad,life,water=false){rings.push({x,y,col,rad,t:life,life,water})}
function burst(x,y,col,n=12,s=155){
 for(let i=0;i<n;i++){let a=R(0,tau),v=R(.15,1)*s,life=R(.16,.51);
 fx.push({x,y,vx:cos(a)*v,vy:sin(a)*v,t:life,life,c:col,ch:pick('+#x*/.:;')})}
}
function label(x,y,text,c=white){fx.push({x:x+R(-9,9),y,vx:0,vy:-55,t:.66,life:.66,c,text})}
// Seven-row glyph masks for blessings and field supplies.
const masks=[
 [8,42,28,119,28,42,8],[68,102,51,25,51,102,68],
 [3,15,62,124,56,48,64],[28,28,127,127,127,28,28],
 [28,34,73,93,73,34,28]];
function sigil(id,x,y,color,age){
 masks[id].forEach((row,j)=>{
 for(let i=0;i<7;i++)if(row&(64>>i)){
 let t=clamp(age*3-j*.086,0,1);
 text(t<1?'*':(i+j)%3?'#':'+',x+(i-3)*(4+5*(1-t)),y+(j-3)*5-12*(1-t),8,color)
 }
 })
}
function change(i){
 if(mode==='inspect'){catalog=0;study.gun=i;player.gun=i;return}
 if(mode!=='run'||player.gun===i)return;
 player.gun=i;player.showGun=time+1.25;sound(260,600,.13,'triangle',.38)
}
function dash(){
 let p=player;if(p.dash>0||mode!=='run')return;
 let [x,y]=moveAxis();if(!x&&!y){x=cos(p.angle);y=sin(p.angle)}
 p.dash=p.dashCD;p.dashTime=.24;p.inv=max(p.inv,.21);let len=hypot(x,y);p.dx=x/len;p.dy=y/len;p.splash=0;
 ring(p.x,p.y,teal,62,.25);sound(480,36,.3,'sawtooth',.17)
}
function moveAxis(){
 let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+(joy?joy.x:0),y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+(joy?joy.y:0);
 let l=max(1,hypot(x,y));return[x/l,y/l]
}
function bullet(x,y,a,s,damage,n){
 shots.push({x,y,vx:s*cos(a),vy:s*sin(a),a,n,damage,t:n<0?5:n===1?.46:n===2?1.38:1.42})
}
function fire(){
 let p=player,n=p.gun,w=arsenal[n],a=p.angle,x=p.x+cos(a)*20,y=p.y+5+sin(a)*20;
 p.muzzle={x,y,a,n,start:time};p.cd=w.cd/p.rate;p.recoil=1;shake=max(shake,[1.4,3,3.8][n]);
 for(let i=0;i<w.count;i++)bullet(x,y,a+(i-(w.count-1)/2)*w.spread,w.speed,w.damage*p.force,n);
 burst(x+cos(a)*36,y+sin(a)*36,w.color,6,96);
 sound([740,420,181][n],55,[.116,.23,.42][n],'triangle',.7);sound([250,160,100][n],32,.15,'sawtooth',.28)
}
function damage(d){
 let p=player;if(p.inv>0||mode!=='run')return;
 p.hp=max(0,p.hp-d);p.inv=.76;hurt=.48;shake=8;sound(128,30,.32,'sawtooth',.55);burst(p.x,p.y,'#ff4961');
 if(!p.hp)finish(false)
}
function hit(m,d,col){
 if(m.hp<=0)return;
 m.hp-=round(d);m.flash=.085;
 burst(m.x,m.y,col,6);label(m.x,m.y-m.r-9,round(d),white);
 if(m.hp<=0){
  score+=m.v;if(!m.extra)kills++;sound(248,49,.23,'square',.1);
  burst(m.x,m.y,['#ff5745','#d677ff','#66ffcc','#ac60ff','#7fe4bd','#ffae62','#ff7052'][m.k],28,221);
  ring(m.x,m.y,col,m.r*1.7,.27);
  if(rand()<.115&&m.k!==3)drops.push({x:m.x,y:m.y,t:12})
 }
}
function explode(b){
 shake=5;sound(120,22,.35,'sawtooth',.46);burst(b.x,b.y,arsenal[2].color,46,320);ring(b.x,b.y,arsenal[2].color,119,.29);
 for(let m of mobs)if(m.age>.43&&hypot(b.x-m.x,b.y-m.y)<119+m.r)hit(m,b.damage*clamp(1-(hypot(b.x-m.x,b.y-m.y)-m.r)*.005,.4,1),arsenal[2].color)
}
function finish(win){
 mode=win?'won':'lost';clearInput();best=max(score,best);try{localStorage.duskmireBest=best}catch{}
 chime(win?[392,494,587,784,988]:[220,165,110,55])
}
const upgrades=[
 ['Overcharge','+16% damage',p=>p.force*=1.16],['Quickdraw','+15% fire rate',p=>p.rate*=1.15],
 ['Windstep','+10% move speed',p=>p.speed*=1.10],['Iron heart','+18 max HP, +18 HP',p=>{p.max+=18;p.hp+=18}],
 ['Phase shift','-20% dash cooldown',p=>p.dashCD*=.8]
];
function levelUp(){
 if(wave===5)return finish(true);
 clearInput();mode='upgrade';chime([330,392,494,659]);let pool=[0,1,2,3,4];choices=[];
 while(choices.length<3)choices.push(pool.splice(floor(rand()*pool.length),1)[0])
}
function selectUpgrade(i){
 if(mode!=='upgrade')return;
 upgrades[choices[i]][2](player);player.hp=min(player.max,player.hp+12);player.inv=1.3;
 wave++;newWave();mode='run';chime([440,660])
}
function update(dt){
 let p=player;focus=mix(focus,closeView?2.36:1,1-Math.exp(-dt*10));shake=max(0,shake-dt*26);hurt=max(0,hurt-dt);
 p.cd-=dt;p.dash=max(0,p.dash-dt);p.dashTime-=dt;p.inv-=dt;p.recoil=max(0,p.recoil-dt*8);
 let [u,v]=moveAxis(),dashing=p.dashTime>0;
 let speed=p.speed*(wet(p.x,p.y+73)?.84:1);
 if(dashing){u=p.dx;v=p.dy;speed=170+710*sin(Math.PI*p.dashTime/.24);burst(p.x,p.y,teal,3,54)}
 p.walk=!!(u||v);if(p.walk)p.step+=dt*10;
 p.x=clamp(p.x+u*speed*dt,-1040,1040);p.y=clamp(p.y+v*speed*dt,-174,653);
 let lim=max(0,X0-W/(2*focus)-5);
 cx=mix(cx,clamp(p.x,-lim,lim),1-Math.exp(-dt*8));cy=mix(cy,clamp(p.y,min(0,-Y0+H/(2*focus)),max(0,land.height-Y0-H/(2*focus))),1-Math.exp(-dt*8));
 if(wet(p.x,p.y+73)&&time>(p.splash||0)){
  ring(p.x,p.y+73,'#9c9fae',dashing?229:p.walk?191:156,dashing?1.48:1.92,true);p.splash=time+(p.walk?.34:1.08);if(p.walk)sound(290,68,.19,'sine',.16)
 }
 let near=Infinity,target=null;
 for(let m of mobs){
  let d=hypot(m.x-p.x,m.y-p.y);if(m.hp>0&&d<near){near=d;target=m}
 }
 if(stick&&hypot(stick.x,stick.y)>.17)p.angle=atan2(stick.y,stick.x);
 else if((autofire||touch)&&target)p.angle=atan2(target.y-p.y-5,target.x-p.x);
 else p.angle=mouse.used?atan2((mouse.y-H/2)/focus+cy-p.y-5,(mouse.x-W/2)/focus+cx-p.x):0;
 if(ready&&(queued||mouse.fire||stick||autofire||near<132)){ready=false;chime([246,330])}
 if((queued||mouse.fire||stick||autofire)&&!dashing&&p.cd<=0){fire();queued=false}
 ambience();if(ready)return;
 clock+=dt;tickMarks(dt);
 if(spawned<total&&mobs.length<5+wave&&clock>.65&&(clock>(spawned-(wave===1?6:0))*(1.05-wave*.1)||!mobs.length))spawn();
 for(let m of mobs){
  m.age+=dt;m.flash-=dt;if(m.age<.58)continue;
  let dx=p.x-m.x,dy=p.y-m.y,d=max(1,hypot(dx,dy)),a=atan2(dy,dx),s=m.speed;
  m.step+=dt*s/10;m.act-=dt;
  if(m.k===1)a+=.48*sin(time*3.2+m.phase);
  if(m.k===0&&d<254&&m.act<0){m.act=3.1;m.leap=.58;m.aim=a}
  if(m.leap>0){m.leap-=dt;s=m.leap>.28?0:375;a=m.aim}
  if(m.k>=2)[a,s]=attack(m,p,d,a,s,dt);
  m.x+=cos(a)*s*dt;m.y+=sin(a)*s*dt;
  for(let o of mobs)if(o!==m){
   let x=m.x-o.x,y=m.y-o.y,l=max(1,hypot(x,y)),push=max(0,(m.r+o.r+9-l))*(m.k===3?1:6)*dt;
   m.x+=push*x/l;m.y+=push*y/l
  }
  m.x=clamp(m.x,-1060,1060);m.y=clamp(m.y,-181,666);
  if(d<m.r+p.r-5){damage(m.d);if(m.k!==3){m.x-=dx/d*95*dt;m.y-=dy/d*95*dt}}
 }
 if(mode!=='run')return;
 for(let b of shots){
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.t-=dt;
  if(b.n<0){
   if(hypot(p.x-b.x,p.y-b.y)<24){damage(b.damage);b.t=0}
  }else{
   let m=mobs.find(m=>m.hp>0&&m.age>.45&&hypot(m.x-b.x,m.y-b.y)<m.r+9);
   if(m){
 if(b.n!==2){
 let tint=arsenal[b.n].color;
 for(let i=-2;i<=2;i++){
 let a=b.a+i*.49,v=R(85,205);
 fx.push({x:b.x,y:b.y,vx:v*cos(a),vy:v*sin(a),t:.19,c:i?tint:white,ch:b.n?'*':'+',life:.19})
 }
 if(b.n===0)ring(b.x,b.y,tint,25,.14)
 }
 b.t=0;let feet=m.y+feetOffset[m.k];if(wet(m.x,feet))ring(m.x,feet,'#91dfeb',b.n===2?198:105,1.2,true);if(b.n!==2)hit(m,b.damage,arsenal[b.n].color)}
   if(b.n===2&&b.t<=0)explode(b)
  }
 }
 shots=shots.filter(b=>b.t>0);mobs=mobs.filter(m=>m.hp>0);
 for(let h of drops){
  h.t-=dt;if(hypot(p.x-h.x,p.y-h.y)<54&&p.hp<p.max){h.t=0;let gain=min(15,p.max-p.hp);p.hp+=gain;burst(h.x,h.y,teal,26,175);ring(h.x,h.y,teal,76,.38);chime([660,880]);label(p.x,p.y-65,'+'+gain,teal)}
 }
 drops=drops.filter(h=>h.t>0);
 if(kills>=total&&mode==='run')levelUp()
}

// Three.js models use local Y up and +Z forward. All triangles are rasterized into type cells.
const ball=new T.SphereGeometry(1,10,7),cube=new T.BoxGeometry(),cone=new T.CylinderGeometry(.04,1,1,8),tube=new T.CylinderGeometry(.84,1,1,9),mat=new T.MeshBasicMaterial(),up=new T.Vector3(0,1,0);
function group(parent,x=0,y=0,z=0){let n=new T.Group();n.position.set(x,y,z);if(parent)parent.add(n);return n}
function mesh(p,geo,c,x,y,z,w,h,d){
 let m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.tone=c;p.add(m);return m
}
const orb=(p,c,x,y,z,w,h,d)=>mesh(p,ball,c,x,y,z,w,h,d);
const block=(p,c,x,y,z,w,h,d)=>mesh(p,cube,c,x,y,z,w,h,d);
function rod(p,c,A,B,r,taper=false){
 let a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),mid=a.lerp(b,.5);
 let m=mesh(p,taper?cone:tube,c,mid.x,mid.y,mid.z,r,v.length(),r);m.quaternion.setFromUnitVectors(up,v.normalize());return m
}
function cape(parent){
 const col=15,row=19,n=col*row,geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(n*3),3),indices=[],pts=[],old=[],links=[];
 for(let j=0;j<row;j++)for(let i=0;i<col;i++){
 let k=j*col+i,u=i/7-1;pts[k]=new T.Vector3(u*(21+j*1.75),-j*6.2,-j*3.15+sin(i*1.73)*(1+j*.28));old[k]=pts[k].clone();
 if(i&&j)indices.push(k-col-1,k-1,k,k-col-1,k,k-col);
 for(let [di,dj] of [[1,0],[0,1],[1,1],[-1,1],[0,2],[2,0]])if(i-di>=0&&i-di<col&&j>=dj){
 let q=k-dj*col-di;links.push([q,k,pts[k].distanceTo(pts[q]),di+dj===2?.38:.89])}
 }
 geo.setIndex(indices);geo.setAttribute('position',pos);let clothMesh=mesh(parent,geo,2,0,0,0,1,1,1);
 clothMesh.pattern=new Uint8Array(indices.length/3);
 for(let t=0;t<indices.length;t+=3){
 let pt=indices[t],x=pt%col,y=floor(pt/col),d=abs(x-6.5);
 clothMesh.pattern[t/3]=(x===0||x===13||y===16||abs(d+abs(y-8)*.66-3.4)<.45||d<1&&y>5&&y<14)?3:2
 }
 let clock=0;
 return (dt,speed,side)=>{
 clock+=dt;
 while(clock>=1/90){
 clock-=1/90;
 for(let k=col;k<n;k++){
 let p=pts[k],a=old[k],x=p.x,y=p.y,z=p.z,f=k/n;
 p.x+=(x-a.x)*.963+(.13*sin(time*2.9+f*5)-.21-side*.39)*f;
 p.y+=(y-a.y)*.963-.26+f*(speed*.145+.055*cos(f*9+time*5));
 p.z+=(z-a.z)*.96-.095-speed*.29+.048*sin(time*4+f*6);
 a.set(x,y,z)
 }
 for(let iter=0;iter<4;iter++)for(let j=0;j<links.length;j++){
 let [u,v,len,stiff]=links[j],a=pts[u],b=pts[v],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
 let d=(1-len/(sqrt(x*x+y*y+z*z)||1))*stiff*(u<col?1:.5);
 if(u>=col){a.x+=x*d;a.y+=y*d;a.z+=z*d}
 b.x-=x*d;b.y-=y*d;b.z=min(b.z-z*d,-min(12,v/col*2))
 }
 }
 pts.forEach((p,i)=>pos.setXYZ(i,p.x,p.y,p.z));pos.needsUpdate=true
 }
}
function buildRig(k){
 const root=group(),bones=[],trunk=group(root),head=group(trunk),mantle=group(trunk),arm=group(trunk),wing=[];
 let cloth;
 if(k===4){
 orb(trunk,8,0,33,-14,23,22,28);orb(trunk,10,0,26,12,17,15,18);
 for(let s of [-1,1]){
 for(let i=0;i<4;i++){
 let base=group(trunk,s*11,23,12-i*8),end=group(base,27*s,14,18-i*12);
 wing.push([base,s*(i%2?1:-1)]);
 rod(base,11,[0,0,0],[27*s,14,18-i*12],4);
 rod(end,10,[0,0,0],[s*18,-37,10-i*6],5,true);
 orb(end,5,0,0,0,4,4,4)
 }
 for(let i=0;i<2;i++)orb(trunk,5,s*(5+i*5),28+i*4,28-i*3,3,4,4);
 rod(trunk,4,[s*9,20,25],[s*7,9,37],4,true)
 }
 }else if(k===5){
 orb(trunk,1,0,57,0,35,31,24);orb(trunk,13,0,57,15,25,19,17);orb(trunk,1,0,57,29,6,17,6);
 for(let i=0;i<9;i++){
 let t=i*tau/9;rod(trunk,3,[27*cos(t),57+23*sin(t),0],[57*cos(t),57+52*sin(t),-14],8,true)
 }
 for(let i=-2;i<=2;i++)rod(trunk,7,[i*8,39,0],[i*13,7+abs(i)*6,-12],5,true)
 }else if(k===6){
 orb(trunk,1,0,68,0,42,43,27);block(trunk,9,0,110,0,42,37,35);
 block(trunk,6,0,109,19,30,6,4);orb(trunk,13,0,73,25,12,16,7);
 for(let s of [-1,1]){
 let leg=group(root,s*20,48,0),shin=group(leg,0,-19,0);bones.push([leg,shin,s]);
 block(leg,1,0,-8,0,24,30,26);block(shin,9,0,-16,4,27,29,37);
 block(trunk,9,47*s,89,0,35,36,43);block(trunk,1,55*s,56,0,26,35,27);
 block(trunk,3,55*s,43,0,35,10,38);block(trunk,9,55*s,26,4,36,32,41);
 for(let i=0;i<3;i++)rod(trunk,13,[s*(32+10*i),101,0],[s*(38+11*i),124+i*4,-8],6,true)
 }
 }else if(k===-1||k===3||k===2){
 let boss=k===3,metal=k===2?4:0;
 // padded gambeson, cuirass, articulated faulds, paired pauldrons
 orb(trunk,1,0,111,0,22,30,14);orb(trunk,metal,0,128,1,28,24,18);
 for(let i=0;i<5;i++)orb(trunk,i===4?3:metal,0,117-6*i,1,22-i*.5,6,16-i*.6);
 orb(trunk,1,0,82,0,22,15,14);
 for(let s of [-1,1])for(let i=0;i<3;i++){
 let flap=block(trunk,0,s*(19+i*2),88-i*6,7,16,8,19);flap.rotation.z=s*.25;
 rod(trunk,3,[s*19,88-i*6,17],[s*28,89-i*6,17],1.6)
 }
 orb(trunk,3,0,126,18,6,7,3);orb(trunk,5,0,126,21,3,4,2);block(trunk,3,0,91,16,10,8,3);
 for(let s of [-1,1]){
 let leg=group(root,12*s,85,0),shin=group(leg,0,-40,0);
 bones.push([leg,shin,s]);
 orb(leg,1,0,-20,0,10,24,11);orb(leg,metal,s*3,-14,3,10,17,11);
 orb(shin,metal,0,0,4,10,10,10);orb(shin,3,0,1,12,4,4,3);
 rod(shin,metal,[0,-4,0],[0,-36,0],9);orb(shin,1,0,-38,4,9,7,16);orb(shin,metal,0,-38,13,9,6,9);
 for(let j=0;j<3;j++)orb(trunk,j===1?3:metal,s*(26+j*2),141-j*6,0,16,9,18);
 rod(trunk,metal,[s*29,133,0],[s*36,103,6],9);
 rod(trunk,metal,[s*36,103,6],[s*10,109,32+s*7],7);
 orb(trunk,1,s*10,109,32+s*7,7,8,7);
 rod(trunk,3,[0,119,18],[s*20,141,13],2);
 for(let i=0;i<3;i++)orb(trunk,3,s*32,140-i*5,14,2,2,3);
 }
 head.position.set(0,160,1);
 orb(head,metal,0,0,0,15,19,15);orb(head,1,0,-1,7,14,12,12);
 orb(head,metal,0,-8,10,12,10,11);block(head,3,0,3,16,27,3,6);
 block(head,5,0,-1,18,17,2,2);rod(head,3,[0,-13,21],[0,12,14],2);
 for(let i=-2;i<=2;i++)block(head,1,i*4,-9,20,2,8,3);
 for(let i=0;i<5;i++)orb(head,2,0,18+i*2,-i*8,3+i,7-i,10);
 for(let i=0;i<3;i++)orb(trunk,2,0,142+i*3,0,24-i*2,6,22-i);
 mantle.position.set(0,143,-17);
 if(k===-1){
 cloth=cape(mantle);
 arm.position.set(9,110,27);
 for(let n=0;n<3;n++){
 let gear=group(arm),c=13+n;
 block(gear,1,0,0,12,12,13,39);
 block(gear,c,0,5,20,10,6,40);
 if(n===0){
 block(gear,c,0,0,44,9,10,44);
 for(let j of [15,28,54])orb(gear,3,0,0,j,7,8,3);
 orb(gear,c,0,0,66,6,6,4)
 }else if(n===1){
 for(let s of [-1,0,1]){
 rod(gear,c,[s*3,0,15],[s*12,0,61-abs(s)*9],6);
 orb(gear,0,s*10,0,43,6,7,3)
 }
 }else{
 orb(gear,c,0,0,42,15,16,17);
 for(let s of [-1,1])rod(gear,c,[s*13,0,33],[s*11,1,67],6,true)
 }
 }
 }else{
 for(let i=-6;i<=6;i++)rod(trunk,k===2?1:2,[i*3,110,0],[i*7,8+abs(i)*3+8*sin(i*9),-19],10);
 for(let s of [-1,1])for(let i=0;i<3;i++)rod(head,boss?3:4,[s*(9+i*2),8,-i*4],[s*(16+i*10),45-i*5,-20],6,true);
 let staff=boss?64:39;
 rod(trunk,metal,[24,111,20],[staff,112,40],7);
 rod(arm,4,[staff,8,40],[staff,178,40],3);orb(arm,6,staff,174,40,7,10,7);
 if(boss)for(let s of [-1,1])rod(arm,3,[staff,149,40],[staff+14*s,190,40],5,true);

 if(boss){
 root.traverse(m=>{if(m.isMesh)m.tone=[16,17,18,19,16,20,20][m.tone]??16});
 // Layered obsidian pauldrons, fluted crown, luminous gorget and trailing armor fins.
 for(let side of [-1,1]){
 for(let i=0;i<4;i++){
 let X=side*(25+i*8);
 rod(trunk,16,[X,134-i*4,2],[X+side*16,167-i*2,-19],10,true);
 rod(trunk,19,[X,139-i*4,8],[X+side*14,162-i*3,-16],3,true);
 orb(trunk,16,X,136-i*4,0,14,11,20);
 orb(trunk,19,X,132-i*4,1,14,3,20)
 }
 for(let i=0;i<5;i++){
 let x=side*(21+i*6);
 rod(trunk,18,[x,123,-17],[side*(54+i*10),18+i*24,-43],9,true);
 rod(trunk,16,[x,99,4],[side*(38+i*6),25+i*6,11],9,true)
 }
 rod(head,19,[side*10,6,4],[side*33,49,-8],6,true);
 rod(head,20,[side*3,0,21],[side*16,4,18],3);
 for(let i=0;i<4;i++)rod(trunk,19,[0,104+i*7,20],[side*(22+i*3),120+i*7,14],2)
 }
 rod(head,16,[0,8,5],[0,57,-8],9,true);
 orb(trunk,20,0,126,23,8,13,6);orb(head,19,0,13,15,4,7,5)
 }
 }
 }else if(k===0){
 orb(trunk,1,0,50,0,22,24,43);rod(trunk,4,[0,55,-36],[0,64,-69],6,true);orb(trunk,2,0,59,20,25,25,27);
 for(let i=0;i<7;i++)rod(trunk,4,[0,68,26-i*9],[0,88-i*3,12-i*9],5,true);
 head.position.set(0,63,37);orb(head,4,0,0,3,17,20,22);orb(head,4,0,-8,25,10,10,16);
 for(let s of [-1,1]){
 orb(head,6,s*11,2,19,5,4,5);rod(head,4,[s*8,-10,32],[s*9,-24,34],3,true);
 rod(head,4,[s*9,12,0],[s*32,40,-20],4);rod(head,4,[s*32,40,-20],[s*38,63,-24],3,true);
 for(let i=0;i<3;i++)rod(head,4,[s*(15+i*7),19+i*9,-5-i*6],[s*(11+i*9),42+i*10,3-i*8],3,true);
 for(let u of [-1,1]){
 let leg=group(root,s*15,49,u*26),shin=group(leg,0,-23,-u*7);bones.push([leg,shin,s*u]);
 rod(leg,1,[0,5,0],[0,-24,-u*7],8);rod(shin,4,[0,0,0],[0,-22,6],4);orb(shin,1,0,-23,9,6,5,10)
 }
 }
 }else{
 orb(root,1,0,0,0,10,21,12);orb(root,4,0,5,9,10,10,10);
 for(let s of [-1,1]){
 orb(root,6,s*5,5,18,3,3,4);
 let w=group(root,6*s,0,0);wing.push([w,s]);
 for(let i=0;i<10;i++){
 let x=(19+i*5)*s,y=19-i*2;rod(w,1,[0,0,0],[x,y,4],5);
 rod(w,i%3?7:4,[x,y,4],[x+s*14,y-35+i*2,-20],4,true)}
 }
 }
 return {root,trunk,head,cloth,bones,arm,wing}
}
function pose(o,k,dt,inspect=false){
 const r=o.rig||(o.rig=buildRig(k)),hero=k===-1;
 let dive=hero&&!inspect?sin(Math.PI*clamp((o.dashTime+.09)/.33,0,1)):0;let a=dive>.25?atan2(o.dy,o.dx):hero?(mouse.used||autofire||touch?o.angle:1.02):atan2(player.y-o.y,player.x-o.x),yaw=atan2(cos(a),sin(a));
 if(k===1)yaw*=.57; if(k===3||k===5)yaw*=.34;
 if(inspect)yaw=turn;
 let old=r.root.rotation.y,delta=atan2(sin(yaw-old),cos(yaw-old));
 r.root.rotation.y=old+delta*(r.init?1-Math.exp(-dt*19):1);r.init=true;
 let walk=inspect?false:hero?o.walk:!ready,speed=inspect?gust:o.dashTime>0?2.9:walk?1:0;
 r.root.scale.setScalar(inspect?[1.02,1.42,1.34,.91,.93,1.63,1.5,1.26][k+1]:[.91,1.01,.83,.875,1.38,1.0,1.03,1.17][k+1]);
 r.trunk.position.y=sin(time*2.3)*1.3+(walk?abs(sin(o.step))*3:0);
 if(k===5){r.trunk.position.y+=10*sin(time*3+o.phase);r.trunk.rotation.z=.19*sin(time*2)}
 r.trunk.rotation.x=.04+(inspect?0:speed*.076);
 r.trunk.position.y-=17*dive;r.trunk.rotation.x+=.72*dive;r.head.rotation.x=-.45*dive;r.head.rotation.y=sin(time*1.9)*.09;
 for(let [l,h,s] of r.bones){
 l.rotation.x=mix(walk?s*sin(o.step)*.57:-s*.115,-.4+s*.91,dive);
 h.rotation.x=mix(walk?.15+max(0,s*cos(o.step))*.7:.08,.86+s*.46,dive)
 }
 for(let [w,s] of r.wing)w.rotation.z=s*sin(time*10+o.phase)*(k===4?.15:.72);
 if(r.cloth){
 r.cloth(dt,speed,clamp(delta,-1,1));r.arm.position.z=27-o.recoil*9;
 r.arm.children.forEach((gun,i)=>gun.visible=i===o.gun)
 }
 r.root.updateMatrixWorld(true);
 return r.root
}


// ASCII Magic's MIT-licensed scene functions run entirely on the device.
// Styles encoded and round-tripped through ASCII Magic MCP. Apply their
// character settings to a moving mesh instead of sending any frames online.
const recipeCodes=["recipe:v1:eyJ2IjoxLCJyZW5kZXJNb2RlIjoiY2hhcmFjdGVycyIsImNoYXJTZXQiOiJkZW5zZSIsImNvbnRyYXN0IjoxMTQsImJyaWdodG5lc3MiOjEwOCwiZm9udFNpemUiOjEyfQ==","recipe:v1:eyJ2IjoxLCJyZW5kZXJNb2RlIjoiY2hhcmFjdGVycyIsImNoYXJTZXQiOiJhc2NpaSIsImNvbnRyYXN0IjoxMjQsImJyaWdodG5lc3MiOjExMSwiZm9udFNpemUiOjEzfQ==","recipe:v1:eyJ2IjoxLCJyZW5kZXJNb2RlIjoiY2hhcmFjdGVycyIsImNoYXJTZXQiOiJsZXR0ZXJzIiwiY29udHJhc3QiOjExMiwiYnJpZ2h0bmVzcyI6MTE2LCJmb250U2l6ZSI6MTJ9","recipe:v1:eyJ2IjoxLCJyZW5kZXJNb2RlIjoiY2hhcmFjdGVycyIsImNoYXJTZXQiOiJudW1iZXJzIiwiY29udHJhc3QiOjEyMCwiYnJpZ2h0bmVzcyI6MTA5LCJmb250U2l6ZSI6MTF9"];
const recipes=recipeCodes.map(s=>JSON.parse(atob(s.slice(10))));
const looks=recipes.map(r=>r.charSet);
let copyUntil=0;
async function copyStyle(){
 try{await navigator.clipboard.writeText(recipeCodes[look]);copyUntil=performance.now()+1800}
 catch{prompt('Copy the ASCII Magic recipe',recipeCodes[look])}
}
let look=0;
try{look=Math.max(0,looks.indexOf(localStorage.duskmireLook))}catch{}
const scales=looks.map(n=>MagicArt.ramp(MagicArt.LOOKS[n].chars).filter(c=>c!==' '));
function rotateLook(){
 look=(look+1)%looks.length;try{localStorage.duskmireLook=looks[look]}catch{}
 art.frame=-1;sound(494,740,.12,'triangle',.14)
}
let art={index:-1,frame:-1},pond={draw:MagicArt.items[5][0]()};
const pondKeys=Object.keys(MagicArt.items[5][1].palette);
function updatePond(){
 // Loop the background shimmer; interactive waves are evaluated live.
 let tick=abs(36-floor(time*12)%72);
 if(pond.cache?.[tick]){pond.rows=pond.cache[tick];return}
 let frame=pond.draw(tick/12);pond.cache??=[];
 pond.cache[tick]=pond.rows=frame.color.split('\n').map(row=>Array.from(row,c=>pondKeys.indexOf(c)))
}
function panorama(index,wide=false){
 let t=performance.now()/1000,tick=wide?0:floor(t*7)+1;
 if(art.index!==index){
 let [create,meta]=MagicArt.items[index];art={index,draw:create(),meta,frame:-1,image:surface(meta.cols*10,meta.rows*14)}
 }
 if(art.frame!==tick){
 let frame=MagicArt.restyle(art.draw(t),art.meta.palette,{look:looks[look],all:true,gamma:.82,lift:false});
 let rows=frame.text.split('\n'),cols=frame.color.split('\n'),p=art.image.getContext('2d');
 p.fillStyle=paper;p.fillRect(0,0,art.image.width,art.image.height);
 p.font='bold 16px Consolas, monospace';p.textBaseline='top';
 for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
 let ch=rows[j][i];if(ch===' ')continue;
 p.fillStyle=frame.palette[cols[j][i]]||'#a0bbdc';p.fillText(ch,i*10,j*14-1)
 }
 art.frame=tick
 }
 g.save();
 let sw=art.image.width,sh=art.image.height;
 if(!wide){
 g.globalAlpha=.89;g.drawImage(art.image,0,0,W,H);
 }else{
 let span=Math.max(1500,W/focus),dh=span*sh/sw;
 g.beginPath();g.rect(cx-span/2-4,-1050,span+8,852);g.clip();
 g.globalAlpha=.18;
 g.drawImage(art.image,cx-span/2,-202-dh*.65,span,dh)
 }
 g.restore()
}
function captionLook(y){
 let title='[ G ]  '+looks[look].toUpperCase()+' ASCII';
 if(look===1)title='[ G ]  CLASSIC ASCII';
 g.save();g.fillStyle='#060a14e0';g.fillRect(12,y-18,325,36);g.restore();let over=button(10,y-21,185,42,rotateLook);
 text(title,28,y,19,over?white:teal,'left');
 let hot=button(202,y-22,160,44,copyStyle);
 text(performance.now()<copyUntil?'Copied':'[ Copy recipe ]',207,y,16,hot?white:muted,'left')
}
const paper='#080912';
const tones=[[205,222,242],[102,111,134],[221,63,56],[245,192,106],[226,212,182],[140,255,251],[255,67,39],[157,128,188],[77,158,114],[126,143,173],[140,186,158],[70,133,132],[201,227,213],[255,156,45],[71,227,255],[213,110,255],[135,87,209],[51,31,90],[79,37,145],[195,133,255],[245,197,255],[151,99,51],[238,155,65],[71,151,190],[143,63,42]];
const ink=tones.map(rgb=>Array.from({length:16},(_,i)=>'rgb('+rgb.map(v=>round(v*(.101+i*.062))).join(',')+')'));
const alphabet=Array.from({length:95},(_,i)=>String.fromCharCode(i+32)).join('');
const atlas=surface(95*19*2,13*16*26),brush=atlas.getContext('2d');
const glyphIndex={};
const medium=surface(190*10,208*14),mid=medium.getContext('2d');
const compact=surface(190*6,208*8),small=compact.getContext('2d');

const palettes=[[],[8,10,9,12],[21,22,3,13],[23,14,9,12],[24,2,1,13],[17,18,16,19]];
function sceneArt(){
 const [ground,leaf,rock,bright]=palettes[wave];
 function rune(x,y,ch,t,l){
 g.fillStyle=paper;g.fillRect(x-4,y-6,8,12);remember(x,y,[null,x-4,y-6,0,0,8,12,order++]);glyph(ch,x,y,t,l,9,12)
 }
 for(let i=-240;i<=240;i++){
 let x=i*7;
 if(wave===2){
 if(i%16)continue;
 let top=-235-R(140,360),r=R(27,64);
 for(let y=top;y<-194;y+=10){
 let f=(y-top)/(-194-top),width=f>.87?9:r*(.22+f)*(.64+((y-top)%60)/100);
 for(let a=-floor(width/7);a<=width/7;a++){
 let l=R(4,11)-a*.56;
 rune(x+a*7,y,f>.87?pick('||#'):pick('X^/\\Y'),f>.87?3:leaf,l)
 }
 }
 continue
 }
 let height=wave===3?110+92*sin(i*.18)+R(-14,13):wave===4?158+65*sin(i*.076)+25*sin(i*.38)+R(-15,16):215+28*cos(i*.21);
 let pillar=abs(i)%24;
 if(wave===5&&pillar<5)height=305-pillar*14;
 for(let j=0;j<height/10;j++){
 let y=-198-j*10,q=sin(i*.73+j*.9)+sin(i*.2-j*.64);
 if(wave===5){
 if(pillar>7&&pillar<17&&j>3&&j<18-abs(pillar-12))continue;
 rune(x,y,pillar<5?'|':pick('mWx88%'),pillar===2?19:rock,4+3*sin(i*.6)+j*.17+(j%5===0?2:0))
 }else if(wave===4){
 rune(x,y,q>1.54?pick('^|*'):pick('Q%8mW@'),q>1.54?13:rock,q>1.54?13:R(4,9))
 }else rune(x,y,q>1?'*':pick('o80#%'),rock,R(3,9)+j*.32)
 }
 }
 for(let x=-1200;x<=1200;x+=R(65,133)){
 let y=R(-205,-157);
 if(wave===2){
 for(let i=-6;i<=6;i++)for(let j=-3;j<=3;j++)if(hypot(i,j*1.8)<R(4,7))rune(x+i*7,y+j*10,pick('wo%8Q'),22,R(5,12)-j);
 }else{
 for(let i=-4;i<=4;i++)for(let j=0;j<12-abs(i)*2;j++){
 let a=x+i*7+j*2,b=y-j*10;
 rune(a,b,wave===3?pick('X/|\\'):pick('#%MW'),i<0?bright:rock,8+j*.37-abs(i))
 }
 }
 }
}
function weather(x,y,w,h){
 if(wave===1)return;
 for(let i=0;i<220*quality*quality;i++){
 let a=x+((i*239.37+time*22+14*sin(i+time)-x)%w+w)%w;
 let b=y+((i*117.66+time*(wave===4?-49:30)-y)%h+h)%h;
 glyph(['','','~','*',"'","+" ][wave],a,b,palettes[wave][3],6+5*sin(i+time*2),9,12)
 }
}
function buildLand(){
 tiles.clear();under?.close?.();
 if(nextLand?.wave===wave){
 under=nextLand.image;wind=nextLand.wind;data=nextLand.data;nextLand=null;requested=0;prepareLand();return
 }
 under=surface(3520,2850);wind=[];data=new Map();order=0;if(!glyphIndex.A){brush.clearRect(0,0,atlas.width,atlas.height);
 brush.font='bold 24px Consolas,monospace';brush.textAlign='center';brush.textBaseline='middle';
 [...alphabet].forEach((ch,i)=>{glyphIndex[ch]=i;
 for(let t=0;t<ink.length;t++)for(let l=0;l<16;l++){
 brush.fillStyle=ink[t][l];brush.fillText(ch,(i+(t%2)*95)*19+9,((t>>1)*16+l)*26+13)
 }});mid.imageSmoothingQuality='high';mid.drawImage(atlas,0,0,medium.width,medium.height);small.imageSmoothingQuality='high';small.drawImage(atlas,0,0,compact.width,compact.height);}
 grow();prepareLand()
}
function glyph(ch,x,y,c,l,w,h){
 if(!ch||ch===' ')return;
 if(g.canvas===under)remember(x,y,[ch,x,y,c,l,w,h,order++]);
 let id=glyphIndex[ch]||1;
 if((w<7&&mode==='run'&&focus>=1.38)||(mode==='run'&&w<=11&&focus<1.38&&w>=7)){g.drawImage(medium,(id+(c%2)*95)*10,((c>>1)*16+clamp(l|0,0,15))*14,10,14,x-w*.5,y-h*.5,w,h);return}
 if(w<7&&mode==='run'){g.drawImage(compact,(id+(c%2)*95)*6,((c>>1)*16+clamp(l|0,0,15))*8,6,8,x-w*.5,y-h*.5,w,h);return}
 g.drawImage(atlas,(id+(c%2)*95)*19,((c>>1)*16+clamp(l|0,0,15))*26,18,26,x-w*.5,y-h*.5,w,h)
}
const tiles=new Map();
let wind=[],under,data,scenery,nextLand,requested=0;
// Generate one map ahead. Keep the detail commands packed until zoom requests them.
function terrainThread(){
 let wave,atlas,g,under,wind,data,seed,order,ctx=null;
 const glyphIndex={},mode='terrain',focus=1;
 onmessage=e=>{
 if(e.data.atlas){atlas=new OffscreenCanvas(e.data.atlas.width,e.data.atlas.height);atlas.getContext('2d',{willReadFrequently:true}).drawImage(e.data.atlas,0,0);e.data.atlas.close();for(let i=32;i<=126;i++)glyphIndex[String.fromCharCode(i)]=i-32;return}
 wave=e.data.wave;seed=e.data.seed;order=0;data=new Map();wind=[];
 under=new OffscreenCanvas(3520,2850);under.getContext('2d',{willReadFrequently:true});grow();
 let image=under.transferToImageBitmap(),transfer=[image];
 for(let [key,list] of data){
 let buf=new Float32Array(list.length*8);
 for(let i=0;i<list.length;i++){let item=list[i];item[0]=item[0]?item[0].charCodeAt(0):0;buf.set(item,i*8)}
 data.set(key,buf);transfer.push(buf.buffer)
 }
 postMessage({image,wind,data,wave},transfer);data=under=null
 }
}
function prepareLand(){
 if(!window.OffscreenCanvas||!window.Worker||!window.createImageBitmap)return;
 if(!scenery){
 let src='const {PI,sin,cos,abs,min,max,sqrt,floor,round,atan2,hypot}=Math,X0=1760,Y0=1130,paper="#080912",regions='+JSON.stringify(regions)+',palettes='+JSON.stringify(palettes)+';\n';
 let local=[rand,sceneArt,crossing,dry,glyph,remember,grow].join('\n');
 for(let [key,fn] of Object.entries({clamp,mix,R,pick,shore,farBank,wet}))local+='\nconst '+key+'='+fn+';';
 src+='('+terrainThread.toString().replace('onmessage=',local+'\nonmessage=')+')()';
 let url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
 try{scenery=new Worker(url)}catch{return}finally{URL.revokeObjectURL(url)}
 scenery.onerror=()=>{scenery?.terminate();scenery=null};
 scenery.onmessage=({data:d})=>{if(d.wave!==requested)d.image.close();else nextLand=d};
 createImageBitmap(atlas).then(bitmap=>{
 if(!scenery){bitmap.close();return}
 scenery.postMessage({atlas:bitmap},[bitmap]);scenery.loaded=true;prepareLand()
 }).catch(()=>{scenery.terminate();scenery=null});
 }
 if(!scenery.loaded)return;
 let target=wave===5?1:wave+1;
 if(requested===target)return;
 nextLand?.image.close();nextLand=null;requested=target;
 scenery.postMessage({wave:target,seed:seed^target})
}
function* tileCommands(key){
 let list=data.get(key);if(!list)return;
 if(Array.isArray(list)){yield* list;return}
 for(let i=0;i<list.length;i+=8)yield [list[i]?String.fromCharCode(list[i]):null,list[i+1],list[i+2],list[i+3],list[i+4],list[i+5],list[i+6],list[i+7]]
}
function remember(x,y,cmd){
 let key=floor((x+X0)/200)+32*floor((y+Y0)/200);
 if(!data.has(key))data.set(key,[]);data.get(key).push(cmd)
}
function detail(x,y,w,h){
 for(let j=floor((y+Y0)/200);j<=(y+h+Y0)/200;j++)for(let i=floor((x+X0)/200);i<=(x+w+X0)/200;i++){
 let key=i+32*j,ox=i*200-X0,oy=j*200-Y0;
 if(!tiles.has(key)){
 let prev=g,t=surface(400,400);g=t.getContext('2d');g.scale(2,2);g.translate(-ox,-oy);g.fillStyle=paper;g.fillRect(ox,oy,200,200);
 let cmds=[];
 for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)for(let cmd of tileCommands(key+a+b*32))if(abs(cmd[1]-ox-100)<111&&abs(cmd[2]-oy-100)<111)cmds.push(cmd);
 cmds.sort((a,b)=>a[7]-b[7]);
 for(let [ch,x,y,c,l,w,h] of cmds)if(ch)glyph(ch,x,y,c,l,w,h);else g.fillRect(x,y,w,h);
 if(tiles.size>60)tiles.delete(tiles.keys().next().value);tiles.set(key,t);g=prev
 }
 g.drawImage(tiles.get(key),ox,oy,200,200)
 }}
let order=0;
function grow(){
 g=under.getContext('2d');g.fillStyle=paper;g.fillRect(0,0,3520,2850);g.translate(X0,Y0);
 for(let y=-950;y<1530;y+=10)for(let x=-1700;x<1700;x+=7){
 let a=x+R(-2,2),b=y+R(-2,2);
 if(wet(a,b))continue;
 let light=8.2+sin(x*.023+sin(y*.034))*2+cos(y*.034+x*.006)*1.7+sin(x*.06+y*.036)-max(0,(-160-y)*.052,(abs(x)-585)*.011,(y-560)*.04);
 if(light+R(-2,3)<0)continue;
 for(let i=0;i<(wave<=2?2:1);i++)glyph(pick(['','/\\|/\\|v','/\\|vi','.:--=x','x+~%:','.:#=x'][wave]),a+R(-3,3),b+R(-4,4),palettes[wave][0],light+R(-4,3),11,16);
 if((x*73+y*17)%41===0)wind.push([x,y,light]);if(rand()<.068)glyph(pick('o**.'),a,b-7,palettes[wave][3],light+R(1,7),8,11)
 }
 for(let x=-1700;x<1700;x+=7)for(let b of [shore(x),farBank(x)])for(let i=0;i<3;i++)glyph(pick('~-~_'),x,round((b+R(-12,12))/10)*10,11,R(4,9),9,12);
 function tree(x,y,w,h,reflect=false){
 for(let j=-h;j<h;j+=10)for(let i=-w;i<w;i+=7){
 let q=hypot(i/w,j/h)+R(-.13,.13),a=x+i,b=y+j;
 if(q>1||reflect&&!wet(a,b))continue;
 g.fillStyle=paper;g.fillRect(a-4,b-6,8,12);remember(a,b,[null,a-4,b-6,0,0,8,12,order++]);
 let l=10-5*q-3*j/h-2*i/w+R(-3,3);
 glyph(pick('Qq9o80@dbO'),a,b,reflect?11:10,l*(reflect?.64:.95),9,12)
 }}
 // Inlaid timber or stone decking, posts and lanterns.
 for(let [a,slope] of regions[wave][2])for(let y=-106;y<=628;y+=8){
 let x=a+slope*(y-200),j=round((y+106)/8);
 if(y<shore(x)-24||y>farBank(x)+24||regions[wave][3].some(([u,v,w,h])=>((x-u)/w)**2+((y-v)/h)**2<.91))continue;
 for(let i=-7;i<=7;i++){
 let edge=abs(i)===7,lamp=edge&&j%6===0;
 let u=x+i*7;
 g.fillStyle=paper;g.fillRect(u-4,y-5,8,10);remember(u,y,[null,u-4,y-5,0,0,8,10,order++]);
 glyph(lamp?'@':edge?'H':j%4===0?'=':i===0?'+':pick('-_:='),u,y,lamp?3:wave<3?21:palettes[wave][2],lamp?15:edge?12:R(5,10),9,11)
 }
 }
 if(wave!==1)sceneArt();else for(let side of [-1,1]){
 for(let j=0;j<210;j++){
 let x=j*7*side,Ht=125+28*sin(j*.16)+25*cos(j*.35)+R(-10,10);
 if(j<29)Ht=211+9*sin(j*.4)+R(-8,7)+(j>=13&&j<21?40:0);
 if(j<13)Ht=199-abs(j)*1.5+R(-7,7);
 if(j>=32&&j<=43)Ht=128+36*cos((j-37)*.23)+R(-8,8);
 if(j>0&&j%47<8&&j>20)Ht+=59;
 for(let i=0;i<Ht/10;i++){
 let y=-189-i*10,r=hypot(x,y+257);
 if(j<13&&(y>=-257||r<90))continue;
 if(j>33&&j<41&&i>4&&i<13-abs(j-37))continue;
 let edge=min(Ht-i*10,abs(r-90)),column=j>=13&&j<21||j%47<8;
 let l=5+i*.22+(edge<12?4:0)+R(-2,2)+(column?3*cos(j*1.69):1.3*sin(j*.35))-(i%4===0&&!column?2:0);
 g.fillStyle=paper;g.fillRect(x-4,y-5,8,11);remember(x,y,[null,x-4,y-5,0,0,8,11,order++]);
 if(r>89&&r<120&&y<-257)l+=sin(atan2(x,y+257)*26)*3+2;
 let ch=column&&j%3===0?'|':l>10?pick('@%WM#8'):l>6?pick('bwqmQO80'):pick('oxv;:=+.');glyph(ch,x,y,9,l,9,12)
 }}
 for(let j=0;j<15;j++){
 let x=side*(145+j*99);
 tree(x,-205+R(-18,16),R(27,66),R(20,56));
 if(j%3===1)tree(x+32,-193,33,29);tree(x,784,81,92);
 if(abs(x-350)>150&&j%3!==0)tree(x,farBank(x)-13,74,91,true)
 }
 for(let j=0;j<14;j++)tree(side*1140,-179+j*78,109,97)
 }
 g=ctx
}

// Each water cell samples the impulse train. The gradient selects a glyph,
// and refracts the moon, reflected foliage and animated silhouettes.

// The water is a terminal: one printable ASCII character per fixed-width cell.
// Row strings retain the full text representation of the surface.
const waterType=surface(950,16*16*14);
{
 let pen=waterType.getContext('2d');pen.font='12px Consolas,monospace';pen.textAlign='center';pen.textBaseline='middle';
 for(let tone of [0,9,10,11,15])for(let l=0;l<16;l++){
 pen.fillStyle=ink[tone][l];
 for(let ch of "~-,. =oOQ@*'_8%#0W()/\\")pen.fillText(ch,(ch.charCodeAt(0)-32)*10+5,(tone*16+l)*14+7)
 }
}
const tide=new Float32Array(600*80);

function tideAt(x,y){return tide[(round(y/12)+14)*600+round(x/7.2)+300]||0}
// The surface is anchored to world coordinates so the camera can pan at
// full speed between updates. Include an extra border for quick dashes.
let lake={stamp:-2};
function drawWater(x,y,w,h){
 let r=lake,scale=focus>1.38?1.7:1,top=max(-120,y-48),bottom=min(642,y+h+48);
 if(bottom<=top)return;
 if(r.level!==wave||r.scale!==scale||time-r.stamp>=(quality<1?1/23:1/30)||x<r.x||x+w>r.end||max(y,-120)<r.y||min(y+h,642)>r.bottom){
 let left=floor(x)-56,width=Math.ceil(w)+112,height=Math.ceil(bottom-top);
 let bw=Math.ceil(width*scale/128)*128,bh=Math.ceil(height*scale/128)*128;
 if(!r.canvas||r.canvas.width<bw||r.canvas.height<bh)r.canvas=surface(max(bw,r.canvas?.width||0),max(bh,r.canvas?.height||0));
 let prev=g;g=r.canvas.getContext('2d');g.resetTransform();g.clearRect(0,0,r.canvas.width,r.canvas.height);
 g.setTransform(scale,0,0,scale,-left*scale,-top*scale);
 waterField(left,top,width,height);g=prev;
 Object.assign(r,{stamp:time,x:left,y:top,end:left+width,bottom,scale,level:wave})
 }
 g.drawImage(r.canvas,r.x,r.y,r.canvas.width/scale,r.canvas.height/scale)
}
function waterField(x0,y0,w,h){
 updatePond();tide.fill(0);
 const waves=rings.filter(r=>r.water).map(r=>{
  let t=1-r.t/r.life;return {x:r.x,y:r.y,rad:r.rad*t*(1.32-.32*t),strength:min(1,t*10)*Math.pow(1-t,.45)}
 });
 let left=floor(x0/7.2),right=Math.ceil((x0+w)/7.2),bank=[],far=[];
 for(let i=left;i<=right;i++){bank.push(shore(i*7.2));far.push(farBank(i*7.2))}
 g.save();g.textBaseline='middle';g.textAlign='center';g.font='12px Consolas, monospace';
 for(let j=max(-9,floor(y0/12));j<=min(52,(y0+h)/12);j++){
 let y=j*12,ambient=sin(j*1.64+time*1.65)*3+cos(j*.8-time)*2;
 let active=waves.filter(r=>abs((y-r.y)*1.12)<=r.rad+14);
 for(let i=left;i<=right;i++){
 let x=i*7.2,u=i-left,b=bank[u],f=far[u];
 if(y<b+3||y>f-4||dry(x,y)){continue}
 let power=0,sx=0,sy=0,offset=ambient;
 for(let r of active){
 let a=x-r.x,v=(y-r.y)*1.12;
 if(abs(a)>r.rad+12||abs(v)>r.rad+12)continue;
 let d=sqrt(a*a+v*v)+.01,z=r.rad-d+2*sin(.53*i+j);
 if(z< -11||z>85)continue;
 let band=round(z/29),edge=abs(z-band*29);
 if(edge>11.5)continue;
 let l=r.strength*(1-edge/15)*(1-band*.16);
 offset+=l*9*a/d*(band%2?-1:1);
 if(l>power){power=l;sx=a/d;sy=v/d}
 }
 tide[(j+14)*600+i+300]=offset;
 let m=x>800?1185:x<-350?-910:325,dist=abs(x-m)<93?hypot(x-m+offset,y-(shore(m)+farBank(m))*.5):200;
 let q=sin(i*.13+time*.67+sin(j))+sin(j*2.43+time*.51)+cos(j*.42+i*.095-time*.55);
 let c=q>1.35?'~':q>.43?'-':q>-.2?',':q>-.95?'.':' ',tone=9,l=4+q*1.6;
 let pi=pond.rows[clamp(floor((y-b)*34/(f-b)),0,33)][(i+960)%96];
 if(pi>=0&&pi<=15){
 l=clamp(l+(pi-7)*.7,1,14);
 if(pi>=10){c=pi>=13?'=':'~';tone=11}
 }else if(pi>=16&&pi<20){c='oOQ@'[pi-16];tone=10;l=pi-10}
 else if(pi>=20){c=pi<22?'*':"'";tone=pi<22?15:0;l=13}
 if(y-b<13||f-y<13){c=i%5?'_':'~';tone=11;l=7}
 if(dist<74){c='8Q@%o#0W'[abs(floor(i*1.7+j*2+offset*.26))%8];l=10+cos(j+i*.13)*3+(dist>61?3:0);tone=0}
 if(power>.10){
 c=abs(sx)>.93?sx<0?'(':')':abs(sx)<.37?power>.73?'=':'~':sx*sy>0?'/':'\\';
 l=max(l*.7,5+power*11);tone=0
 }
 
 if(c!==' ')g.drawImage(waterType,(glyphIndex[c]||1)*10,(tone*16+clamp(l|0,0,15))*14,10,14,x-5,y-7,10,14)
 }
 
 }
 g.restore()
}
// A depth-tested orthographic rasterizer. The fragment output is a glyph and a shade.
const occupied=new Uint16Array(144*144),rowMin=new Uint8Array(144),rowMax=new Int16Array(144);
let pixels=0;
const size=144,N=size*size,depth=new Float32Array(N),value=new Float32Array(N),material=new Uint8Array(N),projected=new Float32Array(4096);
function project(root,cell){
 depth.fill(-999);pixels=0;rowMin.fill(size);rowMax.fill(-1);
 root.traverseVisible(m=>{
 if(!m.isMesh)return;
 const P=m.geometry.attributes.position.array,I=m.geometry.index.array,E=m.matrixWorld.elements,A=projected;
 for(let i=0;i<P.length;i+=3){
 let x=P[i],y=P[i+1],z=P[i+2],u=E[0]*x+E[4]*y+E[8]*z+E[12],v=E[1]*x+E[5]*y+E[9]*z+E[13],w=E[2]*x+E[6]*y+E[10]*z+E[14];
 A[i]=72+u/cell;A[i+1]=72+(88-v*.947+w*.32)/(cell*1.48);A[i+2]=(v*.32+w*.947)/cell
 }
 for(let n=0;n<I.length;n+=3){
 let a=I[n]*3,b=I[n+1]*3,c=I[n+2]*3,x=A[a],y=A[a+1],z=A[a+2],u=A[b]-x,v=A[b+1]-y,w=A[b+2]-z,U=A[c]-x,V=A[c+1]-y,Z=A[c+2]-z;
 let det=u*V-U*v;if(abs(det)<.001)continue;
 let x0=max(0,Math.ceil(x+min(0,u,U))),x1=min(size-1,floor(x+max(0,u,U))),y0=max(0,Math.ceil(y+min(0,v,V))),y1=min(size-1,floor(y+max(0,v,V)));
 if(x1<x0||y1<y0)continue;
 let nx=(v*Z-w*V)*1.48,ny=w*U-u*Z,nz=det*1.48,L=Math.sign(det)/sqrt(nx*nx+ny*ny+nz*nz);
 let lum=.27+.64*max(0,(-nx*.63-ny*.66+nz*.41)*L)+.31*Math.pow(1-nz*L,3)+.55*Math.pow(max(0,(-nx*.31-ny*.38+nz*.87)*L),18);
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
 let s=((i-x)*V-(j-y)*U)/det,t=((j-y)*u-(i-x)*v)/det;
 if(s<0||t<0||s+t>1)continue;
 let d=z+w*s+Z*t,id=i+j*size;
 if(d>depth[id]){
 if(depth[id]===-999){occupied[pixels++]=id;if(i<rowMin[j])rowMin[j]=i;if(i>rowMax[j])rowMax[j]=i}
 depth[id]=d;material[id]=m.pattern?m.pattern[n/3]:m.tone;value[id]=m.tone===5||m.tone===6?1:lum}
 }
 }
 })
}
function figure(o,dt,inspect=false){
 let p=o===study||o===player,k=p?-1:o.k,foot=inspect?88:p?73:feetOffset[k],a=o.x,b=o.y,water=!inspect&&wet(a,b+foot),cell=(inspect?2.21:(p?3.68:3.82)/min(1.13,sqrt(focus)))*recipes[look].fontSize/12,h=cell*1.52;
 if(!p&&o.age<.58){text('!',a,b,24,'#ed8a78');return}
 if(water&&!p&&k!==1&&k!==5&&time>(o.ripple||0)){o.ripple=time+1.67;ring(a,b+foot,'#97a6ae',115,1.85,true)}
 
 project(pose(o,k,dt,inspect),cell); let bottom=88,y0=inspect?[0,-14,-88,6,8,-32,-3,0][k+1]:b+foot-bottom+(k===1?sin(time*5+o.phase)*7-32:water?11:0);
 if(o===player&&o.dashTime>-.12){
 let fade=clamp((o.dashTime+.12)*5,0,1);
 g.save();
 for(let n=3;n;n--){
 let dist=n*29*min(1,(.24-o.dashTime)*10);
 g.globalAlpha=fade*(4-n)*.19;
 for(let i=n;i<pixels;i+=6){let id=occupied[i];
 text(id%3?'=':'+',a+(id%size-72)*cell-o.dx*dist,y0+((id/size|0)-72)*h-o.dy*dist,9,teal);}
 }
 g.restore()
 }
 // Space cells occlude the grass between the strokes of the armor.
 g.fillStyle=paper;
 for(let j=0;j<size;j++){
 let y=y0+(j-72)*h;if(water&&y>b+foot)continue;
 for(let i=rowMin[j];i<=rowMax[j];i++){
 let id=i+j*size;if(depth[id]<-900)continue;
 let start=i;while(i+1<size&&depth[j*size+i+1]>-900)i++;
 g.fillRect(a+(start-72-.73)*cell,y-h*.64,(i-start+1.5)*cell,h*1.28)
 }}
 for(let index=0;index<pixels;index++){
 let id=occupied[index];
 let x=a+(id%size-72)*cell,y=y0+((id/size|0)-72)*h;
 if(water&&y>b+foot)continue;
 let c=material[id],f=value[id],edge=depth[id+1]<-900||depth[id-1]<-900;
 let l=min(15,(edge?3:0)+f*15+sin(id*271)*.75+(o.flash>0||o.inv>0?5:0));
 let recipe=recipes[look],grad=scales[look];
 l=clamp(((l-7.5)*recipe.contrast/100+7.5)*recipe.brightness/100,1,15);
 let ch=grad[clamp(floor((l/16+.025*sin(id))*grad.length),0,grad.length-1)];
 if(c===6||c===5)ch='@';if(c===0||c===4)l=min(15,l+1.25);if(k===3){if(c===19)l=min(15,l+4);if(c===16)l=min(15,l+3.1);if(c===18||c===17)l*=.77}
 if(c===20){l=15;ch=id%2?'*':'@'}if(c>=13&&c<=15){l=min(15,l*.57+8);ch=['=+#','/X*','@%&'][c-13][id%3]}
 glyph(ch,x,y,c,l,cell*1.23,h*1.16);
 if(water){let ry=2*(b+foot)-y;if(wet(x,ry))glyph(ch,x+tideAt(x,ry),ry,c,l*.57,cell*1.22,h*1.16)}
 }
 if(inspect||!p)return;
 text('Warden',a,b-122,15,'#edece1');

}
function button(x,y,w,h,fn){btns.push({x,y,w,h,fn});return mouse.used&&mouse.x>x&&mouse.y>y&&mouse.x<x+w&&mouse.y<y+h}

function text(t,x,y,s=20,c='#eee',align='center'){
 g.font=round(s*.83)+'px Consolas,monospace';g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(t,x,y);g.textAlign='left';g.textBaseline='alphabetic'
}
function box(x,y,w,h,c){g.fillStyle=paper;g.fillRect(x,y,w,h)}
function frame(x,y,w,h,c,b){
 box(x,y,w,h);let t='+'+'-'.repeat(max(0,round(w/8.8)-2))+'+';
 for(let j of [y,y+h])text(t,x+w/2,j,19,c);
 for(let j=y+12;j<y+h-5;j+=13)for(let i of [x,x+w])text('|',i,j,18,c)
}
function keycap(t,x,y,w){text('['+t+']',x,y,20,gold)}
function heading(t,x,y,s){text(t,x,y,s,white)}
// Refresh oldest visible poses first; independently composite each actor at
// its current position. Damage bars and hit sparks remain frame accurate.
function actor(o,dt){
 if(o===player||o.age<.58)return figure(o,dt);
 let k=o.k,a=o.x,b=o.y,boss=k===3,scale=focus>1.38?1.6:1;
 let w=boss?400:258,h=boss?680:466,top=boss?246:165;
 if(!o.sprite||o.scale!==scale){o.sprite=surface(round(w*scale),round(h*scale));o.scale=scale;o.drawn=undefined}
 if(o.refresh||o.drawn===undefined||o.style!==look){
 let prev=g;g=o.sprite.getContext('2d');g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,w,h);
 g.translate(w/2-a,top-b);figure(o,min(.1,time-(o.drawn??(time-dt))));
 g=prev;o.drawn=time;o.style=look;o.refresh=false;
 }
 g.drawImage(o.sprite,a-w/2,b-top,w,h);
  if(o.hp<o.max&&k!==3)text('['+'#'.repeat(Math.ceil(8*o.hp/o.max)).padEnd(8,'-')+']',a,b-[86,58,112,170,52,82,94][k],14,'#ffc2a7')
}
function drawActors(dt){
 let visible=mobs.filter(o=>abs(o.x-cx)<W/2/focus+160&&abs(o.y-cy)<H/2/focus+210);
 let due=visible.filter(o=>o.age>=.58&&o.drawn!==undefined&&time-o.drawn>(o.k===3?.034:.056));
 for(let o of due)o.priority=(time-o.drawn)*(o.k===3?1.8:1)+(o.flash>.05?.035:0);
 due.sort((a,b)=>b.priority-a.priority);
 for(let i=0;i<min(due.length,dt>.022?2:3);i++)due[i].refresh=true;
 visible.push(player);visible.sort((a,b)=>a.y-b.y);
 for(let o of visible)actor(o,dt)
}
function renderWorld(dt){
 if(mode!=="run")return;
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';
 g.save();g.translate(W/2+shake*sin(time*110),H/2+shake*cos(time*91));g.scale(focus,focus);g.translate(-cx,-cy);
 g.fillStyle=paper;g.fillRect(cx-W/2-15,cy-H/2-15,W+30,H+30);
 let x=round(cx-W/2/focus)-12,y=round(cy-H/2/focus)-12,w=round(W/focus)+25,h=round(H/focus)+25;
 g.drawImage(under,X0+x,Y0+y,w,h,x,y,w,h);
 if(focus>1.38)detail(x,y,w,h);
 if(y<-360){
 g.save();g.globalCompositeOperation='lighter';panorama(wave-1,true);g.restore()
 }
 weather(x,y,w,h);if(wave<=2)for(let [i,j,v] of wind)if(i>x&&i<x+w&&j>y&&j<y+h){
 let s=sin(i*.019+time*1.9+cos(j*.035));
 glyph(s>.42?'/':s<-.42?'\\':'|',i+s*3,j,palettes[wave][0],v+3,11,17)
 }
 drawWater(x,y,w,h);drawWarnings();
 for(let r of rings){
 if(r.water)continue;
 let t=r.t/r.life,rad=r.rad*(1-t*t),count=max(8,round(rad*.43));
 g.globalAlpha=min(1,t*1.6);
 for(let j=0;j<count;j++){
 let a=tau*j/count;text('*',r.x+cos(a)*rad,r.y+sin(a)*rad*.83,15,r.col)
 }
 g.globalAlpha=1
 }
 for(let d of drops){
 let y=d.y+5*sin(time*4);g.save();g.shadowColor=paper;g.shadowBlur=4;
 g.globalAlpha=d.t<3?.65+.35*sin(13*time):1;
 text('<     >',d.x,y,19,teal);sigil(3,d.x,y,'#ff977b',12-d.t);
 text('~==~',d.x,d.y+23,14,teal);g.restore()
 }
 drawActors(dt);
 let muzzle=player.muzzle;
 if(muzzle&&time-muzzle.start<.135){
 let {a,x,y,n,start}=muzzle,t=(time-start)/.135;
 g.save();g.translate(x,y);g.rotate(a);g.translate(42,0);g.globalAlpha=1-t*t;
 let color=arsenal[n].color;
 for(let i=-2;i<=2;i++){
 g.save();g.rotate(i*[.32,.55,.79][n]);
 text(['--+','*.+','~o~'][n],10+t*(i?19:32),0,16,color);g.restore()
 }
 text(['<*>','*X*','(@)'][n],0,0,24,white);g.restore()
 }
 for(let b of shots){
 if(abs(b.x-cx)>W/2/focus+90||abs(b.y-cy)>H/2/focus+90)continue;
 let n=b.n,col=n<0?n===-2?'#d198ff':'#ff8061':arsenal[n].color;
 g.save();g.translate(b.x,b.y);g.rotate(b.a);
 g.globalAlpha=.37;
 text(n<0?'..': ['..--==','.:','~:o:~'][n],n===1?-17:-34,0,14,col);
 g.globalAlpha=1;
 if(n===2||n===-2){
 let a=time*12;
 for(let i=0;i<3;i++,a+=tau/3)text('*',cos(a)*15,sin(a)*15,13,col)
 }
 text(n<0?'(*)':['===>','<>','(@)'][n],0,0,n===1?14:n===0?17:21,col);
 text(n===0?'+':'.',n===0?9:0,-1,13,white);g.restore()
 }
 for(let f of fx){g.globalAlpha=min(1,f.t*6);text(f.text||f.ch,f.x,f.y,f.text?18:15,f.c)}
 g.restore()
}

let turn=-.68,gust=0,viewClock=0,dragX=null;
const study={x:0,y:0,gun:0,step:0,recoil:0};
let catalog=0;
const bestiary=['Warden','Briar Stag','Duskwing','Revenant','Mire King','Thornweaver','Ember Eye','Cinder Golem'];
const specimens=[study,...Array.from({length:7},(_,k)=>({x:0,y:0,k,phase:.53,age:3,step:0,recoil:0}))];
function inspectModel(dt){
 btns=[];viewClock+=dt;time+=dt;
 if(dragX===null)turn+=dt*(keys.KeyA?-1.8:keys.KeyD?1.8:.34);
 gust=keys.Space?2.35:.25+.18*sin(viewClock*1.5);
 g.fillStyle=paper;g.fillRect(0,0,W,H);
 panorama([0,1,1,2,4,1,3,3][catalog]);
 g.save();let shadow=g.createRadialGradient(W/2,H*.5,0,W/2,H*.5,min(W*.53,H*.78));shadow.addColorStop(0,'#040811fe');shadow.addColorStop(.4,'#040811e0');shadow.addColorStop(1,'#04081139');g.fillStyle=shadow;g.fillRect(0,0,W,H);g.fillStyle='#050911df';g.fillRect(0,0,W,74);g.fillRect(0,H-97,W,97);g.restore();
 captionLook(39);
 g.save();g.translate(W/2,H*.54);let s=min(4,H/294,W/245);g.scale(s,s);
 figure(specimens[catalog],dt,true);g.restore();
 let info=[['RANGER','Three weapons','Dash through attacks'],['CHARGER','Watch the antlers','Sidestep the lunge'],['FLIER','Weaves as it closes','Lead the target'],['CASTER','Fires a three-way fan','Slip between bolts'],['BOSS','Three phases','Dodge the marked lane'],['FLANKER','Closes in bursts','Keep moving sideways'],['SENTRY','Marks your position','Leave the marked area'],['BRUTE','Slams nearby ground','Dash out of range']][catalog];
 if(W>=1180){
 let xx=W*.075,yy=H*.41;
 g.save();g.fillStyle='#060a14e0';g.fillRect(xx-20,yy-25,292,145);g.restore();
 text('FIELD NOTES   /   0'+(catalog+1),xx,yy,17,muted,'left');
 text(info[0],xx,yy+34,26,gold,'left');
 text(info[1],xx,yy+69,19,white,'left');text(info[2],xx,yy+96,19,teal,'left')
 }
 text('D U S K M I R E   /   '+bestiary[catalog].toUpperCase(),W/2+(W<1080?54:0),39,21,catalog===4?'#dfacff':white);
 for(let s of [-1,1]){
 let xx=W/2+s*209,over=button(xx-29,H-91,58,47,()=>{catalog=(catalog+s+8)%8;turn=.3});
 text(s<0?'[ < ]':'[ > ]',xx,H-65,20,over?white:teal)
 }
 text((catalog+1)+' / 8     Browse models',W/2,H-65,19,muted);
 text(catalog?'Drag to rotate    A / D turn    V return':'Drag to rotate   1-3 Weapons   SPACE Wind   V return',W/2,H-32,19,muted);
 text('[ close ]',W-80,39,18,white);button(W-150,10,140,58,toggleView)
}
function toggleView(){
 if(mode==='inspect'){mode='run';clearInput();dragX=null}
 else if(mode==='run'){clearInput();catalog=0;study.gun=player.gun;mode='inspect'}
}

function meter(x,y,n,f,color){
 let count=clamp(round(n*f),0,n),w=9;
 text('[',x-9,y,19,muted);text(']',x+n*w+1,y,19,muted);
 for(let i=0;i<n;i++)text(i<count?'#':'-',x+i*w,y,19,i<count?color:'#627184')
}
function hud(){
 btns=[];let p=player,x=W/2,boss=mobs.find(o=>o.k===3);
 if(mode!=='run'){overlay();return}
 g.save();g.fillStyle=paper;g.globalAlpha=.92;g.fillRect(0,0,W,76);g.fillRect(0,H-42,W,42);g.restore();
 text('HP  '+p.hp+' / '+p.max,29,22,20,'#ffaf9c','left');
 meter(39,49,21,p.hp/p.max,'#ff797a');
 text('WAVE 0'+wave+' / 05   '+fields[wave].toUpperCase(),x,22,20,white);
 meter(x-108,49,25,wave===5?1-(boss?boss.hp/boss.max:0):kills/total,'#87d5c9');
 text(wave===5?'BOSS':kills+'/'+total,x+153,49,16,muted);
 text('SCORE  '+String(score).padStart(6,'0'),W-30,22,20,white,'right');
 text('DASH',W-218,49,16,muted);meter(W-171,49,14,1-p.dash/p.dashCD,'#8cdcec');
 if(boss){
 let stage=boss.stage||1;
 g.fillStyle=paper;g.fillRect(x-264,76,528,64);
 text('MIRE KING   /   '+phases[stage].toUpperCase()+'   '+Math.ceil(100*boss.hp/boss.max)+'%',x,92,20,'#e8baff');
 meter(x-215,118,49,boss.hp/boss.max,'#c785ff')
 }
 if(!touch){
 for(let i=0;i<3;i++){
 let a=30+i*159,over=button(a-12,H-41,145,41,()=>change(i));
 text((i===p.gun?'> ':'  ')+(i+1)+' '+arsenal[i].name.toUpperCase(),a,H-21,18,i===p.gun||over?arsenal[i].color:'#89949f','left')
 }
 if(W>1250)text(autofire?'F  AUTO ON':'WASD Move   LMB Fire   SPACE Dash',x,H-21,16,muted);
 let h=button(W-335,H-42,115,42,rotateLook);text('[G] '+looks[look].toUpperCase(),W-287,H-21,17,h?white:teal);
 text('Z Zoom   V Inspect   ESC Menu',W-23,H-21,16,muted,'right')
 }
 if(touch){
 text('[ '+looks[look].toUpperCase()+' ]',x,H-20,20,teal);button(x-82,H-42,164,40,rotateLook);
 for(let i=0;i<3;i++){let a=x+(i-1)*91;text(i+1,a,H-70,29,p.gun===i?arsenal[i].color:muted);button(a-40,H-110,80,80,()=>change(i))}
 text('>>',W-298,H-109,25);button(W-340,H-155,85,90,dash);
 text('[II]',W-42,93,21);button(W-86,40,86,76,halt);
 text('move',141,H-143,23);text('fire',W-141,H-143,23)
 }else if(mouse.used&&!autofire)text('+',mouse.x,mouse.y,24)
 for(let m of mobs){
 let a=(m.x-cx)*focus,b=(m.y-cy)*focus,d=max(abs(a)/(W/2-24),abs(b)/(H/2-75));
 if(d>1.08&&!ready)text(abs(a)>abs(b)?a>0?'>':'<':b>0?'v':'^',x+a/d,clamp(H/2+b/d,wave===5?154:91,H-70),20,'#cf938b')
 }
}
function overlay(){
 let x=W/2,y=H/2;
 btns=[];box(0,0,W,H,paper);panorama(min(4,mode==='upgrade'?wave:wave-1));
 g.save();g.fillStyle='rgba(5,7,17,.48)';g.fillRect(0,0,W,H);g.restore();captionLook(38);
 function action(t,dy,fn,w=308){
  let h=button(x-w/2,y+dy-25,w,50,fn);frame(x-w/2,y+dy-25,w,50,h?white:gold,h?'#345152':'#162434');text(t,x,y+dy+2,28,h?white:gold)
 }
 if(mode==='upgrade'){
  g.save();g.fillStyle='#060a14ef';g.fillRect(x-257,y-207,514,122);g.fillRect(x-209,y+143,418,49);g.restore();
  heading('WAVE CLEAR',x,y-167,60,164);text('Choose a blessing   /   Recover 12 HP',x,y-110,29,teal);
  choices.forEach((id,i)=>{
   let a=x+(i-1)*278,b=y+32,h=button(a-130,b-91,260,182,()=>selectUpgrade(i));
   frame(a-130,b-91,260,182,h?white:gold,h?'#1c3b41':'#07141e');keycap(i+1,a,b-60,26);
   sigil(id,a,b-15,h?gold:teal,time%5);
   text(upgrades[id][0],a,b+29,30,gold);text(upgrades[id][1],a,b+60,22,white)
  });text('Next wave   /   '+names[wave+1],x,y+168,26)
 }else if(mode==='pause'){
  frame(x-292,y-275,584,550,gold);heading('PAUSED',x,y-208,52,100);
  (touch?['Left thumb     Move','Right thumb     Hold to shoot','Drag to aim or hold still for auto aim','Tap a weapon to switch','Tap >> to dash','Dash through incoming attacks']:['WASD or arrows     Move','Mouse     Aim and hold to fire','1 / 2 / 3 or wheel     Switch weapon','Space     Dash through attacks','F     Toggle auto fire      M     Sound','Z  Zoom     V  Inspect    Esc  Pause']).forEach((t,i)=>text(t,x,y-138+i*34,24,muted));
  action('Resume',96,halt);action(mutedAudio?'Sound off':'Sound on',158,toggleSound);action('Restart run',220,start)
 }else{
  let win=mode==='won';frame(x-322,y-209,644,418,gold);heading(win?'VICTORY':'YOU FELL',x,y-137,56,129);
  text(win?'The Sunken Gate is sealed.':'Wave 0'+wave+'   /   '+names[wave],x,y-65,31,teal);
  text('Score  '+score+'     Best  '+best,x,y-4,33,gold);action(win?'Play again':'Try again',89,start);if(!touch)text('Press Enter',x,y+150,22,muted)
 }
}
function pos(e){return{x:e.clientX*W/innerWidth,y:e.clientY*H/innerHeight}}
function track(j,p){let a=p.x-j.ox,b=p.y-j.oy,l=max(57,hypot(a,b));j.x=a/l;j.y=b/l}
screenCanvas.onpointermove=e=>{
 let a=pos(e);if(mode==="inspect"&&dragX!==null){turn+=(a.x-dragX)*.009;dragX=a.x;return}if(e.pointerType==='touch'){
  for(let j of [stick,joy])if(j&&j.id===e.pointerId)track(j,a);return
 }
 touch=false;Object.assign(mouse,a,{used:true})
};
screenCanvas.onpointerdown=e=>{
 if(e.button!==0)return;
 audioStart();let a=pos(e);touch=e.pointerType==='touch';screenCanvas.setPointerCapture(e.pointerId);
 if(!touch)Object.assign(mouse,a,{used:true});
 let b=btns.find(b=>a.x>=b.x&&a.x<b.x+b.w&&a.y>=b.y&&a.y<b.y+b.h);if(b){b.fn();return}if(mode==='inspect'){dragX=a.x;return}
 if(mode!=='run')return;
 if(touch){let j={ox:a.x,oy:a.y,id:e.pointerId,x:0,y:0};if(a.x<W/2)joy=j;else {stick=j;queued=true}}
 else {mouse.fire=true;queued=true}
};
screenCanvas.onpointerup=screenCanvas.onpointercancel=e=>{dragX=null;mouse.fire=false;if(stick?.id===e.pointerId)stick=null;if(joy?.id===e.pointerId)joy=null};
screenCanvas.oncontextmenu=e=>e.preventDefault();
screenCanvas.onwheel=e=>{e.preventDefault();change((player.gun+(e.deltaY>0?1:2))%3)};
onkeydown=e=>{
 let k=e.code;if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();if(e.repeat||!player)return;
 audioStart();keys[k]=true;if(mode==='inspect'&&['ArrowRight','ArrowLeft'].includes(k)){catalog=(catalog+(k==='ArrowRight'?1:7))%8;turn=.3;return}if(k==="KeyV"||mode==="inspect"&&k==="Escape"){toggleView();return}
 if(k==='Escape'||k==='KeyP')halt();
 if(k==='KeyZ'&&mode==='run')closeView=!closeView;
 if(k==='KeyG')rotateLook();
 if(k==='KeyM')toggleSound();
 if(k==='KeyF'&&mode==='run')autofire=!autofire;
 if(k==='Space')dash();
 if(/^Digit[123]$/.test(k)){let i=+k.slice(-1)-1;if(mode==='upgrade')selectUpgrade(i);else change(i)}
 if(k==='Enter'&&(mode==='won'||mode==='lost'))start()
};
onkeyup=e=>{keys[e.code]=false};
onblur=()=>{if(mode==='run'&&!ready)halt();clearInput()};
onresize=resize;
let last=0;
function loop(ms){
 let dt=last?min(.064,(ms-last)/1000):0;if(mode==='run'&&last)adapt((ms-last)/1000);last=ms;
 if(mode==='run'){
  time+=dt;for(let left=dt;left>0&&mode==='run';left-=1/100)update(min(.01,left));
  for(let f of fx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.t-=dt}
  fx=fx.filter(f=>f.t>0);for(let r of rings)r.t-=dt;rings=rings.filter(r=>r.t>0)
 }
 ctx.setTransform(px*zoom,0,0,px*zoom,0,0);if(mode==="inspect")inspectModel(dt);else{renderWorld(dt);hud()}
 screenCanvas.style.cursor=mode==='run'&&!btns.some(b=>mouse.used&&mouse.x>b.x&&mouse.x<b.x+b.w&&mouse.y>b.y&&mouse.y<b.y+b.h)?'none':btns.some(b=>mouse.x>b.x&&mouse.x<b.x+b.w&&mouse.y>b.y&&mouse.y<b.y+b.h)?'pointer':'default';
 requestAnimationFrame(loop)
}
async function boot(){
 resize();await document.fonts.ready;start();document.querySelector('#load').remove();requestAnimationFrame(loop)
}
boot();
