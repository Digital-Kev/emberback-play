// Saved runs, the opening lessons, and the deeds that unlock heroes.
const RUNKEYS=['week','seed','bearer','t','kills','bank','saved','lost','routes','seenRoutes','pas','bb','region','bossDone','roar','dmgBy','revive','bonus','pend','relic','hushed','level','oaths','daily','relicN','ways','steed','tale','friend','fed','roars','log','path','thaw','thawed','won','wonT','wonK','paid','cin','counted'];
const Run={
  // the daily journey and the weekly challenge are kept apart, so they never replace the main one
  get slot(){return S&&S.week?'weekly':S&&S.daily?'daily':'run'},
  // a shared journey from another day is not kept
  save(){if(S.daily&&S.daily!==Cal().today())return;S.cur=0;const o={v:1,p:{},b:{},w:{},items:[]};for(const k of RUNKEYS)o[k]=S[k];for(const k of['hp','max','logs','lvl','xp','next','tal','gold'])o.p[k]=S.p[k];for(const k of['x','hp','max','fuel'])o.b[k]=S.b[k];
    for(const k in S.w)o.w[k]={l:S.w[k].l,evo:S.w[k].evo};o.bond=Object.keys(S.bond);if(S.co){const q=S.ps[1];o.p2={bond:Object.keys(q.bond),bearer:q.bearer,pas:q.pas,hp:q.down>0?q.max*.5:q.hp,max:q.max,logs:q.logs,tal:q.tal,gold:q.gold,w:Object.fromEntries(Object.entries(q.w).map(([k,w])=>[k,{l:w.l,evo:w.evo}]))}}for(const i of S.items)if(i.k==='gem')o.bank+=i.v;else o.items.push({k:i.k,x:i.x,z:i.z,t:0});Store.set(Run.slot,o)},
  // the name of the land or road a save stands in
  where:o=>o.thaw?REGIONS[4].name:ROUTES[o.routes[o.region].id].name,
  peek(slot='run'){const o=Store.get(slot,null);return o&&o.v===1&&BEARERS[o.bearer]&&(!o.p2||BEARERS[o.p2.bearer])&&REGIONS[o.region]&&o.region>0&&(o.thaw?o.region===4:o.region<4&&(o.routes||[])[o.region])&&(o.routes||[]).every(r=>!r||ROUTES[r.id])&&(slot!=='daily'||o.daily===Daily.today())&&(slot!=='weekly'||o.daily===Weekly.today()&&Object.hasOwn(WEEKS,o.week||''))?o:null},
  // only the journey that wrote the save may end it
  end(){const o=Store.get(Run.slot,null);if(o&&S&&o.seed===S.seed)Store.set(Run.slot,null)},
  load(slot='run'){const o=Run.peek(slot);if(!o)return false;o.oaths=Object.keys(OATHS).filter(k=>Array.isArray(o.oaths)&&o.oaths.includes(k));o.daily=slot==='run'?null:o.daily;o.week=slot==='weekly'?o.week:'';newRun(o.bearer,false,o.p2&&o.p2.bearer,null,o.level,o.oaths,o.daily,[],o.steed,o.week);for(const k of RUNKEYS)if(o[k]!==undefined)S[k]=o[k];if(!Object.hasOwn(STEEDS,S.steed))S.steed='ember';S.road=Wayside.plan(S.seed);if(!LEVELS[S.level])S.level='normal';S.log=Report.clean(S.log);if(!Object.hasOwn(PATHS,S.path))S.path='';Object.assign(S.p,o.p);Object.assign(S.b,o.b);
    S.w={};for(const k in o.w)S.w[k]={l:o.w[k].l,evo:o.w[k].evo,cd:.3};const tied=l=>Object.fromEntries((Array.isArray(l)?l:[]).filter(k=>Object.hasOwn(BONDS,k)).map(k=>[k,{cd:1}]));S.bond=tied(o.bond);S.items=o.items;rnd=mulberry(o.seed+o.region*977);World.cache.clear();recrew();
    S.b.z=pathZ(S.b.x);S.p.x=S.b.x+4;S.p.z=S.b.z+10;S.p.inv=2;if(o.p2){const q=S.ps[1];Object.assign(q,o.p2);q.bond=tied(o.p2.bond);q.w={};for(const k in o.p2.w)q.w[k]={...o.p2.w[k],cd:.3};q.x=S.b.x-2;q.z=S.b.z+12;q.inv=2}S.elite=50*mod('eliteT');S.swarmT=30;S.eventT=8;S.stormT=60*mod('stormT');S.coach=false;if(S.thaw)Object.assign(S,{stormT:1e9,elite:45,swarmT:25,eventT:10,thawed:false});return true},
};
// Lessons appear one at a time, when they matter, and are never repeated once learned.
const LESSONS=[
  {id:'move',txt:()=>shared()?`Player 1 moves with ${Keys.walk}, player 2 with the arrow keys`:useTouch?'Drag anywhere to move':`Move with ${Keys.walk}`,ok:()=>S.moved>14},
  {id:'shards',txt:()=>'Your weapon fires on its own. Walk over the green shards to grow stronger',ok:()=>S.gems>=4},
  {id:'wood',txt:()=>'Stand by a glowing tree to chop it. Away from the beast you slowly freeze',ok:()=>S.ps.some(p=>p.logs>=3)||S.fed>0},
  {id:'feed',txt:()=>'Carry the wood back to the beast to feed the fire',ok:()=>S.fed>=2},
  {id:'folk',when:()=>S.folk.length>0,txt:()=>S.folk.some(f=>f.st===1)?'Lead them back to the beast':'Someone is stranded. Follow the gold arrow and stand in their circle',ok:()=>S.saved.length>0},
  {id:'roar',when:()=>S.roar>=100&&!sworn('hush'),txt:()=>useTouch?'The beast is ready. Tap Roar to flatten everything near it':`The beast is ready. Press ${Keys.kbd('roar')}${shared()?' or <kbd>/</kbd>':''} and it flattens everything near it`,ok:()=>S.roars>0},
  {id:'dash',when:()=>S.t>25&&!sworn('still'),txt:()=>shared()?`Dash through danger: ${Keys.kbd('dash')} for player 1, <kbd>Enter</kbd> for player 2`:useTouch?'Tap Dash to slip through danger unhurt':`Press ${Keys.kbd('dash')} to dash through danger unhurt`,ok:()=>S.dashes>0||S.t>150},
];
const Coach={
  known:new Set(Store.get('taught',[])),
  get on(){return LESSONS.some(l=>!this.known.has(l.id))},
  now(){if(!S.coach||S.t<3.5||S.boss)return null;for(const l of LESSONS){if(this.known.has(l.id))continue;if(l.ok()){this.known.add(l.id);if(!Dbg.bot)Store.set('taught',[...this.known]);Snd.ui();continue}if(!l.when||l.when())return l}return null},
  reset(on){this.known=new Set(on?[]:LESSONS.map(l=>l.id));Store.set('taught',[...this.known]);if(S)S.coach=on&&S.region===0},
};
// What ended a journey, and the one thing most worth changing next time.
const Fate={
  // late blows weigh more, so this describes the final stretch and not the whole journey. No name means the great foe of the land.
  note(side,by,d){const o=S.harm[side],k=by||(S.boss?S.boss.id:REGIONS[S.region].boss);Report.harm(side,k,d);o[k]=(o[k]||0)+d*Math.exp(Math.min(700,S.t/25))},
  // a short key, so an online guest can be told the same thing
  judge(who){const side=who==='b'?'b':'p',l=Object.entries(S.harm[side]).sort((a,b)=>b[1]-a[1]);let k=who==='c'?'cold':l[0]?l[0][0]:'';if(k==='cold')k=S.gale?'gale':S.b.fuel<30?'dim':'cold';return k&&side+':'+k},
  NAMES:{shade:'Shades',wolf:'Ice wolves',gnawer:'Gnawers',weeper:'Weepers',burster:'Bursters',brute:'Brutes',drift:'Snowdrifts',warden:'Wardens',great:'A great one'},
  FOE:{shade:'Keep walking, so they trail behind you in a line instead of closing in.',wolf:'When they crouch, step sideways or dash. They leap in a straight line.',gnawer:'Clear them off the beast first. They fall quickly.',weeper:'Step between their orbs, and walk towards them to make them back away.',burster:'Fell them at a distance, and stay clear of the shape they leave.',brute:'Leave the magenta circle, then come back while they recover.',drift:'Give yourself room before you finish them, because each breaks into three shades.',warden:'Bring them down first. They shield every other foe in the violet ring.',great:'Fight it close to the beast, where your people can help, and save the roar for it.'},
  BOSS:{stag:'Step out of the charge lane as soon as it shows, and keep moving while ice spikes follow your feet.',wyrm:'Keep walking when she dives, because she bursts up beneath you.',king:'Leave the circle first, then dash through the ring that rolls out of it.',night:'Change direction often. Its hands come down where you are heading.',thaw:'Stand between its lanes, and walk back into the firelight when it calls the cold.'},
  OWN:{
    'p:cold':['The cold did most of the harm.','Head back to the firelight when your warmth is half gone. Carrying logs keeps you a little warmer.'],
    'p:dim':['The cold did most of the harm, because the fire was low.','The ring of light shrinks with the hearth. Bring wood before it falls below a third.'],
    'p:gale':['The whiteout froze you.','Warmth falls much faster in a whiteout. Stay inside the firelight until it passes.'],
    'p:ice':['Thin ice did most of the harm.','Leave the magenta circle before the ice opens. If you fall in, dash out at once.'],
    'p:snow':['An avalanche did most of the harm.','Get out of the marked lane, or stand close behind the beast on the side away from the mountain.'],
    'p:flood':['The floods did most of the harm.','Get out of the marked lane, or stand close behind the beast on the side away from the hills. The firelight dries you.'],
    'b:fuel':['The hearth went out, and the cold fire drained the beast.','Fetch wood once the hearth is below half. Trees are often further away than they look.'],
  },
  // [what happened, what to try], or nothing for a key it does not know
  // the same, without advice an oath rules out
  tip(key){const t=Fate.tell(key);if(!t)return t;let s=t[1];
    if(sworn('still'))s=key==='p:king'?'Leave the circle, then keep your distance. The ring that rolls out of it fades before it gets far.':s.replace(' or dash.','.').replace(' If you fall in, dash out at once.','');
    if(sworn('hush'))s=s.replace(/, and save the roar for [^.]*/,'');return[t[0],s]},
  tell(key){if(Fate.OWN[key])return Fate.OWN[key];const[side,k]=String(key||'').split(':'),own=o=>Object.prototype.hasOwnProperty.call(o,k),p=side==='p';if(!p&&side!=='b')return null;
    if(own(Fate.BOSS))return[`${bossOf(k).name} did most of the harm${p?'':' to the beast'}.`,p?Fate.BOSS[k]:'Every log you feed the hearth also mends the beast a little. Iron Plates soften the blows.'];
    if(own(Fate.NAMES))return[`${Fate.NAMES[k]} did most of the harm${p?'':' to the beast'}.`,p||k==='gnawer'?Fate.FOE[k]:'Foes turn on the beast when you are far from it. Stay closer, and save the roar for a crowd around it.'];return null},
};
// Records that unlock heroes. Kept as bests, so closing and continuing a journey can never count anything twice.
const Deeds={
  // journeys finished before this existed still count
  init(){const b=META.best,o=META.deeds=Object.assign({boss:0,folk:0},META.deeds);if(b){o.folk=Math.max(o.folk,b.folk||0);o.boss=Math.max(o.boss,b.won?4:REGIONS.findIndex(r=>r.name===b.region))}if(META.wins)o.boss=4;if(b&&b.won&&b.level==='hard')META.thaw=1},
  // heroes and beasts are earned in the same way
  of:id=>BEARERS[id]||STEEDS[id],
  open(id){const B=Deeds.of(id);return!!B&&(!B.need||META.deeds[B.need.k]>=B.need.n)},
  got(id){const q=Deeds.of(id).need;return Math.min(q.n,META.deeds[q.k])},
  // works the same alone, on a shared screen and for an online guest
  watch(){if(!S||S.demo||S.school)return;const o=META.deeds,boss=Math.max(S.region,Math.min(4,S.bossDone),S.won?4:0),folk=S.saved.length;if(boss<=o.boss&&folk<=o.folk)return;
    const shut=[...Object.keys(BEARERS),...Object.keys(STEEDS)].filter(k=>!Deeds.open(k));o.boss=Math.max(o.boss,boss);o.folk=Math.max(o.folk,folk);Store.set('meta',META);const l=shut.filter(Deeds.open);if(l.length){S.freed=[...(S.freed||[]),...l];S.cheer=[...(S.cheer||[]),...l]}},
};
Deeds.init();
// What playing a hero earns: another weapon to start with, two talents to choose between, and a golden mantle.
const Mastery={
  points:id=>META.mastery[id]||0,
  rank:(id,n=Mastery.points(id))=>RANKS.filter(r=>n>=r).length,
  // what the hero sets out with. w: the second weapon, t: which talent, m: the mantle
  kit(id){const r=Mastery.rank(id),k=META.kits[id]||{};return{w:r>0&&k.w?1:0,t:r>1?r>2&&k.t===2?2:1:0,m:r>3}},
  weapon:id=>BEARERS[id][Mastery.kit(id).w?'alt':'weapon'],
  // a kit from the other player's computer
  clean:o=>({w:o&&o.w===1?1:0,t:o&&(o.t===1||o.t===2)?o.t:0,m:!!(o&&o.m)}),
  choose(id,k,v){(META.kits[id]=META.kits[id]||{})[k]=v;Store.set('meta',META)},
  // 1 for each 100 m, 2 for each great foe and 4 for the dawn
  worth:()=>Math.max(0,Math.floor(Math.min(REGION_LEN*4,S.b.x)/100))+Math.min(4,S.bossDone)*2+(S.won?4:0),
  // once for each journey, for the heroes played on this computer
  earn(){const n=Mastery.worth(),l=S.net?[S.ps[S.me].bearer]:[...new Set(S.ps.map(p=>p.bearer))];return n?l.map(id=>{const from=Mastery.points(id);META.mastery[id]=from+n;return{id,n,from,to:from+n}}):[]},
};
// which calendar this journey belongs to
const Cal=()=>S.week?Weekly:Daily;
// One journey a day, the same for everyone whose calendar shows that date. Nothing is fetched: the date decides it all.
const Daily={
  today(d=new Date()){return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()},
  days:k=>Math.round(Date.UTC(k/1e4|0,(k/100|0)%100-1,k%100)/864e5),
  mix(l,n){const r=mulberry(n),a=[...l];for(let i=a.length;i-->1;){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},
  // each hero and each oath comes up once every six days
  of(key){const n=Daily.days(key),w=Math.floor(n/6),pick=(l,s)=>{const a=Daily.mix(l,w*7919+s),b=Daily.mix(l,(w-1)*7919+s);if(a[0]===b[5])[a[0],a[1]]=[a[1],a[0]];return a[n%6]};
    return{key,seed:Math.imul(n,48271)>>>1,bearer:pick(Object.keys(BEARERS),11),oath:pick(Object.keys(OATHS),500009)}},
  // three fixed pairs, one for each fork
  roads:(key,region)=>Daily.mix(Object.keys(ROUTES),Daily.of(key).seed+77).slice(region*2,region*2+2),
  name(key,year){return new Date(key/1e4|0,(key/100|0)%100-1,key%100).toLocaleDateString('en-GB',{day:'numeric',month:'long',...(year?{year:'numeric'}:{})})},
  get mine(){const o=META.daily;return o&&o.day===Daily.today()?o:null},
  // a day someone shared, if it is a real one that has already come. Clocks around the world differ by a day
  valid(k){const d=new Date(k/1e4|0,(k/100|0)%100-1,k%100);return k>=20260101&&Daily.today(d)===k&&Daily.days(k)<=Daily.days(Daily.today())+1},
  begin(key){if(key&&key!==Daily.today())return Daily.of(key);const d=Daily.of(Daily.today()),o=Daily.mine||{day:d.key,tries:0,score:0,at:0,won:false};o.tries++;META.daily=o;Store.set('meta',META);Store.set('daily',null);return d},
  score:()=>Math.round(Math.min(REGION_LEN*4,S.b.x)*5+S.bossDone*500+S.kills*2+S.saved.length*150+(S.won?2000+1000*Math.max(0,S.b.hp/S.b.max):0)),
  // true if this is the best of the day
  finish(score){const o=META.daily;if(!o||o.day!==S.daily||score<=o.score)return false;Object.assign(o,{score,won:!!S.won,at:S.region});return true},
  text(o){const d=Daily.of(o.day),n=o.won?4:o.at;return`Emberback daily journey, ${Daily.name(o.day,1)}\n${BEARERS[d.bearer].name}, oath of ${OATHS[d.oath].name}\n${'\u{1F525}'.repeat(n)}${'\u2B1B'.repeat(4-n)} ${o.won?'Reached the dawn':'Reached '+REGIONS[o.at].name.replace(/^The/,'the')}\nScore ${o.score.toLocaleString('en-GB')}\n${SITE}#daily-${o.day}`},
};
// One challenge a week, from Monday to Sunday by the player's own calendar, the same for everyone. Its key is the Monday.
const Weekly={
  key:n=>{const d=new Date(n*864e5);return d.getUTCFullYear()*1e4+(d.getUTCMonth()+1)*100+d.getUTCDate()},
  // the first day of 1970 was a Thursday
  monday:k=>{const n=Daily.days(k);return Weekly.key(n-(n+3)%7)},
  today:()=>Weekly.monday(Daily.today()),
  // the rule, the hero and the beast take turns, each at its own pace
  of(key){const n=(Daily.days(key)+3)/7,turn=(l,s)=>{const c=Math.floor(n/l.length),a=Daily.mix(l,c*7919+s),b=Daily.mix(l,(c-1)*7919+s);if(a[0]===b.at(-1))[a[0],a[1]]=[a[1],a[0]];return a[n%l.length]};
    return{key,seed:Math.imul(n,69621)>>>1,week:turn(Object.keys(WEEKS),31),bearer:turn(Object.keys(BEARERS),47),steed:turn(Object.keys(STEEDS),59)}},
  roads:(key,region)=>Daily.mix(Object.keys(ROUTES),Weekly.of(key).seed+77).slice(region*2,region*2+2),
  name(key,year){return`${Daily.name(key)} to ${Daily.name(Weekly.key(Daily.days(key)+6),year)}`},
  get mine(){const o=META.weekly;return o&&o.day===Weekly.today()?o:null},
  valid:k=>Daily.valid(k)&&Weekly.monday(k)===k,
  begin(key){if(key&&key!==Weekly.today())return Weekly.of(key);const d=Weekly.of(Weekly.today()),o=Weekly.mine||{day:d.key,tries:0,score:0,at:0,won:false};o.tries++;META.weekly=o;Store.set('meta',META);Store.set('weekly',null);return d},
  finish(score){const o=META.weekly;if(!o||o.day!==S.daily||score<=o.score)return false;Object.assign(o,{score,won:!!S.won,at:S.region});return true},
  text(o){const d=Weekly.of(o.day),n=o.won?4:o.at;return`Emberback weekly challenge, ${Weekly.name(o.day,1)}\n${WEEKS[d.week].name}: ${WEEKS[d.week].desc}\n${BEARERS[d.bearer].name} with ${STEEDS[d.steed].name}\n${'\u{1F525}'.repeat(n)}${'\u2B1B'.repeat(4-n)} ${o.won?'Reached the dawn':'Reached '+REGIONS[o.at].name.replace(/^The/,'the')}\nScore ${o.score.toLocaleString('en-GB')}\n${SITE}#week-${o.day}`},
};
