// The result card: one picture of the journey to keep or send. The world is drawn once at the size of the card, with its own camera.
const Card=(()=>{
  const W=1080,HH=1350,num=n=>Math.round(n).toLocaleString('en-GB'),and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0]||'';
  const dayLink=k=>`${SITE}#${S.week?'week':'daily'}-${k}`,event=()=>S.week?'weekly challenge':'daily journey';
  let crest=null,cv=null;
  // how it ended: 'dawn', 'snow' or 'road', for a journey that was only set aside
  const ending=(s=S)=>s.won?'dawn':s.deadBy?'snow':'road';
  // stage the world for the picture, draw it, and put everything back
  function scene(g){
    const s=S,b=s.b,how=ending(),p=s.ps[0],keep=['mode','dawn','dim','out','lie','bury','off','folk','storm','boss','way','deadBy'].map(k=>[k,s[k]]),ps=s.ps.map(q=>({...q})),fuel=b.fuel,spd=b.spd,roar=b.roarT;
    s.boss=null;s.way=null;s.folk=[];s.off=0;
    if(how==='dawn'){s.dawn=1;s.dim=s.out=s.lie=0;s.mode='win';b.fuel=100}
    else if(how==='snow'){s.dawn=0;s.dim=.8;s.out=1;s.lie=s.bury=1;s.storm=.25;s.mode='dead';s.deadBy='p'}
    else{s.dawn=s.dim=s.out=s.lie=0;s.storm=0;s.mode='win';b.fuel=Math.max(b.fuel,60)}
    const c=Math.cos(b.yaw),n=Math.sin(b.yaw),by=(f,r)=>[b.x+n*f-c*r,b.z+c*f+n*r];
    s.ps.forEach((q,i)=>{const[x,z]=by(20-i*2.5,(how==="snow"?-1.5:-2.5)+i*3);Object.assign(q,{x,z,down:0,moving:0,dash:0,inv:0,hurtT:0,warm:100,tree:null});q.fx=n;q.fz=c});
    const cam=how==='snow'?[by(31,23),8,by(4,-1),4.2]:S.steed==='elk'?[by(43,27),7,by(4.5,-1),6.6]:[by(38,24),7,by(4.5,-1),5.4];
    const shot=R.still(W,HH,(t,e,l)=>{e.set(cam[0][0],cam[1],cam[0][1]);l.set(cam[2][0],cam[3]-(how==='snow'?3.5:4.5),cam[2][1])},g);
    for(const[k,v]of keep)s[k]=v;s.ps.forEach((q,i)=>Object.assign(q,ps[i]));b.fuel=fuel;b.spd=spd;b.roarT=roar;R.tint();return shot;
  }
  // words that fit the width, over as many lines as they need
  function wrap(g,t,x,y,w,h,most=2){const out=[];let l='';for(const q of t.split(' ')){if(l&&g.measureText(l+' '+q).width>w){out.push(l);l=q}else l=l?l+' '+q:q}out.push(l);out.slice(0,most).forEach((q,i)=>g.fillText(i===most-1&&out.length>most?q+'…':q,x,y+i*h));return Math.min(most,out.length)*h}
  const title=()=>{const w=ending();return w==='dawn'?S.thaw?'Beyond the dawn':'We met the dawn':w==='snow'?'Lost to the snow':'The road so far'};
  const where=()=>S.won&&!S.thaw?S.endless?'Reached the dawn, then walked on into the night':'The last fire crossed all four lands':S.thaw?`Walked on into ${REGIONS[4].name.replace(/^The/,'the')}`:`${ending()==='snow'?'Fell':'Stopped'} in ${REGIONS[S.region].name.replace(/^The/,'the')}, ${Math.round(S.b.x)} m along the road`;
  const crew=()=>`${and(S.ps.map(p=>BEARERS[p.bearer].name))}, walking with ${steed().name}`;
  const alt=()=>`${title()}. ${where()}. ${crew()}. ${S.saved.length} people saved in ${Math.floor(S.t/60)} minutes.`;
  function make(){
    const c=document.createElement('canvas');c.width=W;c.height=HH;const g=c.getContext('2d');scene(g);
    let q=g.createLinearGradient(0,HH-720,0,HH-430);q.addColorStop(0,'#10283a00');q.addColorStop(1,'#10283af2');g.fillStyle=q;g.fillRect(0,HH-720,W,720);
    q=g.createLinearGradient(0,0,0,230);q.addColorStop(0,'#10283acc');q.addColorStop(1,'#10283a00');g.fillStyle=q;g.fillRect(0,0,W,230);
    const D='"Grenze Gotisch",serif',B='"Alegreya Sans",sans-serif',L=64,wide=W-L*2;g.textBaseline='alphabetic';g.fillStyle='#fff';
    if(crest)g.drawImage(crest,L-12,34,112,112);g.font=`700 84px ${D}`;g.fillText('Emberback',L+(crest?112:0),118);
    let y=HH-500;g.font=`700 118px ${D}`;let s=118;while(g.measureText(title()).width>wide)g.font=`700 ${s-=4}px ${D}`;g.fillText(title(),L-4,y);
    g.fillStyle='#dff1ee';g.font=`500 35px ${B}`;y+=54;y+=wrap(g,where()+'.',L,y,wide,42,1);y+=wrap(g,crew()+'.',L,y,wide,42,1);
    // the four numbers
    const m=[[S.saved.length,S.saved.length===1?'person saved':'people saved'],[`${S.t/60|0}:${String(S.t%60|0).padStart(2,'0')}`,'on the road'],[num(S.kills),'foes felled'],[S.ps[0].lvl,'level reached']];y+=56;
    m.forEach(([n,l],i)=>{const x=L+i*wide/4;g.fillStyle='#ffc35a';g.font=`700 82px ${D}`;g.fillText(n,x,y+14);g.fillStyle='#a9cdcf';g.font=`500 28px ${B}`;g.fillText(l,x,y+50)});y+=108;
    const roads=S.seenRoutes.map(k=>ROUTES[k].name.replace(/^The/,'the')),bits=[];g.fillStyle='#dff1ee';g.font=`500 31px ${B}`;
    if(roads.length)bits.push(`By way of ${and(roads)}.`);if(S.level!=='normal'&&!S.daily)bits.push(`On ${LEVELS[S.level].name}.`);if(S.oaths.length)bits.push(`Sworn to ${and(S.oaths.map(k=>OATHS[k].name))}.`);
    if(bits.length)wrap(g,bits.join(' '),L,y,wide,38,2);
    // the foot: which journey, and where to try it
    g.fillStyle='#a63a35';g.fillRect(0,HH-104,W,104);g.fillStyle='#fff';g.font=`700 34px ${B}`;g.fillText(S.week?`${WEEKS[S.week].name}, ${Weekly.name(S.daily)}`:S.daily?`Daily journey, ${Daily.name(S.daily,1)}`:'Guard the last fire',L,HH-62);
    g.font=`500 28px ${B}`;g.fillStyle='#ffe9dd';g.fillText(S.daily?`Score ${num(Daily.score())}. Try the same road at ${SITE.replace(/^https:\/\/|\/$/g,'')}`:SITE.replace(/^https:\/\/|\/$/g,''),L,HH-26);
    return cv=c;
  }
  const blob=()=>new Promise(ok=>cv.toBlob(ok,'image/png')),name=()=>`emberback-${S.daily||ending()+'-'+Math.round(S.b.x)+'m'}.png`;
  const link=()=>S.daily?dayLink(S.daily):SITE,words=()=>S.daily?`Emberback ${event()}, ${Cal().name(S.daily,1)}. I scored ${num(Daily.score())}. Try the same road:`:`${title()}. ${where()}. Emberback:`;
  {const i=new Image();i.onload=()=>{crest=i};i.src='icons/crest.svg'}
  return{make,alt,link,words,dayLink,
    get canvas(){return cv},
    async save(){const b=await blob();if(!b)return'The picture could not be made';const file=new File([b],name(),{type:'image/png'});
      if(useTouch&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:`${words()} ${link()}`});return'Shared'}catch(e){return e.name==='AbortError'?'':'Sharing did not work. Hold the picture to save it'}}
      const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name();a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3);return'Picture sent to your downloads'},
    async copy(){try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob()})]);return'Picture copied'}catch{return'Copying is blocked here. Save the picture instead'}},
    async text(){try{await navigator.clipboard.writeText(`${words()} ${link()}`);return'Link copied'}catch{return link()}},
    get canCopy(){return!!(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write)}};
})();
