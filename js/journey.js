// Saved runs, the opening lessons, and the deeds that unlock heroes.
const RUNKEYS=['seed','bearer','t','kills','bank','saved','lost','routes','seenRoutes','pas','bb','region','bossDone','roar','dmgBy','revive','bonus','pend','relic','hushed'];
const Run={
  save(){S.cur=0;const o={v:1,p:{},b:{},w:{},items:[]};for(const k of RUNKEYS)o[k]=S[k];for(const k of['hp','max','logs','lvl','xp','next'])o.p[k]=S.p[k];for(const k of['x','hp','max','fuel'])o.b[k]=S.b[k];
    for(const k in S.w)o.w[k]={l:S.w[k].l,evo:S.w[k].evo};if(S.co){const q=S.ps[1];o.p2={bearer:q.bearer,pas:q.pas,hp:q.down>0?q.max*.5:q.hp,max:q.max,logs:q.logs,w:Object.fromEntries(Object.entries(q.w).map(([k,w])=>[k,{l:w.l,evo:w.evo}]))}}for(const i of S.items)if(i.k==='gem')o.bank+=i.v;else o.items.push({k:i.k,x:i.x,z:i.z,t:0});Store.set('run',o)},
  peek(){const o=Store.get('run',null);return o&&o.v===1&&BEARERS[o.bearer]&&(!o.p2||BEARERS[o.p2.bearer])&&REGIONS[o.region]&&o.region>0&&(o.routes||[]).every(r=>!r||ROUTES[r.id])?o:null},
  // only the journey that wrote the save may end it
  end(){const o=Store.get('run',null);if(o&&S&&o.seed===S.seed)Store.set('run',null)},
  load(){const o=Run.peek();if(!o)return false;newRun(o.bearer,false,o.p2&&o.p2.bearer);for(const k of RUNKEYS)if(o[k]!==undefined)S[k]=o[k];Object.assign(S.p,o.p);Object.assign(S.b,o.b);
    S.w={};for(const k in o.w)S.w[k]={l:o.w[k].l,evo:o.w[k].evo,cd:.3};S.items=o.items;rnd=mulberry(o.seed+o.region*977);World.cache.clear();recrew();
    S.b.z=pathZ(S.b.x);S.p.x=S.b.x+4;S.p.z=S.b.z+10;S.p.inv=2;if(o.p2){const q=S.ps[1];Object.assign(q,o.p2);q.w={};for(const k in o.p2.w)q.w[k]={...o.p2.w[k],cd:.3};q.x=S.b.x-2;q.z=S.b.z+12;q.inv=2}S.elite=50*mod('eliteT');S.swarmT=30;S.eventT=8;S.stormT=60*mod('stormT');S.coach=false;return true},
};
// Lessons appear one at a time, when they matter, and are never repeated once learned.
const LESSONS=[
  {id:'move',txt:()=>shared()?'Player 1 moves with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>, player 2 with the arrow keys':useTouch?'Drag anywhere to move':'Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>',ok:()=>S.moved>14},
  {id:'shards',txt:()=>'Your weapon fires on its own. Walk over the green shards to grow stronger',ok:()=>S.gems>=4},
  {id:'wood',txt:()=>'Stand by a glowing tree to chop it. Away from the beast you slowly freeze',ok:()=>S.ps.some(p=>p.logs>=3)||S.fed>0},
  {id:'feed',txt:()=>'Carry the wood back to the beast to feed the fire',ok:()=>S.fed>=2},
  {id:'folk',when:()=>S.folk.length>0,txt:()=>S.folk.some(f=>f.st===1)?'Lead them back to the beast':'Someone is stranded. Follow the gold arrow and stand in their circle',ok:()=>S.saved.length>0},
  {id:'roar',when:()=>S.roar>=100,txt:()=>useTouch?'The beast is ready. Tap Roar to flatten everything near it':`The beast is ready. Press <kbd>E</kbd>${shared()?' or <kbd>/</kbd>':''} and it flattens everything near it`,ok:()=>S.roars>0},
  {id:'dash',when:()=>S.t>25,txt:()=>shared()?'Dash through danger: <kbd>Space</kbd> for player 1, <kbd>Enter</kbd> for player 2':useTouch?'Tap Dash to slip through danger unhurt':'Press <kbd>Space</kbd> to dash through danger unhurt',ok:()=>S.dashes>0||S.t>150},
];
const Coach={
  known:new Set(Store.get('taught',[])),
  get on(){return LESSONS.some(l=>!this.known.has(l.id))},
  now(){if(!S.coach||S.t<3.5||S.boss)return null;for(const l of LESSONS){if(this.known.has(l.id))continue;if(l.ok()){this.known.add(l.id);if(!Dbg.bot)Store.set('taught',[...this.known]);Snd.ui();continue}if(!l.when||l.when())return l}return null},
  reset(on){this.known=new Set(on?[]:LESSONS.map(l=>l.id));Store.set('taught',[...this.known]);if(S)S.coach=on&&S.region===0},
};
// Records that unlock heroes. Kept as bests, so closing and continuing a journey can never count anything twice.
const Deeds={
  // journeys finished before this existed still count
  init(){const b=META.best,o=META.deeds=Object.assign({boss:0,folk:0},META.deeds);if(b){o.folk=Math.max(o.folk,b.folk||0);o.boss=Math.max(o.boss,b.won?4:REGIONS.findIndex(r=>r.name===b.region))}if(META.wins)o.boss=4},
  open(id){const B=BEARERS[id];return!!B&&(!B.need||META.deeds[B.need.k]>=B.need.n)},
  got(id){const q=BEARERS[id].need;return Math.min(q.n,META.deeds[q.k])},
  // works the same alone, on a shared screen and for an online guest
  watch(){if(!S||S.demo||S.school)return;const o=META.deeds,boss=Math.max(S.region,Math.min(4,S.bossDone),S.won?4:0),folk=S.saved.length;if(boss<=o.boss&&folk<=o.folk)return;
    const shut=Object.keys(BEARERS).filter(k=>!Deeds.open(k));o.boss=Math.max(o.boss,boss);o.folk=Math.max(o.folk,folk);Store.set('meta',META);const l=shut.filter(Deeds.open);if(l.length){S.freed=[...(S.freed||[]),...l];S.cheer=[...(S.cheer||[]),...l]}},
};
Deeds.init();
