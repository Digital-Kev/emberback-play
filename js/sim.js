// Game rules. No rendering here beyond firing FX and sound cues.
let S=null,rnd=Math.random;
const CH=24;
const World={
  cache:new Map(),
  // Deterministic scenery per chunk. ember trees also become harvestable entities.
  chunk(cx,cz){const key=cx+','+cz;let c=this.cache.get(key);if(c)return c;
    const r=mulberry(cx*7349+cz*91813+(S?S.seed:1)),out=[],reg=clamp(Math.floor((cx+.5)*CH/REGION_LEN),0,S&&S.thaw?4:3);
    const rt=S&&S.routes[reg]&&cx*CH>=reg*REGION_LEN-1?ROUTES[S.routes[reg].id]:null,wd=rt&&rt.wood||1,sets=rt?rt.sets:[['pine',9,'dead',2,'rock',1.2],['shard',2.6,'rock',.7,'ship',.16],['tower',.55,'arch',.6,'dead',1.6,'rock',1],['rock',3,'bone',.2,'dead',1.6,'shard',1,'pine',1],['birch',5,'reed',4,'rock',.8,'dead',.5]][reg];
    for(let i=0;i<sets.length;i+=2){let n=Math.floor(sets[i+1]+r());while(n-->0){const x=(cx+r())*CH,z=(cz+r())*CH,d=Math.abs(z-pathZ(x)),big=/ship|tower|arch|bone/.test(sets[i]);if(d<(big?15:10)||x<-900)continue;out.push({k:sets[i],x,z,s:big?.9+r()*.35:.75+r()*.6,rot:r()*TAU})}}
    for(let w=wd>1?2:1;w--;)if(r()<.42*Math.min(1.4,wd)||(Math.abs(cz)<=1&&r()<.3*Math.min(1.4,wd))){const x=(cx+.2+r()*.6)*CH,z=(cz+.2+r()*.6)*CH;if(Math.abs(z-pathZ(x))>9)out.push({k:'ember',x,z,s:.9+r()*.3,rot:r()*TAU,hp:4,gone:false,shake:0})}
    if(this.cache.size>500)this.cache.delete(this.cache.keys().next().value);
    if(S&&S.felled)for(const o of out)if(o.k==='ember'&&S.felled.has(Math.round(o.x*10)/10+','+Math.round(o.z*10)/10))o.gone=true;
    this.cache.set(key,out);return out},
  near(x,z,rad,cb){for(let i=Math.floor((x-rad)/CH);i<=Math.floor((x+rad)/CH);i++)for(let j=Math.floor((z-rad)/CH);j<=Math.floor((z+rad)/CH);j++)for(const p of this.chunk(i,j))if(!p.gone&&hyp(p.x-x,p.z-z)<rad)cb(p)},
};
function newRun(bearer='hunter',demo=false,bearer2=null,seed0=null,level='normal',oaths=[],daily=null,kits=[],mount0,week=''){
  World.cache.clear();FX.clear();
  oaths=Object.keys(OATHS).filter(o=>oaths.includes(o));const mount=(!daily||week)&&Object.hasOwn(STEEDS,mount0||'')?mount0:'ember';
  // the daily journey and the weekly challenge set keepsakes aside, so everyone starts equal
  const k=daily?{}:META.keeps,frail=oaths.includes('frail')?OATHS.frail.health:1,seed=seed0??((Math.random()*1e9)|0);rnd=mulberry(seed);
  S=seat({seed,demo,oaths,daily,week,steed:mount,relicN:0,level:LEVELS[level]?level:'normal',harm:{p:{},b:{}},log:Report.blank(),path:'',why:'',co:!!bearer2,cur:0,me:0,net:null,felled:null,ps:[mkPlayer(bearer,6,14,k,frail,kits[0])],road:demo?[]:Wayside.plan(seed),way:null,ways:[],curse:0,mode:'play',t:0,kills:0,bank:0,en:[],pr:[],es:[],items:[],hz:[],fires:[],folk:[],saved:[],lost:[],crew:{},crewT:9,routes:[],seenRoutes:[],fork:null,thrown:2,heat:0,alert:null,bb:{},pend:0,relic:0,region:0,boss:null,bossDone:0,roar:0,rw:null,spawnA:0,eventT:22,elite:75,swarmT:50,dawn:0,storm:0,stormT:95,chain:0,chainT:0,noFuel:0,dmgBy:{},land:newLand(),coach:!demo&&Coach.on,moved:0,gems:0,fed:0,dashes:0,roars:0,pathT:3,dashB:0,drumT:0,beatT:0,revive:(k.second||0)+(LEVELS[level]||LEVELS.normal).chances,endless:false,won:false,
    b:{x:0,z:0,hp:Math.round((1300+(k.salt||0)*100)*STEEDS[mount].hp*(oaths.includes('wound')?OATHS.wound.beast:1)),fuel:88,ph:0,spd:0,yaw:Math.PI/2,roarT:0,shotT:1,mortT:2,hurtT:0,feet:[0,0,0,0]}});S.p.z=pathZ(6)+9;if(bearer2)S.ps.push(mkPlayer(bearer2,1,S.p.z+3,k,frail,kits[1]));
  S.b.max=S.b.hp;if(week==='twins'){const B=BONDS[Bonds.of(BEARERS[bearer].weapon)];S.w={[B.a]:{l:3,cd:.3,evo:false},[B.b]:{l:3,cd:.6,evo:false}}}
  S.elite*=wk('eliteT');S.stormT*=wk('stormT');
  return S;
}
const mins=()=>S.t/60;
// what the current road and the week's rule change
const mod=k=>{const r=!S.endless&&S.routes[S.region];return(r&&ROUTES[r.id][k]||1)*wk(k)};
// what the chosen difficulty changes
const rule=k=>LEVELS[S.level][k];
const sworn=k=>S.oaths.includes(k),slotW=()=>sworn('few')?OATHS.few.slots:SLOTW;
const keepsake=k=>S.daily?0:META.keeps[k]||0;
// cinders are multiplied by this
const payFor=(level,oaths)=>LEVELS[level].pay*oaths.reduce((s,k)=>s+OATHS[k].pay,1);
function recrew(){S.crew={};for(const f of S.saved)S.crew[f.role]=(S.crew[f.role]||0)+1}
const stat={
  dmg:()=>wk('hit')*(1+(S.pas.might||0)*.12)*(1+(S.crew.smith||0)*.05)*(1+keepsake('whet')*.05)*(S.p.tal==='lamp2'&&!S.p.cold?1.12:1)*(S.p.tal==='keeper1'?1+S.saved.length*.015:1),
  cd:()=>1/(1+(S.pas.haste||0)*.08),
  area:()=>1+(S.pas.reach||0)*.1,
  spd:()=>(S.beatT>0?1.14:1)*(S.p.wade?.5:1)*8.1*grown('step')*wk('step')*BEARERS[S.bearer].spd*(1+(S.pas.swift||0)*.07),
  mag:()=>4.4*(1+(S.crew.scout||0)*.2)*(1+(S.pas.stone||0)*.35)*(S.p.tal==='seer1'?1.4:1),
  xp:()=>(BEARERS[S.bearer].xp||1)*steed().xp*mod('xp')*(1+(S.crew.scout||0)*.08)*(1+(S.pas.stone||0)*.06)*(1+keepsake('charm')*.05)*(S.curse>0?2:1),
  cap:()=>6+(S.pas.axe||0)*2,
  log:()=>10*wk('log')*(1+(S.pas.axe||0)*.08)*(1+keepsake('tinder')*.06),
  light:()=>wk('light')*(10+15*Math.pow(S.b.fuel/100,.8))*(1+(S.bb.deep||0)*.08)*(1-S.storm*.28)*(gifted('lamp1')?1.12:1)*grown('light'),
};
// a hero whose courage fills the roar faster
const rally=()=>{let k=1;for(const p of S.ps)k=Math.max(k,BEARERS[p.bearer].roar||1);return k*grown('roar')};
// ---- spatial hash ----
const grid=Array.from({length:1024},()=>[]);let qid=0;
const cell=(i,j)=>((i*73856093^j*19349663)>>>0)&1023;
function hashAll(){for(const g of grid)g.length=0;for(const e of S.en)grid[cell(Math.floor(e.x/3),Math.floor(e.z/3))].push(e)}
function near(x,z,r,cb){const q=++qid,R=r+3.4;for(let i=Math.floor((x-R)/3),I=Math.floor((x+R)/3);i<=I;i++)for(let j=Math.floor((z-R)/3),J=Math.floor((z+R)/3);j<=J;j++){const g=grid[cell(i,j)];for(let n=0;n<g.length;n++){const e=g[n];if(e.q===q||e.dead||e.off)continue;e.q=q;const d=hyp(e.x-x,e.z-z);if(d<r+e.r)if(cb(e,d)===false)return}}}
function nearest(x,z,r,skip){let b=null,bd=r;near(x,z,r,(e,d)=>{if(skip&&skip.has(e))return;d-=e.r;if(d<bd){bd=d;b=e}});return b}
// ---- damage ----
function hurt(e,d,kx=0,kz=0,src='',quiet){
  if(e.dead||e.off)return;d*=stat.dmg();if(e.ward>0)d*=.4;if(e.part)d*=e.mul;if((e.part||e.elite)&&S.p.tal==='dawn2')d*=1.2;
  let crit=rnd()<(S.p.tal==='seer2'?.16:.08);if(crit)d*=2;S.dmgBy[src]=(S.dmgBy[src]||0)+(e.part?d:Math.min(d,Math.max(0,e.hp)));
  e.flash=1;if(!quiet)Snd.hit();
  if(e.part){const B=S.boss;if(!B||B.dying)return;B.hp-=d;S.roar=Math.min(100,S.roar+d/B.max*110*rally());if(d>4)FX.num(e.x,(e.y||2)+3,e.z,Math.round(d),crit?'#fff':'#ffe2a0',crit);if(B.hp<=0)bossDie();return}
  e.hp-=d;const m=1/e.mass;e.kx+=kx*m;e.kz+=kz*m;
  if(d>=3)FX.num(e.x,H(e.x,e.z)+2.6,e.z,Math.round(d),crit?'#ffffff':'#ffe2a0',crit);
  if(e.hp<=0)kill(e,src);
}
function kill(e,src){
  e.dead=true;S.kills++;Snd.kill();const y=H(e.x,e.z);
  FX.burst(e.x,y+1,e.z,e.elite?40:9,e.k===F.drift?0xe6f4f2:0x223055,e.elite?12:7,e.r*.75,{cov:1,g:14,b:1});FX.burst(e.x,y+1,e.z,4,0xc8fff0,5,.3);
  if(src!=='roar')S.roar=Math.min(100,S.roar+100/(78+mins()*42)*mod('roar')*(e.elite?8:1)*rally());
  gem(e.x,e.z,e.xp*(e.elite?6:1));
  if(e.elite){S.items.push({k:'chest',x:e.x,z:e.z,t:0});FX.shake(.5);FX.hit(.12);Snd.slam()}
  else if(e.k===F.brute&&S.t-(S.slam||0)>.8){S.slam=S.t;FX.hit(.05);FX.shake(.28);Snd.slam()}
  else if(rnd()<.012)S.items.push({k:'log',x:e.x,z:e.z,t:0});else if(rnd()<.006)S.items.push({k:'heart',x:e.x,z:e.z,t:0});
  if(e.k===F.drift)for(let i=0;i<3;i++){const a=i/3*TAU,s=foe(F.shade,e.x+Math.cos(a),e.z+Math.sin(a));if(s){s.kx=Math.cos(a)*9;s.kz=Math.sin(a)*9}}
  if(e.k===F.burster)S.hz.push({k:'disc',x:e.x,z:e.z,r:2.8,t:0,dur:.55,dmg:16,cold:12,by:'burster'});
}
function gem(x,z,v){
  if(S.bank>0){const t=Math.min(S.bank,Math.max(1,S.bank*.08));S.bank-=t;v+=t}
  let n=0,best=null,bd=1e9;for(const i of S.items)if(i.k==='gem'&&!i.dead){n++;const d=hyp(i.x-x,i.z-z);if(d<bd){bd=d;best=i}}
  if(best&&(bd<1.1||n>220)){best.v+=v;return}S.items.push({k:'gem',x:x+(rnd()-.5),z:z+(rnd()-.5),v,t:0})}
