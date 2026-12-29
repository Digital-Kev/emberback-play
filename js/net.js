// Online co-op for two computers. The host (player 1) runs the whole journey. The guest (player 2) draws what the
// host sends, but walks their own character at once so movement never waits for the network.
// Nothing the other side sends is trusted: strings lose their markup, numbers must be finite, and names and keys are checked against data.js.
const NETV=8,SITE='https://digital-kev.github.io/emberback-play/';
const PEERJS={src:'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',sri:'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu'};
const Net=(()=>{
  const ABC='BCDFGHJKLMNPQRSTVWXZ',PRE='emberback-play-',has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),num=(v,d=0)=>typeof v==='number'&&isFinite(v)?v:d,r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
  const read=t=>JSON.parse(t,(k,v)=>k==='__proto__'?undefined:typeof v==='string'?v.slice(0,200).replace(/[<>&"`]/g,''):typeof v==='number'&&!isFinite(v)?0:v);
  let peer=null,conn=null,fast=null,role=null,code='',mine='hunter',mate=null,mateKit={},scenes=true,open=false,heard=0,rtt=.08,beat=0,beatAt=0,tries=0,retryT=0,epoch=0;
  let game=0,clk=0,sendT=0,metaT=0,metaS='',ids=0,seq=0,lost=null,held=false,away=false,picks=[],deal=0,wantRoar=false; // host
  let snaps=[],est=0,minC=0,lastSnap=0,inT=0,foes=new Map(),things=new Map(),quiet=false,mode0='';           // guest
  const now=()=>performance.now();

  // ---- recording effects, sounds and messages while the host's rules run ----
  let rec=0,deep=0,only=-1,ev=[],snd=new Set(),shake=0;
  const AT={burst:2,snow:1,ring:1,glow:1,seg:2,zig:2,num:2,ice:1,toss:1,thud:1},OWN=new Set(['hit','kill','bolt','zap','pulse','lance','dash','chop','gem','feed']);
  const SOUNDS=['hit','kill','gem','bolt','zap','boom','pulse','lance','dash','hurt','chop','feed','step','level','evo','save','warn','roar','bell','moan','crack','splash','rumble','drum','horn','slam'];
  const here=()=>only<0||only===S.me,there=()=>only<0||only!==S.me,tidy=a=>typeof a==='number'?r2(a):a;
  const guard=(f,a)=>{deep++;try{return f(...a)}finally{deep--}};
  // the beast's footfall is felt by distance, so each side works it out for its own player
  FX.thud=(x,z)=>{const p=S.ps[S.me],d=hyp(p.x-x,p.z-z);FX.snow(x,z,14,6,1);FX.shake(clamp(.2-d*.007,0,.16));Snd.step(clamp(1-d/45,.1,1))};
  for(const k in AT){const f=FX[k];FX[k]=(...a)=>{if(rec&&!deep){const q=S.ps[1],z=AT[k];if(there()&&ev.length<170&&(ev.length<90||k!=='num'&&k!=='burst')&&hyp(a[0]-q.x,a[z]-q.z)<60+(k==='ring'?a[2]:0))ev.push([k,...a.map(tidy)]);if(!here())return}return guard(f,a)}}
  {const f=FX.shake;FX.shake=a=>{if(rec&&!deep){if(there())shake=Math.min(1,shake+a);if(!here())return}f(a)}}
  {const f=FX.flash;FX.flash=(c,a)=>{if(rec&&!deep){if(there())ev.push(['flash',c,r2(a)]);if(!here())return}f(c,a)}}
  for(const k of SOUNDS){const f=Snd[k];Snd[k]=(...a)=>{if(rec&&!deep){const own=OWN.has(k),p=S.p,by=q=>!own||hyp(p.x-q.x,p.z-q.z)<45;if(there()&&by(S.ps[1])&&!snd.has(k)){snd.add(k);ev.push(['snd',k,...a.map(tidy)])}if(!here()||!by(S.ps[0]))return}return guard(f,a)}}
  for(const k of['say','card']){const f=UI[k];UI[k]=(...a)=>{if(rec&&!deep)send({k,a});return guard(f,a)}}
  {const f=UI.bossIntro;UI.bossIntro=(D,id)=>{if(quiet)return;if(rec&&!deep)send({k:'boss',id,c:clk,x:S.b.x,meta:meta()});return guard(f,[D,id])}}
  {const f=UI.victory;UI.victory=s=>{if(rec&&!deep){s=Cine.want('dawn');send({k:'win',s,c:clk,sum:sum()})}return guard(f,[s])}}
  const record=fn=>{if(S.net!=='host')return fn();rec++;try{return fn()}finally{rec--}};

  // ---- link ----
  function send(o){if(!conn||!open)return;try{conn.send(JSON.stringify(o))}catch(e){console.warn('send',e)}}
  function dart(d){if(fast&&fast.readyState==='open'){if(fast.bufferedAmount<90000)try{fast.send(d)}catch{}}else if(conn&&open)try{conn.send(d)}catch{}}
  // N.lag={ms,jit,loss} imitates a poor connection, for testing
  let laneT=0;
  function arrive(d,quick){const L=N.lag;if(!L)return got(d);if(quick&&Math.random()<(L.loss||0))return;let t=now()+L.ms+Math.random()*(L.jit||0);if(!quick)laneT=t=Math.max(t,laneT);const e=epoch;setTimeout(()=>e===epoch&&got(d),t-now())}
  function wire(c){
    conn=c;open=false;const e=++epoch;laneT=0;
    const up=()=>{if(e!==epoch||open)return;open=true;heard=now();try{fast=c.peerConnection.createDataChannel('fast',{negotiated:true,id:100,ordered:false,maxRetransmits:0});fast.binaryType='arraybuffer';fast.onmessage=m=>e===epoch&&arrive(m.data,true)}catch{fast=null}
      if(role==='guest')send({k:'hello',v:NETV,b:mine,kit:Mastery.kit(mine),sc:OPT.scenes})};
    c.on('data',d=>e===epoch&&arrive(d,false));c.on('open',up);if(c.open)up();c.on('close',()=>e===epoch&&drop('gone'));c.on('error',()=>e===epoch&&drop('gone'));
    clearInterval(beat);beatAt=now();beat=setInterval(pulse,500);
  }
  function pulse(){const t=now();if(t-beatAt>3000)heard=t;beatAt=t;if(!open)return;dart(JSON.stringify({k:'ping',t}));if(t-heard>6000)drop('silent')}
  function unwire(){epoch++;clearInterval(beat);open=false;const c=conn;conn=fast=null;try{c&&c.close()}catch{}}
  function lib(){return window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=PEERJS.src;s.integrity=PEERJS.sri;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{s.remove();no(Error('lib'))};document.head.append(s)})}
  function quit(){clearTimeout(retryT);unwire();role=null;mate=null;lost=null;away=false;code='';const p=peer;peer=null;try{p&&p.destroy()}catch{}}
  const NOPE='Could not reach the service that connects players. Check your internet connection, then try again.';
  const see=(view,msg='')=>{N.view=view;N.msg=msg;UI.online()};
  const fail=msg=>{quit();see('home',msg)};

  function host(b){
    mine=b;quit();role='host';see('busy','Opening your camp…');const run=peerN();
    lib().then(()=>{if(run!==peerId)return;const open1=n=>{code=Array.from({length:5},()=>ABC[Math.random()*ABC.length|0]).join('');const p=peer=new Peer(PRE+code,OPTS());
      p.on('open',()=>{if(p===peer&&!conn)see('host')});
      p.on('connection',c=>{if(p!==peer)return c.close();
        // one friend at a time; a silent link may be replaced by the same friend coming back
        if(conn&&open&&now()-heard<1600){c.on('open',()=>{try{c.send(JSON.stringify({k:'no',why:'full'}))}catch{}setTimeout(()=>c.close(),400)});return}
        if(conn)drop('gone');wire(c)});
      p.on('disconnected',()=>setTimeout(()=>{if(p===peer&&!p.destroyed)try{p.reconnect()}catch{}},2500));
      p.on('error',e=>{if(p!==peer)return;if(e.type==='unavailable-id'&&n<4){p.destroy();open1(n+1)}else if(!S.net&&!conn&&N.view!=='host')fail(NOPE)})};open1(0)}).catch(()=>run===peerId&&fail(NOPE));
  }
  let peerId=0;const peerN=()=>++peerId,OPTS=()=>N.opts||{};
  function join(c,b){
    c=String(c).toUpperCase().replace(/[^A-Z]/g,'');if(c.length!==5)return see('home','A code is five letters long.');
    mine=b;quit();role='guest';code=c;tries=0;see('busy','Looking for the camp…');dial();
  }
  function dial(){
    const run=peerN(),again=!!S.net;unwire();try{peer&&peer.destroy()}catch{}peer=null;clearTimeout(retryT);
    const no=why=>{if(run!==peerId)return;peerId++;if(again||S.net){if(++tries<12&&why!=='version'){retryT=setTimeout(dial,2500)}else UI.lost('guest',true);return}
      fail({none:'No camp has that code. Check the letters with your friend.',full:'That camp already has two players.',version:'You and your friend have different versions of the game. Both of you should refresh the page and wait a few seconds on the title screen.',net:NOPE}[why]||'The two computers could not connect. A strict work or school network can cause this, so try another network.')};
    N.refuse=no;retryT=setTimeout(()=>no('slow'),20000);
    lib().then(()=>{if(run!==peerId)return;const p=peer=new Peer(OPTS());
      p.on('open',()=>{if(run!==peerId||conn)return;wire(p.connect(PRE+code,{serialization:'raw',reliable:true}))});
      p.on('error',e=>{if(!open)no(e.type==='peer-unavailable'?'none':/network|server|socket/.test(e.type)?'net':'slow')})}).catch(()=>no('net'));
  }
  // the link died or the other player left
  function drop(why){
    const was=open;unwire();if(role==='host'){mate=null;away=false;if(S.net){lost=why;held=false;hold()}else see('host')}
    else if(role==='guest'){if(S.net){if(why==='bye'||S.mode==='over')return end('Player 1 has gone back to camp.');if(!was)return N.refuse&&N.refuse('slow');
        settle();S.mode='pause';UI.lost('guest',false);tries=0;dial()}
      else if(was)fail('Your friend closed the camp.');else if(N.refuse)N.refuse('slow')}
  }
  // host: freeze the journey while the other player is missing
  function hold(){if(!lost||S.net!=='host'||!/^(play|draft|fork|path|pause)$/.test(S.mode)||held&&S.mode==='pause')return;held=true;S.mode='pause';keys.clear();UI.lost('host',lost==='bye')}
  function alone(){
    if(S.net!=='host')return;const p=S.ps[0];if(p.down>0)getUp(p,.5);S.ps.length=1;S.net=null;S.co=false;S.cur=0;for(const q of S.pr)q.own=0;for(const f of S.fires)f.own=0;for(const f of S.folk)f.by=0;for(const i of S.items)i.pull=0;if(S.boss)S.boss.who=0;for(const h of S.hz)delete h.did1;
    quit();p.inv=2;S.mode='play';UI.play();
  }
  const leave=()=>{send({k:'bye'});const c=conn;if(c){epoch++;open=false;conn=fast=null;clearInterval(beat);const p=peer;peer=null;setTimeout(()=>{try{c.close();p&&p.destroy()}catch{}},300)}quit()};
  function end(msg){leave();Game.title();see('home',msg)}

  // ---- messages ----
  function got(d){heard=now();try{if(typeof d==='string'){if(d.length<4e5){const m=read(d);m&&typeof m==='object'&&(role==='host'?hostMsg:guestMsg)(m)}}else if(role==='guest'&&S.net==='guest')unpack(d)}catch(e){console.warn('net',e)}}
  function common(m){if(m.k==='ping'){dart(JSON.stringify({k:'pong',t:m.t}));return true}if(m.k==='pong'){const t=(now()-num(m.t))/1000;if(t>=0&&t<3)rtt+=(t-rtt)*.2;return true}if(m.k==='bye'){drop('bye');return true}}
  function hostMsg(m){
    if(common(m))return;const p=S.net&&S.ps[1];
    if(m.k==='in'){if(!p||m.g!==game||!(m.n>num(p.sq)))return;p.sq=m.n;if(m.w===(p.wp||0)&&[m.x,m.z,m.fx,m.fz].every(v=>typeof v==='number')){const q=S.b,d=hyp(m.x-q.x,m.z-q.z);if(d<82)p.nt={x:m.x,z:m.z,fx:clamp(m.fx,-1,1),fz:clamp(m.fz,-1,1),mv:!!m.m}}
      if(p.dn===undefined)p.dn=m.d;if(m.d!==p.dn){p.dn=m.d;if(S.mode==='play'&&!(p.down>0)){p.dash=.2;p.inv=Math.max(p.inv,.32);p.dashMax=p.dashCd=1.4;if(hyp(p.x-S.ps[0].x,p.z-S.ps[0].z)<45)Snd.dash();FX.snow(p.x,p.z,12,5,.7)}}return}
    if(m.k==='hello'){
      if(m.v!==NETV){send({k:'no',why:'version'});return}mate=has(BEARERS,m.b)?m.b:'hunter';mateKit=Mastery.clean(m.kit);scenes=OPT.scenes&&m.sc!==false;away=false;send({k:'welcome',b:mine});
      if(S.net==='host'&&S.mode!=='over'&&!S.demo){const was=lost;lost=null;if(S.mode==='win'){send({k:'wait'});return}launch(true);if(was&&S.mode==='pause'){for(const q of S.ps)q.inv=Math.max(q.inv,2);S.mode='play';UI.play();sign('play');UI.say('Player 2 is back')}else if(S.mode==='pause')sign('pause')}
      else{lost=null;if(S.net==='host'){UI.say('Player 2 is here')}else see('host')}return}
    if(!p)return;
    if(m.k==='pick'){if(S.mode==='draft'&&m.n===deal&&picks[1]===undefined&&[0,1,2].includes(m.i)){picks[1]=m.i;settlePicks()}}
    else if(m.k==='road'){if(S.mode==='fork'&&(m.i===0||m.i===1))Game.road(m.i)}
    else if(m.k==='path'){if(S.mode==='path'&&[0,1,2].includes(m.i))Game.path(m.i)}
    else if(m.k==='pause')Game.pause(!!m.on,1);
    else if(m.k==='roar')wantRoar=true;
    else if(m.k==='skip'){if(Cine.id===m.id)Cine.skip(true)}
    else if(m.k==='away'){away=!!m.on;if(away)Game.pause(true,1)}
  }
  const keep=(list,ok)=>(Array.isArray(list)?list:[]).filter(ok);
  function guestMsg(m){
    if(common(m))return;
    if(m.k==='welcome'){clearTimeout(retryT);tries=0;mate=has(BEARERS,m.b)?m.b:'hunter';if(!S.net)see('guest');return}
    if(m.k==='no'){const f=N.refuse;unwire();f&&f(m.why);return}
    if(m.k==='wait'){leave();Game.title();see('home','Player 1 has just reached the dawn. Join again once they are back at camp.');return}
    if(m.k==='start')return begin(m);
    if(S.net!=='guest')return;if(m.c!==undefined){minC=num(m.c);snaps=snaps.filter(s=>s.c>=minC)}
    if(m.meta)applyMeta(m.meta);
    switch(m.k){
      case'say':UI.say(String(m.a[0]),num(m.a[1],2.8));break;
      case'card':UI.card(String(m.a[0]),String(m.a[1]),num(m.a[2],4));break;
      case'fell':felled(num(m.x),num(m.z));break;
      case'mode':settle();if(m.m==='play'){S.mode='play';UI.play()}else if(m.m==='pause'){S.mode='pause';keys.clear();UI.pause(m.who===1?'You paused the journey for both of you.':m.who===0?'Player 1 paused the journey.':'')}break;
      case'note':UI.note(String(m.t));break;
      case'draft':{settle();deal=num(m.n);S.pend=num(m.pend);S.ps[0].lvl=num(m.lvl,1);const h=keep(m.hand,c=>c&&(c.t==='w'||c.t==='evo'?has(WEAPONS,c.k):c.t==='p'?has(PASSIVES,c.k):c.t==='b'?has(BEASTS,c.k):c.t==='bond'?has(BONDS,c.k):c.t==='x'&&['heal','fuel','cinder'].includes(c.k))).slice(0,3);S.mode='draft';keys.clear();Snd.level();UI.draft(h,!!m.relic);break}
      case'fork':settle();S.fork={t:0,opts:keep(m.opts,k=>has(ROUTES,k)).slice(0,2)};S.mode='fork';keys.clear();Snd.level();UI.fork(S.fork.opts);break;
      case'path':if(m.i===undefined){settle();S.mode='path';keys.clear();Snd.level();UI.path()}else{const k=Object.keys(PATHS)[m.i];if(!k)break;settle();Game.grew(k)}break;
      case'road':if(S.fork&&S.fork.opts[m.i]){settle();takeRoad(m.i);S.mode='play';UI.play();if(m.s)Cine.arrive(size(m.s));else{UI.region(S.region);FX.flash('#eaf6f4',.9);Snd.horn()}}break;
      case'down':if(S.boss&&S.mode!=='win'){settle();S.boss.hp=0;S.hz=[];S.es=[];Cine.fell(size(m.s))}break;
      case'skip':if(Cine.id===m.id)Cine.skip(true);break;
      case'boss':if(has(BOSSES,m.id)){settle();S.mode='play';UI.play();S.b.x=num(m.x);S.b.z=pathZ(S.b.x);S.en=[];startBoss(m.id)}break;
      case'win':settle();applySum(m.sum);S.boss=null;S.en=[];S.es=[];S.pr=[];S.hz=[];S.won=true;S.mode='win';UI.hide();UI.victory(m.s?size(m.s):0);break;
      case'over':if(S.mode!=='over'){settle();applySum(m.sum);UI.results(!!m.won,!!m.quit)}break;
      case'thaw':settle();enterThaw();UI.play();UI.region(4);FX.flash('#fff6dc',.9);break;
      case'endless':settle();S.endless=true;S.wonK=S.kills;S.dawn=0;S.boss=null;S.mode='play';UI.play();UI.card('Endless night','It was only the first morning',4);break;
    }
  }
  // finish a cutscene early if the host has already moved on
  const size=s=>s===2?2:1;
  function settle(){Cine.stop();Photo.stop();if(R.cine){R.cine=null;$('hud').hidden=false;$('card').classList.remove('on')}}

  // ---- the state both sides must agree on ----
  const meta=()=>({w:S.ps.map(q=>Object.entries(q.w).map(([k,w])=>[k,w.l,w.evo?1:0])),pas:S.ps.map(q=>q.pas),bd:S.ps.map(q=>Object.keys(q.bond)),bb:S.bb,path:S.path,sv:S.saved.map(f=>[f.name,f.role]),lost:S.lost,gems:Math.min(9,S.gems),fed:Math.min(9,S.fed),roars:S.roars,helped:S.helped||0});
  const levels=(o,T,top)=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>has(T,k)).map(([k,l])=>[k,clamp(num(l)|0,0,top)]));
  function applyMeta(m){
    S.ps.forEach((q,i)=>{const w={};for(const[k,l,e]of keep(m.w&&m.w[i],a=>Array.isArray(a)&&has(WEAPONS,a[0])))w[k]=Object.assign(q.w[k]||{cd:1},{l:clamp(num(l)|0,1,MAXW),evo:!!e});q.w=w;q.pas=levels(m.pas&&m.pas[i],PASSIVES,MAXP);q.bond=Object.fromEntries(keep(m.bd&&m.bd[i],k=>typeof k==='string'&&has(BONDS,k)).map(k=>[k,{cd:1}]));if(i===S.me)for(const k in q.bond)Bonds.found(k)});
    S.bb=levels(m.bb,BEASTS,MAXB);S.path=has(PATHS,m.path)?m.path:'';S.saved=keep(m.sv,a=>Array.isArray(a)&&FOLK.includes(a[0])&&has(TRADES,a[1])).map(a=>({name:a[0],role:a[1]}));S.lost=keep(m.lost,n=>FOLK.includes(n));recrew();for(const k of['gems','fed','roars','helped'])S[k]=num(m[k]);
  }
  const sum=()=>({t:S.t,kills:S.kills,bossDone:S.bossDone,bonus:S.bonus||0,wonK:S.wonK||0,ways:S.ways,won:!!S.won,endless:!!S.endless,thaw:!!S.thaw,thawed:!!S.thawed,by:S.deadBy||'',why:S.why,log:S.log,hp:[S.b.hp,S.b.max,S.b.fuel],lvl:S.ps[0].lvl,x:S.b.x,dmg:Object.fromEntries(Object.entries(S.dmgBy).map(([k,v])=>[k,Math.round(v)])),meta:meta()});
  function applySum(m){if(!m)return;for(const k of['t','kills','bossDone','bonus','wonK'])S[k]=num(m[k]);S.ways=keep(m.ways,k=>has(EVENTS,k));S.won=!!m.won;S.endless=!!m.endless;S.thaw=!!m.thaw;S.thawed=!!m.thawed;S.deadBy=['p','c','b'].includes(m.by)?m.by:'b';S.why=Fate.tell(m.why)?m.why:'';S.ps[0].lvl=num(m.lvl,1);S.b.x=num(m.x);S.log=Report.clean(m.log);if(Array.isArray(m.hp))['hp','max','fuel'].forEach((k,i)=>S.b[k]=num(m.hp[i]));S.dmgBy=Object.fromEntries(Object.entries(m.dmg||{}).map(([k,v])=>[k,num(v)]));m.meta&&applyMeta(m.meta)}
  // tells the guest everything needed to draw this journey, at the start or when they come back
  function launch(back){clk+=.001;snd.clear();ev=[];shake=0;const p=S.ps[1];p.far=true;p.sq=0;p.dn=undefined;p.nt=null;
    send({k:'start',g:++game,c:clk,back:!!back,sc:scenes,open:back||S.region||!scenes?0:Cine.first()?2:1,seed:S.seed,b:S.ps.map(q=>q.bearer),tal:S.ps.map(q=>q.tal),gold:S.ps.map(q=>q.gold?1:0),x:S.b.x,region:S.region,routes:S.routes.map(r=>r||0),seen:S.seenRoutes,endless:!!S.endless,thaw:!!S.thaw,won:!!S.won,paid:!!S.paid,cin:S.cin||0,counted:!!S.counted,level:S.level,steed:S.steed,oaths:S.oaths,coach:!!S.coach,boss:S.boss?S.boss.id:0,trees:[...S.felled],at:S.ps.map(q=>[r2(q.x),r2(q.z)]),wp:p.wp||0,meta:meta()});metaS=JSON.stringify(meta())}
  function begin(m){
    const b=keep(m.b,k=>has(BEARERS,k));if(b.length<2)return;clearTimeout(retryT);tries=0;Snd.init();R.cine=null;UI.clear();newRun(b[0],false,b[1],num(m.seed)|0,has(LEVELS,m.level)?m.level:'normal',keep(m.oaths,k=>has(OATHS,k)),null,[],has(STEEDS,m.steed)?m.steed:'ember');
    S.net='guest';S.me=S.cur=1;scenes=!!m.sc;game=num(m.g);S.thaw=!!m.thaw;S.region=clamp(num(m.region)|0,0,S.thaw?4:3);S.routes=(Array.isArray(m.routes)?m.routes:[]).slice(0,4).map(r=>r&&has(ROUTES,r.id)?{id:r.id,side:r.side>0?1:-1}:undefined);S.seenRoutes=keep(m.seen,k=>has(ROUTES,k));S.endless=!!m.endless;S.won=!!m.won;S.paid=!!m.paid;S.cin=num(m.cin);S.counted=!!m.counted;S.coach=Coach.on&&!!m.coach;
    S.felled=new Set(keep(m.trees,t=>typeof t==='string'));World.cache.clear();S.b.x=num(m.x);S.b.z=pathZ(S.b.x);S.ps.forEach((q,i)=>{const a=m.at&&m.at[i]||[];q.x=num(a[0]);q.z=num(a[1])});S.ps.forEach((q,i)=>{const t=m.tal&&m.tal[i];q.tal=has(TALENTS,t)?t:'';q.gold=!!(m.gold&&m.gold[i])});S.ps[1].wp=num(m.wp);applyMeta(m.meta||{});
    snaps=[];foes.clear();things.clear();minC=num(m.c);est=minC;lastSnap=now();mode0='';seq=0;S.mode='play';
    if(m.boss&&has(BOSSES,m.boss)){quiet=true;try{startBoss(m.boss)}finally{quiet=false}}
    R.reset();UI.play();keys.clear();if(m.back||S.region)UI.region(S.region);else Game.open('You are player 2. Stay in the light, and keep the fire fed',m.open===2?2:m.open===1?1:0);
  }
  // host: start together, either fresh or from a saved two-player journey
  function start(cont,level,oaths,mount){
    if(role!=='host'||!open||!mate)return;Snd.init();R.cine=null;UI.clear();if(!cont||!Run.load())newRun(mine,false,mate,null,level,oaths,null,[Mastery.kit(mine),mateKit],mount),Tales.begin();
    S.net='host';S.me=0;S.felled=new Set();lost=null;away=false;launch(false);R.reset();UI.play();keys.clear();if(S.region)UI.region(S.region);else Game.open('You are player 1. Stay in the light, and keep the fire fed');
  }
  const sign=(m,who)=>send({k:'mode',m,who,meta:meta()});

  // ---- choosing upgrades: each player sees only their own hand ----
  function dealOut(a,b,relic){deal++;picks=[];N.hands=[a,b];const p=S.ps[0];send({k:'draft',n:deal,relic,pend:S.pend,lvl:p.lvl,hand:b.map(({t,k,n})=>({t,k,n})),meta:meta()});UI.draft(a,relic)}
  function pick(i){if(S.net==='guest')send({k:'pick',n:deal,i});else picks[0]=i;Snd.ui();UI.wait(i);if(S.net==='host')settlePicks()}
  function settlePicks(){if(picks[0]===undefined||picks[1]===undefined)return;const h=N.hands;Game.chooseBoth([h[0][picks[0]],h[1][picks[1]]])}

  // ---- host, every frame ----
  const treeKey=o=>r1(o.x)+','+r1(o.z);
  function chop(o,gone){if(S.net!=='host')return;if(gone){S.felled.add(treeKey(o));send({k:'fell',x:r1(o.x),z:r1(o.z)})}else ev.push(['chop',r1(o.x),r1(o.z)])}
  function felled(x,z){const k=x+','+z;S.felled.add(k);World.near(x,z,1.5,o=>{if(o.k==='ember'&&treeKey(o)===k){o.gone=true;S.propDirty=true}})}
  // the other player's position, as they last reported it
  function follow(p,dt){p.inv-=dt;p.dashCd-=dt;p.hurtT=Math.max(0,p.hurtT-dt*3);if(p.dash>0){p.dash-=dt;FX.p(p.x,1.2,p.z,0,1,0,.35,1.3,0xff9a50,{b:1.5})}const n=p.nt;if(!n){p.moving=false;return}
    const k=hyp(n.x-p.x,n.z-p.z)>9?1:1-Math.exp(-dt*24);S.moved+=hyp(n.x-p.x,n.z-p.z)*k;p.x=lerp(p.x,n.x,k);p.z=lerp(p.z,n.z,k);p.fx=n.fx;p.fz=n.fz;p.moving=n.mv;if(n.mv)p.ph=(p.ph||0)+dt*11}
  function hostStep(dt){
    if(lost)hold();if(S.mode==='play'||S.mode==='dead')clk+=dt;
    record(()=>{if(wantRoar){wantRoar=false;doRoar()}step(dt,inp,inp2)});
  }
  function push(dt){
    if(!open)return;metaT-=dt;if(metaT<=0){metaT=.3;const m=meta(),s=JSON.stringify(m);if(s!==metaS){metaS=s;send({k:'meta',meta:m})}}
    if(S.mode!=='play'&&S.mode!=='dead')return;sendT-=dt;if(sendT>0)return;sendT=Math.max(sendT+.05,0);dart(pack());
  }
  const buf=new ArrayBuffer(131072),dv=new DataView(buf),u8=new Uint8Array(buf),enc=new TextEncoder(),dec=new TextDecoder();
  const HK=['disc','line','wave'],WP=k=>k&&k.wp||0;
  function pack(){
    const q=S.ps[1],ox=Math.round(q.x),oz=Math.round(q.z),b=S.b,B=S.boss,L=S.land,full=++seq%2===0,A=L.av,close=(o,r=64)=>Math.abs(o.x-ox)<r&&Math.abs(o.z-oz)<r;
    const head={g:game,n:seq,c:r3(clk),t:r2(S.t),m:S.mode==='dead'?1:0,by:S.deadBy||'',o:[ox,oz],k:S.kills,xp:[S.ps[0].lvl,r1(S.ps[0].xp),S.ps[0].next,S.pend],s:[r2(S.storm),r1(S.roar),r1(S.beatT),r1(S.curse)],al:S.alert?1:0,
      b:[r2(b.x),r2(b.z),Math.round(b.hp),b.max,r1(b.fuel),r3(b.ph),r2(b.spd),r3(b.yaw),r2(b.roarT),r2(b.hurtT)],
      p:S.ps.map(p=>[r2(p.x),r2(p.z),r2(p.fx),r2(p.fz),r1(p.hp),p.max,r1(p.warm),r2(Math.max(0,p.dash)),r2(p.dashCd),r2(p.dashMax||1.5),p.logs,r2(p.hurtT),p.moving?1:0,r2(p.ph||0),p.cold?1:0,r1(p.down),r2(p.rez),r2(Math.max(0,p.inv)),p.wade?1:0,WP(p)]),
      hd:S.ps.map(p=>p.hounds.map(h=>[r2(h.x),r2(h.z),r2(h.yaw),r2(h.ph%TAU)])),
      hz:S.hz.map(h=>[HK.indexOf(h.k),r1(h.x),r1(h.z),r2(h.r||0),r2(h.t),r2(h.dur||0),r3(h.a||0),h.len||0,h.w||0,h.spd||0,h.max||0]),
      fk:S.folk.map(f=>[f.name,f.role,r2(f.x),r2(f.z),r2(f.yaw||0),f.st,r2(f.t),r2(f.ph%TAU),f.mv?1:0,r1(f.left||0)]),
      ld:[L.pools.map(p=>[r1(p.x),r1(p.z),r2(p.r),r2(p.t),p.life]),L.bells.map(p=>[r1(p.x),r1(p.z),p.st,r2(p.hold),r2(p.sw)]),A?[r1(A.x),r1(A.z),r1(A.w),r2(A.t),A.warn]:0,S.way?[S.way.id,r2(S.way.x),r2(S.way.z),S.way.st,r2(S.way.h),S.way.n,r1(S.way.t)]:0],
      bo:B?[B.id,Math.round(B.hp),Math.round(B.max),r2(B.x),r2(B.z),r2(B.y),r3(B.yaw),B.st,B.mv||0,r2(B.arm||0),r2(B.dying),B.parts.map(e=>[r2(e.x),r2(e.z),r2(e.y||0),r2(e.flash),e.r]),(B.hands||[]).map(h=>[r2(h.x),r2(h.z),r2(h.y)])]:0,
      e:ev,sh:r2(shake)};
    ev=[];snd.clear();shake=0;const js=enc.encode(JSON.stringify(head));dv.setUint32(0,js.length);u8.set(js,4);let o=4+js.length;
    const i16=v=>{dv.setInt16(o,clamp(Math.round(v),-32768,32767));o+=2},i8=v=>{dv.setInt8(o,clamp(Math.round(v),-127,127));o++},b8=v=>{u8[o++]=clamp(Math.round(v),0,255)},u16=v=>{dv.setUint16(o,v);o+=2};
    const id=e=>e.nid||(e.nid=(ids=ids%65535+1)),ang=a=>((a%TAU+TAU)%TAU)/TAU*255;
    const list=(l,w)=>{const at=o;o+=2;let n=0;for(const e of l){if(e.dead||!close(e)||n>700)continue;n++;w(e)}dv.setUint16(at,n)};
    list(S.en.filter(e=>!e.part),e=>{u16(id(e));b8(e.k|(e.elite?8:0)|(e.mv?16:0)|(e.stun>.3?32:0)|((e.st|0)&3)<<6);b8((e.ward>0?1:0)|(S.alert&&S.t-e.bite<2?2:0)|(clamp(Math.round(e.flash*40),0,63)<<2));i16((e.x-ox)*100);i16((e.z-oz)*100);b8(ang(e.yaw));b8(e.scale*100)});
    list(S.pr,e=>{b8((e.coal?1:0)|(e.arc?2:0)|(e.star?4:0)|(e.big?8:0)|(e.src==='folk'?16:0)|(e.bond||0)<<5);i16((e.x-ox)*100);i16((e.z-oz)*100);b8(e.y*5);i8(e.vx*3);i8(e.vz*3);i8((e.vy||0)*3);b8(e.blast*10)});
    list(S.es,e=>{i16((e.x-ox)*100);i16((e.z-oz)*100);i8(e.vx*8);i8(e.vz*8);b8((e.turn||0)*100)});
    b8(full?1:0);if(full){list(S.items,e=>{u16(id(e));b8(['gem','log','heart','chest'].indexOf(e.k));i16((e.x-ox)*100);i16((e.z-oz)*100);b8(e.k==='gem'?Math.log2(1+e.v)*20:0)});
      list(S.fires,e=>{i16((e.x-ox)*100);i16((e.z-oz)*100);b8(e.r*20);b8(255*clamp(Math.min((e.life-e.t)*2,e.t*6),0,1))})}
    N.size=Math.max(N.size||0,o);N.sent=(N.sent||0)+o;return buf.slice(0,o);
  }

  // ---- guest: turning snapshots back into a world ----
  const KIND=['gem','log','heart','chest'],NF=FOES.length;
  function unpack(data){
    const v=new DataView(data),n=v.getUint32(0),h=read(dec.decode(new Uint8Array(data,4,n)));if(h.g!==game||!(h.c>minC))return;let o=4+n;const[ox,oz]=h.o,i16=()=>{o+=2;return v.getInt16(o-2)},i8=()=>v.getInt8(o++),b8=()=>v.getUint8(o++),u16=()=>{o+=2;return v.getUint16(o-2)},many=f=>{const l=[];for(let k=u16();k>0;k--)l.push(f());return l};
    const s={c:h.c,n:h.n,h,en:new Map()};
    many(()=>{const id=u16(),f=b8(),g=b8();s.en.set(id,{id,k:(f&7)%NF,elite:!!(f&8),mv:f&16?1:0,stun:f&32?1:0,st:f>>6,ward:g&1,bite:g&2,flash:(g>>2)/40,x:ox+i16()/100,z:oz+i16()/100,yaw:b8()/255*TAU,scale:b8()/100})});
    s.pr=many(()=>{const f=b8();return{coal:!!(f&1),arc:!!(f&2),star:!!(f&4),big:!!(f&8),src:f&16?'folk':'',bond:f>>5,x:ox+i16()/100,z:oz+i16()/100,y:b8()/5,vx:i8()/3,vz:i8()/3,vy:i8()/3,blast:b8()/10}});
    s.es=many(()=>({x:ox+i16()/100,z:oz+i16()/100,vx:i8()/8,vz:i8()/8,turn:b8()/100}));
    if(b8()){s.items=many(()=>({id:u16(),k:KIND[b8()&3],x:ox+i16()/100,z:oz+i16()/100,v:Math.pow(2,b8()/20)-1}));s.fires=many(()=>({x:ox+i16()/100,z:oz+i16()/100,r:b8()/20,a:b8()/255}))}
    // keep them in order; late ones still carry sounds and sparks
    let i=snaps.length;while(i&&snaps[i-1].n>s.n)i--;if(i&&snaps[i-1].n===s.n)return;snaps.splice(i,0,s);if(snaps.length>40)snaps.shift();
    if(i===snaps.length-1){const e=s.c-est;est=Math.abs(e)>.4?s.c:est+e*.12;lastSnap=now();
      if(s.items){const seen=new Set();for(const q of s.items){seen.add(q.id);const t=things.get(q.id);if(t&&t.k===q.k){t.tx=q.x;t.tz=q.z;t.v=q.v}else things.set(q.id,{...q,tx:q.x,tz:q.z,t:1})}for(const id of things.keys())if(!seen.has(id))things.delete(id);S.fires=s.fires.map(f=>({x:f.x,z:f.z,r:f.r,life:1,t:1-f.a/2}))}}
  }
  const swing=(a,b,k)=>{let q=b-a;q-=Math.round(q/TAU)*TAU;return a+q*k};
  const SHOW={burst:a=>{a[3]=Math.min(60,a[3])},snow:a=>{a[2]=Math.min(60,a[2])},ring:1,glow:1,seg:1,zig:1,num:1,ice:1,toss:1,thud:1,flash:1};
  function play(e){const[k,...a]=e;if(k==='snd'){if(SOUNDS.includes(a[0]))Snd[a[0]](...a.slice(1));return}if(k==='chop'){World.near(num(a[0]),num(a[1]),1.5,o=>{if(o.k==='ember')o.shake=1});return}if(!has(SHOW,k))return;if(typeof SHOW[k]==='function')SHOW[k](a);FX[k](...a)}
  function guest(dt){
    const stale=(now()-lastSnap)/1000,live=S.mode==='play'||S.mode==='dead';N.slow=live&&!R.cine&&stale>1;
    if(live&&stale<.35)est+=dt;if(!snaps.length||!live||R.cine){if(S.mode==='play')report(dt);return}
    const rt=est-.1,last=snaps[snaps.length-1],h=last.h,ahead=clamp(est+rtt+.05-last.c,0,.6),flow=clamp(est-last.c,0,.25);
    let B=snaps[0],A=B;for(const s of snaps){A=B;B=s;if(s.c>=rt)break}const k=B.c>A.c?clamp((rt-A.c)/(B.c-A.c),0,1.5):1,a=A.h,b=B.h,mix=(p,q)=>lerp(num(p,q),num(q),k);
    for(const s of snaps)if(!s.done&&(s.c<=rt||s===snaps[0]&&snaps.length>20)){s.done=true;for(const e of keep(s.h.e,Array.isArray))play(e);FX.shake(num(s.h.sh))}
    while(snaps.length>2&&snaps[1].c<rt-.15)snaps.shift();
    // numbers that need no smoothing
    S.t=num(h.t);S.kills=num(h.k);[S.ps[0].lvl,S.ps[0].xp,S.ps[0].next,S.pend]=h.xp.map(v=>num(v));[S.storm,S.roar,S.beatT,S.curse]=h.s.map(v=>num(v));S.alert=h.al?S.alert||{t:0}:null;if(h.m&&S.mode==='play'){S.mode='dead';S.deadT=0;S.deadBy=['p','c','b'].includes(h.by)?h.by:'b'}
    const bb=S.b;bb.x=mix(a.b[0],b.b[0]);bb.z=mix(a.b[1],b.b[1]);[bb.hp,bb.max,bb.fuel]=h.b.slice(2,5).map(v=>num(v));bb.ph=mix(a.b[5],b.b[5]);bb.spd=num(b.b[6]);bb.yaw=swing(num(a.b[7]),num(b.b[7]),k);bb.roarT=num(b.b[8]);bb.hurtT=num(b.b[9]);
    S.ps.forEach((p,i)=>{const n=h.p[i].map(v=>num(v)),q=a.p[i],w=b.p[i],me=i===S.me;[p.hp,p.max,p.warm]=[n[4],n[5],n[6]];p.logs=n[10];p.hurtT=n[11];p.cold=!!n[14];p.down=n[15];p.rez=n[16];p.wade=!!n[18];
      if(me){p.inv=Math.max(n[17],p.dash>0?.1:0);if(n[19]!==p.wp){p.wp=n[19];p.x=n[0];p.z=n[1];p.dash=0}}
      else{p.x=mix(q[0],w[0]);p.z=mix(q[1],w[1]);if(hyp(q[0]-w[0],q[1]-w[1])>9){p.x=num(w[0]);p.z=num(w[1])}p.fx=mix(q[2],w[2]);p.fz=mix(q[3],w[3]);p.dash=num(w[7]);p.dashCd=n[8];p.dashMax=n[9]||1.5;p.moving=!!w[12];p.ph=mix(q[13],w[13]);p.inv=n[17];if(p.dash>0)FX.p(p.x,1.2,p.z,0,1,0,.35,1.3,0xff9a50,{b:1.5})}
      const H1=b.hd[i]||[],H0=a.hd[i]||[];p.hounds=H1.map((v,j)=>{const u=H0[j]||v;return{x:mix(u[0],v[0]),z:mix(u[1],v[1]),yaw:swing(num(u[2]),num(v[2]),k),ph:swing(num(u[3]),num(v[3]),k)}});
      const rw=p.w.ring;if(rw){S.cur=i;const s=WEAPONS.ring.s(rw.l,rw.evo),ar=stat.area();S.cur=S.me;rw.a=(rw.a||0)+dt*s.spd;rw.pts=[];const add=(n,r,d)=>{for(let j=0;j<n;j++){const q=rw.a*d+j/n*TAU;rw.pts.push([p.x+Math.cos(q)*r,p.z+Math.sin(q)*r])}};if(!(p.down>0)){add(s.n,s.r*ar,1);if(rw.evo)add(s.n,s.r*ar*1.75,-1)}}
      p.tree=null;let td=3;World.near(p.x,p.z,3,o=>{if(o.k==='ember'){const d=hyp(o.x-p.x,o.z-p.z);if(d<td){td=d;p.tree=o}}})});
    // the crowd
    S.en=[];const seen=new Set();for(const[id,q]of B.en){seen.add(id);const u=A.en.get(id)||q,far=hyp(u.x-q.x,u.z-q.z)>12;let e=foes.get(id);if(!e||e.k!==q.k){e={born:0,t:rtt*9+id%3,ph:id,bite:-9};foes.set(id,e)}
      const x=far?q.x:lerp(u.x,q.x,k),z=far?q.z:lerp(u.z,q.z,k),v=e.x===undefined?0:Math.min(1,hyp(x-e.x,z-e.z));e.x=x;e.z=z;e.k=q.k;e.ph+=q.mv?v*1.7:0;e.born+=dt;e.t+=dt;e.yaw=swing(u.yaw,q.yaw,Math.min(1,k));e.scale=q.scale;e.elite=q.elite;e.r=FOES[q.k].r*(q.elite?1.7:1);e.mv=q.mv;e.stun=q.stun;e.st=q.st;e.ward=q.ward;e.flash=q.flash;if(q.bite)e.bite=S.t;S.en.push(e)}
    for(const id of foes.keys())if(!seen.has(id))foes.delete(id);
    // things that fly straight are drawn where they are by now, not where they were
    S.pr=last.pr.map(q=>({...q,x:q.x+q.vx*flow,z:q.z+q.vz*flow,y:Math.max(.3,q.y+(q.coal||q.arc?q.vy*flow:0)),blast:BKIND[q.bond]==='halo'?Math.max(.1,q.blast+q.vy*flow):q.blast}));S.es=last.es.map(q=>({...q,x:q.x+q.vx*ahead,z:q.z+q.vz*ahead}));
    for(const q of S.pr)if(q.bond)Bonds.sparks(q,dt);else if(q.coal)FX.p(q.x,q.y+.5,q.z,(Math.random()-.5)*2,2,(Math.random()-.5)*2,.5,1.3,0xff8a45,{b:2});else if(q.arc)FX.p(q.x,q.y,q.z,0,1,0,.5,1.5,0xff8a45,{b:2});else if(Math.random()<.6)FX.p(q.x,q.y,q.z,0,.6,0,.28,.42,0xff9a50,{b:2});
    S.items=[...things.values()];const g=1-Math.exp(-dt*16);for(const i of S.items){i.x=lerp(i.x,i.tx,g);i.z=lerp(i.z,i.tz,g)}
    for(const f of S.fires)if(Math.random()<dt*7*f.r)FX.p(f.x+(Math.random()-.5)*f.r*1.6,H(f.x,f.z)+.3,f.z+(Math.random()-.5)*f.r*1.6,0,2.5+Math.random()*2,0,.6,.7,0xff8a45,{b:2});
    // danger shapes run ahead by one round trip, so leaving before they fill is always in time
    S.hz=h.hz.map(q=>{const[t,x,z,r,at,dur,an,len,w,spd,max]=q.map(v=>num(v)),o={k:HK[t]||'disc',x,z,r,t:at+ahead,dur:dur||1,a:an,len,w,spd,max};if(o.k==='wave')o.r=o.t*spd;return o}).filter(o=>o.k==='wave'?o.r<=o.max:o.t<=o.dur);
    S.folk=keep(b.fk,q=>FOLK.includes(q[0])&&has(TRADES,q[1])).map(q=>{const u=keep(a.fk,w=>w[0]===q[0])[0]||q;return{name:q[0],role:q[1],x:mix(u[2],q[2]),z:mix(u[3],q[3]),yaw:swing(num(u[4]),num(q[4]),k),st:num(q[5]),t:num(q[6]),ph:swing(num(u[7]),num(q[7]),k),mv:!!q[8],left:num(q[9])}});
    const L=S.land,[pl,be,av,wy]=h.ld;S.way=wy&&has(EVENTS,wy[0])?{id:wy[0],x:num(wy[1]),z:num(wy[2]),st:num(wy[3]),h:num(wy[4]),n:num(wy[5]),t:num(wy[6])}:null;L.pools=pl.map(q=>{const[x,z,r,t,life]=q.map(v=>num(v));return{x,z,r,t:t+ahead,life,open:r*.9*Math.min(1,(t+ahead)*5)*clamp((life-t)*.8,0,1)}});L.bells=be.map(q=>({x:num(q[0]),z:num(q[1]),st:num(q[2]),hold:num(q[3]),sw:num(q[4])}));
    L.av=av?{x:num(av[0]),z:num(av[1]),w:num(av[2]),t:num(av[3])+ahead,warn:num(av[4])}:null;if(L.av){const v=L.av;v.f=v.z-50+(v.t-v.warn)*34;if(v.t>v.warn)FX.shake(dt*1.2)}
    const bo=h.bo;if(!bo)S.boss=null;else if(has(BOSSES,bo[0])){if(!S.boss||S.boss.id!==bo[0]){quiet=true;try{startBoss(bo[0])}finally{quiet=false}}
      const T=S.boss,p=a.bo&&a.bo[0]===bo[0]?a.bo:bo,q=b.bo&&b.bo[0]===bo[0]?b.bo:bo;T.hp=num(bo[1]);T.max=num(bo[2],1);T.x=mix(p[3],q[3]);T.z=mix(p[4],q[4]);T.y=mix(p[5],q[5]);T.yaw=swing(num(p[6]),num(q[6]),k);T.st=q[7];T.mv=num(q[8]);T.arm=mix(p[9],q[9]);T.dying=num(q[10]);
      T.parts.forEach((e,i)=>{const u=p[11][i],w=q[11][i];if(!u||!w)return;e.x=mix(u[0],w[0]);e.z=mix(u[1],w[1]);e.y=mix(u[2],w[2]);e.flash=num(w[3])});if(T.trail)for(let i=0;i<T.parts.length;i++){const e=T.parts[i];T.trail[i*8]=[e.x,e.y,e.z]}
      if(T.hands)T.hands.forEach((e,i)=>{const u=p[12][i],w=q[12][i];if(u&&w){e.x=mix(u[0],w[0]);e.z=mix(u[1],w[1]);e.y=mix(u[2],w[2])}});if(!T.dying)S.en.push(...T.parts)}
    // our own feet
    const me=S.ps[S.me];S.cur=S.me;me.dashCd=Math.max(-1,me.dashCd);if(S.mode==='play'&&!(me.down>0)){walk(dt,inp);const v=S.land.av;if(v&&v.t>v.warn&&me.dash<=0&&Math.abs(me.x-v.x)<v.w&&me.z<v.f+1&&me.z>v.f-7&&!sheltered(me))me.z+=dt*17}else{inp.dash=false;me.moving=false}
    report(dt);
  }
  function report(dt){inT-=dt;if(inT>0)return;inT=.03;const p=S.ps[S.me];dart(JSON.stringify({k:'in',g:game,n:++seq,x:r2(p.x),z:r2(p.z),fx:r2(p.fx),fz:r2(p.fz),m:p.moving?1:0,d:S.dashes,w:p.wp||0}))}

  addEventListener('pagehide',()=>{if(peer)try{peer.destroy()}catch{}});
  const N={
    view:'home',msg:'',lag:null,opts:null,can:typeof RTCPeerConnection!=='undefined'&&!/claude/.test(location.hostname),
    get code(){return code},get role(){return role},get mate(){return mate},get mine(){return mine},get linked(){return open&&!!mate},get rtt(){return rtt},get lost(){return lost},get scenes(){return scenes},get stats(){return{rtt,est,clk,snaps:snaps.length,open,lost,game,deal,picks:[...picks],fast:fast&&fast.readyState}},
    link:()=>location.href.replace(/#.*/,'')+'#join-'+code,
    host,join,start,leave,alone,end,dealOut,pick,chop,follow,guest,hostStep,push,sign,see,record,drop,
    retry(){tries=0;UI.lost('guest',false);dial()},
    to(i,fn){if(S.net!=='host')return fn();const o=only;only=i;try{fn()}finally{only=o}},
    // a message worded for each player
    tell(f,d){UI.say(f(S.me),d)},
    tellBoth(f,d){if(S.net!=='host')return UI.say(f(0),d);deep++;try{UI.say(f(0),d)}finally{deep--}send({k:'say',a:[f(1),d]})},
    roar(){if(S.net==='guest')send({k:'roar'});else wantRoar=true},
    path(i,done){send(done?{k:'path',i,c:clk}:{k:'path',i,...(i===undefined?{meta:meta()}:{})})},road(i){send({k:'road',i})},took(i,s){send({k:'road',i,s,c:clk})},fork(o){send({k:'fork',opts:o,meta:meta()})},endless(){send({k:'endless',c:clk})},thaw(){send({k:'thaw',c:clk})},over(won,quit){send({k:'over',won,quit,sum:sum()})},
    // may this side pause or resume right now? The guest always asks the host.
    askPause(on,who){if(S.net==='guest'){send({k:'pause',on});return false}if(!on&&S.mode==='pause'){if(lost)return false;if(document.hidden){send({k:'note',t:'Player 1 has the game in the background. It will carry on when they return.'});return false}if(away){UI.note('Player 2 has the game in the background. It will carry on when they return.');return false}}return true},
    skip(id){send({k:'skip',id})},fell(s){send({k:'down',s,c:clk})},
    away(on){if(S.net==='guest')send({k:'away',on})},get idle(){return document.hidden||away},
  };
  return N;
})();
