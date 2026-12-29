// Two players on one screen. S.ps holds the players; S.p, S.w, S.pas, S.bond, S.hounds and S.bearer always mean the one at S.cur.
const PCOL=[0xffd890,0x7fd0ff],PCSS=['#ffd890','#9adcff'];
const REACH_X=60,REACH_Z=40; // how far apart two players may walk
function mkPlayer(bearer,x,z,k=META.keeps,frail=1,kit={}){const B=BEARERS[bearer],hp=Math.round((B.hp+(k.coat||0)*12)*frail);
  return{bearer,x,z,vx:0,vz:0,fx:1,fz:0,hp,max:hp,warm:100,inv:1,dash:0,dashCd:0,dx:0,dz:0,logs:0,lvl:1,xp:0,next:5,hurtT:0,chop:0,feedT:0,moving:0,trailT:0,cold:false,down:0,rez:0,tal:kit.t?bearer+kit.t:'',gold:!!kit.m,w:{[kit.w?B.alt:B.weapon]:{l:1,cd:.3,evo:false}},pas:{},bond:{},hounds:[]}}
function seat(s){for(const k of['w','pas','bond','hounds','bearer'])Object.defineProperty(s,k,{get(){return this.ps[this.cur][k]},set(v){this.ps[this.cur][k]=v}});
  Object.defineProperty(s,'p',{get(){return this.ps[this.cur]}});return s}
// does anyone carry this talent?
const gifted=k=>S.ps.some(p=>p.tal===k);
const upP=()=>S.ps.filter(p=>!(p.down>0));
// run fn once for each standing player, as that player
function eachP(fn){const c=S.cur;for(let i=0;i<S.ps.length;i++)if(!(S.ps[i].down>0)){S.cur=i;fn(S.ps[i],i)}S.cur=c}
function nearP(x,z){if(!S.co)return 0;let b=-1,bd=1e9;S.ps.forEach((p,i)=>{const d=hyp(p.x-x,p.z-z);if(!(p.down>0)&&d<bd){bd=d;b=i}});return Math.max(0,b)}
const randP=()=>S.co?S.ps.indexOf(upP()[rnd()*upP().length|0]||S.ps[0]):0;
// the point the camera and spawns gather around
function focus(){const l=S.co?upP():[S.ps[0]];if(l.length<2){const p=l[0]||S.ps[0];return{x:p.x,z:p.z,fx:p.fx,fz:p.fz,dx:0,dz:0}}const[a,b]=l;return{x:(a.x+b.x)/2,z:(a.z+b.z)/2,fx:0,fz:0,dx:Math.abs(a.x-b.x),dz:Math.abs(a.z-b.z)}}
// online, each player has a screen of their own: a solo camera, solo keys and no leash
const shared=()=>S.co&&!S.net,view=()=>{if(!S.net)return focus();const p=S.ps[S.me];return{x:p.x,z:p.z,fx:p.fx,fz:p.fz,dx:0,dz:0}};
function tether(p){if(!shared())return;const o=S.ps[1-S.cur];if(o.down>0)return;p.x=clamp(p.x,o.x-REACH_X,o.x+REACH_X);p.z=clamp(p.z,o.z-REACH_Z,o.z+REACH_Z)}
function goDown(p){const i=S.ps.indexOf(p);Report.mark('down','',i);p.down=25;p.rez=0;p.hp=0;p.dash=0;p.moving=0;for(const q of S.items)if(q.pull===i+1)q.pull=0;
  for(;p.logs>0;p.logs--)S.items.push({k:'log',x:p.x+(rnd()-.5)*3,z:p.z+(rnd()-.5)*3,t:0});
  Snd.warn();FX.shake(.6);Net.to(i,()=>FX.flash(Look.css,.3));if(S.net)Net.tellBoth(v=>v===i?'You are down. Your friend can help you up':`Player ${i+1} is down. Stand by them to help them up`,3.5);else UI.say(`Player ${i+1} is down. Stand by them to help them up`,3.5)}
function getUp(p,share){p.down=0;p.rez=0;p.hp=p.max*share;p.warm=Math.max(p.warm,80);p.inv=2.5;Snd.save();FX.ring(p.x,p.z,7,.6,PCOL[S.ps.indexOf(p)],.14);near(p.x,p.z,7,(e,d)=>{if(!e.part){e.kx+=(e.x-p.x)/(d||1)*20;e.kz+=(e.z-p.z)/(d||1)*20;e.stun=Math.max(e.stun,1)}})}
function helpUp(dt){if(!S.co)return;S.ps.forEach((p,i)=>{if(!(p.down>0))return;const o=S.ps[1-i];p.down-=dt;p.hurtT=0;
    if(!(o.down>0)&&hyp(o.x-p.x,o.z-p.z)<3.4)p.rez+=dt/2.2;else p.rez=Math.max(0,p.rez-dt*.3);
    if(p.rez>=1){getUp(p,.5);S.helped=(S.helped||0)+1;UI.say(`Player ${i+1} is back up`)}
    // nobody came: the beast fetches them, at a price
    else if(p.down<=0){p.x=S.b.x-3;p.z=S.b.z+7;p.wp=(p.wp||0)+1;p.nt=null;S.b.hp=Math.max(S.b.max*.1,S.b.hp-150);Report.harm('b','carry',150);S.b.hurtT=1;getUp(p,.4);UI.say(`The beast carried player ${i+1} home, and it hurt`)}})}
