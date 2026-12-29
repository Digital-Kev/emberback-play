// Weapon pairs. Two weapons that belong together, both at the top level, can join: they share one slot,
// both go on firing, and the pair adds an attack of its own. BONDS in data.js holds the numbers.
// Their attacks travel in S.pr with a kind, so the online guest draws them like any other shot.
const BKIND=['','bird','pillar','halo','herd'];
const Bonds={
  // the pair a weapon belongs to, and its partner
  of:k=>Object.keys(BONDS).find(id=>BONDS[id].a===k||BONDS[id].b===k),
  mate:k=>{const B=BONDS[Bonds.of(k)];return B.a===k?B.b:B.a},
  names:id=>`${WEAPONS[BONDS[id].a].name} and ${WEAPONS[BONDS[id].b].name}`,
  // weapon slots in use. A joined pair counts once
  slots:()=>Object.keys(S.w).length-Object.keys(S.bond).length,
  ready:()=>Object.keys(BONDS).filter(id=>!S.bond[id]&&[BONDS[id].a,BONDS[id].b].every(k=>S.w[k]&&S.w[k].l>=MAXW)),
  // remembered on this computer, so the guide can show it
  known:id=>!!META.bonds[id],
  found(id){if(META.bonds[id])return;META.bonds[id]=1;Store.set('meta',META)},
  // the middle of the thickest crowd in reach
  thick(x,z,r){const l=[];near(x,z,r,e=>{l.push(e);return l.length<60});if(!l.length)return null;let b=null,bn=-1;const step=Math.max(1,l.length/12|0);
    for(let i=0;i<l.length;i+=step){const e=l[i];let n=e.part||e.elite?3:0;for(const o of l)if(Math.abs(o.x-e.x)<4&&Math.abs(o.z-e.z)<4)n++;if(n>bn){bn=n;b=e}}return b},
  // each evolved partner makes the shared attack a quarter stronger
  power:id=>BONDS[id].dmg*(1+[BONDS[id].a,BONDS[id].b].filter(k=>S.w[k]&&S.w[k].evo).length*.25),
  fire(dt,ar,cdm){const p=S.p;for(const id in S.bond){const w=S.bond[id],B=BONDS[id];if((w.cd-=dt)>0)continue;const t=Bonds.thick(p.x,p.z,id==='halo'?B.r*ar:18);if(!t){w.cd=.25;continue}w.cd=B.cd*cdm;
      const a=Math.atan2(t.x-p.x,t.z-p.z),dx=Math.sin(a),dz=Math.cos(a),o={bond:BKIND.indexOf(id),own:S.cur,src:id,t:0,tick:0,dmg:Bonds.power(id),x:p.x,z:p.z,y:0,vx:0,vz:0,vy:0,life:B.life,blast:B.r*ar};
      if(id==='bird'){Object.assign(o,{y:3,vx:dx*B.spd,vz:dz*B.spd,to:t});S.pr.push(o);Snd.boom(.35)}
      else if(id==='pillar'){o.x=t.x;o.z=t.z;S.pr.push(o);FX.glow(o.x,o.z,7*ar,.5,0xaef6ff,1);Snd.zap()}
      else if(id==='halo'){o.max=o.blast;o.blast=.1;o.hit=[new Set(),new Set()];S.pr.push(o);Snd.pulse()}
      else{for(let i=0;i<B.n;i++){const s=i-(B.n-1)/2,k=4+Math.abs(s)*1.3;S.pr.push({...o,x:p.x+dz*s*1.9-dx*k,z:p.z-dx*s*1.9-dz*k,vx:dx*B.spd,vz:dz*B.spd,yaw:i,hit:new Set(),lit:i%3===0})}Snd.rumble();FX.shake(.14)}}},
  // one frame of one of those attacks
  fly(b,dt){const id=BKIND[b.bond],own=S.ps[b.own]||S.ps[0],again=(e,gap)=>{const k=id+'T';if((e[k]||0)>S.t)return false;e[k]=S.t+gap;return true};b.tick-=dt;
    if(id==='bird'){const far=hyp(b.x-own.x,b.z-own.z)>24;b.toT=(b.toT||0)+dt;if(!b.to||b.to.dead||b.to.off||b.toT>.8||hyp(b.to.x-b.x,b.to.z-b.z)<1.6){b.toT=0;b.to=far?null:Bonds.thick(b.x+b.vx*.35,b.z+b.vz*.35,13)}
      const g=b.to||own,a=Math.atan2(g.x-b.x,g.z-b.z),k=Math.min(1,dt*5.5),s=BONDS.bird.spd;b.vx=lerp(b.vx,Math.sin(a)*s,k);b.vz=lerp(b.vz,Math.cos(a)*s,k);const v=hyp(b.vx,b.vz)||1;b.vx*=s/v;b.vz*=s/v;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y=2.5+Math.sin(b.t*4)*.6;
      near(b.x,b.z,b.blast,e=>{if(again(e,.45)){hurt(e,b.dmg,b.vx*.35,b.vz*.35,'bird',true);FX.burst(e.x,1.5,e.z,2,0xff8a40,6,.35)}});
      if(b.tick<=0){b.tick=.19;S.fires.push({own:b.own,src:'bird',x:b.x,z:b.z,r:b.blast*.6,life:1.7,t:0,dmg:b.dmg*.16})}}
    else if(id==='pillar'){if((b.toT=(b.toT||0)-dt)<=0||!b.to||b.to.dead||b.to.off){b.toT=.7;b.to=Bonds.thick(b.x,b.z,14)}const e=b.to;if(e){const d=hyp(e.x-b.x,e.z-b.z)||1,v=Math.min(7,d/dt);b.x+=(e.x-b.x)/d*v*dt;b.z+=(e.z-b.z)/d*v*dt}
      if(b.tick<=0){b.tick=.28;near(b.x,b.z,b.blast,(e,d)=>{hurt(e,b.dmg,(b.x-e.x)/(d||1)*3,(b.z-e.z)/(d||1)*3,'pillar',true);e.stun=Math.max(e.stun||0,.2)});const y=H(b.x,b.z);FX.zig(b.x+rnd()*4-2,24,b.z+rnd()*4-2,b.x,y+.4,b.z,.5,0xaef6ff,.24);FX.burst(b.x,y+.6,b.z,7,0xaef6ff,10,.45);FX.ring(b.x,b.z,b.blast*1.1,.3,0xaef6ff,.14)}}
    else if(id==='halo'){b.x=own.x;b.z=own.z;const k=b.t/b.life,out=k<.5,was=b.blast;b.blast=Math.max(.1,b.max*Math.sin(Math.min(1,k)*Math.PI));b.vy=(b.blast-was)/dt;const seen=b.hit[out?0:1];
      near(b.x,b.z,b.blast+1,(e,d)=>{if(seen.has(e)||d<b.blast-1.3-e.r)return;seen.add(e);const q=d||1;hurt(e,b.dmg,(e.x-b.x)/q*(out?13:-5),(e.z-b.z)/q*(out?13:-5),'halo',true)})}
    else{b.x+=b.vx*dt;b.z+=b.vz*dt;near(b.x,b.z,b.blast,e=>{if(b.hit.has(e))return;b.hit.add(e);if(!again(e,.12))return;hurt(e,b.dmg,b.vx*.5,b.vz*.5,'herd',true);FX.burst(e.x,1.3,e.z,2,0xff8a40,6,.35)});if(b.lit&&b.tick<=0){b.tick=.2;S.fires.push({own:b.own,src:'herd',x:b.x,z:b.z,r:1.4,life:1.8,t:0,dmg:b.dmg*.14})}}
    Bonds.sparks(b,dt);if(b.t>b.life)b.dead=true},
  // loose sparks, made on each screen by itself
  sparks(b,dt){const y=H(b.x,b.z),R=()=>Math.random()-.5,id=BKIND[b.bond];
    if(id==='bird'){if(Math.random()<dt*38)FX.p(b.x-b.vx*.1+R()*2.6,b.y+y+R(),b.z-b.vz*.1+R()*2.6,-b.vx*.08,1+Math.random(),-b.vz*.08,.6,.6,0xff6a2a,{b:1.3,cov:.5})}
    else if(id==='pillar'){if(Math.random()<dt*40)FX.p(b.x+R()*3,y+Math.random()*8,b.z+R()*3,R()*3,5,R()*3,.5,.45,0xdffcff,{b:2.4})}
    else if(id==='halo'){for(let i=0;i<3;i++){const a=Math.random()*TAU,x=b.x+Math.cos(a)*b.blast,z=b.z+Math.sin(a)*b.blast;FX.p(x,H(x,z)+.4,z,0,3+Math.random()*2,0,.5,.8,i?0xffb050:0xff7a3a,{b:2})}}
    else if(id==='herd'&&Math.random()<dt*9)FX.p(b.x-b.vx*.08+R(),y+1+Math.random(),b.z-b.vz*.08+R(),-b.vx*.1,1.6,-b.vz*.1,.5,.55,0xff6a2a,{b:1.3,cov:.5})},
};
