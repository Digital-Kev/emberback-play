// Four bosses. Each owns hittable parts (entries in S.en with part:true) and a small attack script.
function startBoss(id=REGIONS[S.region].boss,mul=1){
  const D=bossOf(id),b=S.b,alt=S.level==='hard';
  if(S.co)mul*=2;mul*=rule('tough');const B=S.boss={id,alt,name:D.name,hp:D.hp*mul,max:D.hp*mul,x:b.x+24,z:b.z-6,y:0,yaw:-Math.PI/2,t:0,st:'idle',n:0,phase:0,parts:[],dying:0,mv:0,arm:0};
  for(const e of S.en)if(!e.elite&&S.ps.every(p=>hyp(e.x-p.x,e.z-p.z)>14))e.dead=true;S.hz.length=S.es.length=0;
  const part=(r,mul=1)=>{const e={part:true,k:-1,x:B.x,z:B.z,y:0,r,mul,hp:1,mass:99,kx:0,kz:0,flash:0,stun:0,rt:0};S.en.push(e);B.parts.push(e);return e};
  if(id==='wyrm'){part(2.2);for(let i=1;i<16;i++)part(2,.28);B.trail=[];for(let i=0;i<400;i++)B.trail.push([B.x+i*.35,-6,B.z]);B.a=Math.PI}
  else if(id==='night'){B.x=b.x+30;B.z=b.z-16;part(4);part(2.2,.6);part(2.2,.6);B.hands=[{x:B.x,z:B.z+9,y:8},{x:B.x,z:B.z-9,y:8}]}
  else{part(D.r);if(alt&&id==='stag')for(let i=0;i<2;i++){const e=part(2.2,.5);e.off=true;e.y=-20}}
  UI.bossIntro(D,id);
}
const jab=(k,o)=>S.hz.push({k,t:0,dur:.9,dmg:20,...o});
const fan=(x,z,a,n,sp,spd,dmg,o)=>{for(let i=0;i<n;i++){const q=a+(i-(n-1)/2)*sp;shot(x,z,Math.sin(q),Math.cos(q),spd,dmg,o)}};
// a boss keeps its eye on one player for a few seconds, then looks for the nearest
function bossMark(dt){const B=S.boss;if(!S.co)return 0;B.mk=(B.mk||0)-dt;if(B.mk<=0||S.ps[B.who||0].down>0){const n=nearP(B.x,B.z);B.who=B.mk<=0&&rnd()<.4&&upP().length>1?1-n:n;B.mk=6}return B.who||0}
function turn(B,a,k){let q=a-B.yaw;q-=Math.round(q/TAU)*TAU;B.yaw+=q*Math.min(1,k)}
function next(B,list){B.n++;B.t=0;B.did=0;B.st=list[(B.n+(rnd()<.3?1:0))%list.length]}
function bossStep(dt){
  const B=S.boss,p=S.p,b=S.b;B.t+=dt;for(const e of B.parts)e.flash=Math.max(0,e.flash-dt*7);
  if(B.dying){B.dying+=dt;if(Math.random()<dt*14){const e=B.parts[Math.random()*B.parts.length|0];FX.burst(e.x+(Math.random()-.5)*4,2+Math.random()*5,e.z+(Math.random()-.5)*4,16,0xffd890,10,.9);Snd.boom(.5)}if(B.dying>2.6)bossGone();return}
  const dx=p.x-B.x,dz=p.z-B.z,d=hyp(dx,dz)||1,a=Math.atan2(dx,dz),f=B.hp/B.max,rage=f<.35?2:f<.68?1:0,sp=1+rage*.18;
  if(rage>B.phase){B.phase=rage;Snd.warn();FX.shake(.5);for(let i=0;i<3+rage*2;i++){const[x,z]=ringPos();foe(B.id==='stag'?F.wolf:B.id==='king'?F.brute:F.shade,x,z)}UI.say(B.name+' grows furious')}
  if(B.id==='stag')stag(B,dt,dx,dz,d,a,rage,sp);else if(B.id==='wyrm')wyrm(B,dt,d,a,rage,sp);else if(B.id==='king')king(B,dt,dx,dz,d,a,rage,sp);else if(B.id==='thaw')winter(B,dt,dx,dz,d,a,rage,sp);else night(B,dt,d,a,rage,sp);
  if(B.id!=='wyrm'&&B.id!=='night'){const e=B.parts[0];e.x=B.x;e.z=B.z;e.y=B.y;if(d<e.r+.8&&!e.off)hurtP(16,4)}
  const q=hyp(B.x-b.x,B.z-b.z);if(q>42&&B.id!=='night'&&B.id!=='wyrm'){B.x+=(b.x-B.x)/q*dt*12;B.z+=(b.z-B.z)/q*dt*12}
}
function stag(B,dt,dx,dz,d,a,rage,sp){
  B.mv=0;
  if(B.st==='idle'){turn(B,a+Math.sin(B.n*3)*.8,dt*4);if(d>7){B.x+=Math.sin(B.yaw)*6.5*sp*dt;B.z+=Math.cos(B.yaw)*6.5*sp*dt;B.mv=1}if(B.t>1.5/sp)next(B,B.alt?['herd','spikes','charge','herd','fan']:['charge','spikes','charge','fan'])}
  else if(B.st==='herd')herd(B,dt,rage)
  else if(B.st==='charge'){if(!B.did){turn(B,a,dt*7);if(B.t>.35){B.did=1;B.yaw=a;B.t=0;jab('line',{x:B.x,z:B.z,a,len:30,w:2.4,dur:.7,dmg:0,silent:true});Snd.warn()}}else if(B.t>.7){B.mv=2;B.x+=Math.sin(B.yaw)*40*dt;B.z+=Math.cos(B.yaw)*40*dt;FX.snow(B.x,B.z,2,7,1.2);eachP(p=>{if(hyp(p.x-B.x,p.z-B.z)<3)hurtP(24,8)});if(B.t>1.42){if(rage&&B.did<1+rage){B.did++;B.t=.05;const q=Math.atan2(S.p.x-B.x,S.p.z-B.z);B.yaw=q;jab('line',{x:B.x,z:B.z,a:q,len:30,w:2.4,dur:.65,dmg:0,silent:true})}else{B.st='idle';B.t=0}}}}
  else if(B.st==='spikes'){turn(B,a,dt*3);const k=B.t*4|0;if(B.did<=k&&B.did<6+rage*2){B.did++;for(let i=0;i<1+rage;i++)jab('disc',{x:S.p.x+(rnd()-.5)*8*(i?1:.2),z:S.p.z+(rnd()-.5)*8*(i?1:.2),r:2.7,dur:.85,dmg:17,spike:1,fn:h=>FX.ice(h.x,h.z,h.r)})}if(B.t>2.6+rage*.4){B.st='idle';B.t=0}}
  else{turn(B,a,dt*4);if(B.did<2+rage&&B.t>.6+B.did*.55){B.did++;fan(B.x,B.z,a,7+rage*2,.2,11,13);Snd.zap()}if(B.t>2.4+rage*.3){B.st='idle';B.t=0}}
}
// ---- the extra attack each has on Hard ----
// the stag and two shadows ring the player, then all three charge through the middle
function herd(B,dt,rage){
  const G=[B,B.parts[1],B.parts[2]],p=S.p;
  if(!B.did){B.did=1;const o=rnd()*TAU;B.run=G.map((g,i)=>{const q=o+i*TAU/3+(rnd()-.5)*.4,x=p.x+Math.sin(q)*15,z=p.z+Math.cos(q)*15;FX.snow(g.x,g.z,14,7,1.2);g.x=x;g.z=z;FX.burst(x,3,z,14,0xb9a4ff,8,.8);return{x,z,a:0}});for(const e of G.slice(1)){e.y=0;e.off=false}Snd.dash()}
  if(B.did===1){G.forEach((g,i)=>B.run[i].a=Math.atan2(p.x-g.x,p.z-g.z));B.yaw=B.run[0].a;if(B.t>.55){B.did=2;for(const r of B.run)jab('line',{x:r.x,z:r.z,a:r.a,len:32,w:2.2,dur:.85,dmg:0,silent:true});Snd.warn()}}
  else if(B.t>1.4){B.mv=2;G.forEach((g,i)=>{const r=B.run[i];g.x+=Math.sin(r.a)*40*dt;g.z+=Math.cos(r.a)*40*dt;FX.snow(g.x,g.z,1,6,1);eachP(p=>{if(hyp(p.x-g.x,p.z-g.z)<2.7)hurtP(20,8)})});
    if(B.t>2.15){if((B.again||0)<rage){B.again=(B.again||0)+1;B.did=0;B.t=0;return}B.again=0;for(const e of G.slice(1)){e.off=true;FX.burst(e.x,3,e.z,14,0xb9a4ff,8,.8);e.y=-20}B.st='idle';B.t=0}}
}
// she cracks the road open towards the player, and the water stays
function crack(B,a,rage){
  if(!B.did)B.ca=a;const n=6+rage*2;
  if(B.did<n&&B.t>.5+B.did*.24){B.did++;const q=B.ca+Math.sin(B.did*1.9)*.22,r=4+B.did*4.4,x=B.x+Math.sin(q)*r,z=B.z+Math.cos(q)*r;Snd.crack();FX.zig(B.x,.5,B.z,x,.5,z,.18,0xe6fffa,.7);
    jab('disc',{x,z,r:3.4,dur:1.05,dmg:14,cold:14,by:'wyrm',fn:h=>{if(S.land.pools.length<16)S.land.pools.push({x:h.x,z:h.z,r:h.r,t:0,life:9});FX.snow(h.x,h.z,10,8,1.2);Snd.splash()}})}
  if(B.t>3.4+rage*.4){B.st='idle';B.t=0}return 5}
