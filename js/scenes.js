// Cutscenes, what the riders say, and photo mode. A scene is a list of shots; every one can be skipped.
// shots: {at, cam(k,e,l,t)} with k running 0 to 1 through the shot. run(t,dt) moves the world. undo() puts back what a scene borrowed.
const Cine=(()=>{
  const calm=matchMedia('(prefers-reduced-motion:reduce)'),seen=Store.get('scenes',{})||{},spot=()=>({x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z}}),hold=[spot(),spot()],ez=k=>k*k*(3-2*k),box=$('cine'),cap=$('line');
  let cur=null,last=0,capT=0;
  const text=(h,p='',d=3)=>{cap.innerHTML=`<b>${h}</b>${p?`<span>${p}</span>`:''}`;cap.classList.add('on');capT=d};
  const hush=()=>{cap.classList.remove('on');capT=0};
  function play(o){
    stop();cur=o;last=0;const still=calm.matches;let shot=-1,said=0,held=-1;S.mode=o.mode||'cine';$('hud').hidden=true;$('say').classList.remove('on');box.hidden=false;cap.innerHTML='';hush();$('skip').blur();
    R.cine={t:0,dur:o.dur,snap:true,ease:still?0:o.ease||0,fn(t,e,l){
      const dt=Math.max(0,t-last);last=t;o.run&&o.run(t,dt);if(cur!==o)return;
      if(capT>0&&(capT-=dt)<=0)hush();while(o.lines&&said<o.lines.length&&o.lines[said][0]<=t)text(...o.lines[said++].slice(1));
      let i=0;while(i<o.shots.length-1&&o.shots[i+1].at<=t)i++;const s=o.shots[i],n=o.shots[i+1]?o.shots[i+1].at:o.dur;
      // with reduced motion each shot is one still picture, framed as it ends
      if(i!==shot){shot=i;R.cine.snap=true;if(!o.ease){R.sight=[0,.5,1].map(k=>{s.cam(k,e,l,t);return[e.x,e.z,l.x,l.z]});S.propDirty=true}}if(!still)s.cam(clamp((t-s.at)/(n-s.at),0,1),e,l,t);else{if(held!==i){held=i;s.cam(1,hold[0],hold[1],n)}e.copy(hold[0]);l.copy(hold[1])}},
      end(){finish()}};
  }
  function stop(){if(!cur)return;const o=cur;cur=null;R.cine=null;R.sight=null;S.propDirty=true;box.hidden=true;hush();o.undo&&o.undo();if(calm.matches)R.cut()}
  function finish(){const o=cur;if(!o)return;o.run&&o.run(o.dur,0);stop();o.end&&o.end()}
  function resume(){S.mode='play';$('hud').hidden=false;for(const p of S.ps)p.inv=Math.max(p.inv,1.2);if(S.net==='host'&&Net.idle)Game.pause(true)}
  // the way the beast faces, and a point beside it
  const by=(f,s)=>{const b=S.b,x=Math.sin(b.yaw),z=Math.cos(b.yaw);return[b.x+x*f-z*s,b.z+z*f+x*s]};
  const rest=()=>{const[lx,lz]=[S.ps[S.me].x,S.ps[S.me].z];return[lx,29,lz+25,lx,1,lz-2.5]};
  const mix=(e,l,a,b,k)=>{e.set(lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k));l.set(lerp(a[3],b[3],k),lerp(a[4],b[4],k),lerp(a[5],b[5],k))};
  const A={
    get on(){return OPT.scenes&&(!S.net||Net.scenes)},get busy(){return!!cur},get id(){return cur&&cur.id},play,stop,resume,text,seen,
    skip(quiet){if(!cur||last<.35&&!quiet)return;if(S.net&&!quiet)Net.skip(cur.id);finish()},
    // how much of a scene to show: 0 none, 1 short, 2 all of it, which is for the first time only. Online, player 1 decides and tells player 2
    want(id){if(!A.on)return 0;if(seen[id])return 1;seen[id]=1;Store.set('scenes',seen);return 2},
    // the sun goes out, the last fire is lit, the beast stands. In full the first time only
    first:()=>!Store.get('opened',0),
    open(full,then){
      const b=S.b,end=()=>{resume();then()},undo=()=>{S.dim=S.lie=S.dawn=0;b.roarT=0};
      if(!full)return play({id:'open',dur:2.8,undo,end,shots:[{at:0,cam(k,e,l){const[x,z]=by(15,9);mix(e,l,[x,17,z,b.x,14,b.z],rest(),ez(k))}}]});
      Store.set('opened',1);let lit=0,up=0;S.dawn=1;S.dim=S.lie=1;Snd.dawn();
      play({id:'open',dur:12.4,undo,end,lines:[[.7,'The sun went out','',3],[4.7,'One fire was left','',2.9],[8.5,'Walk with it to the dawn','',3.4]],
        run(t){S.dawn=clamp(1-(t-1)/2.8,.001,1);if(t>=4&&S.dawn<=.001)S.dawn=0;S.dim=1-clamp((t-5)/1.1,0,1);S.lie=1-ez(clamp((t-7.6)/2.2,0,1));
          if(t>5&&!lit){lit=1;Snd.feed();Snd.boom(.5);const[x,z]=by(-1.3,0);FX.burst(x,12,z,40,0xffa050,9,1)}if(t>9.5&&!up){up=1;b.roarT=2;Snd.roar();FX.shake(.5)}if(up)b.roarT=Math.max(0,2-(t-9.5))},
        shots:[{at:0,cam(k,e,l){e.set(b.x-46+k*5,7+k*2,b.z+13);l.set(b.x+30,10,b.z-3)}},
          {at:4.2,cam(k,e,l){const a=2.2+k*.5,r=17-k*4;e.set(b.x+Math.cos(a)*r,15.5-k*1.5,b.z+Math.sin(a)*r);l.set(b.x-1,10.5,b.z)}},
          {at:7.6,cam(k,e,l){const[x,z]=by(27,11);mix(e,l,[x,3,z,b.x+3,9,b.z],rest(),ez(clamp(k*2-1,0,1)))}}]})},
    // the beast turns into something new: a slow turn around it, then back to the walk
    grew(k){const b=S.b,h=steed()===STEEDS.tortoise?8:10;play({id:'grew',dur:4.4,lines:[[.7,PATHS[k].name,PATHS[k].line,2.9]],undo(){b.roarT=0},end:resume,
      shots:[{at:0,cam(q,e,l){const a=.35+q*.8,[x,z]=by(Math.cos(a)*38,Math.sin(a)*38);const p=[x,14-q*2,z,b.x,h,b.z];mix(e,l,p,rest(),ez(clamp((q-.84)/.16,0,1)))}}]})},
    // a great foe goes down: slow time, a turn around the fall, then the beast roaring over it
    fell(s=2){
      const B=S.boss,b=S.b,h=B.id==='night'?6.5:4.5,q=B.parts[0],x=q.x,z=q.z,a0=Math.atan2(z-b.z,x-b.x)-1.2,full=s>1,roar=full&&S.region<3&&!S.endless,t1=full?1.4:.5,t2=full?3.2:1.9;let gone=0,up=0,pop=0;
      play({id:'fell',dur:roar?5.6:full?3.5:2.4,lines:[[full?1.7:.5,B.name,'has fallen',2.6]],undo(){b.roarT=0;B.hide=false},
        end(){if(S.net==='guest'){S.boss=null;resume();return}resume();Net.record(bossGone)},
        run(t,dt){B.dying=t<t1?.01+t*.25:lerp(.01+t1*.25,2.59,clamp((t-t1)/(t2-t1),0,1));
          if((pop-=dt)<0&&!gone){pop=t<t1?.28:.09;const e=B.parts[Math.random()*B.parts.length|0];FX.burst(e.x+(Math.random()-.5)*4,2+Math.random()*5,e.z+(Math.random()-.5)*4,16,0xffd890,10,.9);Snd.boom(.5)}
          if(t>=t2&&!gone){gone=1;B.hide=true;for(const e of B.parts)FX.burst(e.x,3,e.z,30,0xfff0d0,16,1.2);for(let i=0;i<3;i++)FX.ring(x,z,20+i*9,.8+i*.2,0xffd890,.1);Snd.slam();FX.shake(1)}
          if(roar&&t>3.7&&!up){up=1;Snd.roar();FX.shake(.6)}if(up)b.roarT=Math.max(0,2-(t-3.7))},
        shots:[{at:0,cam(k,e,l){const w=B.id==='wyrm'||B.id==='night'?9:0,a=a0+.5+k*.3,r=14+w-k*1.5;e.set(x+Math.cos(a)*r,2.5+k+w*.7,z+Math.sin(a)*r);l.set(x,h,z)}},
          {at:t1,cam(k,e,l){const a=a0+1.5+k*.7,r=20+k*7;e.set(x+Math.cos(a)*r,7+k*5,z+Math.sin(a)*r);l.set(x,h-k*2,z)}},
          ...roar?[{at:3.4,cam(k,e,l){const[u,v]=by(31-k*4,13);e.set(u,3.4+k,v);l.set(b.x+3,10,b.z)}}]:[]]})},
    // what waits in the new land, then the beast walking into it
    arrive(s=2){
      const D=s>1?5.4:2.6,b=S.b,r=S.region,x0=b.x,L=S.land,ps=S.ps.map(p=>[p,p.x,p.z,p.fx,p.fz,p.moving]),ph=b.ph,sp=b.spd,X=x0+66,Z=pathZ(X),route=S.routes[r];let rung=0;
      S.land={...newLand(),pools:r===1?[[-6,-13,4.4],[5,-16,3.6],[9,11,4],[-14,12,3.3],[22,-12,4.2]].map(q=>({x:X+q[0],z:pathZ(X+q[0])+q[1],r:q[2],open:0,t:0,life:99})):[],bells:r===2?[[-3,-12],[14,11],[27,-13]].map(q=>({x:X+q[0],z:pathZ(X+q[0])+q[1],st:0,t:0,hold:0,sw:0})):[]};R.tint();FX.flash('#eaf6f4',.9);Snd.horn();
      play({id:'arrive',dur:D,lines:[[.3,REGIONS[r].name,route?'By way of '+ROUTES[route.id].name.replace(/^The/,'the'):'',D-.8]],
        undo(){S.land=L;b.x=x0;b.z=pathZ(x0);b.ph=ph;b.spd=sp;for(const[p,x,z,fx,fz,m]of ps){p.x=x;p.z=z;p.fx=fx;p.fz=fz;p.moving=m}},end:resume,
        run(t){b.x=x0-(D-t)*1.6;b.z=pathZ(b.x);b.spd=1.6;b.ph=ph+t*1.05;S.ps.forEach((p,i)=>{p.x=b.x+9-i*3;p.z=pathZ(p.x)+8+i*2.5;p.fx=1;p.fz=0;p.moving=1;p.ph=t*9+i});
          if(r===1)S.land.pools.forEach((q,i)=>{const o=clamp((t-.4-i*.35)*4,0,1);if(o>0&&!q.open){Snd.crack();FX.snow(q.x,q.z,14,7,1);FX.zig(q.x-6,.5,q.z+3,q.x,.5,q.z,.16,0xe6fffa,1.1)}q.open=q.r*.9*o});
          if(r===2)S.land.bells.forEach((q,i)=>{if(rung===i&&t>.5+i*.7){rung++;q.swing=t;Snd.bell();FX.ring(q.x,q.z,26,1.3,0xc65cff,.07,.9)}if(q.swing)q.sw=Math.exp(-(t-q.swing)*.5)});
          if(r===3){const f=Z-46+t*17;S.land.av=t<2.9?{x:X+6,z:Z,w:13,t:9,warn:3,f}:null;if(!rung){rung=1;Snd.rumble()}if(t<2.8)FX.shake(.012)}},
        shots:[{at:0,cam(k,e,l){e.set(X-24+k*13,9-k*2.5,Z+(r===3?24:17)-k*4);l.set(X+10+k*5,3,Z-6)}},
          ...s>1?[{at:2.8,cam(k,e,l){const[u,v]=by(33-k*5,12);e.set(u,3+k*4,v);l.set(b.x+3,9.5,b.z)}}]:[]]})},
    // the torch gutters under the snow, and the lanterns go out one by one
    lose(){
      const b=S.b,who=S.deadBy,f0=b.fuel,p=S.ps[S.me],full=A.want('lose')>1,cut=who==='b'||!full?0:2.6,len=full?3.6:2.8,x=p.x,z=p.z;
      const says={p:['You fell in the snow','The fire goes on a little without you'],c:['The cold took you','Out past the light, nobody saw'],b:['Emberback lies down','The last fire goes out']}[who]||['The light is gone'];Snd.moan();
      play({id:'lose',mode:'dead',dur:cut+len,lines:[[Math.max(.3,cut-1.6),...says,4]],end(){if(S.net!=='guest')UI.results(false)},
        run(t){const k=clamp((t-cut)/(len-.6),0,1);S.out=clamp((t-.5)/1.7,0,1);S.dim=k;b.fuel=f0*(1-k);b.spd=who==='b'?0:1.2*(1-k);b.ph+=.012*(1-k);if(who==='b')S.lie=ez(clamp(t/(len-1),0,1))},
        shots:[...cut?[{at:0,cam(k,e,l){e.set(x+6-k*1.6,4-k*.8,z+7-k*2);l.set(x,-.5,z)}}]:[],{at:cut,cam(k,e,l){const[u,v]=by(25+k*4,17);e.set(u,6+k*5,v);l.set(b.x,9.5-k*2,b.z)}}]})},
    // the sun comes up. The people step down one at a time, and the road is remembered
    dawn(s=A.want('dawn')){
      const b=S.b,x0=b.x,ph=b.ph,n=S.saved.length,full=s>1,spring=!!S.thaw,go=full?7.4:s?5.2:11,per=n?full?clamp(9/n,.32,1.15):Math.min(.35,2.4/n):0,step=s?n*per+(n?1.8:0):0,sum=full?5.6:0,x1=x0+go*1.4,Z=pathZ(x1);S.folk=[];S.dim=0;b.fuel=100;Snd.dawn();
      const roads=S.seenRoutes.map(k=>ROUTES[k].name.replace(/^The/,'the')),ways=[...new Set(S.ways)].map(k=>'the '+EVENTS[k].name.toLowerCase()),and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0];
      const lines=[[3.2,spring?'Spring':'Morning',n?`${n} ${n===1?'soul feels':'souls feel'} ${spring?'grass underfoot':'the sun'}`:S.co?'Nobody is left to see it but the two of you':'You walk into it alone',full?3.9:s?1.8:5.5]];if(s===1&&n)lines.push([go+.2,'Home',n>1?'They step down into the light':S.saved[0].name+' steps down into the light',step]);
      if(full){S.saved.forEach((f,i)=>lines.push([go+.3+i*per,f.name,'the '+TRADES[f.role].name,Math.max(per+.1,1.3)]));
        lines.push([go+step+.2,'The road behind you',[roads.length?`You came by ${and(roads)}.`:'',ways.length?`You stopped at ${and(ways)}.`:'',S.lost.length?`You remember ${and(S.lost.slice(0,6))}${S.lost.length>6?' and others':''}.`:'',!roads.length&&!ways.length?'Every step of it was snow.':''].filter(Boolean).join(' '),5.2])}
      play({id:'dawn',mode:'win',dur:go+step+sum,lines,undo(){S.off=0;S.folk=[]},end(){UI.results(true)},
        run(t){S.dawn=clamp((t-.8)/6,0,1)*(spring?.4:1);const w=Math.min(t,go);b.x=x0+w*1.4;b.z=pathZ(b.x);b.spd=t<go?1.6:0;b.ph=ph+w;
          S.ps.forEach((p,i)=>{const k=s?clamp((t-go)/2,0,1):0;p.x=b.x+9-i*3;p.z=b.z+lerp(7+i*3,-2-i*2.5,k);p.fx=k>0&&k<1?0:1;p.fz=k>0&&k<1?-1:0;p.moving=t<go||k>0&&k<1;p.ph=t*9});
          if(!step)return;S.off=clamp(Math.floor((t-go)/per)+1,0,t<go?0:n);S.folk=S.saved.slice(0,S.off).map((f,i)=>{const k=clamp((t-go-i*per)/1.7,0,1),tx=x1+13+(i%5)*2.1+(i/5|0)*.8,tz=Z+3+(i/5|0)*2.2+(i%2)*.5;return{name:f.name,role:f.role,st:1,x:lerp(x1+1,tx,k),z:lerp(Z+4,tz,k),ph:t*8+i,mv:k<1,yaw:k<1?Math.atan2(tx-x1-1,tz-Z-4):Math.PI/2,t:9}})},
        shots:[{at:0,cam(k,e,l){e.set(b.x-44+k*8,6+k*8,b.z+22-k*4);l.set(b.x+22,9.5-k,b.z-3)}},
          ...step?[{at:go,cam(k,e,l){e.set(x1+1+k*3,4+k*.8,Z+13.5-k);l.set(x1+19,2.4,Z+2.5)}}]:[],...sum?[{at:go+step,cam(k,e,l){e.set(x1-30-k*6,10+k*9,Z+25);l.set(x1+16,8,Z-3)}}]:[]]})},
  };
  $('skip').onclick=()=>A.skip();
  return A;
})();

