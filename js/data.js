// Content tables. Everything tunable lives here.
const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, hyp=Math.hypot;
const REGION_LEN=300;
const REGIONS=[
  {name:'The Hollow Pines', ground:0x86b4bd, fog:0x4f8a94, top:0x123f50, hemi:0x9fd3d6, moon:0xd8f4ee, boss:'stag'},
  {name:'The Sleeping Sea', ground:0x8fc9c4, fog:0x69a9a8, top:0x17505c, hemi:0xb4ebe0, moon:0xe6fff4, boss:'wyrm'},
  {name:'The Drowned City', ground:0xa8a5b8, fog:0x8a7488, top:0x3a3550, hemi:0xe0bccb, moon:0xffe0dc, boss:'king'},
  {name:'The Last Mountain',ground:0x8ea3b8, fog:0x3f5a76, top:0x0f2238, hemi:0x9fbfe0, moon:0xdcecff, boss:'night'},
  // past the dawn. Opened by reaching the dawn on Hard, and entered from the end of a journey
  {name:'The Thawing Shore', ground:0x74944f, fog:0xb9d3cf, top:0x5f9fc4, hemi:0xeaf4dc, moon:0xffeec2, boss:'thaw'},
];
const BOSSES={
  stag:{name:'The Pale Stag',sub:'It has not slept since the sun went out',hp:2600,r:2.4},
  wyrm:{name:'Mother Under Ice',sub:'The sea froze. She did not',hp:6200,r:2.2},
  king:{name:'The Bell King',sub:'He still calls the drowned to prayer',hp:15500,r:2.6},
  night:{name:'The Long Night',sub:'It only wants the fire to rest',hp:42000,r:4},
  thaw:{name:'Old Winter',sub:'The last of the cold, and it does not want to go',hp:60000,r:3},
};
// On Hard each great foe has a second shape: another name, another look and one more attack.
const ALTS={
  stag:{name:'The Pale Herd',sub:'One stag. Three shadows',tint:[.62,.5,1.05]},
  wyrm:{name:'Mother of the Breaking Sea',sub:'She has come up through the road',tint:[2.1,1.02,.72]},
  king:{name:'The Drowned Choir',sub:'Every bell in the city answers him',tint:[.62,1.5,1.12]},
  night:{name:'The Eclipse',sub:'It has learned what your fire looks like',tint:[1.05,.42,.36]},
  thaw:{name:'Old Winter, Waking',sub:'It remembers the whole of the dark',tint:[.72,.62,1.25]},
};
const bossOf=(id,l=S&&S.level)=>l==='hard'&&ALTS[id]?{...BOSSES[id],...ALTS[id]}:BOSSES[id];
// How hard the journey is. Normal is the measure, so every number there is 1.
// harm: blows and freezing. cold: how fast warmth falls. burn: fuel used. tough: health of foes. chances: extra second winds. pay: cinders. rank: which finished journey counts as better
const LEVELS={
  gentle:{name:'Gentle',desc:'Softer blows, slower cold, and one second chance.',harm:.6,cold:.65,burn:.85,tough:.9,chances:1,pay:1,rank:.5},
  normal:{name:'Normal',desc:'The standard journey.',harm:1,cold:1,burn:1,tough:1,chances:0,pay:1,rank:1},
  hard:{name:'Hard',desc:'Harder blows, faster cold and tougher foes, for 50% more cinders.',harm:1.5,cold:1.25,burn:1.15,tough:1.3,chances:0,pay:1.5,rank:2},
};
// Handicaps chosen at camp. Each adds its pay to the cinders of the journey, and they stack.
const OATHS={
  still:{name:'Steady Feet',desc:'You cannot dash.',pay:.2},
  hush:{name:'Silent Beast',desc:'The beast never roars.',pay:.15},
  wound:{name:'Wounded Beast',desc:'The beast has 40% less health.',pay:.3,beast:.6},
  hunger:{name:'Hungry Fire',desc:'The hearth burns 30% faster.',pay:.2,burn:1.3},
  few:{name:'Light Pack',desc:'You carry three weapons, not five.',pay:.15,slots:3},
  frail:{name:'Thin Cloak',desc:'You have 40% less health.',pay:.35,health:.6},
};
// Every kind moves and threatens differently.
const FOES=[
  {id:'shade',  hp:11, spd:4.3, dmg:7,  r:.6, xp:1, mass:1},
  {id:'wolf',   hp:9,  spd:7.6, dmg:8,  r:.7, xp:1, mass:1},
  {id:'weeper', hp:18, spd:3.6, dmg:9,  r:.7, xp:2, mass:1},
  {id:'brute',  hp:95, spd:2.7, dmg:20, r:1.4,xp:7, mass:6},
  {id:'gnawer', hp:20, spd:5.4, dmg:5,  r:.7, xp:2, mass:1.4},
  {id:'burster',hp:14, spd:5.6, dmg:20, r:.7, xp:2, mass:1},
  {id:'warden', hp:55, spd:3.2, dmg:10, r:.8, xp:5, mass:2.5},
  {id:'drift',  hp:42, spd:3.4, dmg:12, r:1.1,xp:3, mass:3},
];
const F={shade:0,wolf:1,weeper:2,brute:3,gnawer:4,burster:5,warden:6,drift:7};
// [time s, foe, weight]
const WAVES=[[0,'shade',10],[25,'wolf',4],[60,'gnawer',3],[95,'weeper',2.5],[140,'burster',2.5],[185,'brute',1.3],[260,'drift',2.2],[330,'warden',.8]];

