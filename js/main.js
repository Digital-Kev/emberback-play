// Input, loop and game flow.
const keys=new Set(),inp={x:0,z:0,dash:false},inp2={x:0,z:0,dash:false},touch={id:null,x:0,y:0,dx:0,dz:0};let useTouch=matchMedia('(pointer:coarse)').matches,padPrev=[[],[]],padAt=-1e9;
const Game={
  start(b,b2,level,oaths,day,mount){Snd.init();R.cine=null;UI.clear();newRun(b,false,b2,day?day.seed:null,level,oaths,day&&day.key,day?[]:[b,b2].map(k=>k?Mastery.kit(k):{}),day&&day.week?day.steed:mount,day&&day.week||'');Tales.begin();R.reset();UI.play();keys.clear();Game.open(b2?'One guards the beast. One brings the wood':'Stay in the light. Keep the fire fed')},
  // full: 0 none, 1 short, 2 the whole opening
  open(line,full=Cine.on?Cine.first()?2:1:0){const card=()=>UI.card(REGIONS[0].name,line,4);full?Cine.open(full===2,card):card()},
  title(){UI.clear();newRun('hunter',true);S.b.x=40;S.b.fuel=95;S.saved=FOLK.slice(0,12).map((name,i)=>({name,role:Object.keys(TRADES)[i%6]}));R.reset();
    R.cine={t:0,dur:1e9,snap:true,ease:0,fn(t,e,l){const por=innerWidth/innerHeight<1,a=1.12+Math.sin(t*.05)*.22,r=por?44:33;e.set(S.b.x+Math.cos(a)*r,por?9:6.5+Math.sin(t*.09)*1.5,S.b.z+Math.sin(a)*r);const f=por?0:7.5;l.set(S.b.x+Math.sin(a)*f+1,por?1:6.2,S.b.z-Math.cos(a)*f)}};UI.title()},
  // the hero and the oath are given, and the difficulty is always normal
  // key: another day, from a friend's link. It has no effect on today's best
  daily(key){const d=Daily.begin(key);Game.start(d.bearer,null,'normal',[d.oath],d);S.shared=!!key&&key!==Daily.today()},
  weekly(key){const d=Weekly.begin(key);Game.start(d.bearer,null,'normal',[],d);S.shared=!!key&&key!==Weekly.today()},
  resume(slot){Snd.init();if(!Run.load(slot))return Game.title();R.cine=null;UI.clear();R.reset();UI.play();UI.region(S.region);keys.clear()},
  draftNext(){const relic=S.relic>0;if(!relic&&S.pend<=0){S.mode='play';UI.play();if(S.net){Net.sign('play');if(Net.idle)Game.pause(true)}return}S.mode='draft';S.isRelic=relic;Snd.level();if(S.co){S.cur=0;const a=draft(relic);S.cur=1;const b=draft(relic,a);S.cur=0;if(S.net)Net.dealOut(a,b,relic);else UI.draft(a,relic,b)}else UI.draft(draft(relic),relic)},
  chooseBoth(l){if(S.mode!=='draft')return;Net.record(()=>l.forEach((c,i)=>{S.cur=i;take(c);FX.ring(S.p.x,S.p.z,7,.5,PCOL[i],.15)}));S.cur=0;if(S.isRelic)S.relic--;else S.pend--;Game.draftNext()},
  choose(c){if(S.mode!=='draft')return;take(c);Snd.ui();if(S.isRelic)S.relic--;else S.pend--;const q=S.p;FX.ring(q.x,q.z,7,.5,0xffd890,.15);Game.draftNext()},
  fork(){S.mode='fork';Snd.level();keys.clear();UI.fork(S.fork.opts);if(S.net)Net.fork(S.fork.opts)},
  become(){S.mode='path';Snd.level();keys.clear();UI.path();if(S.net)Net.path()},
  // what the beast turns into. Online, the first of the two to choose decides
  path(i){const k=Object.keys(PATHS)[i];if(S.mode!=='path'||!k)return;Snd.ui();if(S.net==='guest')return Net.path(i);if(S.net)Net.path(i,true);Game.grew(k)},
  grew(k){S.mode='play';UI.play();takePath(k);for(const p of S.ps)p.inv=Math.max(p.inv,1.5);if(Cine.on)return Cine.grew(k);UI.card(PATHS[k].name,PATHS[k].line,3.5);if(S.net==='host'&&Net.idle)Game.pause(true)},
  road(i){if(S.mode!=='fork')return;Snd.ui();if(S.net==='guest')return Net.road(i);takeRoad(i);const show=Cine.want('land '+S.region);if(S.net)Net.took(i,show);S.mode='play';Run.save();UI.play();if(show)return Cine.arrive(show);UI.region(S.region);FX.flash('#eaf6f4',.9);Snd.horn();for(const p of S.ps)p.inv=Math.max(p.inv,1);if(S.net&&Net.idle)Game.pause(true)},
  pause(on,who=0){if(S.net&&!Net.askPause(on,who))return;if(on&&S.mode==='play'&&!S.demo){S.mode='pause';UI.pause(!S.net?'':who?'Player 2 paused the journey.':'You paused the journey for both of you.');keys.clear();if(S.net)Net.sign('pause',who)}else if(!on&&S.mode==='pause'){S.mode='play';UI.play();if(S.net)Net.sign('play')}},
  endless(){S.endless=true;Report.mark('endless');S.wonK=S.kills;S.dawn=0;S.mode='play';for(const p of S.ps){p.down=0;p.inv=3;p.hp=p.max;p.x=S.b.x+6;p.z=S.b.z+9+S.ps.indexOf(p)*3;p.wp=(p.wp||0)+1;p.nt=null}S.b.hp=S.b.max;S.elite=20;S.cap=300;S.nextBoss=S.b.x+170;S.endN=0;R.cine=null;UI.play();UI.card('Endless night','It was only the first morning',4);if(S.net)Net.endless()},
  // the fifth land, after the dawn
  thaw(){if(!S.won||S.thaw||S.endless||S.daily||!META.thaw&&S.level!=='hard')return;UI.clear();enterThaw();UI.play();UI.region(4);FX.flash('#fff6dc',.9);Snd.horn();Report.mark('thaw');Run.save();if(S.net)Net.thaw()},
  roar(){if(S.net)Net.roar();else doRoar()},
};
addEventListener('keydown',e=>{if(Keys.grab){e.preventDefault();if(!e.repeat)UI.keyTook(Keys.take(e.code));return}if(/^(Arrow|Key[WASD])/.test(e.code))useTouch=false;if(/^(Arrow|Space|Slash)/.test(e.code)&&!/INPUT/.test(e.target.tagName)&&!(e.target.tagName==='BUTTON'&&(S.mode!=='play'||S.demo)))e.preventDefault();if(e.repeat)return;keys.add(e.code);
  if(Photo.on){if(/^(Escape|KeyP)$/.test(e.code))Photo.close();return}if(Cine.busy){if(/^(Escape|KeyP)$/.test(e.code))Cine.skip();return}
  if(Book.on&&/^Arrow(Left|Right)$/.test(e.code))return Book.turn(e.code==='ArrowLeft'?-1:1);
  if(e.code==='Escape'||Keys.is('pause',e.code)){if(UI.back())return;if(S.mode==='pause')Game.pause(false);else Game.pause(true)}
  if(S.mode==='play'){if(shared()&&/^(Enter|NumpadEnter|ShiftRight|Numpad0)$/.test(e.code)){e.preventDefault();inp2.dash=true}else if(Keys.is('dash',e.code)){if(e.target.tagName!=='BUTTON')e.preventDefault();inp.dash=true}if(Keys.is('roar',e.code)||shared()&&/^(Slash|NumpadDecimal)$/.test(e.code))Game.roar()}
  if(S.mode==='draft'&&shared()){const a=['Digit1','Digit2','Digit3'].indexOf(e.code),b=['Digit8','Digit9','Digit0','Numpad1','Numpad2','Numpad3'].indexOf(e.code);if(a>=0)UI.pick(a,0);if(b>=0)UI.pick(b%3,1)}
  else if(/^(draft|fork|path)$/.test(S.mode)){const n=['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].indexOf(e.code);if(n>=0)UI.pick(n%3)}});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();if(!Dbg.bot&&!S.net)Game.pause(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!Dbg.bot||S.net)Game.pause(true);Snd.suspend()}else Snd.resume();Net.away(document.hidden)});
$('bPause').onclick=()=>Game.pause(true);
$('bDash').onpointerdown=e=>{e.preventDefault();inp.dash=true};$('bRoar').onpointerdown=e=>{e.preventDefault();Game.roar()};
const st=$('stick');
addEventListener('pointerdown',e=>{useTouch=e.pointerType!=='mouse'},true);
$('gl').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||S.mode!=='play'||touch.id!==null)return;touch.id=e.pointerId;touch.x=e.clientX;touch.y=e.clientY;touch.dx=touch.dz=0;st.style.cssText=`display:block;left:${e.clientX/Look.big}px;top:${e.clientY/Look.big}px`;$('gl').setPointerCapture(e.pointerId)});
$('gl').addEventListener('pointermove',e=>{if(e.pointerId!==touch.id)return;const x=(e.clientX-touch.x)/48,y=(e.clientY-touch.y)/48,l=Math.max(1,hyp(x,y));touch.dx=x/l;touch.dz=y/l;st.firstElementChild.style.transform=`translate(${touch.dx*40}px,${touch.dz*40}px)`});
for(const n of['pointerup','pointercancel'])$('gl').addEventListener(n,e=>{if(e.pointerId===touch.id){touch.id=null;touch.dx=touch.dz=0;st.style.display='none'}});
const axis=(a,b)=>(b.some(k=>keys.has(k))?1:0)-(a.some(k=>keys.has(k))?1:0);
function readInput(){
  const co=shared();
  inp.x=axis(Keys.list('left'),Keys.list('right'))+touch.dx;inp.z=axis(Keys.list('up'),Keys.list('down'))+touch.dz;
  inp2.x=co?axis(['ArrowLeft'],['ArrowRight']):0;inp2.z=co?axis(['ArrowUp'],['ArrowDown']):0;
  // one gamepad in co-op belongs to player 2; with two, the first is player 1
  const pads=[...(navigator.getGamepads?.()||[])].filter(Boolean).slice(0,co?2:1);
  pads.forEach((g,n)=>{const who=co&&pads.length===1?1:n,to=who?inp2:inp,pv=padPrev[n];if(hyp(g.axes[0],g.axes[1])>.2){to.x+=g.axes[0];to.z+=g.axes[1]}
    const b=g.buttons.map(q=>q.pressed),hit=i=>b[i]&&!pv[i];if(S.mode==='play'){if(hit(0)||hit(5))to.dash=true;if(hit(2)||hit(3))Game.roar()}else if(/^(draft|fork|path)$/.test(S.mode)){if(hit(2))UI.pick(0,who);if(hit(0))UI.pick(1,who);if(hit(1))UI.pick(2,who)}if(b.some(Boolean)||hyp(g.axes[0],g.axes[1])>.3)padAt=performance.now();if(hit(9)&&Cine.busy)Cine.skip();else if(hit(9))Game.pause(S.mode==='play');padPrev[n]=b});
}
// Debug hooks and an autoplay bot, used for balance checks from the console.
const Dbg={bot:false,
  both(){if(S.net){if(!(S.ps[S.me].down>0)){S.cur=S.me;Dbg.think(inp)}else inp.x=inp.z=0;return}inp2.x=inp2.z=0;eachP((p,i)=>Dbg.think(i?inp2:inp))},
  think(inp){const p=S.p,b=S.b;let x=0,z=0;const rep=(ox,oz,w,r)=>{const dx=p.x-ox,dz=p.z-oz,d=hyp(dx,dz)||.1;if(d<r){const k=w*(1-d/r)/d;x+=dx*k;z+=dz*k}},att=(ox,oz,w)=>{const dx=ox-p.x,dz=oz-p.z,d=hyp(dx,dz)||1;if(d>1){x+=dx/d*w;z+=dz/d*w}};
    for(const e of S.en)if(!e.off)rep(e.x,e.z,e.part?7:1.5,e.part?11:5.5);for(const s of S.es)rep(s.x,s.z,2.5,4);for(const h of S.hz)if(h.k==='disc')rep(h.x,h.z,8,h.r+2.5);else if(h.k==='line'){const dx=Math.sin(h.a),dz=Math.cos(h.a),c=(p.x-h.x)*dz-(p.z-h.z)*dx;if(Math.abs(c)<h.w+2){const s=c>=0?1:-1;x+=dz*s*5;z-=dx*s*5}}else if(h.k==='wave'&&Math.abs(hyp(p.x-h.x,p.z-h.z)-h.r)<2.2)inp.dash=true;
    for(const q of S.land.pools)rep(q.x,q.z,9,q.r+3);const av=S.land.av;if(av&&Math.abs(p.x-av.x)<av.w+2&&p.z>av.f-7){const s=p.x>=av.x?1:-1;x+=s*7}
    const bell=S.land.bells.find(q=>q.st===1&&hyp(q.x-p.x,q.z-p.z)<45),d=hyp(b.x-p.x,b.z-p.z),fol=S.folk.find(f=>f.st===1),wait=S.folk.find(f=>!f.st&&hyp(f.x-p.x,f.z-p.z)<45);let goal=null;const mate=S.ps.find(q=>q.down>0);if(mate)goal=[mate.x,mate.z,3];else
    if(p.warm<40||p.logs>=stat.cap()||fol||(p.logs>=3&&b.fuel<45))goal=[b.x,b.z,1.8];else if(b.fuel<72){let t=null,q=60;World.near(p.x,p.z,45,o=>{if(o.k==='ember'){const m=hyp(o.x-p.x,o.z-p.z)+hyp(o.x-b.x,o.z-b.z)*.6;if(m<q){q=m;t=o}}});if(t)goal=[t.x,t.z,1.7]}if(!goal&&S.alert&&d>9)goal=[b.x,b.z,1.7];if(!goal&&bell)goal=[bell.x,bell.z,1.9];if(!goal&&wait)goal=[wait.x,wait.z,1.7];
    if(!Dbg.pass&&p.warm>45&&!fol&&!S.alert)goal=Wayside.aim(p)||goal;
    if(goal)att(...goal);else{let g=null,q=14;for(const i of S.items){const m=hyp(i.x-p.x,i.z-p.z)*(i.k==='gem'?1:.4);if(m<q){q=m;g=i}}if(g)att(g.x,g.z,1);if(d>13)att(b.x,b.z,.9)}
    const l=hyp(x,z)||1;inp.x=x/Math.max(1,l);inp.z=z/Math.max(1,l);if(l>4.5&&p.dashCd<=0)inp.dash=true;if(S.roar>=100&&(S.en.length>45||S.boss))Game.roar()},
  // fast-forward without drawing
  run(sec,draftRandom){const n=sec*60|0;for(let i=0;i<n;i++){if(S.mode==='cine'||S.mode==='win'){R.frame(1/60,false);if(S.mode==='win'&&!R.cine)break;continue}if(S.mode==='play'&&(S.pend>0||S.relic>0)){while(S.pend>0||S.relic>0){const r=S.relic>0;S.ps.forEach((_,i)=>{S.cur=i;const d=draft(r);const c=(Dbg.nopair?0:d.find(q=>q.t==='bond'))||d.find(q=>q.t==='evo')||(draftRandom?d[0]:d.find(q=>q.t==='w')||d[0]);take(c)});S.cur=0;r?S.relic--:S.pend--}}if(ripe()&&Dbg.path!=='none')takePath(Dbg.path||Object.keys(PATHS)[Math.random()*3|0]);if(S.fork&&S.fork.t<=0){const i=Dbg.road?Math.max(0,S.fork.opts.indexOf(Dbg.road)):Math.random()*2|0;takeRoad(i)}if(S.mode!=='play')break;if(S.alert)Dbg.al=(Dbg.al||0)+1;Dbg.both();step(1/60,inp,inp2)}return Dbg.info()},
  info:()=>({mode:S.mode,t:Math.round(S.t),x:Math.round(S.b.x),region:S.region,boss:S.boss&&[S.boss.id,Math.round(S.boss.hp)],hp:Math.round(S.p.hp),max:S.p.max,warm:Math.round(S.p.warm),fuel:Math.round(S.b.fuel),beast:Math.round(S.b.hp),lvl:S.p.lvl,top:Object.entries(S.dmgBy).sort((a,b)=>b[1]-a[1]).slice(0,7).map(d=>d[0]+':'+Math.round(d[1])).join(' '),kills:S.kills,en:S.en.length,saved:S.saved.length,lost:S.lost.length,hushed:S.hushed||0,path:S.path,land:Math.round((S.dmgBy.ice||0)+(S.dmgBy.snow||0)),crew:JSON.stringify(S.crew),roads:S.seenRoutes.join('>'),by:S.deadBy,w:Object.entries(S.w).map(([k,w])=>k+w.l+(w.evo?'*':'')).concat(Object.keys(S.bond)).join(' '),pas:JSON.stringify(S.pas)+JSON.stringify(S.bb)}),
};
// a short buzz on phones, and on a gamepad that is in use
function Buzz(a){if(!OPT.buzz||!S||S.demo)return;try{if(useTouch)navigator.vibrate?.(Math.round(20+a*80));if(performance.now()-padAt<15000)for(const g of navigator.getGamepads?.()||[])g?.vibrationActuator?.playEffect?.('dual-rumble',{duration:80+a*260,strongMagnitude:Math.min(1,a),weakMagnitude:Math.min(1,a*.7)})?.catch?.(()=>{})}catch{}}
let lastT=0,slow=0,frames=0,hush=0; // hush: the world behind an open guide is redrawn only now and then
const still=()=>/^(pause|draft|fork|path)$/.test(S.mode);
function tick(dt){
  readInput();if(Dbg.bot&&S.mode==='play'){Dbg.both()}
  if(S.mode==='dead'&&!S.fell&&Cine.on){S.fell=1;Cine.lose()}
  if(S.net==='guest'){Net.guest(dt);R.frame(still()?0:dt);UI.tick(dt);mood();return}
  if(S.mode==='play'&&!S.demo&&(S.pend>0||S.relic>0)&&!S.ps.some(p=>p.dash>0))Game.draftNext();
  if(ripe())Game.become();
  if(S.mode==='play'&&S.fork&&S.fork.t<=0)Game.fork();
  let sd=dt;if(FX.stop>0){FX.stop-=dt;sd=dt*.08}
  if(S.net){Net.hostStep(sd);Net.push(dt)}else{step(sd,inp,inp2);if(S.school)School.tick(sd)}if(S.mode==='dead')Run.end();if(S.mode==='dead'&&S.deadT>2.1&&!Cine.busy)UI.results(false);
  const frozen=still();R.frame(frozen?0:sd,!Studio.busy||++hush%30===1);UI.tick(dt);mood();
}
function mood(){
  if(Snd.on){const p=S.p;Snd.mood(S.demo?.12:clamp(S.en.length/170+mins()*.035+(p.hp/p.max<.35?.2:0),.1,1),S.boss&&S.mode!=='over'?S.boss.id:'',S.demo?0:S.region);Snd.seq()}
}
function loop(t){requestAnimationFrame(loop);const raw=(t-lastT)/1000;lastT=t;if(raw<=0)return;const dt=Math.min(raw,1/24);
  if(raw<.2&&S.mode==='play'&&!S.demo){frames++;slow+=raw;if(frames>=240){if(slow/frames>1/36&&OPT.quality>=1&&!document.hidden){OPT.quality=.5;R.size();UI.say('Detail lowered to keep things smooth')}frames=0;slow=0}}
  tick(dt)}
window.EB={get S(){return S},Studio,Book,School,Deeds,Net,Dbg,Cine,Voice,Photo,Card,Tales,Keys,Look,Game,Run,Daily,Weekly,Fate,Report,Bonds,R,FX,UI,step,tick,startBoss,foe,F,World,take,hurtP,META,OPT};
Look.apply();addEventListener('resize',()=>Look.apply());Game.title();requestAnimationFrame(loop);if(/^#join-[a-z]{5}$/i.test(location.hash)){Net.view='home';UI.online(location.hash.slice(6).toUpperCase())}
{const m=/^#(daily|week)-(\d{8})$/.exec(location.hash);if(m){const w=m[1]==='week';(w?UI.weekly:UI.daily)((w?Weekly:Daily).valid(+m[2])?+m[2]:0);history.replaceState(null,'',location.pathname+location.search)}}document.fonts?.ready.then(()=>{$('load').style.opacity=0;setTimeout(()=>$('load').remove(),900)});