function hurtP(d,cold=0,by){
  const p=S.p;if(p.inv>0||S.god||S.mode!=='play')return false;
  if(p.down>0)return false;d*=mod('dmg')*rule('harm')*(1-(S.pas.hide||0)*.07)*(p.tal==='smith2'&&p.hp<p.max/2?.7:1);p.hp-=d;Fate.note('p',by,d);p.warm=Math.max(0,p.warm-cold);p.inv=.45;p.hurtT=1;Net.to(S.cur,()=>{Snd.hurt();FX.shake(.3);FX.flash(Look.css,.22)});FX.burst(p.x,1.5,p.z,10,0xff3f8e,7,.35);
  if(p.hp<=0)fall('p');return true;
}
function hurtB(d,by){const b=S.b;if(S.god||S.mode!=='play')return;d*=mod('dmg')*rule('harm')*(1-(S.bb.thick||0)*.07)*grown('harm');b.hp-=d;Fate.note('b',by,d);b.hurtT=1;S.heat+=d;const h=b.hp/b.max;if(S.saved.length&&(S.thrown===2&&h<.5||S.thrown===1&&h<.25)){S.thrown--;throwOff()}if(b.hp<=0)fall('b')}
// A badly hurt beast bucks someone off. They can still be fetched back before the cold takes them.
function throwOff(){
  const b=S.b,f=S.saved.splice(rnd()*S.saved.length|0,1)[0],s=rnd()<.5?1:-1;recrew();
  S.folk.push({name:f.name,role:f.role,x:b.x-5-rnd()*4,z:b.z+s*(8+rnd()*4),st:0,t:0,ph:0,left:24,again:true});
  UI.say(f.name+' the '+TRADES[f.role].name+' was thrown off. Get them back');Snd.warn();FX.shake(.4);FX.snow(b.x-6,b.z+s*8,16,7,1.1);
}
function fall(who){
  const p=S.p;if(S.co&&who!=='b'&&S.ps.some(o=>o!==p&&!(o.down>0)))return goDown(p);
  if(S.revive>0){S.revive--;Report.mark('wind');for(const p of S.ps){p.down=0;p.hp=p.max;p.warm=100;p.inv=3}S.b.hp=Math.max(S.b.hp,S.b.max*.5);doRoar(true);UI.say('Second wind');return}
  S.mode='dead';S.deadBy=who;S.why=Fate.judge(who);S.deadT=0;Snd.boom(1.4);Snd.horn();FX.shake(.9);FX.flash('#cfeee8',.6);
}
// ---- foes ----
function foe(k,x,z,elite){
  if(S.en.length>=(S.cap||320))return null;const f=FOES[k],m=mins(),hs=(1+m*.26+Math.pow(m/5,2)*.8)*(S.endless?1+(S.t-S.wonT)/45:1)*(S.co?1.4:1)*rule('tough')*wk('tough');
  const e={k,x,z,hp:f.hp*hs*(elite?14:1),r:f.r*(elite?1.7:1),spd:f.spd*(.9+rnd()*.2)*(elite?.9:1),dmg:f.dmg*(1+m*.09)*(elite?1.4:1),xp:f.xp,mass:f.mass*(elite?6:1),kx:0,kz:0,ph:rnd()*TAU,flash:0,atk:0,t:rnd()*3,st:0,yaw:0,ward:0,elite:!!elite,side:rnd()<.5?1:-1,scale:(elite?1.75:1)*(.92+rnd()*.16),stun:0,born:0};
  e.max=e.hp;S.en.push(e);return e;
}
function pick(){let s=0;const t=S.t,l=WAVES.filter(w=>t>=w[0]),x=!S.endless&&S.routes[S.region]&&ROUTES[S.routes[S.region].id].foes;if(x)for(const k in x)l.push([0,k,x[k]]);if(S.week&&WEEKS[S.week].foes)for(const k in WEEKS[S.week].foes)l.push([0,k,WEEKS[S.week].foes[k]]);for(const w of l)s+=w[2];let r=rnd()*s;for(const w of l)if((r-=w[2])<=0)return F[w[1]];return 0}
function ringPos(a=rnd()*TAU,d=36+rnd()*7){
  // apart on two screens: arrive around one player, but never on top of the other
  if(S.net){const p=S.ps[randP()];let x,z;for(let i=0;i<6;i++){x=p.x+Math.cos(a)*d*1.12;z=p.z+Math.sin(a)*d*(Math.sin(a)<0?1.1:.85);if(S.ps.every(q=>q===p||q.down>0||hyp(q.x-x,q.z-z)>27))break;a+=1.05}return[x,z]}
  const f=focus();d+=Math.max(f.dx*.5,f.dz*.6);return[f.x+Math.cos(a)*d*1.12,f.z+Math.sin(a)*d*(Math.sin(a)<0?1.1:.85)]}
