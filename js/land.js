// Region rules: thin ice on the Sleeping Sea, waking bells in the Drowned City, avalanches on the Last Mountain.
const RULES=['','Thin ice. It drowns foes as surely as you','Bells wake the dead here. Stand by one to silence it','Avalanches fall here. The beast can shelter you','No more frost, but floods run down to the sea. Shelter by the beast'];
// true while the journey goes on: before the dawn, in the endless night, or in the thaw after it
const live=()=>!S.won||S.endless||!!S.thaw&&!S.thawed;
// past the dawn, into the fifth land. The same on both computers
function enterThaw(){
  Object.assign(S,{thaw:true,thawed:false,won:true,region:4,wonK:S.kills,wonT:S.t,dawn:0,dim:0,out:0,off:0,mode:'play',boss:null,folk:[],en:[],es:[],hz:[],pr:[],fork:null,way:null,gale:false,storm:0,stormT:1e9,coach:false,elite:45,swarmT:25,eventT:10,deadBy:'',why:'',freed:null,land:newLand(),propDirty:true});
  const b=S.b;b.x=Math.max(b.x,4*REGION_LEN+4);b.z=pathZ(b.x);b.hp=b.max;b.fuel=Math.max(b.fuel,85);b.roarT=0;World.cache.clear();R.cine=null;
  S.ps.forEach((p,i)=>Object.assign(p,{down:0,inv:3,hp:p.max,warm:100,x:b.x+6,z:b.z+9+i*3,wp:(p.wp||0)+1,nt:null,tree:null}));R.tint();
}
const newLand=()=>({t:9,say:4.5,pools:[],bells:[],bellX:0,av:null,avN:0});
// true when nothing solid and nobody waiting is inside the circle
function clearSpot(x,z,r){let ok=true;World.near(x,z,r+2,()=>{ok=false});return ok&&!S.folk.some(f=>hyp(f.x-x,f.z-z)<r+4)}
function land(dt){
  const L=S.land,b=S.b,r=S.region,m=mins(),calm=!S.boss&&!S.fork&&live();
  if(L.say>0&&r>0&&!S.endless&&(L.say-=dt)<=0)UI.say(RULES[r],4.5);
  for(const q of S.ps)q.wade=false;
  // ---- thin ice ----
  if(r===1&&calm&&(L.t-=dt)<0){L.t=5+rnd()*2.5;const p=S.ps[randP()],mine=rnd()<.6&&hyp(p.x-b.x,p.z-b.z)<45;
    for(let i=0;i<8;i++){const a=rnd()*TAU,d=mine?rnd()*5:11+rnd()*12,R0=3.3+rnd()*1.5,x=(mine?p.x+p.fx*2:b.x)+Math.cos(a)*d,z=(mine?p.z+p.fz*2:b.z)+Math.sin(a)*d;
      if(Math.abs(z-pathZ(x))<R0+4||!clearSpot(x,z,R0))continue;
      const f=footPos(rnd()*4|0);FX.zig(f[0],.5,f[1],x,.5,z,.16,0xe6fffa,1.1);Snd.crack();
      S.hz.push({k:'disc',x,z,r:R0,t:0,dur:1.5,dmg:7,cold:18,by:'ice',fn:h=>{L.pools.push({x:h.x,z:h.z,r:h.r,t:0,life:12});Snd.splash()}});break}}
  for(const q of L.pools){q.t+=dt;q.open=q.r*.9*Math.min(1,q.t*5)*clamp((q.life-q.t)*.8,0,1);
    if(r===4){eachP(p=>{if(p.dash<=0&&hyp(p.x-q.x,p.z-q.z)<q.open)p.wade=true});near(q.x,q.z,q.open,e=>{if(!e.part)e.slow=Math.max(e.slow||0,S.t+.3)});continue}
    eachP(p=>{if(p.dash>0||hyp(p.x-q.x,p.z-q.z)>=q.open)return;p.wade=true;p.warm=Math.max(0,p.warm-dt*30);hurtP(6,0,'ice');if(!L.wet){L.wet=1;UI.say('You are through the ice. Get out')}});
    near(q.x,q.z,q.open,(e,d)=>{if(e.part||e.k===F.weeper||d>q.open)return;e.wet=(e.wet||0)+dt;if(e.wet<.4)return;e.wet=0;perish(e,e.elite||e.k===F.brute?.2:1,'ice');FX.snow(e.x,e.z,8,6,.8);Snd.splash()})}
  L.pools=L.pools.filter(q=>q.t<q.life);
  // ---- mud ---- it holds foes as well as you. Some lies on the road, and slows the beast until it is through
  if(r===4&&calm&&(L.t-=dt)<0){L.t=3.2+rnd()*2;if(L.pools.length<11)for(let i=0;i<8;i++){const road=rnd()<.28,x=b.x+(road?26+rnd()*8:-4+rnd()*42),R0=road?5:3.8+rnd()*2.4,z=road?pathZ(x):pathZ(x)+(rnd()<.5?1:-1)*(R0+6+rnd()*16);if(!road&&!clearSpot(x,z,R0)||S.ps.some(p=>hyp(p.x-x,p.z-z)<R0+4))continue;L.pools.push({x,z,r:R0,t:0,life:road?22:26});break}}
  // ---- bells ----
  if(r===2&&calm&&!S.endless){const start=2*REGION_LEN;if(L.bellX<start)L.bellX=start+14;
    if(b.x>L.bellX&&start+REGION_LEN-b.x>55){L.bellX+=62;let s=rnd()<.5?1:-1;for(let i=0;i<14;i++){const x=b.x+30+rnd()*8,z=pathZ(x)+s*(15+rnd()*7);if(i>11||clearSpot(x,z,2.5)){L.bells.push({x,z,st:0,t:0,hold:0,sw:0});break}s=-s}}}
  for(const q of L.bells){q.t+=dt;q.sw*=Math.exp(-dt*.7);
    if(q.st===0&&hyp(q.x-b.x,q.z-b.z)<33){q.st=1;q.t=5;UI.say('A bell is waking the dead')}
    if(q.st===1){if(q.t>6.5&&calm){q.t=0;q.sw=1;Snd.bell();FX.ring(q.x,q.z,26,1.3,0xc65cff,.07,.9);const n=5+m*.8|0;for(let i=0;i<n;i++){const a=i/n*TAU+rnd(),e=foe(i%4===3&&m>4?F.drift:F.shade,q.x+Math.cos(a)*(5+rnd()*3),q.z+Math.sin(a)*(5+rnd()*3));if(e)FX.snow(e.x,e.z,5,4,.6)}}
      if(upP().some(p=>hyp(p.x-q.x,p.z-q.z)<3.4))q.hold+=dt/1.7;else q.hold=Math.max(0,q.hold-dt*.4);
      if(q.hold>=1){q.st=2;S.hushed=(S.hushed||0)+1;Snd.save();UI.say('The bell is still');FX.ring(q.x,q.z,28,.9,0xffd890,.1);near(q.x,q.z,24,e=>{if(!e.part)e.stun=Math.max(e.stun,3)});for(let i=0;i<12;i++)gem(q.x+(rnd()-.5)*7,q.z+(rnd()-.5)*7,2+m*.6);S.items.push({k:'heart',x:q.x+2,z:q.z,t:0});S.roar=Math.min(100,S.roar+12)}}}
  L.bells=L.bells.filter(q=>b.x-q.x<55&&r===2);
  // ---- avalanches ----
  if(r===3&&calm&&!L.av&&(L.t-=dt)<0){L.t=19+rnd()*8;const p=S.ps[randP()];L.av={x:(rnd()<.4?b.x+6:p.x)+(rnd()-.5)*10,z:p.z,w:9+rnd()*3,t:0,warn:3,hit:new Set()};UI.say(L.avN++<2?'Avalanche. Get clear, or behind the beast':'Avalanche');Snd.rumble()}
  // ---- floods ---- they come quicker than avalanches, and leave mud where they ran
  if(r===4&&calm&&!L.av){L.fl=(L.fl??9)-dt;if(L.fl<0){L.fl=12+rnd()*6;const p=S.ps[randP()];L.av={x:(rnd()<.35?b.x+6:p.x)+(rnd()-.5)*9,z:p.z,w:7+rnd()*3,t:0,warn:2.3,hit:new Set()};UI.say(L.avN++<2?'Flood. Get clear, or behind the beast':'Flood');Snd.rumble()}}
  const A=L.av;if(A){A.t+=dt;A.f=A.z-50+(A.t-A.warn)*34;
    if(A.t>A.warn){FX.shake(dt*1.2);const inside=(x,z,k=0)=>Math.abs(x-A.x)<A.w+k&&z<A.f+1&&z>A.f-7;
      eachP(p=>{if(inside(p.x,p.z)&&!sheltered(p)){if(p.dash<=0&&!p.far)p.z+=dt*17;hurtP(r===4?20:24,r===4?55:35,r===4?'flood':'snow')}});
      for(const e of S.en)if(!e.part&&!e.dead&&!A.hit.has(e)&&inside(e.x,e.z)){A.hit.add(e);e.kz+=26/Math.sqrt(e.mass);e.stun=Math.max(e.stun,1);perish(e,e.elite||e.k===F.brute?.2:.8,r===4?'flood':'snow')}
      if(!A.fed&&inside(b.x,b.z,4)){A.fed=1;b.fuel=Math.max(0,b.fuel-6);FX.snow(b.x,b.z,30,12,2)}
      if(A.f>A.z+50){if(r===4)for(let i=0;i<2;i++){const x=A.x+(rnd()-.5)*A.w,z=A.z+(rnd()-.5)*20;if(Math.abs(z-pathZ(x))>9)L.pools.push({x,z,r:3.6+rnd()*1.6,t:0,life:18})}L.av=null}}}
}
// In the lee of the beast: close by, on the side away from the mountain
const sheltered=p=>hyp(p.x-S.b.x,p.z-S.b.z)<11&&p.z>S.b.z-1;
// The land kills by share of health, so it stays useful but never replaces weapons
function perish(e,share,src){const d=Math.min(e.hp,e.max*share);S.dmgBy[src]=(S.dmgBy[src]||0)+d;e.hp-=d;e.flash=1;if(e.hp<=.01)kill(e,src)}