// Riders talk now and then. Each computer picks its own lines, and nothing waits for them.
const Voice=(()=>{
  let gap=0,idle=25,left=0,was=null;const e=$('talk');
  const pick=l=>l[Math.random()*l.length|0];
  function say(kind,who,force){if(!S.saved.length||gap>0&&!force)return;const f=who||pick(S.saved),hi=kind==='aboard'&&Tales.greet(f);if(hi)return line(f.name,hi,6);const l=TALK[kind],set=Array.isArray(l)?l:l[f.role]||l.any;if(!set)return;
    const lost=S.lost.at(-1)||'';e.innerHTML=`<b>${f.name}</b> ${pick(set).replace('%',lost)}`;e.classList.add('on');left=5;gap=14;idle=34+Math.random()*20}
  // someone in particular, with something to say
  function line(name,text,secs){e.innerHTML=`<b>${name}</b> ${text}`;e.classList.add('on');left=secs;gap=secs+4;idle=34+Math.random()*20}
  const snap=()=>({n:S.saved.length,lost:S.lost.length,r:S.region,b:S.bossDone,al:!!S.alert,g:!!S.gale,w:S.ways.length,seed:S.seed});
  return{say,line,clear(){left=0;e.classList.remove('on')},
    tick(dt){if(left>0&&(left-=dt)<=0)e.classList.remove('on');if(S.mode!=='play'||S.demo||S.school)return;gap-=dt;const v=was,q=was=snap();if(!v||v.seed!==q.seed){gap=0;return}
      if(q.n>v.n)say('aboard',S.saved.at(-1),true);else if(q.b>v.b)say('felled',null,true);else if(q.r>v.r)say('land'+q.r,null,true);else if(q.lost>v.lost)say('lost',null,true);else if(q.al&&!v.al)say('alarm');else if(q.w>v.w)say('stop');else if(q.g&&!v.g)say('storm');
      else if((idle-=dt)<=0){idle=20;if(!S.boss&&!S.alert)say(Math.random()<.5?'idle':'land'+S.region)}}};
})();