function director(dt){
  const m=mins(),boss=S.boss,ease=(S.coach?clamp(.45+S.t/200,.45,1):1)*(S.co?1.8:1)*(S.thaw?clamp(.3+(S.t-S.wonT)/300,.3,.7):1),target=Math.min(300,(16+m*25)*ease*mod('spawn')*(S.curse>0?1.6:1)*(boss?.4:1));
  S.spawnA+=dt*(2+m*1.75)*ease*mod('spawn')*(S.curse>0?1.6:1)*(boss?.4:1)*(S.en.length<target*.4?2:1);
  while(S.spawnA>=1){const k=pick(),n=k===F.wolf?4:k===F.shade?3:1;S.spawnA-=n*(k===F.brute?2.2:1);if(S.en.length>=target)continue;const[x,z]=ringPos();for(let i=0;i<n;i++)foe(k,x+(rnd()-.5)*4,z+(rnd()-.5)*4)}
  if(boss||S.fork)return;
  S.elite-=dt;if(S.elite<0){S.elite=68*mod('eliteT');const[x,z]=ringPos();foe([F.brute,F.warden,F.wolf,F.drift][rnd()*4|0],x,z,true);UI.say('A great one is hunting you');Snd.warn()}
  S.swarmT-=dt;if(S.swarmT<0){S.swarmT=46+rnd()*14;const kind=rnd()*3|0,n=Math.min(44,12+m*4|0);
    if(kind===0){UI.say('They are all around you');for(let i=0;i<n;i++){const[x,z]=ringPos(i/n*TAU,31);foe(F.shade,x,z)}}
    else if(kind===1){UI.say('Wolves on the wind');const a=rnd()*TAU;for(let i=0;i<n*.8;i++){const[x,z]=ringPos(a+(rnd()-.5)*.7);foe(F.wolf,x,z)}}
    else{UI.say('Gnawers are after the beast');for(let i=0;i<n*.6;i++){const s=rnd()<.5?1:-1;foe(F.gnawer,S.b.x+(rnd()-.5)*20,S.b.z+s*(34+rnd()*6))}}Snd.warn()}
  // stranded people wait ahead of the beast, off the road
  S.eventT-=dt;const left=S.region*REGION_LEN+REGION_LEN-S.b.x;if(S.eventT<0&&(S.endless||left>45)&&S.saved.length<(steed().folk<1?34:24)){S.eventT=(33+rnd()*8)*mod('folkT')*steed().folk;const x=S.b.x+26+rnd()*14,z=pathZ(x)+(rnd()<.5?1:-1)*(17+rnd()*9),used=new Set([...S.saved,...S.folk].map(f=>f.name).concat(S.lost)),free=FOLK.filter(n=>!used.has(n));
    if(free.length){const name=free[rnd()*free.length|0],trade=nextTrade(),{name:who,role}=Tales.cast({name,role:trade});S.folk.push({x,z,name:who,role,st:0,t:0,ph:rnd()*9});UI.say(who+' the '+TRADES[role].name+(S.tale&&S.tale.id===who&&S.tale.at?' is stranded nearby. You have met before':' is stranded nearby'));for(let i=0;i<4+m;i++){const a=rnd()*TAU;foe(F.shade,x+Math.cos(a)*9,z+Math.sin(a)*9)}}}
  S.stormT-=dt;if(S.stormT<0){if(S.gale){S.gale=false;S.stormT=S.region===4?1e9:(75+rnd()*25)*mod('stormT')}else{S.gale=true;S.stormT=17;UI.say('Whiteout. Stay close to the fire');Snd.gale(.2)}}
}
// Trades you are short of turn up more often, so every crew can fill out
function nextTrade(){const o=Object.keys(TRADES).map(k=>[k,1/(1+(S.crew[k]||0)*1.5+S.folk.filter(f=>f.role===k).length*3)]);let s=0;for(const q of o)s+=q[1];let r=rnd()*s;for(const q of o)if((r-=q[1])<=0)return q[0];return'archer'}
const kindOf=e=>e.elite?'great':FOES[e.k].id;
function moveFoes(dt){
  const b=S.b;
  for(const e of S.en){
    if(e.part)continue;const p=S.ps[S.cur=nearP(e.x,e.z)];
    e.t+=dt;e.born+=dt;e.flash=Math.max(0,e.flash-dt*7);e.atk-=dt;e.ward-=dt;
    let tx=p.x,tz=p.z,dB=hyp(b.x-e.x,b.z-e.z),dP=hyp(p.x-e.x,p.z-e.z),toB=e.k===F.gnawer||(dP>24&&dB<dP);
    if(toB){tx=b.x+Math.sin(e.ph)*5;tz=b.z+(e.z>b.z?1:-1)*2.6}
    let dx=tx-e.x,dz=tz-e.z,d=hyp(dx,dz)||1;dx/=d;dz/=d;let sp=e.spd,vx=dx,vz=dz;
    if(e.slow>S.t)sp*=.5;if(e.stun>0){e.stun-=dt;sp=0}
    if(e.k===F.wolf&&!toB){ // circle, crouch, pounce
      if(e.st===0){if(d<9){vx=dx*.25-dz*e.side;vz=dz*.25+dx*e.side;if(e.t>2.4){e.st=1;e.t=0}}}
      else if(e.st===1){sp=0;e.lx=dx;e.lz=dz;if(e.t>.38){e.st=2;e.t=0}}
      else{sp=e.spd*2.3;vx=e.lx;vz=e.lz;if(e.t>.42){e.st=0;e.t=rnd()}}
    }else if(e.k===F.weeper){
      if(d<11){vx=-dx*.8-dz*e.side*.6;vz=-dz*.8+dx*e.side*.6}else if(d<15){vx=-dz*e.side;vz=dx*e.side;sp*=.6}
      if(e.t>3.4&&d<19){e.t=rnd()*.5;shot(e.x,e.z,dx,dz,8.5,e.dmg,{by:kindOf(e)})}
    }else if(e.k===F.burster&&!toB){if(e.st===0&&d<3.2){e.st=1;e.t=0}if(e.st===1){sp=0;e.flash=.5+.5*Math.sin(e.t*30);if(e.t>.6){e.dead=true;S.hz.push({k:'disc',x:e.x,z:e.z,r:3.6,t:.25,dur:.5,dmg:e.dmg,cold:15,by:'burster'})}}}
    else if(e.k===F.warden){if(d<9)sp*=.25;if(((e.t*4)|0)!==((e.t-dt)*4|0))near(e.x,e.z,7*(e.elite?1.4:1),o=>{if(o!==e&&!o.part&&o.k!==F.warden)o.ward=.4})}
    else if(e.k===F.brute){if(e.st===0&&d<4&&e.t>2.6&&!toB){e.st=1;e.t=0;S.hz.push({k:'disc',x:e.x+dx*2.6,z:e.z+dz*2.6,r:3.6*(e.elite?1.4:1),t:0,dur:.85,dmg:e.dmg,boom:true,by:kindOf(e)})}if(e.st===1){sp=0;if(e.t>1.1){e.st=0;e.t=0}}}
    if(e.hold){sp=0;e.hold=false}
    e.x+=vx*sp*dt+e.kx*dt;e.z+=vz*sp*dt+e.kz*dt;const dr=Math.exp(-6*dt);e.kx*=dr;e.kz*=dr;
    if(sp>0){e.ph+=dt*sp*1.7;const y=Math.atan2(vx,vz);let q=y-e.yaw;q-=Math.round(q/TAU)*TAU;e.yaw+=q*Math.min(1,dt*9)}else{let q=Math.atan2(dx,dz)-e.yaw;q-=Math.round(q/TAU)*TAU;e.yaw+=q*Math.min(1,dt*9)}
    e.mv=sp>0?1:0;
    if(toB&&dB<6.5&&d<2.2){if(e.atk<0){e.atk=1;hurtB(e.dmg*.66,kindOf(e));if(S.path==='fortress')rebuff(e);if(e.k===F.gnawer)b.fuel=Math.max(0,b.fuel-.35);e.bite=S.t}}
    else if(dP<e.r+(p.far?.55:.75)&&e.atk<0&&e.stun<=0&&e.k!==F.burster){if(hurtP(e.dmg,3,kindOf(e)))e.atk=.8}
    if(dP>62&&dB>40&&!e.elite){const[x,z]=ringPos();e.x=x;e.z=z}else if(e.elite&&dP>70){const[x,z]=ringPos();e.x=x;e.z=z}
  }
  S.cur=0;
  // separation
  for(let n=0;n<S.en.length;n++){const e=S.en[n];if(e.part)continue;let c=0;near(e.x,e.z,e.r*.7,(o,d)=>{if(o===e||o.part)return;const m=(e.r+o.r)*.92-d;if(m>0){const k=m/(d||.1)*.32*(o.mass/(o.mass+e.mass))*2;e.x+=(e.x-o.x||.01)*k;e.z+=(e.z-o.z)*k}if(++c>5)return false})}
}
function shot(x,z,dx,dz,spd,dmg,o){if(S.es.length<260)S.es.push({x,z,vx:dx*spd,vz:dz*spd,dmg,t:0,r:.5,life:6,...o})}
// ---- weapons ----
function bolt(x,z,a,spd,st,src,y=1.4,o){if(S.pr.length<320)S.pr.push({x,z,y,vx:Math.sin(a)*spd,vz:Math.cos(a)*spd,spd,dmg:st.dmg,pierce:st.pierce||0,blast:st.blast||0,t:0,life:1.7,src,hit:null,own:S.cur,...o})}
function blast(x,z,r,dmg,src,kb=9){near(x,z,r,(e,d)=>{const q=d||1;hurt(e,dmg,(e.x-x)/q*kb,(e.z-z)/q*kb,src,true)});FX.ring(x,z,r*1.15,.38,0xffa050,.16);FX.glow(x,z,r*1.5,.3,0xff8a40,.8);FX.burst(x,H(x,z)+.6,z,Math.min(26,8+r*4),0xff8a45,6+r*1.6,.8,{b:2.2,g:8});Snd.boom(clamp(r/6,.35,1))}
function weapons(dt){
  const p=S.p,ar=stat.area(),cdm=stat.cd();
  if(p.tal==='hunter2'&&p.dash>0&&(p.sparkT=(p.sparkT||0)-dt)<=0){p.sparkT=.045;S.fires.push({own:S.cur,x:p.x,z:p.z,r:1.5,life:2.6,t:0,dmg:10+mins()*3})}
  // the Lamplighter's staff burns foes at arm's length even without the lanterns
  if(p.bearer==='lamp'&&!S.w.ring){const s=WEAPONS.ring.s(1);near(p.x,p.z,s.r*ar*.8,e=>{if((e.rt||0)<S.t){e.rt=S.t+.6;hurt(e,s.dmg*.6,(e.x-p.x)*1.6,(e.z-p.z)*1.6,'staff');FX.burst(e.x,1.4,e.z,3,GOLD,5,.35)}})}
  for(const id in S.w){const w=S.w[id],s=WEAPONS[id].s(w.l,w.evo);w.cd-=dt;w.s=s;
    if(id==='brand'){if(w.cd<=0){const used=new Set();let n=0;for(let i=0;i<s.n;i++){const e=nearest(p.x,p.z,20,used)||[...used][i%Math.max(1,used.size)];if(!e)break;used.add(e);n++;const a=Math.atan2(e.x-p.x,e.z-p.z)+(rnd()-.5)*.12;bolt(p.x,p.z,a,23,{...s,blast:s.blast*ar},'brand',1.5,{home:e})}if(n)Snd.bolt();w.cd=n?s.cd*cdm:.12}}
    else if(id==='ring'){w.a=(w.a||0)+dt*s.spd;w.pts=w.pts||[];w.pts.length=0;const rr=s.r*ar,add=(n,r,dir)=>{for(let i=0;i<n;i++){const a=w.a*dir+i/n*TAU,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;w.pts.push([x,z]);near(x,z,.75*ar,e=>{if((e.rt||0)<S.t){e.rt=S.t+.38;hurt(e,s.dmg,(e.x-p.x)*1.6,(e.z-p.z)*1.6,'ring');FX.burst(x,1.4,z,3,GOLD,5,.35)}})}};add(s.n,rr,1);
      // the lanterns pass over a foe at arm's length, so the Lamplighter's staff burns those
      if(p.bearer==='lamp')near(p.x,p.z,rr*.8,e=>{if((e.rt||0)<S.t){e.rt=S.t+.6;hurt(e,s.dmg*.6,(e.x-p.x)*1.6,(e.z-p.z)*1.6,'ring');FX.burst(e.x,1.4,e.z,3,GOLD,5,.35)}});
      if(w.evo)add(s.n,rr*1.75,-1)}
    else if(id==='coal'){if(w.cd<=0){let any=0;for(let i=0;i<s.n;i++){const c=[];near(p.x,p.z,17,e=>{c.push(e);return c.length<40});if(!c.length)break;const e=c[rnd()*c.length|0];any=1;S.pr.push({coal:true,own:S.cur,x:e.x+(rnd()-.5)*2,z:e.z+(rnd()-.5)*2,y:22+i*4,vy:-30,dmg:s.dmg,blast:s.r*ar,star:w.evo,t:0,life:4,src:'coal',vx:0,vz:0})}w.cd=any?s.cd*cdm:.2}}
    else if(id==='storm'){if(w.cd<=0){let any=0;const seen=new Set();for(let i=0;i<s.n;i++){let px=p.x,pz=p.z,py=2.6,dm=s.dmg;for(let j=0;j<s.jumps;j++){const e=nearest(px,pz,j?8*ar:16,seen);if(!e)break;any=1;seen.add(e);const ey=H(e.x,e.z)+1.3+(e.y||0);FX.zig(px,py,pz,e.x,ey,e.z,.2,0xaef6ff);hurt(e,dm,0,0,'storm',true);e.stun=Math.max(e.stun||0,.18);FX.burst(e.x,ey,e.z,3,0xaef6ff,6,.35);px=e.x;pz=e.z;py=ey;dm*=.93}}if(any)Snd.zap();w.cd=any?s.cd*cdm:.15}}
    else if(id==='pulse'){if(w.cd<=0){const r=s.r*ar;w.cd=s.cd*cdm;near(p.x,p.z,r,(e,d)=>{const q=d||1;hurt(e,s.dmg,(e.x-p.x)/q*13,(e.z-p.z)/q*13,'pulse',true)});FX.ring(p.x,p.z,r*1.1,.42,0xff9a50,.2);FX.glow(p.x,p.z,r*1.2,.35,0xff7a3c,.7);Snd.pulse()}}
    else if(id==='lance'){if(w.cd<=0){const e=nearest(p.x,p.z,s.len*ar);if(!e){w.cd=.12;continue}const a0=Math.atan2(e.x-p.x,e.z-p.z);for(let i=0;i<s.n;i++){const a=a0+i/s.n*TAU,L=s.len*ar,dx=Math.sin(a),dz=Math.cos(a),W=s.w*ar;for(const o of S.en){if(o.dead||o.off)continue;const rx=o.x-p.x,rz=o.z-p.z,al=rx*dx+rz*dz;if(al>0&&al<L&&Math.abs(rx*dz-rz*dx)<W+o.r)hurt(o,s.dmg,dx*7,dz*7,'lance',true)}
        FX.seg(p.x,1.5,p.z,p.x+dx*L,1.5,p.z+dz*L,W*.8,0xffe08a,.28,3);FX.seg(p.x,1.5,p.z,p.x+dx*L,1.5,p.z+dz*L,W*.35,0xffffff,.34,5);for(let k=0;k<7;k++)FX.p(p.x+dx*L*rnd(),1.4,p.z+dz*L*rnd(),(rnd()-.5)*4,rnd()*4,(rnd()-.5)*4,.5,.4,0xffe08a,{b:2})}Snd.lance();FX.shake(.07);w.cd=s.cd*cdm}}
    else if(id==='hound'){while(S.hounds.length<s.n)S.hounds.push({x:p.x,z:p.z,yaw:0,ph:0,cd:0,tg:null,i:S.hounds.length});
      for(const h of S.hounds){h.cd-=dt;if(!h.tg||h.tg.dead||h.tg.off||hyp(h.tg.x-p.x,h.tg.z-p.z)>24)h.tg=nearest(p.x+Math.cos(h.i*2.4)*6,p.z+Math.sin(h.i*2.4)*6,17);let tx=p.x+Math.cos(h.i*2+S.t*.6)*3,tz=p.z+Math.sin(h.i*2+S.t*.6)*3;if(h.tg){tx=h.tg.x;tz=h.tg.z}const dx=tx-h.x,dz=tz-h.z,d=hyp(dx,dz)||1,reach=h.tg?h.tg.r+.7:.6;
        if(d>reach){const v=Math.min(s.spd*(h.tg?1:.8),d/dt);h.x+=dx/d*v*dt;h.z+=dz/d*v*dt;h.ph+=dt*v*1.4}h.yaw=Math.atan2(dx,dz);if(h.tg&&d<reach+.5&&h.cd<=0){h.cd=s.cd*cdm;hurt(h.tg,s.dmg,dx/d*5,dz/d*5,'hound');FX.burst(h.tg.x,1.3,h.tg.z,4,0xffc080,6,.4);if(rnd()<.3)h.tg=null}if(hyp(h.x-p.x,h.z-p.z)>34){h.x=p.x;h.z=p.z}}}
    else if(id==='trail'){p.trailT-=dt;if(p.moving&&p.trailT<=0){p.trailT=.17;S.fires.push({own:S.cur,x:p.x,z:p.z,r:s.r*ar,life:s.life,t:0,dmg:s.dmg})}}
  }
  Bonds.fire(dt,ar,cdm);
}
function shots(dt){
  for(const b of S.pr){b.t+=dt;S.cur=b.own||0;
    if(b.bond){Bonds.fly(b,dt);continue}
    if(b.coal){b.y+=b.vy*dt;FX.p(b.x,b.y+.5,b.z,(Math.random()-.5)*2,2,(Math.random()-.5)*2,.5,1.3,0xff8a45,{b:2});if(b.y<H(b.x,b.z)+.4){b.dead=true;blast(b.x,b.z,b.blast,b.dmg,b.src,11);FX.shake(b.star?.22:.1);if(b.star)S.fires.push({own:b.own,src:'coal',x:b.x,z:b.z,r:b.blast*.8,life:3,t:0,dmg:b.dmg*.2})}continue}
    if(b.arc){b.vy-=30*dt;b.y+=b.vy*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;FX.p(b.x,b.y,b.z,0,1,0,.5,1.5,0xff8a45,{b:2});if(b.y<H(b.x,b.z)+.3){b.dead=true;blast(b.x,b.z,b.blast,b.dmg,b.src,12);FX.shake(.12)}continue}
    if(b.home&&!b.home.dead&&b.t<.7){const a=Math.atan2(b.home.x-b.x,b.home.z-b.z),k=Math.min(1,dt*9);b.vx=lerp(b.vx,Math.sin(a)*b.spd,k);b.vz=lerp(b.vz,Math.cos(a)*b.spd,k)}
    b.x+=b.vx*dt;b.z+=b.vz*dt;if(b.y>1.4)b.y=Math.max(1.4,b.y-dt*b.drop||0);
    if(Math.random()<.6)FX.p(b.x,b.y,b.z,0,.6,0,.28,.42,0xff9a50,{b:2});
    if(b.t>b.life){b.dead=true;continue}
    near(b.x,b.z,.45,e=>{if(b.hit&&b.hit.has(e))return;if(b.blast)blast(b.x,b.z,b.blast,b.dmg,b.src,7);else hurt(e,b.dmg,b.vx*.3,b.vz*.3,b.src);FX.burst(b.x,b.y,b.z,4,0xffb060,6,.35);if(b.pierce-->0){(b.hit=b.hit||new Set()).add(e)}else b.dead=true;return false});
  }
  S.cur=0;
  for(const s of S.es){s.t+=dt;if(s.turn){const c=Math.cos(s.turn*dt),n=Math.sin(s.turn*dt),v=s.vx;s.vx=v*c-s.vz*n;s.vz=v*n+s.vz*c}s.x+=s.vx*dt;s.z+=s.vz*dt;if(s.t>s.life)s.dead=true;else eachP(p=>{if(!s.dead&&hyp(s.x-p.x,s.z-p.z)<s.r+.45&&hurtP(s.dmg,6,s.by))s.dead=true})}
  for(const f of S.fires){f.t+=dt;S.cur=f.own||0;if((f.t*3|0)!==((f.t-dt)*3|0))near(f.x,f.z,f.r,e=>hurt(e,f.dmg*.75,0,0,f.src||'trail',true));if(f.t>f.life)f.dead=true;else if(Math.random()<dt*7*f.r)FX.p(f.x+(Math.random()-.5)*f.r*1.6,H(f.x,f.z)+.3,f.z+(Math.random()-.5)*f.r*1.6,0,2.5+Math.random()*2,0,.6,.7,0xff8a45,{b:2})}
  S.cur=0;if(S.fires.length>130)S.fires.splice(0,S.fires.length-130);
  for(const h of S.hz){h.t+=dt;
    if(h.k==='wave'){h.r=h.t*h.spd;eachP((p,i)=>{const d=hyp(p.x-h.x,p.z-h.z),k='did'+i;if(Math.abs(d-h.r)<.9&&!h[k]&&(p.dash>0||hurtP(h.dmg,8,h.by)))h[k]=true});if(h.r>h.max)h.dead=true;continue}
    if(h.t<h.dur)continue;h.dead=true;let inside;
    if(h.k==='disc'){inside=p=>hyp(p.x-h.x,p.z-h.z)<h.r+.3;FX.ring(h.x,h.z,h.r*1.25,.4,0xffb0d0,.18);FX.snow(h.x,h.z,Math.min(24,8+h.r*3|0),h.r*2.4,Math.min(1.8,h.r*.35));if(h.r>3){FX.shake(h.boom?.3:.14);Snd.boom(h.boom?.9:.5)}}
    else{const dx=Math.sin(h.a),dz=Math.cos(h.a);inside=p=>{const rx=p.x-h.x,rz=p.z-h.z,al=rx*dx+rz*dz;return al>-.5&&al<h.len&&Math.abs(rx*dz-rz*dx)<h.w+.3};if(!h.silent){FX.seg(h.x,1.5,h.z,h.x+dx*h.len,1.5,h.z+dz*h.len,h.w*1.2,0xff6aa8,.35,2.5);Snd.zap();FX.shake(.15)}}
    if(h.dmg)eachP(p=>{if(inside(p))hurtP(h.dmg,h.cold||8,h.by)});if(h.beast&&hyp(S.b.x-h.x,S.b.z-h.z)<h.r+5)hurtB(h.beast);if(h.fn)h.fn(h);
  }
}
// ---- the beast ----
// what a grown beast does by itself
function rebuff(e){const b=S.b,dx=e.x-b.x,dz=e.z-b.z,d=hyp(dx,dz)||1;hurt(e,26+mins()*9,dx/d*22,dz/d*22,'path',true);e.stun=Math.max(e.stun,.5);FX.burst(e.x,1.6,e.z,5,0xb9c4cc,7,.45)}
const become={
  // a fan of fire towards the thickest crowd in reach
  furnace(dt){const b=S.b;if((S.pathT-=dt)>0)return;const c=[];near(b.x,b.z,19,e=>{c.push(e);return c.length<70});if(!c.length){S.pathT=.4;return}
    let a=0,most=-1;for(let i=0;i<12;i++){const w=i/12*TAU;let n=0;for(const e of c){const q=Math.atan2(e.x-b.x,e.z-b.z)-w;if(Math.cos(q)>.86)n+=e.part?6:e.elite?4:1}if(n>most){most=n;a=w}}
    S.pathT=4;Snd.boom(.7);FX.shake(.12);FX.glow(b.x+Math.sin(a)*7,b.z+Math.cos(a)*7,11,.45,0xff8a40,.9);
    for(let i=0;i<9;i++){const w=a+(i-4)*.11;bolt(b.x+Math.sin(w)*5,b.z+Math.cos(w)*5,w,25,{dmg:20+mins()*5,pierce:3},'path',2,{life:.62,own:0,big:true})}},
  // head down, straight through whatever is in the way
  runner(dt){const b=S.b;if(S.dashB>0){S.dashB-=dt;near(b.x,b.z,9.5,(e,d)=>{if(e.part||S.ran.has(e))return;S.ran.add(e);const s=(e.z-b.z)>=0?1:-1;hurt(e,60+mins()*18,6,s*24,'path',true);e.stun=Math.max(e.stun,.9);FX.snow(e.x,e.z,4,6,.8)});return}
    if((S.pathT-=dt)>0||S.boss||S.fork||!live()||b.fuel<=22)return;let n=0;near(b.x+5,b.z,13,()=>{n++});if(n<4&&S.pathT>-6)return;S.pathT=9;S.dashB=1.8;S.ran=new Set();Snd.horn();FX.shake(.4);FX.ring(b.x,b.z,12,.6,GOLD,.1);UI.say('The beast is charging. Keep up',2)},
};
// halfway through, once, and always before the next road is chosen. Older saves are asked as soon as they continue
const ripe=()=>S.mode==='play'&&S.bossDone>1&&!S.path&&!S.boss&&!S.endless&&!S.demo&&!(S.fork&&S.fork.t>0);
function takePath(k){S.path=k;const b=S.b,d=Math.round(b.max*((PATHS[k].hp||1)-1));b.max+=d;b.hp+=d;S.pathT=3;S.dashB=0;Report.mark('path',k);if(S.fork)S.fork.t=Math.max(S.fork.t,3.5);
  b.roarT=2;Snd.roar();Snd.evo();FX.shake(.7);FX.flash('#ffe6b0',.45);FX.ring(b.x,b.z,20,.8,GOLD,.08,.6);FX.burst(b.x,6,b.z,30,GOLD,15,1)}