// four bells rise around the player and ring one after another
function choir(B,a,rage,dt){
  B.armT=-1.5+Math.sin(B.t*7)*.4;turn(B,a,dt*3);const n=4+rage;if(!B.did){B.co=rnd()*TAU;B.cx=S.p.x;B.cz=S.p.z}
  if(B.did<n&&B.t>.3+B.did*.62){const q=B.co+B.did*TAU*.38;B.did++;jab('disc',{x:B.cx+Math.sin(q)*10,z:B.cz+Math.cos(q)*10,r:2.8,dur:1,dmg:20,fn:h=>{Snd.bell();FX.ice(h.x,h.z,2.4);S.hz.push({k:'wave',x:h.x,z:h.z,t:0,spd:11.5,max:19,dmg:16})}})}
  if(B.t>1.9+n*.62){B.st='idle';B.t=0}}
// light and dark lanes turn about it. The gaps between them are safe
function eclipse(B,a,rage){
  const n=9+rage;if(!B.did)B.ea=a;if(B.did<3+rage&&B.t>.3+B.did*1.25){if(!B.did){UI.say('Stand between the lanes');Snd.horn()}const o=B.ea+(B.did%2?.5:0)*TAU/n+B.did*.05;B.did++;for(let i=0;i<n;i++)jab('line',{x:B.x,z:B.z,a:o+i/n*TAU,len:52,w:1.7,dur:1.15,dmg:22,cold:18});Snd.warn()}
  if(B.t>4.6+rage*1.25){B.st='idle';B.t=0}}
