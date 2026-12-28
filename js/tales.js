// Six people who come back. Each remembers you, asks a small favour, and tells a little more of their story when it is done.
// A favour counts from the moment they climb aboard. k: what is counted, n: how much of it
const TALES={
  Halla:{role:'healer',look:'A healer with a red scarf and a list of names',steps:[
    {greet:'You have cold hands. Sit. My name is Halla.',ask:'Keep the hearth high tonight. Bring me 10 logs.',k:'fed',n:10,done:'There. That is the first warm hour in a month.',page:'Halla had a lamp in every window of her sickhouse once. When the oil ran out she burned the shutters, then the beds. Then she started walking.'},
    {greet:'You again. You still are not sleeping enough.',ask:'My list has gaps. Bring 5 more people home.',k:'folk',n:5,done:'Five names. I can write them in ink now.',page:'She keeps a list of everyone she could not reach. She does not read it aloud. When someone climbs aboard, she looks for them on it, and sometimes she smiles and crosses a line out.'},
    {greet:'Halla, healer, reporting for soup. It is good to see you.',ask:'One more land, both of us. Take me past the next great foe.',k:'boss',n:1,done:'Give me the pen. I want to write my own name at the end.',page:'The last name on the list was hers. She had written it on the first night, so that somebody would know. She has crossed it out now, twice, to be sure.'}],
    end:'Halla has thrown the list on the fire. She says it burned very well.'},
  Bram:{role:'woodcutter',look:'A broad woodcutter with sap on his sleeves',steps:[
    {greet:'Bram. I cut wood. I will try not to apologise to it.',ask:'Show me you can swing an axe. Feed the fire 12 logs.',k:'fed',n:12,done:'Not bad. You hold it too tight, that is all.',page:'Bram planted most of the Hollow Pines himself, forty years ago, for his wedding. He knows which ones he is burning. He has never said so to anyone else.'},
    {greet:'You kept my axe. Good. I left it here on purpose.',ask:'There are old places by this road. Stop at one of them with me.',k:'stop',n:1,done:'We carved our names on one like that. Hers is still there.',page:'His wife liked the stones by the road better than the trees. She said trees show off. He leaves a twig at every one he passes, and pretends that he dropped it.'},
    {greet:'I have a pocket full of pine cones. Do not ask yet.',ask:'Get us two lands further on. I will tell you about the cones.',k:'boss',n:2,done:'These are seeds, friend. Somebody has to be first.',page:'He has been taking one cone from every tree he fells. They are drying in a sock by the hearth. He says that there is a hill past the mountain with nobody’s trees on it.'}],
    end:'Bram has picked a spot for the first tree. It is too close to the road. He will not move it.'},
  Juna:{role:'scout',look:'A young scout, ink on her nose, maps in both boots',steps:[
    {greet:'Do not step on that, it is the only map there is! Hello. Juna.',ask:'I need to see more road. Walk 150 metres with me.',k:'walk',n:150,done:'That bend is on no map at all. I am naming it after my cat.',page:'Every map Juna owns is wrong. The rivers stopped, the coast froze over and the towns moved. So she is drawing a new one, starting from wherever she happens to wake up.'},
    {greet:'Look, I drew you! That is you there. The small one.',ask:'My map needs a landmark. Stop at one of the gold rings.',k:'stop',n:1,done:'Perfect. I will put a little star by it.',page:'She draws a star wherever somebody was kind to her. There were three when you met. The stars are starting to make a line, and the line goes east.'},
    {greet:'It is nearly finished! I only need the edge.',ask:'Take the road where it splits, twice. I want both bends.',k:'road',n:2,done:'Done. That is it. That is the whole way home.',page:'She made four copies and gave them to people walking the other way. “So the next ones will not have to guess,” she said. You are on every copy, and still very small.'}],
    end:'Juna has begun a map of the sky. So far it has one star, and she has named it Emberback.'},
  Osric:{role:'smith',look:'An old smith who flinches at bells',steps:[
    {greet:'Osric. I used to make things that I was proud of.',ask:'Let me hear honest noise for once. Fell 250 foes.',k:'kill',n:250,done:'Better. Much better than ringing.',page:'Osric cast bells for the Drowned City, and the biggest was for its king. The king asked for one that could be heard by anyone, anywhere. Osric was young, and he was very good.'},
    {greet:'Still ringing in my ears. You would think it would stop.',ask:'Have the beast roar twice. I want to hear something louder.',k:'roar',n:2,done:'Ha! He never made a sound like that.',page:'The water came in one night. The king went on ringing so that people could find the way out, and he has not stopped since. “He thinks he is helping,” Osric says. “That is the worst of it.”'},
    {greet:'I am going back there. I would sooner not go alone.',ask:'Silence 2 of the bells in the Drowned City.',k:'bell',n:2,done:'Quiet. Listen to that. I made it, and I ended it.',page:'He put his hand flat on the bell until it stopped shaking. Then he stood there a while longer. On the way back he asked if anyone had iron, because he had an idea for a kettle.'}],
    end:'Osric finished the kettle. It does not whistle. He was careful about that.'},
  Maren:{role:'drover',look:'A drover who talks to the beast more than to you',steps:[
    {greet:'Oh, look at you, old one. Look how big you are. Oh, hello. Maren.',ask:'She is limping. Feed the hearth 10 logs, it warms her back.',k:'fed',n:10,done:'She leaned on me. Did you see? She leaned on me.',page:'Maren was nine when the last calf was born. She sat up with it for eleven nights. Nobody thought it would live, and nobody would let her name it.'},
    {greet:'She knew my step. She turned her head before I called.',ask:'Let her call out. I want to hear it 2 times.',k:'roar',n:2,done:'That is not anger, you know. She is asking who is there.',page:'The great herds used to call to each other across whole valleys. This one still calls. Maren has answered every time, under her breath, in case it counts.'},
    {greet:'I have brought her salt. And you too, I suppose.',ask:'Walk her 300 metres with me beside her. That is all I want.',k:'walk',n:300,done:'I told her the name. I had it ready for thirty years.',page:'She whispered it into the fur behind the ear, where nobody could hear. The beast stopped, only for a breath, then walked on. Maren will not tell you what it is. She says you could always ask.'}],
    end:'Some nights a second voice answers from very far off. Maren has stopped pretending that it is the wind.'},
  Wystan:{role:'archer',look:'An archer in half of an old uniform',steps:[
    {greet:'Wystan. I can shoot. Please do not ask where I learned.',ask:'Give me the high seat for a while. Fell 200 foes.',k:'kill',n:200,done:'Two hundred. Nobody behind me got hurt. That is new.',page:'He wears half of an officer’s coat. The other half is around someone he had to leave at the Old Battlefield. He counts his arrows every night, although he always knows how many there are.'},
    {greet:'You came back. People say that they will.',ask:'I left people once. Help me bring 6 home.',k:'folk',n:6,done:'Six. I counted them on, and I counted them again.',page:'The order was to hold the pass. He was twenty, and he ran. The pass fell in the morning, and it would have fallen anyway. He has been told that many times, by kind people, and it does not help.'},
    {greet:'I have mended the coat. Both halves.',ask:'Stand with me against the next great foe. I will not run.',k:'boss',n:1,done:'I stayed. Did you see that? I stayed.',page:'Afterwards he sat on the deck and shook for an hour while Emberback walked on. Somebody put soup in his hands. In the morning he had taken the rank off the collar and kept the coat.'}],
    end:'Wystan teaches the others to shoot. His first lesson is where to stand so that you can see everyone.'},
};
const Tales=(()=>{
  const all=Object.keys(TALES),at=id=>Math.min(3,(META.tales[id]||{}).at||0),fold=()=>all.filter(k=>at(k)>2);
  const WORDS={fed:['log','logs'],folk:['person','people'],boss:['great foe','great foes'],stop:['stop','stops'],walk:['metre','metres'],road:['road','roads'],kill:['foe','foes'],roar:['roar','roars'],bell:['bell','bells']};
  const count=k=>Math.floor({fed:S.fed,folk:S.saved.length+S.lost.length,boss:S.bossDone,stop:S.ways.length,walk:S.b.x,road:S.region,kill:S.kills,roar:S.roars,bell:S.hushed||0}[k]||0);
  const step=()=>TALES[S.tale.id].steps[S.tale.at],here=()=>S.saved.some(f=>f.name===S.tale.id);
  return{at,all,WORDS,
    get told(){return all.reduce((n,k)=>n+at(k),0)},
    // who turns up is decided by the seed, so nothing else about the journey changes. Whoever you met last time is a little more likely
    begin(){S.tale=null;if(S.daily||S.demo||S.school||S.net==='guest')return;const r=mulberry(S.seed^0x51ed);
      const done=fold();if(done.length&&!S.saved.length){const f=done[r()*done.length|0];S.saved.push({name:f,role:TALES[f].role});S.friend=f;recrew()}
      const l=all.filter(k=>at(k)<3&&!(sworn('hush')&&TALES[k].steps[at(k)].k==='roar')),known=l.filter(k=>at(k)>0),from=known.length&&r()<.6?known:l;if(from.length){const id=from[r()*from.length|0];S.tale={id,at:at(id),st:0,base:0,n:0}}},
    // the first stranded traveller of the journey
    cast(f){const t=S.tale;if(!t||t.st||[...S.saved,...S.folk].some(q=>q.name===t.id)||S.lost.includes(t.id))return f;t.st=1;return{name:t.id,role:TALES[t.id].role}},
    // what they say as they climb aboard, or nothing for anyone else
    greet(f){const t=S.tale;return t&&f.name===t.id&&t.st<3&&!t.hi?(t.hi=1,step().greet):null},
    tick(){const t=S.tale;if(!t||t.st===3||!t.st)return;const q=step();if(t.st===1){if(here()){t.st=2;t.base=count(q.k);t.wait=S.t+6}return}
      if(t.wait&&S.t>t.wait){t.wait=0;Voice.line(t.id,q.ask,8)}
      t.n=Math.min(q.n,count(q.k)-t.base);if(t.n>=q.n&&here()&&!S.boss){t.st=3;Voice.line(t.id,q.done,8);UI.say(`A favour for ${t.id} is done`,3.5);Snd.save();S.bonus=(S.bonus||0)+20;S.items.push({k:'heart',x:S.b.x+5,z:S.b.z+7,t:0});for(let i=0;i<10;i++)gem(S.b.x+4+(rnd()-.5)*6,S.b.z+8+(rnd()-.5)*4,2+mins()*.6);
        // only once for each journey, however often it is continued
        const o=META.tales[t.id]||{at:0};if(o.seed!==S.seed&&o.at===t.at){META.tales[t.id]={at:t.at+1,seed:S.seed};Store.set('meta',META)}}},
    // one line for the pause screen and the corner of the HUD
    get now(){const t=S&&S.tale;if(!t||t.st!==2||t.wait)return null;const q=step(),k=here();return{id:t.id,ask:q.ask,n:Math.max(0,t.n),of:q.n,what:WORDS[q.k][q.n===1?0:1],away:!k}},
    get done(){const t=S&&S.tale;return t&&t.st===3?t:null}};
})();