function footPos(i){const b=S.b,f=steed().feet,l=[i%2?-f[0]:f[0],i<2?f[1]:f[2]],s=Math.sin(b.yaw),c=Math.cos(b.yaw);return[b.x+l[0]*c+l[1]*s,b.z-l[0]*s+l[1]*c]}
function beast(dt){
  const b=S.b,p=S.p,goal=S.endless?1e9:(S.region+1)*REGION_LEN;
  let want=S.boss||S.fork||S.school||!live()?0:(S.region===4&&S.land.pools.some(q=>q.open>1&&hyp(q.x-b.x,q.z-b.z)<q.open+1.5)?.55:1)*2.45*mod('speed')*steed().spd*grown('spd')*(S.dashB>0?2.4:1)*(b.fuel>22?1:b.fuel>0?.55:0);if(S.demo)want=2.2;
  b.spd=lerp(b.spd,want,Math.min(1,dt*(S.dashB>0?5:1.5)));b.x+=b.spd*dt;b.z=pathZ(b.x);
  const yaw=Math.atan2(1,(pathZ(b.x+3)-pathZ(b.x-3))/6);b.yaw+=(yaw-b.yaw)*Math.min(1,dt);
  const op=b.ph;b.ph+=dt*b.spd*steed().stride;
  for(let i=0;i<4;i++){const off=[0,.5,.75,.25][i];const a=Math.floor(op/TAU*1+off),c=Math.floor(b.ph/TAU+off);if(a!==c){const[x,z]=footPos(i);FX.thud(x,z);
      if(!S.demo){near(x,z,2.3,e=>{if(!e.part)hurt(e,(45+mins()*28)*steed().tread,0,0,'beast',true)});const l=S.bb.tread||0;if(l){const r=5+l*1.3;near(x,z,r,(e,d)=>hurt(e,18+l*16+mins()*5,(e.x-x)/(d||1)*14,(e.z-z)/(d||1)*14,'beast',true));FX.ring(x,z,r*1.1,.5,0xffa050,.14)}}}}
  if(S.demo)return;
  if(live()&&!S.school){b.fuel=Math.max(0,b.fuel-dt*(1.02+Math.min(.5,mins()*.04))*(1-(S.bb.deep||0)*.14)*(S.gale?1.35:1)*(S.boss?.75:1)*(S.fork?.3:1)*mod('burn')*steed().burn*grown('burn')*rule('burn')*(sworn('hunger')?OATHS.hunger.burn:1))}
  if(b.fuel<=0){S.noFuel+=dt;if(S.noFuel>1){S.noFuel=0;hurtB(9,'fuel')}}
  if(b.fuel<25&&!S.lowSaid){S.lowSaid=true;UI.say('The hearth is dying. Bring emberwood');Snd.warn()}if(b.fuel>40)S.lowSaid=false;
  b.hurtT=Math.max(0,b.hurtT-dt*3);b.roarT=Math.max(0,b.roarT-dt);
  if(S.path)become[S.path]?.(dt);
  const cw=S.crew;if(cw.drover)b.hp=Math.min(b.max,b.hp+dt*1.6*Math.sqrt(cw.drover));
  if(cw.woodcutter&&b.fuel<97&&(S.crewT-=dt)<0){S.crewT=17/Math.sqrt(cw.woodcutter);b.fuel=Math.min(100,b.fuel+5);Snd.feed();FX.toss(b.x+3,b.z,.45)}
  if(b.hp>b.max*.7)S.thrown=2;else if(b.hp>b.max*.42&&S.thrown<1)S.thrown=1;
  const n=S.saved.length?.6+(cw.archer||0)*2.4+S.saved.length*.3:0;b.shotT-=dt;if(n&&b.shotT<=0){b.shotT=1.5/Math.sqrt(n)*stat.cd();const c=[];near(b.x,b.z,23,e=>{c.push(e);return c.length<16});if(c.length)for(let i=0;i<Math.ceil(n/4);i++){const e=c[rnd()*c.length|0];bolt(b.x,b.z,Math.atan2(e.x-b.x,e.z-b.z),30,{dmg:11+mins()*3.2,pierce:1},'folk',11,{home:e,drop:18})}}
  const mo=S.bb.mortar||0;if(mo){b.mortT-=dt;if(b.mortT<=0){b.mortT=4.2-mo*.5;for(let i=0;i<Math.ceil(mo/2);i++){const c=[];near(b.x,b.z,27,e=>{c.push(e);return c.length<30});if(!c.length)break;const e=c[rnd()*c.length|0],T=1.15;S.pr.push({arc:true,x:b.x,z:b.z,y:16,vx:(e.x-b.x)/T,vz:(e.z-b.z)/T,vy:(-15+15*T*T)/T,dmg:32+mo*16+mins()*9,blast:(3.2+mo*.35)*stat.area(),t:0,life:4,src:'beast'})}Snd.boom(.4)}}
  const tw=S.bb.tower||0;if(tw&&(b.towT=(b.towT||0)-dt)<=0){let e=null;near(b.x,b.z,34,o=>{if(!e||(o.part?1e9:o.hp)>(e.part?1e9:e.hp))e=o});b.towT=e?3.1-tw*.4:.3;if(e){bolt(b.x,b.z,Math.atan2(e.x-b.x,e.z-b.z),42,{dmg:42+tw*30+mins()*13,pierce:1+tw},'beast',14,{home:e,drop:30,big:true});Snd.lance()}}
  const dr=S.bb.drum||0;S.beatT-=dt;if(dr&&(S.drumT-=dt)<=0){S.drumT=6.4-dr*.7;const R1=13+dr*2.5;Snd.drum();FX.ring(b.x,b.z,R1*1.1,.6,0xffd890,.07,.8);near(b.x,b.z,R1,e=>{if(!e.part)e.slow=S.t+2+dr*.3});if(S.ps.some(p=>hyp(p.x-b.x,p.z-b.z)<R1+6))S.beatT=2.4}
  if(!S.boss&&!S.fork&&live()&&b.x>=goal&&!S.endless)startBoss();if(S.endless&&!S.boss&&b.x>=S.nextBoss){S.nextBoss=b.x+190;startBoss(['stag','wyrm','king','night'][S.endN++%4],2.2+S.endN*1.1)}
}
function doRoar(free){
  if(!free&&(S.roar<100||S.mode!=='play'||sworn('hush')))return;if(!free){S.roar=0;S.roars++}S.b.roarT=2;S.rw={x:S.b.x,z:S.b.z,r:0,hit:new Set()};Snd.roar();FX.shake(.9);FX.hit(.06);FX.flash('#ffd9a0',.35);S.b.fuel=Math.min(100,S.b.fuel+6);
  if(gifted('dawn1'))for(const p of upP()){p.hp=Math.min(p.max,p.hp+p.max*.3);p.warm=100;FX.ring(p.x,p.z,5,.6,0x7dffc8,.14)}
  for(let i=0;i<3;i++)FX.ring(S.b.x,S.b.z,40,.85+i*.2,0xffa850,.05,1);for(const s of S.es)s.dead=true;
}
function roarWave(dt){const w=S.rw;if(!w)return;w.r+=dt*48;for(const e of S.en)if(!e.dead&&!e.off&&!w.hit.has(e)){const d=hyp(e.x-w.x,e.z-w.z);if(d<w.r+1){w.hit.add(e);hurt(e,60+mins()*15,(e.x-w.x)/d*24,(e.z-w.z)/d*24,'roar',true);e.stun=1.4}}if(w.r>40)S.rw=null}
// ---- player ----
function player(dt,inp){if(S.p.far)Net.follow(S.p,dt);else walk(dt,inp);tend(dt)}
// moving: an online guest runs this part themself
function walk(dt,inp){
  const p=S.p,b=S.b;let mx=inp.x,mz=inp.z,ml=hyp(mx,mz);if(ml>1){mx/=ml;mz/=ml}
  p.moving=ml>.1;if(p.moving){const q=Math.min(1,dt*14);p.fx=lerp(p.fx,mx/ml*Math.min(1,ml),q);p.fz=lerp(p.fz,mz/ml*Math.min(1,ml),q);p.ph=(p.ph||0)+dt*11}
  p.dashCd-=dt;p.inv-=dt;p.hurtT=Math.max(0,p.hurtT-dt*3);
  if(inp.dash&&p.dashCd<=0&&!sworn('still')){const l=ml>.1?ml:hyp(p.fx,p.fz)||1;p.dx=(ml>.1?mx:p.fx)/l;p.dz=(ml>.1?mz:p.fz)/l;const q=hyp(p.dx,p.dz)||1;p.dx/=q;p.dz/=q;p.dash=.2;p.dashMax=p.dashCd=1.5*(1-(S.pas.swift||0)*.08)*(p.tal==='hunter1'?.75:1);p.inv=Math.max(p.inv,.32);Snd.dash();S.dashes++;FX.snow(p.x,p.z,12,5,.7)}
  inp.dash=false;
  let sp=stat.spd()*(p.warm<=0?.75:1),vx=mx*sp,vz=mz*sp;if(p.dash>0){p.dash-=dt;vx=p.dx*31;vz=p.dz*31;FX.p(p.x,1.2,p.z,0,1,0,.35,1.3,0xff9a50,{b:1.5})}
  p.x+=vx*dt;p.z+=vz*dt;S.moved+=hyp(vx,vz)*dt;
  World.near(p.x,p.z,7,o=>{if(!solid.has(o.k))return;const R=SOLID_R[o.k]*o.s+.4,d=hyp(p.x-o.x,p.z-o.z)||.01;if(d<R){p.x=o.x+(p.x-o.x)/d*R;p.z=o.z+(p.z-o.z)/d*R}});
  // keep the wanderer within reach of the story
  const bd=hyp(p.x-b.x,p.z-b.z);if(bd>75){p.x=b.x+(p.x-b.x)/bd*75;p.z=b.z+(p.z-b.z)/bd*75}
  tether(p);
}
// everything that happens to a player where they stand
function tend(dt){
  const p=S.p,b=S.b,bd=hyp(p.x-b.x,p.z-b.z);
  // warmth
  const lit=bd<stat.light()||Wayside.warm(p);const mild=S.region===4&&!S.gale;p.cold=!lit&&!mild;
  if(lit)p.warm=Math.min(100,p.warm+dt*28);else if(!mild)p.warm=Math.max(0,p.warm-dt*6.2*rule('cold')*(S.coach?.6:1)*(BEARERS[p.bearer].cold||1)*(1-(S.pas.blood||0)*.18*.9)*(1-Math.min(.4,p.logs*.05))*(S.gale?1.6:1));
  if(p.warm<=0&&!S.god&&S.mode==='play'){const d=dt*7*rule('harm');p.hp-=d;Fate.note('p','cold',d);p.hurtT=Math.max(p.hurtT,.3);if(p.hp<=0)fall('c')}
  if(lit&&S.crew.healer)p.hp=Math.min(p.max,p.hp+dt*.8*Math.sqrt(S.crew.healer));
  if(lit&&S.pas.blood)p.hp=Math.min(p.max,p.hp+dt*S.pas.blood*.45);
  // wood
  p.chop-=dt;let tree=null,td=3;World.near(p.x,p.z,3,o=>{if(o.k==='ember'){const d=hyp(o.x-p.x,o.z-p.z);if(d<td){td=d;tree=o}}});p.tree=tree;
  if(tree&&p.chop<=0&&p.logs<stat.cap()){p.chop=.3/(1+(S.pas.axe||0)*.25);tree.hp--;tree.shake=1;Net.chop(tree,tree.hp<=0);Snd.chop();FX.burst(tree.x,1.5,tree.z,6,0xffa050,6,.4);if(tree.hp<=0){tree.gone=true;S.propDirty=true;FX.burst(tree.x,3,tree.z,26,0xff9a4a,9,.8);FX.snow(tree.x,tree.z,12,5,1);for(let i=0;i<3;i++)S.items.push({k:'log',x:tree.x+(rnd()-.5)*2,z:tree.z+(rnd()-.5)*2,t:0})}}
  p.feedT-=dt;if(bd<8.5&&p.logs>0&&b.fuel<99&&p.feedT<=0){p.feedT=.13;p.logs--;S.fed++;b.fuel=Math.min(100,b.fuel+stat.log());b.hp=Math.min(b.max,b.hp+(p.tal==='smith1'?21:7));Snd.feed();FX.toss(p.x,p.z,0)}
  // pickups
  const mg=stat.mag(),me=S.cur+1,lead=S.ps[S.cur]===upP()[0],other=S.co&&!(S.ps[1-S.cur].down>0)?S.ps[1-S.cur]:null;if(lead&&(S.chainT-=dt)<0)S.chain=0;
  for(const i of S.items){if(i.dead)continue;if(lead)i.t+=dt;const d=hyp(i.x-p.x,i.z-p.z);if(i.k==='gem'&&d>42&&(!other||hyp(i.x-other.x,i.z-other.z)>42)){i.dead=true;S.bank+=i.v*.7;continue}if(i.k!=='gem'&&hyp(i.x-b.x,i.z-b.z)>78){i.dead=true;continue}if(i.k==='log'&&p.logs>=stat.cap())continue;if(i.pull?i.pull===me:d<mg){i.pull=me;const v=Math.min(d/dt,11+i.t*3);i.x+=(p.x-i.x)/(d||1)*v*dt;i.z+=(p.z-i.z)/(d||1)*v*dt}
    if(d<.9&&i.t>.15){i.dead=true;if(i.k==='gem'){S.chain++;S.gems++;S.chainT=.6;Snd.gem(S.chain);addXp(i.v)}else if(i.k==='log'){p.logs++;Snd.chop()}else if(i.k==='heart'){p.hp=Math.min(p.max,p.hp+30);p.warm=100;Snd.save();FX.num(p.x,3,p.z,'+30','#7dffc8',true)}else if(i.k==='chest'){S.relic++;Snd.evo();FX.burst(p.x,1.5,p.z,40,GOLD,10,.7)}}}
  if(p.logs>=stat.cap())for(const i of S.items)if(i.k==='log'&&i.pull===me)i.pull=0;
}
function addXp(v){const p=S.ps[0];p.xp+=v*stat.xp();while(p.xp>=p.next){p.xp-=p.next;p.lvl++;S.pend++;p.next=Math.round((3+p.lvl*3.1+Math.pow(p.lvl,1.62))*(S.co?2.2:1))}}
function people(dt){
  const b=S.b;let k=0;
  for(const f of S.folk){f.ph+=dt*8;if(f.st===0||S.ps[f.by].down>0)f.by=nearP(f.x,f.z);const p=S.ps[f.by];
    if(f.st===0){const d=hyp(p.x-f.x,p.z-f.z);if(d<3.6)f.t+=dt*(BEARERS[p.bearer].rescue||1);else f.t=Math.max(0,f.t-dt*.5);if(f.t>1.1){f.st=1;Snd.save();UI.say(f.name+' is with you. Get back to the beast')}if(f.left&&f.st===0)f.left-=dt;if(b.x-f.x>58||f.left<=0){f.dead=true;S.lost.push(f.name);UI.say(f.name+(f.left<=0?' was lost to the cold':' was left behind'))}}
    else if(f.st===1){k++;const dB=hyp(b.x-f.x,b.z-f.z);let tx=p.x-p.fx*1.7*k,tz=p.z-p.fz*1.7*k;if(dB<13){tx=b.x;tz=b.z}const d=hyp(tx-f.x,tz-f.z)||1;f.mv=d>.7;if(f.mv){const v=Math.min(10.5,d*4);f.x+=(tx-f.x)/d*v*dt;f.z+=(tz-f.z)/d*v*dt;f.yaw=Math.atan2(tx-f.x,tz-f.z)}
      if(dB<4){f.dead=true;if(p.tal==='keeper2'&&!(p.down>0)){p.hp=Math.min(p.max,p.hp+40);FX.num(p.x,3,p.z,'+40','#7dffc8',true)}S.saved.push({name:f.name,role:f.role});recrew();Snd.level();UI.say(f.again?f.name+' is safe again':f.name+' climbs aboard. '+TRADES[f.role].desc);if(!f.again)b.hp=Math.min(b.max,b.hp+60);FX.burst(b.x,12,b.z,40,GOLD,9,.7);if(!f.again)S.roar=Math.min(100,S.roar+20)}}}
}
// ---- beast alarm: watches damage over the last few seconds ----
function alarm(dt){
  const b=S.b,h=S.heat*=Math.exp(-dt/3),low=b.hp<b.max*.3,A=S.alert;
  if(!A){if(h>b.max*.05||(low&&h>b.max*.015)){S.alert={t:0,snd:9};Snd.moan();FX.ring(b.x,b.z,24,.9,0xff3f8e,.08,1)}}
  else{A.t+=dt;A.snd-=dt;if(A.snd<0&&low){A.snd=8;Snd.moan()}if(A.t>2.5&&h<b.max*(low?.006:.018))S.alert=null}
}
// ---- the road splits after each of the first three bosses ----
function openFork(){
  const l=Object.keys(ROUTES).filter(k=>!S.seenRoutes.includes(k)),o=S.daily?Cal().roads(S.daily,S.region):[];while(o.length<2)o.push(l.splice(rnd()*l.length|0,1)[0]);
  S.fork={t:8,opts:o};S.gale=false;S.stormT=60*wk('stormT');UI.say('The road splits ahead');
}
function takeRoad(i){
  const id=S.fork.opts[i],R0=ROUTES[id];S.region++;S.routes[S.region]={id,side:i?1:-1};S.seenRoutes.push(id);S.fork=null;Report.mark('road',id);
  // scenery ahead is rebuilt for the new road
  for(const k of[...World.cache.keys()])if(+k.split(',')[0]*CH>=S.region*REGION_LEN-1)World.cache.delete(k);
  S.propDirty=true;S.p.tree=null;S.elite=50*(R0.eliteT||1)*wk('eliteT');S.swarmT=30;S.eventT=8;S.stormT=(R0.stormT?25:60)*wk('stormT');S.land=newLand();S.coach=false;S.way=null;S.curse=0;
  if(R0.relic){const x=S.b.x+48;S.items.push({k:'chest',x,z:pathZ(x)+(i?1:-1)*19,t:0})}
}
const sweep=a=>{let j=0;for(let i=0;i<a.length;i++)if(!a[i].dead)a[j++]=a[i];a.length=j};
function step(dt,inp,inp2){
  if(S.mode==='dead'){S.deadT+=dt;moveFoes(dt*.3);return}
  if(S.mode!=='play')return;if(S.tale)Tales.tick();
  S.t+=dt;if(sworn('hush'))S.roar=0;hashAll();
  if(S.demo){beast(dt);return}
  S.storm=lerp(S.storm,S.gale?1:0,Math.min(1,dt*.8));
  eachP((p,i)=>player(dt,i?inp2:inp));helpUp(dt);if(live()&&!S.school)director(dt);moveFoes(dt);if(S.boss){S.cur=bossMark(dt);bossStep(dt);S.cur=0}hashAll();land(dt);wayside(dt);eachP(()=>weapons(dt));shots(dt);beast(dt);roarWave(dt);people(dt);alarm(dt);if(S.fork)S.fork.t-=dt;
  sweep(S.en);sweep(S.pr);sweep(S.es);sweep(S.items);sweep(S.hz);sweep(S.fires);sweep(S.folk);
}
// ---- drafting ----
// ban: the other player's hand, so two picks at once cannot overfill the beast
function draft(relic,ban){
  const o=[],add=(t,k,w)=>o.push({t,k,w});
  // in the daily journey the luck of each hand depends only on the day and the level
  const luck=S.daily?mulberry(S.seed+(relic?5e5+S.relicN++:S.ps[0].lvl-S.pend)*7919):rnd;
  const wn=Bonds.slots(),pn=Object.keys(S.pas).length;
  for(const k in WEAPONS){const w=S.w[k];if(w){if(w.l<MAXW)add('w',k,3);else if(!w.evo&&S.pas[WEAPONS[k].pair])add('evo',k,40)}else if(wn<slotW())add('w',k,S.ps[0].lvl<6?2.6:1.7)}
  for(const k of Bonds.ready())add('bond',k,40);
  for(const k in PASSIVES){const l=S.pas[k];if(l?l<MAXP:pn<SLOTP)add('p',k,l?1.8:(Object.keys(S.w).some(w=>WEAPONS[w].pair===k)?2:1.1))}
  const bn=Object.keys(S.bb).length;for(const k in BEASTS){const l=S.bb[k]||0;if(ban&&ban.some(c=>c.t==='b'&&(c.k===k||(!l&&!S.bb[c.k]&&bn>=SLOTB-1))))continue;if(l?l<MAXB:bn<SLOTB)add('b',k,l?1.2:.85)}
  const r=[];while(r.length<3&&o.length){let s=0;for(const c of o)s+=c.w;let q=luck()*s,i=0;while((q-=o[i].w)>0&&i<o.length-1)i++;r.push(o.splice(i,1)[0])}
  const fill=[{t:'x',k:'heal'},{t:'x',k:'fuel'},{t:'x',k:'cinder'}];while(r.length<3)r.push(fill[r.length]);
  for(const c of r)c.n=relic&&!/^(evo|bond|x)$/.test(c.t)?2:1;return r;
}
function take(c){
  if(c.t==='w'){const w=S.w[c.k]||(S.w[c.k]={l:0,cd:.2,evo:false});w.l=Math.min(MAXW,w.l+c.n)}
  else if(c.t==='evo'){S.w[c.k].evo=true;Snd.evo();Snd.slam();FX.hit(.2);FX.shake(.45);FX.ring(S.p.x,S.p.z,16,.9,GOLD,.12);FX.burst(S.p.x,2,S.p.z,36,GOLD,12,.8);FX.flash('#ffe6b0',.5);UI.say(WEAPONS[c.k].evo)}
  else if(c.t==='bond'){const B=BONDS[c.k];S.bond[c.k]={cd:1};if(!S.net||S.cur===S.me)Bonds.found(c.k);Snd.evo();Snd.horn();FX.hit(.25);FX.shake(.6);for(const r of[8,19])FX.ring(S.p.x,S.p.z,r,.5+r*.03,GOLD,.1);FX.burst(S.p.x,2,S.p.z,24,0xff8a40,13,.6);FX.flash('#ffe6b0',.3);UI.card(B.name,B.line,3.4)}
  else if(c.t==='p'){const o=S.pas[c.k]||0;S.pas[c.k]=Math.min(MAXP,o+c.n);if(c.k==='hide'){const d=(S.pas.hide-o)*20;S.p.max+=d;S.p.hp+=d}}
  else if(c.t==='b'){const o=S.bb[c.k]||0;S.bb[c.k]=Math.min(MAXB,o+c.n);if(c.k==='thick'){const d=(S.bb.thick-o)*200;S.b.max+=d;S.b.hp+=d}}
  else if(c.k==='heal'){if(!(S.p.down>0))S.p.hp=S.p.max}else if(c.k==='fuel')S.b.fuel=100;else S.bonus=(S.bonus||0)+15;
  Report.took(c);
  if(!(S.p.down>0))S.p.hp=Math.min(S.p.max,S.p.hp+S.p.max*.06);S.p.inv=Math.max(S.p.inv,.8);
}