function wyrm(B,dt,d,a,rage,sp){
  const p=S.p;let spd=11*sp,wantY=-1;
  if(B.st==='idle'){let q=a+.75-B.a;q-=Math.round(q/TAU)*TAU;B.a+=clamp(q,-1.5*dt,1.5*dt);wantY=1.6+Math.sin(B.t*2.4)*1.5;if(B.t>3.6/sp)next(B,B.alt?['dive','crack','spit','crack','coil']:['dive','spit','dive','coil'])}
  else if(B.st==='crack')spd=crack(B,a,rage),wantY=3
  else if(B.st==='spit'){let q=a-B.a;q-=Math.round(q/TAU)*TAU;B.a+=clamp(q,-1.9*dt,1.9*dt);wantY=3.4;spd=5;if(B.did<4+rage*2&&B.t>.5+B.did*.42){B.did++;fan(B.x,B.z,a,5+rage,.22,11.5,15);Snd.zap()}if(B.t>2.8+rage*.7){B.st='idle';B.t=0}}
  else if(B.st==='dive'){if(B.t<1.1){wantY=-7;spd=12}else if(!B.did){B.did=1;B.jx=p.x;B.jz=p.z;jab('disc',{x:p.x,z:p.z,r:5.2,dur:1.15,dmg:28,boom:true});Snd.warn()}else if(B.t<2.2){wantY=-7;const q=Math.atan2(B.jx-B.x,B.jz-B.z);B.a=q;spd=Math.max(4,hyp(B.jx-B.x,B.jz-B.z)/Math.max(.05,2.25-B.t))}else{if(B.did===1){B.did=2;B.y=-2;FX.snow(B.x,B.z,40,16,2.4);FX.shake(.6);for(let i=0;i<10+rage*4;i++){const q=i/(10+rage*4)*TAU;shot(B.x,B.z,Math.sin(q),Math.cos(q),8.5,14)}}wantY=B.t<2.75?11:-3;spd=11;if(B.t>3.3){if(rage>0&&B.did<3&&rnd()<.7){B.t=.6;B.did=0;B.rep=(B.rep||0)+1;if(B.rep>rage){B.rep=0;B.st='idle';B.t=0}}else{B.st='idle';B.t=0}}}}
  else{B.a+=1.75*dt;wantY=1.6;spd=14;if(B.did<8+rage*4&&B.t>.3+B.did*.25){B.did++;const e=B.parts[(B.did*3)%14+1];if(e&&!e.off){const q=Math.atan2(p.x-e.x,p.z-e.z);shot(e.x,e.z,Math.sin(q),Math.cos(q),10,13)}}if(B.t>3.6){B.st='idle';B.t=0}}
  B.y=lerp(B.y,wantY,Math.min(1,dt*(wantY>8?7:3.4)));B.x+=Math.sin(B.a)*spd*dt;B.z+=Math.cos(B.a)*spd*dt;
  const T=B.trail,h=T[0];if(hyp(h[0]-B.x,h[2]-B.z,h[1]-B.y)>.35){T.unshift([B.x,B.y,B.z]);T.length=400}
  for(let i=0;i<B.parts.length;i++){const e=B.parts[i],q=i?T[Math.min(399,i*8)]:[B.x,B.y,B.z];e.x=q[0];e.y=q[1];e.z=q[2];e.off=q[1]<-1.6;if(!e.off&&q[1]<3.4)eachP(p=>{if(hyp(p.x-e.x,p.z-e.z)<2.3*(1-i/26)+.4)hurtP(17,6)});if(q[1]<.6&&q[1]>-2.4&&Math.random()<dt*9)FX.snow(q[0],q[2],2,4,1.2)}
}
function king(B,dt,dx,dz,d,a,rage,sp){
  B.mv=0;B.arm=lerp(B.arm,B.armT||0,Math.min(1,dt*9));
  if(B.st==='idle'){B.armT=0;turn(B,a,dt*3);if(d>5.5){B.x+=dx/d*4.6*sp*dt;B.z+=dz/d*4.6*sp*dt;B.mv=1}if(B.t>1.5/sp)next(B,B.alt?d>13?['choir','leap','rain','leap']:['slam','choir','toll','slam','rain']:d>13?['toll','leap','rain','leap']:['slam','toll','slam','rain'])}
  else if(B.st==='choir')choir(B,a,rage,dt)
  else if(B.st==='slam'){if(!B.did){B.did=1;B.yaw=a;B.armT=-2.1;jab('disc',{x:B.x+Math.sin(a)*6,z:B.z+Math.cos(a)*6,r:5.4,dur:.95/sp,dmg:30,boom:true,fn:h=>{Snd.bell();B.armT=.7;S.hz.push({k:'wave',x:h.x,z:h.z,t:0,spd:15,max:24,dmg:18})}})}if(B.t>1.7/sp){if(rage&&B.did<1+rage){B.t=0;const n=B.did+1;B.did=0;B.did=n;B.yaw=a;B.armT=-2.1;jab('disc',{x:B.x+Math.sin(a)*6,z:B.z+Math.cos(a)*6,r:5.4,dur:.7,dmg:30,boom:true,fn:h=>{Snd.bell();B.armT=.7;S.hz.push({k:'wave',x:h.x,z:h.z,t:0,spd:15,max:24,dmg:18})}})}else{B.st='idle';B.t=0}}}
  else if(B.st==='toll'){B.armT=-1.2+Math.sin(B.t*8)*.6;if(B.did<3+rage&&B.t>.7+B.did*.7){B.did++;Snd.bell();FX.shake(.3);S.hz.push({k:'wave',x:B.x,z:B.z,t:0,spd:13,max:34,dmg:17})}if(B.t>3+rage*.7){for(let i=0;i<2+rage;i++){const q=rnd()*TAU;foe(F.drift,B.x+Math.cos(q)*6,B.z+Math.sin(q)*6)}B.st='idle';B.t=0}}
  else if(B.st==='leap'){if(!B.did){B.did=1;B.ox=B.x;B.oz=B.z;B.jx=S.p.x;B.jz=S.p.z;jab('disc',{x:B.jx,z:B.jz,r:6.2,dur:1.15,dmg:32,boom:true,fn:h=>{Snd.bell();S.hz.push({k:'wave',x:h.x,z:h.z,t:0,spd:16,max:26,dmg:18})}});Snd.dash()}const k=clamp(B.t/1.15,0,1);B.x=lerp(B.ox,B.jx,k);B.z=lerp(B.oz,B.jz,k);B.y=Math.sin(k*Math.PI)*13;B.armT=k<1?-2.3:.6;B.parts[0].off=B.y>4;if(B.t>1.9){B.y=0;B.parts[0].off=false;B.st='idle';B.t=0}}
  else{B.armT=-2;turn(B,a,dt*2);if(B.did<14+rage*6&&B.t>.4+B.did*.13){B.did++;const q=rnd()*TAU,r=B.did%3?rnd()*13:0;jab('disc',{x:S.p.x+Math.cos(q)*r,z:S.p.z+Math.sin(q)*r,r:2.6,dur:1.05,dmg:18,fn:h=>FX.ice(h.x,h.z,2.2)})}if(B.t>3.3+rage*.7){B.st='idle';B.t=0}}
}
function night(B,dt,d,a,rage,sp){
  const p=S.p,b=S.b;turn(B,a,dt*2);const hx=b.x+17+Math.sin(S.t*.4)*8,hz=b.z-9+Math.cos(S.t*.31)*7;B.x=lerp(B.x,hx,dt*.6);B.z=lerp(B.z,hz,dt*.6);B.y=6.2+Math.sin(S.t*1.3)*.6-(B.st==='tired'?4.6:0)*Math.min(1,B.t*2);
  const Hd=B.hands,rest=i=>[B.x+Math.sin(B.yaw+(i?-1:1)*1.25)*9,B.z+Math.cos(B.yaw+(i?-1:1)*1.25)*9,6+Math.sin(S.t*2+i*2)];
  Hd.forEach((h,i)=>{if(h.busy>0){h.busy-=dt;return}const r=rest(i),k=Math.min(1,dt*4);h.x=lerp(h.x,r[0],k);h.z=lerp(h.z,r[1],k);h.y=lerp(h.y,r[2],k)});
  const slam=(i,x,z)=>{const h=Hd[i];h.busy=1.35;h.sx=h.x;h.sz=h.z;h.tx=x;h.tz=z;h.s=0;h.act=1;jab('disc',{x,z,r:5,dur:.95,dmg:27,boom:true,fn:q=>{if(rage)S.hz.push({k:'wave',x:q.x,z:q.z,t:0,spd:14,max:20,dmg:16})}})};
  for(const h of Hd)if(h.act){h.s+=dt;const k=clamp(h.s/.7,0,1);h.x=lerp(h.sx,h.tx,k);h.z=lerp(h.sz,h.tz,k);h.y=h.s<.75?9:lerp(9,.7,clamp((h.s-.75)/.2,0,1));if(h.busy<=0)h.act=0}
  if(B.st==='idle'){if(B.t>1.2/sp)next(B,B.alt?['slams','eclipse','spiral','beam','snuff','eclipse','rain','tired']:['slams','spiral','beam','snuff','slams','rain','tired'])}
  else if(B.st==='eclipse')eclipse(B,a,rage)
  else if(B.st==='slams'){if(B.did<4+rage*2&&B.t>.2+B.did*.72/sp&&(Hd[B.did%2].busy||0)<=0){slam(B.did%2,p.x+p.fx*2,p.z+p.fz*2);B.did++}if(B.t>4+rage*.9){B.st='idle';B.t=0}}
  else if(B.st==='spiral'){if(B.t>.5&&B.t<4&&B.t>.5+B.did*.11){B.did++;const n=3+rage;for(let i=0;i<n;i++){const q=B.did*.21+i/n*TAU;shot(B.x,B.z,Math.sin(q),Math.cos(q),8.5,14,{turn:rage>1?.22:0})}if(B.did%4===0)Snd.bolt()}if(B.t>4.8){B.st='idle';B.t=0}}
  else if(B.st==='beam'){if(B.did<3+rage&&B.t>.3+B.did*.95){B.did++;const n=rage>1?3:rage?2:1;for(let i=0;i<n;i++)jab('line',{x:B.x,z:B.z,a:a+(i-(n-1)/2)*.42,len:46,w:1.9,dur:.95,dmg:26,cold:25});Snd.warn()}if(B.t>3.8+rage*.95){B.st='idle';B.t=0}}
  else if(B.st==='snuff'){if(!B.did){B.did=1;UI.say('It is reaching for the fire');Snd.horn()}if(B.t>.6&&B.t<3.4){b.fuel=Math.max(4,b.fuel-dt*(5+rage*2));for(let i=0;i<2;i++){const k=Math.random();FX.p(lerp(b.x,B.x,k),lerp(16,B.y+3,k),lerp(b.z,B.z,k),(B.x-b.x)*.5,0,(B.z-b.z)*.5,.6,1.1,0xff9a50,{b:2})}if(B.t>.6+B.did*.5){B.did++;foe(B.did%2?F.gnawer:F.wolf,b.x+(rnd()-.5)*30,b.z+(rnd()<.5?1:-1)*28)}}if(B.t>3.8){B.st='idle';B.t=0}}
  else if(B.st==='rain'){if(B.did<16+rage*7&&B.t>.3+B.did*.14){B.did++;const q=rnd()*TAU,r=B.did%4?rnd()*15:0;jab('disc',{x:p.x+Math.cos(q)*r,z:p.z+Math.sin(q)*r,r:3,dur:1.1,dmg:20,fn:h=>FX.ice(h.x,h.z,2.6)})}if(B.t>4.2+rage){B.st='idle';B.t=0}}
  else if(B.t>3.2){B.st='idle';B.t=0}
  const e=B.parts;e[0].x=B.x;e[0].z=B.z;e[0].y=B.y;for(const i of[0,1]){e[i+1].x=Hd[i].x;e[i+1].z=Hd[i].z;e[i+1].y=Hd[i].y;e[i+1].off=Hd[i].y>5}
}
// Old Winter: heavy, slow, and melting. The cold comes back while it calls
function winter(B,dt,dx,dz,d,a,rage,sp){
  const p=S.p,mud=h=>{if(S.land.pools.length<14)S.land.pools.push({x:h.x,z:h.z,r:h.r*1.15,t:0,life:12})};B.mv=0;B.arm=lerp(B.arm,B.armT||0,Math.min(1,dt*8));B.parts[0].mul=B.st==='melt'?1.6:1;
  if(B.st==='idle'){B.armT=0;turn(B,a,dt*3);if(d>6.5){B.x+=dx/d*4.4*sp*dt;B.z+=dz/d*4.4*sp*dt;B.mv=1}if(B.t>1.4/sp)next(B,B.alt?['surge','floes','stomp','hail','cold','floes','melt']:['surge','stomp','hail','surge','cold','stomp','melt'])}
  else if(B.st==='surge'){B.armT=-1.7;turn(B,a,dt*2);if(B.did<2+rage&&B.t>.4+B.did*1.25){const o=B.did%2?3.6:0,n=3+(rage>1?1:0);B.did++;for(let i=0;i<n;i++){const k=(i-(n-1)/2)*7.2+o;jab('line',{x:B.x+Math.cos(a)*k,z:B.z-Math.sin(a)*k,a,len:46,w:2.1,dur:1.05,dmg:22,cold:22,fn:h=>{for(let j=2;j<11;j++)FX.snow(h.x+Math.sin(h.a)*j*4.2,h.z+Math.cos(h.a)*j*4.2,2,8,1.6)}})}Snd.warn()}if(B.t>2.9+rage*1.25){B.armT=.5;B.st='idle';B.t=0}}
  else if(B.st==='stomp'){if(B.did<1+rage&&B.t>.05+B.did*1.35){B.did++;B.yaw=a;B.armT=-2.2;jab('disc',{x:B.x+Math.sin(a)*6.5,z:B.z+Math.cos(a)*6.5,r:5.8,dur:1/sp,dmg:30,boom:true,fn:h=>{B.armT=.7;Snd.slam();for(let i=0;i<2;i++)S.hz.push({k:'wave',x:h.x,z:h.z,t:-i*.55,spd:14,max:24,dmg:17});mud(h)}})}if(B.t>1.9+rage*1.35){B.st='idle';B.t=0}}
  else if(B.st==='hail'){B.armT=-2;turn(B,a,dt*2);if(B.did<13+rage*5&&B.t>.4+B.did*.15){B.did++;const q=rnd()*TAU,r=B.did%4?rnd()*14:0,m=B.did%4===0;jab('disc',{x:p.x+Math.cos(q)*r,z:p.z+Math.sin(q)*r,r:2.8,dur:1.1,dmg:19,fn:h=>{FX.ice(h.x,h.z,2.4);if(m)mud(h)}})}if(B.t>3.4+rage*.8){B.st='idle';B.t=0}}
  else if(B.st==='cold'){B.armT=-1.4+Math.sin(B.t*6)*.2;if(!B.did){B.did=1;UI.say('The cold comes back. Get to the firelight');Snd.gale(.2);S.gale=true;S.stormT=7}if(B.did<3+rage&&B.t>B.did*.9){B.did++;const q=rnd()*TAU;foe(F.drift,B.x+Math.cos(q)*6,B.z+Math.sin(q)*6)}if(B.t>4.4){B.st='idle';B.t=0}}
  else if(B.st==='floes'){ // Hard only: a ring of ice closes, then the middle breaks
    if(!B.did){B.cx=p.x;B.cz=p.z;B.co=rnd()*TAU}const n=9;B.armT=-1.9;if(B.did<n&&B.t>.25+B.did*.09){const q=B.co+B.did/n*TAU;B.did++;if(B.did!==4)jab('disc',{x:B.cx+Math.sin(q)*8.5,z:B.cz+Math.cos(q)*8.5,r:3.3,dur:1,dmg:20,cold:15,fn:h=>FX.ice(h.x,h.z,3)})}
    else if(B.did===n&&B.t>1.25){B.did++;jab('disc',{x:B.cx,z:B.cz,r:6.4,dur:1.15,dmg:30,boom:true,fn:h=>{FX.ice(h.x,h.z,5);mud(h)}});Snd.warn()}if(B.t>3.1){B.armT=.4;B.st='idle';B.t=0}}
  else{B.armT=.35;if(!B.did){B.did=1;UI.say('It is melting. Strike now')}if(B.t>3.6){B.st='idle';B.t=0}}
}
function bossDie(){const B=S.boss;B.hp=0;B.dying=.01;S.hz.length=0;for(const s of S.es)s.dead=true;Snd.horn();FX.hit(.25);FX.shake(1);FX.flash('#fff2d8',.6);for(const e of S.en)if(!e.part)e.stun=4;const s=Cine.want('fell '+B.id);if(s){if(S.net)Net.fell(s);Cine.fell(s)}}
function bossGone(){
  const B=S.boss;Report.mark('boss',B.id);for(const e of B.parts){e.dead=true;FX.burst(e.x,3,e.z,30,0xfff0d0,16,1.2)}
  for(let i=0;i<4;i++)FX.ring(B.x,B.z,20+i*9,.8+i*.2,0xffd890,.1);Snd.boom(1.5);FX.shake(1);
  for(const e of[...S.en])if(!e.part&&!e.dead&&!e.elite)kill(e);
  for(let i=0;i<26;i++)gem(B.x+(rnd()-.5)*12,B.z+(rnd()-.5)*12,3+S.region*3);S.items.push({k:'chest',x:B.x,z:B.z,t:0},{k:'heart',x:B.x+3,z:B.z,t:0},{k:'heart',x:B.x-3,z:B.z,t:0});for(let i=0;i<4;i++)S.items.push({k:'log',x:B.x+(rnd()-.5)*8,z:B.z+(rnd()-.5)*8,t:0});
  S.boss=null;S.bossDone++;for(const p of S.ps)if(p.down>0)getUp(p,.5);
  if(S.endless){S.elite=30;S.b.hp=Math.min(S.b.max,S.b.hp+S.b.max*.3)}
  else if(S.region>=3){if(S.region===4)S.thawed=true;S.gale=false;S.won=true;S.wonT=S.t;Report.mark(S.region===4?'green':'dawn');S.mode='win';for(const e of S.en)e.dead=true;UI.victory()}
  else{S.b.hp=Math.min(S.b.max,S.b.hp+S.b.max*.3);openFork()}
}
