// A plain account of one journey, for a player to copy and send to somebody if they choose. Nothing here is ever sent by the game.
// The log lives in S.log and is saved with the journey. It never uses rnd(), so keeping it changes nothing about the journey itself.
const Report=(()=>{
  const MARKS=['boss','road','path','down','wind','dawn','thaw','green','endless'],own=(o,k)=>Object.hasOwn(o,k),blank=()=>({p:[{},{}],b:{},picks:[],marks:[]});
  const EXTRA={heal:'Full health',fuel:'Full hearth',cinder:'Cinders'},PLAIN={cold:'the cold',dim:'the cold',gale:'the whiteout',ice:'thin ice',snow:'avalanches',flood:'floods',fuel:'an empty hearth',carry:'carrying a fallen player home'};
  const table=k=>[WEAPONS,PASSIVES,BEASTS,BONDS].find(T=>own(T,k)),label=k=>own(PLAIN,k)?PLAIN[k]:own(Fate.NAMES,k)?Fate.NAMES[k]:own(BOSSES,k)?bossOf(k).name:'',
    pick=k=>{const e=k.endsWith('*'),q=e?k.slice(0,-1):k,T=table(q);return T?e?WEAPONS[q].evo:T[q].name:EXTRA[q]||''};
  const clock=t=>`${t/60|0}:${String(t%60|0).padStart(2,'0')}`;
  // the hardest hitters first, small ones left out
  const list=o=>Object.entries(o).filter(d=>label(d[0])&&d[1]>=1).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>`${label(k)} ${Math.round(v)}`).join(', ').replace(/^./,c=>c.toUpperCase())||'nothing';
  const log=()=>S.log||(S.log=blank());
  return{blank,
    harm(side,k,d){const l=log(),o=side==='p'?l.p[S.cur]||l.p[0]:l.b;o[k]=(o[k]||0)+d},
    // after an upgrade is taken: c is the card
    took(c){const l=c.t==='w'?S.w[c.k].l:c.t==='p'?S.pas[c.k]:c.t==='b'?S.bb[c.k]:0;log().picks.push([Math.floor(S.t),S.cur,c.t==='evo'?c.k+'*':c.k,l])},
    mark(kind,id='',who=0){log().marks.push([Math.floor(S.t),Math.round(S.b.x),kind,id,who])},
    // from a save or from the other player, so nothing in it is trusted
    clean(o){const out=blank(),n=v=>Number.isFinite(v)?clamp(v,0,1e9):0,tab=a=>Object.fromEntries(Object.entries(a&&typeof a==='object'?a:{}).filter(([k])=>label(k)).slice(0,40).map(([k,v])=>[k,n(v)])),rows=a=>(Array.isArray(a)?a:[]).filter(Array.isArray).slice(-400);
      if(!o||typeof o!=='object')return out;out.p=[0,1].map(i=>tab(Array.isArray(o.p)&&o.p[i]));out.b=tab(o.b);
      out.picks=rows(o.picks).filter(q=>typeof q[2]==='string'&&pick(q[2])).map(q=>[n(q[0]),q[1]?1:0,q[2],n(q[3])]);
      out.marks=rows(o.marks).filter(q=>MARKS.includes(q[2])).map(q=>[n(q[0]),n(q[1]),q[2],typeof q[3]==='string'?q[3]:'',q[4]?1:0]);return out},
    // how: 'won', 'quit' or 'lost'
    text(how){
      const s=S,l=Report.clean(s.log),two=s.co,who=i=>two?`Player ${i+1}`:'You',where=REGIONS[s.region].name,why=Fate.tell(s.why);
      const line={boss:q=>own(BOSSES,q[3])?`beat ${bossOf(q[3]).name}`:'',road:q=>own(ROUTES,q[3])?`took ${ROUTES[q[3]].name.replace(/^The/,'the')}`:'',path:q=>own(PATHS,q[3])?`the beast became ${PATHS[q[3]].name.replace(/^The/,'the')}`:'',down:q=>`${who(q[4])} fell and could be helped up`,wind:()=>'second wind, back from a fall',dawn:()=>'reached the dawn',green:()=>'the world turned green',endless:()=>'walked on into the endless night',thaw:()=>`walked on into ${REGIONS[4].name.replace(/^The/,'the')}`};
      const out=['Emberback journey report',`${LEVELS[s.level].name} difficulty, ${two?s.net?'two players online':'two players, one screen':'one player'}${s.week?`, weekly challenge: ${WEEKS[s.week].name}`:s.daily?', daily journey':''}`,
        `${s.ps.map(p=>BEARERS[p.bearer].name+(p.tal&&TALENTS[p.tal]?` (${TALENTS[p.tal].name})`:'')).join(' and ')}, with ${steed().name}${s.path?` as ${PATHS[s.path].name.replace(/^The/,'the')}`:''}`];
      if(s.oaths.length)out.push(`Sworn: ${s.oaths.map(k=>OATHS[k].name).join(', ')}`);
      out.push('',`${how==='won'?'Won':how==='quit'?'Stopped':'Fell'} at ${clock(s.t)} in ${where}, ${Math.round(s.b.x)} m along the road`);
      if(how==='lost')out.push(`Ended by: ${{c:'the cold',b:'the beast falling',p:'the last player falling'}[s.deadBy]||'unknown'}${why?`. ${why[0]}`:''}`);
      out.push(`Level ${s.ps[0].lvl}, ${s.kills} foes felled, ${s.saved.length} people saved, ${s.lost.length} lost`,`At the end: beast ${Math.max(0,Math.round(s.b.hp))} of ${Math.round(s.b.max)} health, hearth ${Math.round(s.b.fuel)}%`,'','What hurt, over the whole journey');
      s.ps.forEach((_,i)=>out.push(`${who(i)}: ${list(l.p[i])}`));out.push(`The beast: ${list(l.b)}`);
      const m=l.marks.map(q=>[q,line[q[2]](q)]).filter(q=>q[1]);if(m.length)out.push('','On the road',...m.map(([q,t])=>`${clock(q[0])} ${t}`));
      if(l.picks.length)out.push('','Upgrades',...l.picks.map(q=>`${clock(q[0])} ${two?`Player ${q[1]+1}: `:''}${pick(q[2])}${q[3]?' '+q[3]:''}`));
      return out.join('\n')},
  };
})();
