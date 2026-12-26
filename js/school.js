// The playable tutorial: a quiet clearing where the beast stands still, nothing can kill you, and each step waits for you.
// The rules know it as S.school. It never touches the saved journey, the cinders or the records.
const School=(()=>{
  const key=k=>`<kbd>${k}</kbd>`,near8=(n,d,k=F.shade)=>{const p=S.p;for(let i=0;i<n;i++){const a=i/n*TAU+.4;foe(k,p.x+Math.cos(a)*d,p.z+Math.sin(a)*d)}};
  // an emberwood tree where we want one, clear of other scenery
  const plant=(x,z)=>{World.near(x,z,4,o=>{o.gone=true});World.chunk(Math.floor(x/CH),Math.floor(z/CH)).push({k:'ember',x,z,s:1.1,rot:x,hp:4,gone:false,shake:0});S.propDirty=true};
  const STEPS=[
    {name:'Move',txt:()=>useTouch?'Drag anywhere on the screen to walk.':`Walk with ${key('W')}${key('A')}${key('S')}${key('D')} or the arrow keys.`,ok:()=>S.moved>16},
    {name:'Dash',hud:'#bDash',set:q=>{q.n=S.dashes},txt:()=>useTouch?'Tap Dash. Nothing can touch you while you dash.':`Press ${key('Space')} to dash. Nothing can touch you while you dash.`,ok:q=>S.dashes>q.n},
    {name:'The cold',hud:'#vitals',txt:()=>'The glowing ring on the snow is the edge of the firelight. Step outside it and watch your warmth fall.',ok:()=>S.p.cold&&S.p.warm<82},
    {name:'The firelight',hud:'#vitals',txt:()=>'If warmth runs out, you freeze. Step back inside the ring to warm up.',ok:()=>!S.p.cold&&S.p.warm>97},
    {name:'Emberwood',lesson:'wood',set:()=>{S.b.fuel=42;const b=S.b;plant(b.x+24,b.z+13);plant(b.x+29,b.z+9)},txt:()=>'The fire needs wood. Follow the arrow to a glowing tree and stand beside it to chop. Collect 3 logs.',ok:()=>S.p.logs>=3},
    {name:'Feed the hearth',hud:'#fire',set:q=>{S.p.logs=Math.max(3,S.p.logs);q.n=S.fed},txt:()=>'Carry the wood back to the beast. It feeds the hearth, and the ring of light grows.',ok:q=>S.fed>=q.n+3},
    {name:'Fight',set:()=>{near8(6,15)},txt:()=>`Shades are coming. Your weapon fires on its own, so keep moving and let it work. ${S.en.filter(e=>!e.dead).length} left.`,ok:()=>!S.en.some(e=>!e.dead),end:()=>{for(const e of S.en)e.dead=true},
      // a foe held up behind the beast walks round to the open side, so the step can always be finished
      tick:(q,dt)=>{const p=S.p,b=S.b;if((q.w=(q.w||0)+dt)<7)return;q.w=0;for(const e of S.en){if(e.dead||hyp(e.x-p.x,e.z-p.z)<4)continue;const a=Math.atan2(p.z-b.z,p.x-b.x);e.x=p.x+Math.cos(a)*12;e.z=p.z+Math.sin(a)*12}}},
    {name:'Grow stronger',hud:'#xp',set:()=>{const p=S.p;for(let i=0;i<6;i++){const a=i/6*TAU;S.items.push({k:'gem',x:p.x+Math.cos(a)*6,z:p.z+Math.sin(a)*6,v:4,t:0})}},txt:()=>'Fallen foes leave green shards. Pick them up to gain a level, then choose an upgrade.',ok:()=>S.p.lvl>1&&S.pend<=0},
    {name:'Read the ground',set:q=>{q.n=0;q.w=.6},txt:q=>`Magenta means danger. Leave the shape before it fills. ${q.miss?'That one caught you. ':''}Escaped ${q.n} of 2.`,ok:q=>q.n>=2,end:()=>{S.hz.length=0},
      tick:(q,dt)=>{if((q.w-=dt)<0){q.w=3.1;S.hz.push({k:'disc',x:S.p.x,z:S.p.z,r:4,t:0,dur:1.9,dmg:0,fn:h=>{q.miss=hyp(S.p.x-h.x,S.p.z-h.z)<h.r+.3;if(!q.miss)q.n++}})}}},
    {name:'Rescue',set:()=>{const b=S.b;S.folk.push({x:b.x-14,z:b.z+20,name:'Oda',role:'healer',st:0,t:0,ph:0})},txt:()=>S.folk.some(f=>f.st===1)?'Oda is following you. Lead them back to the beast.':'Someone is stranded. Follow the gold arrow and stand in their circle until they join you.',ok:()=>S.saved.length>0,end:()=>{S.folk.length=0}},
    {name:'Roar',hud:'#bRoar',set:q=>{S.roar=100;q.n=S.roars;const b=S.b;for(let i=0;i<18;i++){const a=i/18*TAU;foe(F.shade,b.x+Math.cos(a)*22,b.z+Math.sin(a)*22)}},txt:()=>useTouch?'Felling foes fills the roar. It is full now, so tap Roar and let the beast answer.':`Felling foes fills the roar. It is full now, so press ${key('E')} and let the beast answer.`,ok:q=>S.roars>q.n&&!S.rw},
  ];
  const A={
    STEPS,
    start(id){Snd.init();R.cine=null;UI.clear();newRun(id,false,null,4242);S.school={i:-1,done:0};S.god=true;S.coach=false;S.b.fuel=78;S.p.next=14;S.p.x=S.b.x+4;S.p.z=S.b.z+11;R.reset();UI.play();keys.clear();A.go(0)},
    go(i){const q=S.school={i,done:0};if(i>=STEPS.length)return A.finish();const s=STEPS[i];s.set&&s.set(q)},
    // runs after the rules, once a frame
    tick(dt){const q=S.school;if(!q||S.mode!=='play'||q.i>=STEPS.length)return;const s=STEPS[q.i];S.b.hp=S.b.max;
      if(q.done){if((q.done-=dt)<=0){s.end&&s.end(q);A.go(q.i+1)}return}
      s.tick&&s.tick(q,dt);if(s.ok(q)){q.done=.9;Snd.save()}},
    skip(){const q=S.school;if(!q||S.mode!=='play'||q.done)return;const s=STEPS[q.i];s.end&&s.end(q);A.go(q.i+1)},
    now(){const q=S.school,s=q&&STEPS[q.i];return s?{...s,html:`<small>Step ${q.i+1} of ${STEPS.length}</small><b>${q.done?'Well done':s.name}</b><span>${s.txt(q)}</span>${q.done?'':'<button data-skip>Skip this step</button>'}`,done:!!q.done}:null},
    finish(){S.mode='over';Store.set('schooled',1);Snd.dawn();$('hud').hidden=true;UI.schooled()},
  };
  return A;
})();