const WEAPONS={
  brand:{name:'Firebrand',desc:'Hurls seeking bolts at the nearest foe.',evo:'Sunfall Volley',evoDesc:'Bolts burst on impact.',pair:'might',
    s:(l,e)=>({dmg:9+l*3.2+(e?14:0),cd:.95-l*.06,n:1+(l>>1)+(e?2:0),pierce:l>3?1:0,blast:e?3.2:0})},
  ring:{name:'Lantern Ring',desc:'Lanterns circle you and scorch what they touch.',evo:'Crown of Lanterns',evoDesc:'A second, wider ring turns the other way.',pair:'reach',
    s:(l,e)=>({dmg:9+l*3.3+(e?12:0),n:1+Math.ceil(l*.7)+(e?2:0),r:3.4+l*.28,spd:2.5+l*.12})},
  coal:{name:'Skyfall Coals',desc:'Burning coals drop on crowds.',evo:'Falling Star',evoDesc:'Each coal is a star. The ground stays lit.',pair:'axe',
    s:(l,e)=>({dmg:22+l*8+(e?45:0),cd:2.7-l*.2,n:1+(l>>1),r:2.7+l*.22+(e?1.8:0)})},
  storm:{name:'Storm Antler',desc:'Lightning leaps from foe to foe.',evo:'Thunderhead',evoDesc:'Three storms strike at once.',pair:'haste',
    s:(l,e)=>({dmg:13+l*4.4+(e?14:0),cd:1.7-l*.13,jumps:2+l+(e?4:0),n:e?3:1})},
  pulse:{name:'Hearth Pulse',desc:'A wave of heat throws foes back.',evo:'Second Sun',evoDesc:'You burn without pause.',pair:'blood',
    s:(l,e)=>({dmg:15+l*6+(e?18:0),cd:(2.5-l*.17)*(e?.5:1),r:4.6+l*.5+(e?1.4:0)})},
  lance:{name:'Sunlance',desc:'A line of light pierces everything ahead.',evo:'Daybreak',evoDesc:'Light breaks in six directions.',pair:'stone',
    s:(l,e)=>({dmg:20+l*8+(e?16:0),cd:2.1-l*.15,n:e?6:l>3?2:1,len:17+l,w:1+l*.09})},
  hound:{name:'Ash Hounds',desc:'Loyal hounds of ash hunt beside you.',evo:'The Great Hunt',evoDesc:'The pack grows huge and never tires.',pair:'swift',
    s:(l,e)=>({dmg:9+l*3.4+(e?16:0),n:1+(l>>1)+(e?2:0),spd:13+l*.5+(e?4:0),cd:.42-l*.03})},
  trail:{name:'Burning Footsteps',desc:'Fire follows where you walk.',evo:'Wildfire Road',evoDesc:'The fire spreads wide and burns longer.',pair:'hide',
    s:(l,e)=>({dmg:8+l*3+(e?11:0),r:1.25+l*.12+(e?1:0),life:2.2+l*.3+(e?2:0)})},
};
// Two weapons that belong together. With both at level 6 they can join (see bonds.js).
// r: reach. life: seconds the attack lasts. line: said as it happens. clue: what the guide says until then
const BONDS={
  bird:{a:'brand',b:'coal',name:'The Firebird',desc:'A bird of fire hunts through the crowd and leaves the ground burning.',line:'Something in the fire has opened its wings',clue:'One is thrown and one falls. What if they learned to fly?',cd:4.2,dmg:62,r:2.6,life:3,spd:20},
  pillar:{a:'storm',b:'lance',name:'The White Storm',desc:'A pillar of lightning walks from foe to foe, holding all it touches.',line:'The sky has come down to walk with you',clue:'One leaps and one goes straight. Together they would stand still, and the sky would come to them.',cd:5,dmg:34,r:3.1,life:3.2},
  halo:{a:'ring',b:'pulse',name:'The Breathing Ring',desc:'A wall of fire rolls out from you, then rolls back, striking twice.',line:'The fire breathes when you do',clue:'One circles you and one leaves you. What if it came back?',cd:3.2,dmg:60,r:10,life:1.5},
  herd:{a:'hound',b:'trail',name:'The Burning Herd',desc:'Seven stags of fire run through the thickest crowd.',line:'The herd remembers the way',clue:'One runs and one burns. There were more of them once.',cd:4.6,dmg:78,r:1.6,life:1.7,spd:19,n:7},
};
const PASSIVES={
  might:{name:'Heavy Hand',desc:'+12% damage'},
  haste:{name:'Restless Heart',desc:'Weapons ready 8% sooner'},
  reach:{name:'Long Shadow',desc:'+10% area'},
  swift:{name:'Snowshoes',desc:'+7% speed, dash returns sooner'},
  hide:{name:'Bearskin',desc:'+20 health, blows land softer'},
  stone:{name:'Lodestone',desc:'+35% pickup range, +6% experience'},
  axe:{name:'Woodcutter',desc:'Chop faster, carry 2 more logs, logs burn longer'},
  blood:{name:'Warm Blood',desc:'Freeze 18% slower, heal slowly near the hearth'},
};
// Each gift is also built onto the beast's body, growing with its level (see makeBeast).
const BEASTS={
  tread:{name:'Thunder Tread',desc:'Each footfall sends a crushing shockwave'},
  mortar:{name:'Hearth Mortar',desc:'The hearth lobs burning stone at crowds'},
  thick:{name:'Iron Plates',desc:'Beast gains 200 health and takes 7% less harm'},
  deep:{name:'Great Hearth',desc:'Fire burns 14% slower and shines farther'},
  tower:{name:'Watchtower',desc:'A ballista picks off the strongest foe in sight'},
  drum:{name:'War Drum',desc:'Each beat slows foes and quickens your step near the beast'},
};
// The beasts that can carry the hearth. The first is the measure, so every number there is 1. All keep the deck at one height, so gear, fire and riders fit each of them.
// folk: how often people are found. xp: learning. stride: steps for each metre. feet: where they fall. helm, side: size of worn plates
const STEEDS={
  ember:{name:'the Woolly Beast',short:'Woolly Beast',desc:'Steady and strong. The measure of every road.',hp:1,spd:1,burn:1,folk:1,xp:1,tread:1,stride:.62,feet:[2.4,3.9,-4.4],head:[0,1.9,7],helm:1,side:1,leg:1,drumX:0},
  elk:{name:'the Long Elk',short:'Long Elk',desc:'Walks a quarter faster and you learn 20% more, but it has 35% less health.',hp:.65,spd:1.25,burn:1.08,folk:.9,xp:1.2,tread:.8,stride:.5,feet:[1.7,4.3,-4.6],head:[0,5.6,8.8],helm:.62,side:.78,leg:.72,drumX:-.5,need:{k:'boss',n:2,goal:'Defeat Mother Under Ice, the second great foe.'}},
  tortoise:{name:'the Old Tortoise',short:'Old Tortoise',desc:'60% more health, heavier steps, and room for far more people. It walks a fifth slower.',hp:1.6,spd:.8,burn:.9,folk:.6,xp:.92,tread:1.6,stride:.8,feet:[4.7,5,-5.2],head:[0,-1.6,9.6],helm:.8,side:1.36,leg:1.3,drumX:.9,need:{k:'folk',n:10,goal:'Have 10 rescued people aboard in one journey.'}},
};
// What the beast becomes after the second great foe, once in a journey. Numbers multiply, and any left out changes nothing.
// hp, spd, harm, burn and light are the beast's. step: the players' pace. roar: how fast it fills. fight: the one thing it does by itself (see beast in sim.js)
const PATHS={
  fortress:{name:'The Fortress',short:'Fortress',gain:'A quarter more health and 15% less harm. Foes that strike it are hurt and thrown back.',cost:'It walks 6% slower.',line:'Stone on every side',tip:'The safest choice, and a good one if gnawers and brutes keep reaching the beast.',hp:1.25,harm:.85,spd:.94},
  furnace:{name:'The Furnace',short:'Furnace',gain:'It breathes fire at the crowd every 4 seconds, and its light reaches 12% farther.',cost:'The hearth burns 15% faster.',line:'The fire has a mouth now',tip:'Strongest against crowds. Bring wood more often, or find woodcutters and Great Hearth.',burn:1.15,light:1.12},
  runner:{name:'The Runner',short:'Runner',gain:'It walks 10% faster and charges through crowds. You move 8% faster, and the roar fills 20% sooner.',cost:'Each great foe comes sooner, before you have grown as much.',line:'It has remembered how to run',tip:'Good when you are already strong, or when wood is short. Stay near it when it lowers its head to charge.',spd:1.1,step:1.08,roar:1.2},
};
const grown=k=>S&&S.path&&PATHS[S.path][k]||1;
const steed=()=>STEEDS[S&&S.steed]||STEEDS.ember;
const MAXW=6,MAXP=5,MAXB=4,SLOTW=5,SLOTP=6,SLOTB=4;
const BEARERS={
  hunter:{name:'The Hunter',weapon:'brand',alt:'trail',desc:'Quick on the snow. Starts with Firebrand.',hp:100,spd:1.1,col:0xe2553a},
  smith:{name:'The Smith',weapon:'pulse',alt:'coal',desc:'Hard to put down. Starts with Hearth Pulse.',hp:140,spd:.97,col:0xe8a33d},
  seer:{name:'The Seer',weapon:'storm',alt:'lance',desc:'Learns faster. Starts with Storm Antler.',hp:85,spd:1.02,xp:1.15,col:0xf2e6cf},
  // earned heroes. need: k is a record kept in Deeds (journey.js), n is how much of it
  lamp:{name:'The Lamplighter',weapon:'ring',alt:'storm',desc:'The cold bites 35% slower, and foes that get close are scorched. Starts with Lantern Ring.',hp:110,spd:1,cold:.65,col:0x3fa79a,need:{k:'boss',n:1,goal:'Defeat the Pale Stag, the first great foe.'}},
  keeper:{name:'The Houndkeeper',weapon:'hound',alt:'brand',desc:'Rescues people twice as fast. Starts with Ash Hounds.',hp:95,spd:1.06,rescue:2,col:0x9a6bb0,need:{k:'folk',n:8,goal:'Have 8 rescued people aboard in one journey.'}},
  dawn:{name:'The Dawnguard',weapon:'lance',alt:'pulse',desc:'The roar fills 25% faster. Starts with Sunlance.',hp:115,spd:.99,roar:1.25,col:0x3f6fc4,need:{k:'boss',n:3,goal:'Defeat the Bell King, the third great foe.'}},
};
// What a hero gains by being played. Points come from every journey, and only one talent is carried at a time.
// steps: points needed for the second weapon, the first talent, the second talent and the golden mantle
const RANKS=[10,30,60,100];
const TALENTS={
  hunter1:{name:'Long stride',desc:'Your dash returns 25% sooner.'},
  hunter2:{name:'Sparks at heel',desc:'Your dash leaves burning ground behind you.'},
  smith1:{name:'Field repairs',desc:'Each log you feed the hearth mends the beast three times as much.'},
  smith2:{name:'Tempered',desc:'Blows hurt 30% less while you are below half health.'},
  seer1:{name:'Far sight',desc:'You pick things up from 40% farther away.'},
  seer2:{name:'Clear eye',desc:'Your attacks strike for double damage twice as often.'},
  lamp1:{name:'Long wick',desc:'The firelight reaches 12% farther.'},
  lamp2:{name:'Lamp oil',desc:'You deal 12% more damage while you stand in the firelight.'},
  keeper1:{name:'Pack spirit',desc:'You deal 1.5% more damage for each person aboard.'},
  keeper2:{name:'Warm welcome',desc:'Each person you bring home restores 40 of your health.'},
  dawn1:{name:'Rallying cry',desc:'The roar restores 30% health and all warmth to every player.'},
  dawn2:{name:'Vanguard',desc:'You deal 20% more damage to great foes and great ones.'},
};
const KEEPS={
  coat:{name:'Mended coat',desc:'+12 health',max:5,cost:40},
  whet:{name:'Whetstone',desc:'+5% damage',max:5,cost:50},
  tinder:{name:'Dry tinder',desc:'Logs give 6% more fuel',max:4,cost:45},
  charm:{name:'Bone charm',desc:'+5% experience',max:4,cost:55},
  salt:{name:'Beast salt',desc:'+100 beast health',max:4,cost:45},
  second:{name:'Second wind',desc:'Rise once from death',max:1,cost:260},
};
// Rescued people each bring a trade. n = how many of that trade are aboard.
const TRADES={
  archer:{name:'archer',desc:'Looses heavy arrows from the beast',col:0xb5533e},
  healer:{name:'healer',desc:'Mends you while you stand in the firelight',col:0xf0ead8},
  woodcutter:{name:'woodcutter',desc:'Throws spare logs on the hearth',col:0x4f8a5b},
  smith:{name:'smith',desc:'Sharpens your weapons: +5% damage',col:0x3d4a68},
  scout:{name:'scout',desc:'+8% experience, +20% pickup range',col:0xe0a63a},
  drover:{name:'drover',desc:'Tends the beast, mending it as it walks',col:0x8a5a9c},
};
// Roads offered after a boss. Any number left out means "unchanged".
// sets: scenery per chunk. foes: extra spawn weights. tint: [colour, strength]
const ROUTES={
  bones:{name:'The Bone Field',gain:'Great ones come twice as often, each with a relic',cost:'Everything here hits 15% harder',icon:'bones',eliteT:.5,dmg:1.15,sets:['bone',.55,'dead',2,'rock',1.4],tint:[0xd8d2c0,.35]},
  vale:{name:'The Quiet Valley',gain:'Twice as many people to rescue, and fewer foes',cost:'Very little emberwood, and a hungrier fire',icon:'vale',folkT:.5,spawn:.85,burn:1.2,wood:.25,sets:['pine',6,'rock',1],tint:[0x9cc7b0,.4]},
  cinder:{name:'The Cinder Wood',gain:'Emberwood everywhere, and the hearth burns slower',cost:'Gnawers and bursters hunt the beast',icon:'cinder',wood:2,burn:.8,foes:{gnawer:7,burster:4},sets:['dead',7,'rock',1],tint:[0xc58a78,.4]},
  pass:{name:'Stormcut Pass',gain:'The beast walks a third faster, and you learn 50% more',cost:'Whiteouts come twice as often',icon:'pass',speed:1.33,xp:1.5,stormT:.42,sets:['shard',3.4,'rock',2.4],tint:[0xc4dcea,.45]},
  wolves:{name:'The Wolf Road',gain:'You learn 35% more',cost:'More foes, and most of them are wolves',icon:'wolves',xp:1.35,spawn:1.15,foes:{wolf:14},sets:['pine',5,'dead',3,'rock',1.6],tint:[0x7f93ad,.4]},
  field:{name:'The Old Battlefield',gain:'A relic waits ahead, and the roar fills 40% faster',cost:'Brutes and wardens still hold the ground',icon:'field',roar:1.4,relic:1,foes:{brute:2.6,warden:2},sets:['arch',.5,'tower',.25,'dead',2.4,'rock',1.8],tint:[0xb79a92,.4]},
};
// Stops beside the road. Each is a choice: leave the beast for a moment, or walk on past.
// wood: logs it needs. hold: seconds to stand in the ring. ask: what to do. done: said when it is finished
const EVENTS={
  shrine:{name:'Old shrine',wood:4,ask:'An old shrine. Bring it 4 wood',gain:'Heals you fully, and mends a quarter of the beast',cost:'4 wood',done:'The shrine wakes. You and the beast are mended'},
  beacon:{name:'Dead beacon',wood:5,ask:'A dead beacon. Bring it 5 wood',gain:'Burns while the beast walks past, keeping you warm and scorching foes around it',cost:'5 wood',done:'The beacon burns. Foes near it burn too'},
  sled:{name:'Broken sled',hold:1.6,ask:'A broken sled. Search it, but wolves are near',gain:'Wood, shards, a warm light and 12 cinders',cost:'A wolf pack is waiting',done:'Supplies! The wolves have seen you'},
  giant:{name:'Frozen giant',hold:1.6,ask:'A frozen giant. Wake it, if you dare',gain:'It drops a relic when it falls',cost:'You have to beat a great brute',done:'The giant wakes'},
  camp:{name:'Buried camp',hold:7,ask:'A buried camp. Dig out two people',gain:'Two people at once, ready to follow you',cost:'Digging takes time, and foes come at the noise',done:'Two are free. Lead them to the beast'},
  spring:{name:'Hot spring',ask:'A hot spring. Rest in it to heal',gain:'Restores up to 80 health and keeps you warm',cost:'You stand still while the beast walks on',done:'The spring has cooled'},
  wisp:{name:'Wandering light',ask:'A wandering light. Catch it before it fades',gain:'A burst of green shards',cost:'It runs from you, and it fades in 30 seconds',done:'You caught the light'},
  idol:{name:'Bone idol',hold:1.6,ask:'A bone idol. Touch it for a bargain',gain:'You learn twice as fast for 45 seconds',cost:'Far more foes come while it lasts',done:'The idol wakes. More foes, and twice the learning'},
};
// The weekly challenge: one rule for the week, on Normal with no oaths. They take turns, so each comes back every eight weeks.
// Numbers multiply, and use the same names as ROUTES. tough: health of foes. hit: harm players deal. light, log and step: firelight, fuel in a log, players' pace
const WEEKPAY=1.5;
const WEEKS={
  swarm:{name:'Twice the Dark',desc:'Twice as many foes, each with half the health.',tip:'Weapons that strike many foes at once do best.',icon:'bones',spawn:2,tough:.5},
  glass:{name:'Glass Night',desc:'Every blow lands twice as hard, yours and theirs.',tip:'Great foes fall fast, and so do you. Health and Iron Plates are worth more than usual.',icon:'lance',hit:2,dmg:2},
  giants:{name:'Night of Giants',desc:'Great ones come three times as often. Each still leaves a relic.',tip:'Keep the roar for them, and fetch every relic.',icon:'field',eliteT:.33},
  ember:{name:'The Small Fire',desc:'The firelight reaches a third less far, but every log burns twice as long.',tip:'Stay close to the beast, and wear Warm Blood.',icon:'deep',light:.67,log:2},
  white:{name:'The White Week',desc:'Whiteouts come three times as often, and you learn 40% faster.',tip:'Fetch wood early, while the air is clear.',icon:'pass',stormT:.33,xp:1.4},
  twins:{name:'Two of a Kind',desc:'You set out with two weapons that belong together, both at level 3.',tip:'Raise both to level 6 and they can join.',icon:'halo'},
  wolves:{name:'Week of Wolves',desc:'Nearly every foe is a wolf, and you move 12% faster.',tip:'Keep turning. Wolves leap in a straight line.',icon:'wolves',foes:{wolf:70},step:1.12},
  haste:{name:'The Runaway',desc:'The beast walks 30% faster, so each great foe comes sooner.',tip:'Pick your fights. There is less time to grow before each great foe.',icon:'runner',speed:1.3},
};
const wk=k=>S&&S.week&&WEEKS[S.week][k]||1;
// What riders say. % is the last person lost. Lines are short enough to read at a glance
const TALK={
  aboard:{archer:['Give me a high seat and a bow.','I can hit a shade from here.'],healer:['Sit by the fire. Let me see that arm.','Nobody freezes on my watch.'],woodcutter:['Good dry wood up here. I will see to it.','Hand me the axe.'],smith:['Who has been sharpening these? Never mind.','This hearth will do nicely.'],scout:['I know this road. Some of it.','I can see for miles.'],drover:['Easy now, old girl.','She is limping. I can help with that.']},
  idle:['Is there soup?','I had forgotten what warm feels like.','My grandmother swore the sun was yellow.','Listen. She hums when she walks.','Keep the fire high, will you?','I counted six stars last night.','Do not look back. Just walk.','When it is over I am going to sleep for a week.','She smells of smoke and wet dog. I love her.','Someone is singing up front.'],
  land0:['These trees used to be green.','The pines creak when they are lonely.','Stay off the deep snow.'],
  land1:['There is a sea under us. Walk softly.','I fished here once, before.','Hear that? The ice is talking.'],
  land2:['I was born on that street.','Do not answer the bells.','All those windows, and not one light.'],
  land3:['The top. I never thought I would see it.','Keep your voices down. The snow listens.','I can almost smell the morning.'],
  land4:['Is that grass? I think that is grass.','Mind the mud. I lost a boot already.','My feet are wet and I do not even mind.','Listen. Birds.'],
  felled:['Did you see that?','I am telling my children about this.','It is down! It is really down!'],
  lost:['We should have waited for %.','I am still keeping a seat for %.','Say the name with me. %.'],
  alarm:['They are climbing her legs!','Get them off her!','Help! Down here!'],
  storm:['Here comes the wind.','Hold on to something.'],
  stop:['Worth the walk?','I would have kept going, myself.','You are braver than you look.'],
};
const FOLK='Oda Bram Ysolt Tam Wren Halla Pike Edda Rook Sunniva Corin Marta Elk Juna Osric Fenn Liv Anselm Bettany Isko Dagny Perrin Tove Ulric Maren Hob Sigrid Petra Joss Ailsa Bodil Cass Emeric Runa Tilda Wystan Greta Nils Orla Teague'.split(' ');
const ICON={
  bird:'M12 21c-1-4-1-6 0-9M12 12C9 6 5 5 2 6c1 5 5 7 10 6ZM12 12c3-6 7-7 10-6-1 5-5 7-10 6ZM12 9V5l2-1M9 21l3-4 3 4',pillar:'M9 2v7l-2 4h4l-2 9M15 2v6l-2 5h4l-3 9M4 22h16',halo:'M12 9a3 3 0 1 0 .1 0M12 3a9 9 0 1 0 .1 0M12 1v3M12 20v3M1 12h3M20 12h3',herd:'M3 20l2-6h9l3 6M7 14v6M12 14v6M14 14l3-6 4 2-3 2-1 2M17 8l-2-5M17 8l4-5M16 5h-3M19 5.500h3',
  brand:'M5 19 14 10M14 10c-1-4 2-7 5-7 0 4-1 7-5 7ZM5 15l4 4',ring:'M12 4a8 8 0 1 0 .1 0M12 2v4M4 16l3-2M20 16l-3-2',
  coal:'M14 4 9 9M19 5l-6 6M9 9a5 5 0 1 0 5 5',storm:'M13 2 6 13h5l-1 9 8-12h-6l1-8Z',pulse:'M12 10a2 2 0 1 0 .1 0M7 17a7 7 0 1 1 10 0M4 20a11 11 0 1 1 16 0',
  lance:'M3 21 21 3M15 3h6v6M8 11l5 5',hound:'M4 8l3-4 3 3h5l5 4-3 3h-4l-2 6-5-4-2-8Z',trail:'M6 20c-3-4 1-6 0-9 4 2 5 6 2 9ZM16 20c-4-5 2-8 0-14 6 4 7 10 3 14Z',
  might:'M6 11V7h12v6l-3 3v4H8v-4l-2-2M10 7v4M14 7v4',haste:'M12 5a8 8 0 1 0 .1 0M12 9v5l3 2M10 2h4',reach:'M12 12h.1M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  swift:'M12 3c5 0 5 10 2 14l-2 4-2-4C7 13 7 3 12 3ZM8 9h8M9 13h6',hide:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6l8-3Z',stone:'M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4H6Z',
  axe:'M6 21 15 6M12 4c5-2 8 2 8 6l-7-2',blood:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z',
  tread:'M6 13c0-6 12-6 12 0v4H6v-4ZM3 21h18M8 17v2M12 17v2M16 17v2',mortar:'M5 20h14M7 20l1-7h8l1 7M12 9V4M8 6l1 3M16 6l-1 3',
  archer:'M6 4c8 2 12 8 14 14M6 4l14 14M4 20 15 9M4 20v-4M4 20h4',healer:'M12 20C5 15 4 11 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 2-1 6-8 11ZM12 9v5M9.500 11.500h5',woodcutter:'M6 21 15 6M12 4c5-2 8 2 8 6l-7-2',
  smith:'M4 8h12c0 3 2 4 4 4-2 2-5 2-6 3v2h2v3H7v-3h2v-3C6 13 4 11 4 8Z',scout:'M2 12c5-8 15-8 20 0-5 8-15 8-20 0ZM12 9a3 3 0 1 0 .1 0',drover:'M7 21V7a4 4 0 0 1 8 0v2M4 21h6M17 13v8M14 17h6',
  bones:'M4 20C4 9 8 4 12 4s8 5 8 16M8 20c0-7 1-11 4-11s4 4 4 11M12 4v16',vale:'M2 18c4-8 7-8 10-2 3-7 6-6 10 2M12 8V4M7 21h10',cinder:'M12 21V10M12 14l5-4M12 12 7 8M12 10a4 4 0 1 1 .1 0M17 10a2 2 0 1 0 .1 0',pass:'M2 20 9 6l4 7 3-5 6 12M3 4h7M14 4h6',
  wolves:'M4 4l4 4h8l4-4v8l-4 4-4 5-4-5-4-4V4ZM9 12h.1M15 12h.1',field:'M5 4l12 14M19 4 7 18M4 16l5 4M20 16l-5 4',
  tower:'M7 21 9 9M17 21 15 9M6 9h12V5h-3v2h-2V5h-2v2H9V5H6v4ZM8 16h8',drum:'M4 8c0-4 16-4 16 0v8c0 4-16 4-16 0V8ZM4 8c0 4 16 4 16 0M8 11v8M16 11v8',
  fortress:'M4 21V7h3v3h3V7h4v3h3V7h3v14H4ZM10 21v-5h4v5M7 14h.1M17 14h.1',furnace:'M4 21V11l5 3v-3l5 3V4h5v17H4ZM8 18h.1M12 18h.1M16 18h.1M15 2h3',runner:'M3 17h7l4-4 3 2 4-1M14 13l-3-4 5-3 4 2M2 9h6M3 13h4',
  thick:'M12 3l8 3v5l-8 3-8-3V6l8-3ZM4 14l8 3 8-3M4 18l8 3 8-3',deep:'M12 3c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 2 3-6Z',
};
const icon=k=>`<svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg>`;
// Shared terrain height, mirrored in GLSL below.
const H=(x,z)=>.55*Math.sin(x*.07+1.3*Math.sin(z*.05))+.45*Math.sin(z*.09+x*.03);
const GLSL_H='float hgt(vec2 p){return .55*sin(p.x*.07+1.3*sin(p.y*.05))+.45*sin(p.y*.09+p.x*.03);}';
// The road. A chosen route bends its whole region north (-z) or south (+z) and rejoins at the next boss.
const pathZ=x=>{let z=Math.sin(x*.012)*14+Math.sin(x*.031)*5;const r=S&&S.routes&&S.routes[Math.floor(x/REGION_LEN)];if(r){const k=Math.sin(Math.PI*(x/REGION_LEN%1));z+=r.side*26*k*k}return z};
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const Store={get(k,d){try{return JSON.parse(localStorage.getItem('emberback.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('emberback.'+k,JSON.stringify(v))}catch{}}};
const OPT=Object.assign({music:.6,sfx:.8,shake:!matchMedia('(prefers-reduced-motion:reduce)').matches,quality:1,scenes:true,buzz:true},Store.get('opt',{}));
const META=Object.assign({cinders:0,keeps:{},best:null,wins:0,deeds:{},mastery:{},kits:{},tales:{},bonds:{}},Store.get('meta',{}));