// Photo mode: the paused world, a free camera and a picture to keep.
const Photo=(()=>{
  const box=$('photo'),pts=new Map();let on=false,v=null,was=0,note=0;
  function open(){if(S.mode!=='pause')return;UI.hide();on=true;$('hud').hidden=true;box.hidden=false;document.body.classList.add('shooting');keys.clear();const p=S.ps[S.me];v={a:.5,h:.2,d:34,x:lerp(p.x,S.b.x,.5),y:6,z:lerp(p.z,S.b.z,.5)};was=performance.now();
    R.cine={t:0,dur:1e9,snap:true,ease:0,fn(t,e,l){const n=performance.now(),dt=Math.min(.05,(n-was)/1000);was=n;const mx=axis(Keys.list('left').concat('ArrowLeft'),Keys.list('right').concat('ArrowRight')),mz=axis(Keys.list('up').concat('ArrowUp'),Keys.list('down').concat('ArrowDown')),my=axis(['KeyQ'],['KeyE']),s=dt*(6+v.d*.6);
      move(mx*s,mz*s);v.y=clamp(v.y+my*s,.8,24);const c=Math.cos(v.h)*v.d;e.set(v.x+Math.sin(v.a)*c,0,v.z+Math.cos(v.a)*c);e.y=Math.max(H(e.x,e.z)+.7,v.y+Math.sin(v.h)*v.d);l.set(v.x,v.y,v.z)}};
    $('snap').focus({preventScroll:true});say('')}
  const move=(x,z)=>{const c=Math.cos(v.a),s=Math.sin(v.a);v.x=clamp(v.x+x*c+z*s,S.b.x-60,S.b.x+60);v.z=clamp(v.z-x*s+z*c,S.b.z-50,S.b.z+50)};
  function stop(){if(!on)return;on=false;R.cine=null;box.hidden=true;document.body.classList.remove('shooting');pts.clear()}
  const say=t=>{$('snapped').textContent=t;clearTimeout(note);if(t)note=setTimeout(()=>say(''),4000)};
  function snap(){
    R.frame(0);const cv=$('gl'),c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const g=c.getContext('2d');g.drawImage(cv,0,0);const s=Math.max(18,c.height*.045);g.font=`700 ${s}px "Grenze Gotisch",serif`;g.textAlign='right';g.shadowColor='#0b2230';g.shadowBlur=s*.4;g.fillStyle='#dff1ee';g.fillText('Emberback',c.width-s*.7,c.height-s*.7);Snd.chop();
    c.toBlob(async b=>{if(!b)return say('The picture could not be made');const name=`emberback-${Math.round(S.b.x)}m.png`,file=new File([b],name,{type:'image/png'});
      if(useTouch&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]})}catch{}return}
      const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3);say('Picture sent to your downloads')},'image/png')}
  box.addEventListener('pointerdown',e=>{if(e.target!==box)return;box.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY])});
  box.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p||!on)return;const dx=e.clientX-p[0],dy=e.clientY-p[1],o=[...pts].find(q=>q[0]!==e.pointerId);
    if(o){const d0=hyp(p[0]-o[1][0],p[1]-o[1][1]),d1=hyp(e.clientX-o[1][0],e.clientY-o[1][1]);v.d=clamp(v.d*d0/Math.max(20,d1),4,70);move(-dx*v.d*.0008,-dy*v.d*.0008)}
    else if(e.buttons&2||e.shiftKey)move(-dx*v.d*.0016,-dy*v.d*.0016);else{v.a-=dx*.006;v.h=clamp(v.h+dy*.005,-.1,1.45)}p[0]=e.clientX;p[1]=e.clientY});
  for(const n of['pointerup','pointercancel'])box.addEventListener(n,e=>pts.delete(e.pointerId));
  box.addEventListener('wheel',e=>{if(on)v.d=clamp(v.d*Math.exp(e.deltaY*.001),4,70)},{passive:true});box.addEventListener('contextmenu',e=>e.preventDefault());
  $('snap').onclick=snap;$('unshoot').onclick=()=>close();
  function close(){stop();UI.pause()}
  return{open,close,stop,get on(){return on},get view(){return v}};
})();
