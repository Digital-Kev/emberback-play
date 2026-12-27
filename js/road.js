// Stops beside the road (EVENTS in data.js). Five of the eight wait on each journey, and the seed decides which and where.
// S.road: those still ahead. S.way: the one in reach. st: 0 waiting, 1 burning (the beacon), 2 finished. h: how far along, 0 to 1
const Wayside={
  R:3.6,LIT:15,REST:80,
  plan(seed){const r=mulberry(seed^0x5eed),k=Daily.mix(Object.keys(EVENTS),seed+4201);return[150,380,500,735,1000].map((x,i)=>({id:k[i],x:x+r()*24-12,s:r()<.5?1:-1}))},
  // away from the road, clear of scenery and people
  place(q){let x=q.x,z=0;for(let i=0;i<40;i++){x=q.x+(i>>3)*3;z=pathZ(x)+q.s*(i&1?-1:1)*(16+(i>>1)%4*2.2);if(clearSpot(x,z,3))break}return{id:q.id,x,z,st:0,h:0,n:0,t:0}},
  // places that keep a player warm away from the beast
  warm(p){const v=S.way;return!!v&&(v.id==='beacon'&&v.st===1&&hyp(p.x-v.x,p.z-v.z)<Wayside.LIT||v.id==='spring'&&!v.st&&hyp(p.x-v.x,p.z-v.z)<Wayside.R+.6)},
  label(v){const E=EVENTS[v.id];return E.name+(E.wood&&!v.st?`, ${E.wood-v.n} wood`:v.id==='wisp'?` ${Math.max(0,Math.ceil(30-v.t))}s`:'')},
  open:v=>!!v&&v.st===0,
  // where the test bot should walk, if this stop is worth it now
  aim(p){const v=S.way;if(!Wayside.open(v)||hyp(v.x-S.b.x,v.z-S.b.z)>50)return null;const E=EVENTS[v.id];if(E.wood&&p.logs<Math.min(E.wood-v.n,4)||v.id==='spring'&&p.hp>p.max*.7||v.id==='giant'&&p.hp<p.max*.6)return null;return[v.x,v.z,2.6]},
};
function wayside(dt){
  const b=S.b,m=mins(),calm=!S.boss&&!S.fork&&!S.won&&!S.school;
  if(S.curse>0&&((S.curse-=dt)<=0||!calm)){S.curse=0;UI.say('The idol sleeps again')}
  let v=S.way;if(v&&(!calm||b.x-v.x>46)){v=S.way=null}
  if(!v&&calm&&S.road.length&&b.x>S.road[0].x-40){const q=S.road.shift();if(b.x<q.x){v=S.way=Wayside.place(q);UI.say(EVENTS[v.id].ask,4.5);Snd.save()}}
  if(!v)return;v.t+=dt;const E=EVENTS[v.id];
  if(v.st===1){ // the beacon burns
    if((v.b=(v.b||0)-dt)<0){v.b=.5;near(v.x,v.z,Wayside.LIT,e=>{if(!e.part)perish(e,e.elite?.02:e.k===F.brute?.05:.12,'beacon')})}
    if(v.t>45){v.st=2;UI.say('The beacon has burnt out')}return}
  if(v.st)return;
  const inside=upP().filter(p=>hyp(p.x-v.x,p.z-v.z)<Wayside.R);
  if(v.id==='wisp'){
    if(v.t>30){v.st=2;UI.say('The light has faded');return}
    // it drifts in loops, and turns away from whoever comes close. It is slower than every hero
    const p=S.ps[nearP(v.x,v.z)],d=hyp(p.x-v.x,p.z-v.z)||1,run=d<9?1:0,a=v.t*1.3;let vx=Math.cos(a)*(1-run)+(v.x-p.x)/d*run-Math.sin(a)*.5*run,vz=Math.sin(a)*(1-run)+(v.z-p.z)/d*run+Math.cos(a)*.5*run;const l=hyp(vx,vz)||1,sp=run?5.4:3;
    v.x=clamp(v.x+vx/l*sp*dt,b.x-34,b.x+34);const pz=pathZ(v.x);v.z=clamp(v.z+vz/l*sp*dt,pz-28,pz+28);if(d<2.1&&!(p.down>0))finish(v);return}
  if(v.id==='spring'){
    for(const p of inside)if(p.hp<p.max&&v.n<Wayside.REST*S.ps.length){const g=Math.min(p.max-p.hp,dt*11);p.hp+=g;v.n+=g}
    v.h=v.n/(Wayside.REST*S.ps.length);if(v.h>=1)finish(v);return}
  if(E.wood){if((v.f=(v.f||0)-dt)<0)for(const p of inside)if(p.logs>0&&v.n<E.wood){v.f=.2;p.logs--;v.n++;Snd.feed();FX.burst(v.x,2,v.z,8,0xffa050,6,.5)}v.h=v.n/E.wood;if(v.h>=1)finish(v);return}
  if(inside.length){
    if(v.id==='camp'){if(!v.woke){v.woke=1;v.w=2.4;ambush(v,F.shade,5+m|0,11)}else if((v.w-=dt)<0){v.w=2.4;ambush(v,F.shade,2+m*.4|0,12)}}
    v.h+=dt/E.hold*(v.id==='camp'?Math.max(...inside.map(p=>BEARERS[p.bearer].rescue||1)):1)}
  else v.h=Math.max(0,v.h-dt*.1);
  if(v.h>=1)finish(v);
}
// foes in a loose ring around a place
function ambush(v,k,n,d){const a0=rnd()*TAU;for(let i=0;i<n;i++){const a=a0+i/n*TAU;foe(k,v.x+Math.cos(a)*d,v.z+Math.sin(a)*d)}}
function finish(v){
  const b=S.b,m=mins(),drop=(k,x,z)=>S.items.push({k,x:v.x+x,z:v.z+z,t:0}),shards=(n,g)=>{for(let i=0;i<n;i++)gem(v.x+(rnd()-.5)*7,v.z+(rnd()-.5)*7,g)};
  if(v.id==='giant'){const e=foe(F.brute,v.x,v.z,true);if(!e)return;e.stun=1.2;FX.ice(v.x,v.z,3);FX.shake(.4);Snd.boom()}
  v.h=1;v.st=v.id==='beacon'?1:2;v.t=0;S.ways.push(v.id);UI.say(EVENTS[v.id].done,3.5);Snd.save();FX.ring(v.x,v.z,v.id==='beacon'?Wayside.LIT:9,.8,GOLD,.12);FX.burst(v.x,1.5,v.z,30,GOLD,9,.7);
  if(v.id==='shrine'){for(const p of upP()){p.hp=p.max;p.warm=100}b.hp=Math.min(b.max,b.hp+b.max*.25);FX.ring(b.x,b.z,14,.8,0x7dffc8,.1)}
  if(v.id==='sled'){for(let i=0;i<4;i++)drop('log',i-1.5,2.4);drop('heart',2.4,0);shards(8,2+m*.6);S.bonus=(S.bonus||0)+12;const a=rnd()*TAU;for(let i=0;i<5+m*1.6;i++)foe(F.wolf,v.x+Math.cos(a+(i-3)*.12)*(20+i%3*2),v.z+Math.sin(a+(i-3)*.12)*(20+i%3*2))}
  if(v.id==='wisp')shards(18,2.5+m*.7);
  if(v.id==='idol'){S.curse=45;Snd.warn();ambush(v,F.shade,6+m|0,14)}
  if(v.id==='camp'){const by=nearP(v.x,v.z);for(let i=0;i<2;i++){const used=new Set([...S.saved,...S.folk].map(f=>f.name).concat(S.lost)),free=FOLK.filter(n=>!used.has(n));if(!free.length)break;S.folk.push({x:v.x+i*1.5-.7,z:v.z+1.5,name:free[rnd()*free.length|0],role:nextTrade(),st:1,by,t:1.1,ph:i})}}
}
