// All sound is synthesised: no samples. Music is a small lookahead sequencer whose layers follow the danger level.
const Snd=(()=>{
  let ac,master,mus,fxb,verb,noiseBuf,next=0,step=0,intensity=0,wind,windG;
  const last={};
  function init(){
    if(ac){ac.resume();return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    ac=new AC();
    master=ac.createDynamicsCompressor();master.threshold.value=-16;master.ratio.value=5;master.connect(ac.destination);
    mus=ac.createGain();fxb=ac.createGain();mus.connect(master);fxb.connect(master);
    const n=ac.sampleRate*2;noiseBuf=ac.createBuffer(1,n,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    verb=ac.createConvolver();const ir=ac.createBuffer(2,ac.sampleRate*2.6,ac.sampleRate);
    for(let c=0;c<2;c++){const b=ir.getChannelData(c);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,3)}
    verb.buffer=ir;const vg=ac.createGain();vg.gain.value=.5;verb.connect(vg);vg.connect(mus);
    wind=ac.createBufferSource();wind.buffer=noiseBuf;wind.loop=true;const wf=ac.createBiquadFilter();wf.type='bandpass';wf.frequency.value=420;wf.Q.value=1.4;
    const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.11;lg.gain.value=220;lfo.connect(lg);lg.connect(wf.frequency);lfo.start();
    windG=ac.createGain();windG.gain.value=.05;wind.connect(wf);wf.connect(windG);windG.connect(fxb);wind.start();
    next=ac.currentTime+.1;vol();
  }
  function vol(){if(!ac)return;mus.gain.value=OPT.music*.55;fxb.gain.value=OPT.sfx*.7}
  function osc(type,f,t,dur,g,out,f2,att=.004){const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+att);a.gain.exponentialRampToValueAtTime(.0004,t+dur);o.connect(a);a.connect(out);o.start(t);o.stop(t+dur+.02);return o}
  function noise(t,dur,g,type,f,out,f2,q=1){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noiseBuf;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);
    a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0004,t+dur);s.connect(b);b.connect(a);a.connect(out);s.start(t,Math.random());s.stop(t+dur+.02)}
  // Every land and every great foe has its own tune. ch: chords, one a bar. lead: the melody, one list a bar, as [step, note] or [step, note, length].
  // hits: drums as [step, pitch, loudness, danger needed]. bass: steps the low pulse plays on once things are dangerous. Notes count up the scale sc.
  const N=n=>440*Math.pow(2,(n-69)/12),deg=(sc,n)=>N(sc[(n%7+7)%7]+12*Math.floor(n/7));
  const LANDS=[
    // the Hollow Pines: a walking tune in D
    {bpm:84,sc:[62,64,65,67,69,71,72],ch:[[50,53,57],[46,50,53],[53,57,60],[48,52,55]],wave:'triangle',g:.06,cut:380,hits:[[0,78,.5,.18],[10,78,.5,.18],[6,100,.32,.3],[2,130,.2,.45],[10,130,.2,.45]],bass:[0,3,6,8,11,14],
      lead:[[[0,0,4],[4,2],[6,4,4],[12,3]],[[0,2,4],[6,3],[8,1,6]],[[0,4,4],[4,6],[6,7,4],[12,4]],[[0,5,4],[6,4],[8,1,6]]]},
    // the Sleeping Sea: slow and glassy, in A minor
    {bpm:72,sc:[69,71,72,74,76,77,79],ch:[[45,52,60],[41,48,57],[48,55,64],[43,50,59]],wave:'sine',g:.085,cut:620,shine:1,hits:[[0,56,.45,.2],[12,56,.28,.35],[4,190,.1,.45],[14,190,.1,.45]],bass:[0,6,12],
      lead:[[[2,4,8],[10,6,6]],[[0,5,6],[8,3,8]],[[2,7,6],[8,6],[12,4,6]],[[0,1,10]]]},
    // the Drowned City: bells over an organ, in E, with the flat second
    {bpm:78,sc:[64,65,67,69,71,72,74],ch:[[40,47,55],[41,48,57],[40,47,52],[38,45,53]],wave:'sine',bell:1,g:.07,cut:300,hits:[[0,46,.6,.15],[8,62,.3,.3],[4,150,.16,.45],[7,150,.12,.6],[12,150,.16,.45]],bass:[0,4,8,10,14],
      lead:[[[0,0,8],[8,4,8]],[[0,1,8],[10,3,6]],[[0,4,8],[6,2],[8,0,8]],[[0,-1,12]]]},
    // the Last Mountain: horns in fifths, in C minor
    {bpm:92,sc:[60,62,63,65,67,68,70],ch:[[36,43,51],[44,51,56],[39,46,55],[46,53,58]],wave:'sawtooth',g:.026,cut:520,fifth:1,hits:[[0,64,.6,.12],[3,64,.34,.3],[6,64,.4,.12],[8,88,.4,.3],[12,64,.45,.2],[14,110,.3,.45]],bass:[0,2,4,6,8,10,12,14],
      lead:[[[0,0,6],[6,4,6],[12,5,4]],[[0,4,8],[8,2,6]],[[0,2,4],[4,3],[6,4,6],[12,7,4]],[[0,6,10]]]},
    // the Thawing Shore: the walking tune again, higher and in the major
    {bpm:96,sc:[67,69,71,72,74,76,78],ch:[[43,50,59],[48,55,64],[40,47,55],[50,57,62]],wave:'triangle',g:.062,cut:760,shine:1,hits:[[0,78,.45,.18],[6,100,.3,.25],[8,78,.4,.18],[4,180,.12,.35],[12,180,.14,.35],[14,120,.18,.5]],bass:[0,3,6,8,11,14],
      lead:[[[0,0,4],[4,2],[6,4,4],[12,5]],[[0,7,4],[6,5],[8,4,6]],[[0,2,4],[4,4],[6,5,4],[12,4]],[[0,4,4],[6,2],[8,1,6]]]},
  ];
  const FOES_=(()=>{const all=[0,2,4,6,8,10,12,14];return{
    // the Pale Stag gallops
    stag:{bpm:120,sc:[62,63,65,67,69,70,72],ch:[[50,53,57],[51,55,58],[50,53,57],[48,51,57]],wave:'square',g:.024,cut:900,hits:[[0,78,.55],[3,78,.35],[4,78,.4],[8,78,.55],[11,78,.35],[12,78,.4],[4,140,.24],[12,140,.24]],bass:[0,3,4,7,8,11,12,15],
      lead:[[[0,0],[2,2],[4,4],[6,2],[8,5,4],[12,4]],[[0,1],[2,3],[4,5],[6,3],[8,6,6]],[[0,7],[2,4],[4,2],[6,4],[8,7,6]],[[0,6],[4,5],[8,3],[12,1]]]},
    // Mother Under Ice rolls like a swell
    wyrm:{bpm:104,sc:[57,59,60,62,64,65,68],ch:[[45,48,52],[41,45,53],[38,45,53],[40,44,52]],wave:'triangle',g:.075,cut:700,slide:1,shine:1,hits:[[0,50,.65],[6,50,.4],[12,50,.5],[4,170,.18],[10,170,.18]],bass:[0,3,6,9,12],
      lead:[[[0,7,6],[6,6,6],[12,4,4]],[[0,5,12]],[[0,8,6],[6,7,6],[12,5,4]],[[0,6,14]]]},
    // the Bell King marches, and the bells march with it
    king:{bpm:96,sc:[52,53,55,57,59,60,63],ch:[[40,47,52],[41,48,53],[39,46,51],[40,47,52]],wave:'sine',bell:1,g:.085,cut:480,hits:[[0,46,.7],[4,120,.3],[8,46,.7],[12,120,.3],[14,120,.2],[15,120,.2]],bass:[0,4,6,8,12,14],
      lead:[[[0,7,4],[4,7,4],[8,8,4],[12,7,4]],[[0,5,8],[8,8,8]],[[0,10,4],[4,8,4],[8,7,4],[12,6,4]],[[0,7,14]]]},
    // the Night itself climbs without ever arriving
    night:{bpm:130,sc:[60,61,63,64,66,67,69],ch:[[36,43,48],[37,44,49],[39,46,51],[42,49,54]],wave:'sawtooth',g:.024,cut:1000,fifth:1,hits:[[0,58,.65],[2,58,.25],[6,58,.45],[8,58,.6],[11,58,.3],[14,58,.45],[4,150,.28],[12,150,.28]],bass:all,
      lead:[[[0,0],[2,1],[4,2],[6,3],[8,4],[10,5],[12,6,4]],[[0,1],[2,2],[4,3],[6,4],[8,5],[10,6],[12,7,4]],[[0,9,6],[6,7,4],[10,8,6]],[[0,10,8],[8,6,4],[12,3,4]]]},
    // Old Winter: a slow, heavy dance that keeps slipping into the major
    thaw:{bpm:112,sc:[62,64,65,67,69,71,72],ch:[[38,45,50],[41,48,53],[43,50,55],[45,52,57]],wave:'sawtooth',g:.024,cut:820,fifth:1,hits:[[0,54,.7],[3,54,.35],[6,54,.5],[8,96,.45],[12,54,.6],[14,140,.3]],bass:[0,3,6,8,11,14],
      lead:[[[0,4,6],[6,2,4],[10,0,4]],[[0,5,6],[6,4,4],[10,2,4]],[[0,7,6],[6,5,4],[10,4,4]],[[0,8,8],[8,4,6]]]},
  }})();
  let land=0,foe='',cur=LANDS[0];
  function pad(ch,t,dur,g,cut=380){for(const f of ch)for(const det of[-5,6]){const o=ac.createOscillator(),a=ac.createGain(),l=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;o.detune.value=det;l.type='lowpass';l.frequency.value=cut+(foe?1:intensity)*700;
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+dur*.35);a.gain.linearRampToValueAtTime(0,t+dur*1.15);o.connect(l);l.connect(a);a.connect(mus);a.connect(verb);o.start(t);o.stop(t+dur*1.2)}}
  function drum(t,g,f=78){osc('sine',f*1.7,t,.42,g,mus,f*.55);noise(t,.07,g*.5,'lowpass',900,mus)}
  // one note of the melody
  function lead(T,n,t,len){const f=deg(T.sc,n);
    if(T.bell)for(const[m,g,d]of[[1,1,2.6],[2.76,.32,1.3],[5.4,.12,.6]]){osc('sine',f*m,t,d,T.g*g,mus);osc('sine',f*m,t,d,T.g*g*.7,verb)}
    else{const d=Math.max(.35,len*1.25);for(const m of T.fifth?[1,1.5]:[1]){osc(T.wave,f*m,t,d,T.g/m,mus,T.slide?f*m*.985:0,T.fifth?.05:.012);osc(T.wave,f*m,t,d,T.g/m,verb,0,.02)}}
    if(T.shine)osc('sine',f*2,t+.02,1.6,T.g*.3,verb,0,.05)}
  function seq(){
    if(!ac)return;
    if(next<ac.currentTime-.5)next=ac.currentTime+.05;
    while(next<ac.currentTime+.18){
      // a new tune waits for the bar line, but a great foe does not
      const want=foe?FOES_[foe]||FOES_.stag:LANDS[land]||LANDS[0];if(want!==cur&&(step%16===0||foe)){cur=want;step=0}
      const T=cur,s16=60/(T.bpm+(foe?0:intensity*18))/4,t=next,b=step%16,bar=step>>4,ch=T.ch[bar%4].map(N),hot=foe?1:intensity;
      if(b===0){pad(ch,t,s16*16,.022+hot*.01,T.cut);osc('sine',ch[0]<70?ch[0]:ch[0]/2,t,s16*15,.2,mus,0,.05)}
      for(const[at,f,g,need=0]of T.hits)if(at===b&&hot>need)drum(t,g,f);
      if(hot>.45&&b%2)noise(t,.03,.05,'highpass',5000,mus);
      if(hot>.7&&T.bass.includes(b))osc('sawtooth',(ch[0]<70?ch[0]:ch[0]/2)*(b===11?1.5:1),t,.16,.1,mus);
      // in a quiet land the melody rests every other time round
      if(foe||hot>.35||(bar>>2)%2===0)for(const[at,n,len=2]of T.lead[bar%4])if(at===b)lead(T,n,t,len*s16);
      step++;next+=s16;
    }
  }
  const ok=(k,gap)=>{if(!ac||OPT.sfx<=0)return false;const t=ac.currentTime;if(t-(last[k]||-1)<gap)return false;last[k]=t;return t+.001};
  const S={
    hit(){const t=ok('hit',.045);if(t)noise(t,.05,.13,'bandpass',1500+Math.random()*900,fxb)},
    kill(){const t=ok('kill',.05);if(t){osc('triangle',340+Math.random()*120,t,.12,.13,fxb,90);noise(t,.1,.1,'highpass',2600,fxb)}},
    gem(n=0){const t=ok('gem',.04);if(t)osc('sine',620*Math.pow(1.0595,n%12),t,.12,.09,fxb)},
    bolt(){const t=ok('bolt',.07);if(t)noise(t,.14,.12,'bandpass',900,fxb,2600)},
    zap(){const t=ok('zap',.1);if(t){noise(t,.2,.24,'highpass',1800,fxb,500);osc('sawtooth',900,t,.13,.07,fxb,120)}},
    boom(g=1){const t=ok('boom',.07);if(t){osc('sine',130,t,.45,.5*g,fxb,32);noise(t,.35,.35*g,'lowpass',1400,fxb,120)}},
    pulse(){const t=ok('pulse',.15);if(t){osc('sine',95,t,.4,.3,fxb,190);noise(t,.3,.12,'lowpass',500,fxb,1600)}},
    lance(){const t=ok('lance',.1);if(t){osc('sawtooth',1300,t,.28,.07,fxb,240);osc('sine',660,t,.3,.14,fxb,1320)}},
    dash(){const t=ok('dash',.1);if(t)noise(t,.22,.32,'bandpass',500,fxb,2400)},
    hurt(){const t=ok('hurt',.2);if(t){osc('square',170,t,.2,.15,fxb,60);noise(t,.12,.25,'lowpass',900,fxb)}},
    chop(){const t=ok('chop',.1);if(t){noise(t,.06,.4,'bandpass',800,fxb,0,3);osc('triangle',200,t,.08,.22,fxb,110)}},
    feed(){const t=ok('feed',.06);if(t){noise(t,.5,.22,'lowpass',500,fxb,1900);osc('sine',220,t,.35,.16,fxb,440)}},
    step(g=1){const t=ok('step',.1);if(t){osc('sine',62,t,.5,.42*g,fxb,26);noise(t,.2,.18*g,'lowpass',260,fxb)}},
    level(){const t=ok('level',.2);if(t)[293.7,370,440,587].forEach((f,i)=>osc('triangle',f,t+i*.07,.6,.15,fxb))},
    evo(){const t=ok('evo',.2);if(t)[220,293.7,440,587,880].forEach((f,i)=>{osc('sawtooth',f,t+i*.06,1.1,.06,fxb);osc('sine',f*2,t+i*.06,1.3,.07,fxb)})},
    save(){const t=ok('save',.2);if(t)[440,554,659,880].forEach((f,i)=>osc('sine',f,t+i*.1,.7,.14,fxb))},
    ui(){const t=ok('ui',.03);if(t)osc('triangle',480,t,.07,.1,fxb,620)},
    warn(){const t=ok('warn',.3);if(t)osc('sawtooth',98,t,.5,.12,fxb,82)},
    roar(){const t=ok('roar',.5);if(t){for(const[f,g]of[[58,.4],[87,.25],[117,.2]]){const o=osc('sawtooth',f,t,2.1,g,fxb,f*.62,.18),l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=23;lg.gain.value=f*.12;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+2.1)}noise(t,1.9,.45,'lowpass',240,fxb,1100)}},
    bell(){const t=ok('bell',.3);if(t)[110,220,263,331,440,662].forEach((f,i)=>osc('sine',f,t,3-i*.35,.17/(1+i*.4),fxb))},
    // the ground under a great weight
    slam(){const t=ok('slam',.12);if(t){osc('sine',92,t,.7,.75,fxb,24);osc('triangle',46,t,.9,.4,fxb,20);noise(t,.5,.4,'lowpass',700,fxb,70);noise(t+.03,.14,.12,'bandpass',2100,fxb,500)}},
    // a low, falling two-note call: the beast in trouble
    moan(){const t=ok('moan',3);if(t)for(const[d,f]of[[0,185],[.42,139]])for(const[m,g]of[[1,.2],[1.5,.09],[2,.06]])osc('sawtooth',f*m,t+d,.75,g,fxb,f*m*.82,.07)},
    crack(){const t=ok('crack',.4);if(t)for(let i=0;i<5;i++)noise(t+i*.09+Math.random()*.05,.07,.3,'bandpass',2200-i*250,fxb,700,4)},
    splash(){const t=ok('splash',.16);if(t)noise(t,.4,.26,'lowpass',1500,fxb,260)},
    rumble(){const t=ok('rumble',1);if(t){const a=ac.createGain();a.connect(fxb);for(let i=0;i<8;i++)noise(t+i*.55,1.1,.1+Math.min(i,5)*.07,'lowpass',150+i*28,a,90);osc('sine',41,t,4.6,.3,a,34,1.6)}},
    drum(){const t=ok('drum',.4);if(t)for(const d of[0,.2]){osc('sine',118,t+d,.5,.4,fxb,48);noise(t+d,.06,.16,'lowpass',700,fxb)}},
    horn(){const t=ok('horn',.5);if(t)[73.4,110,146.8].forEach(f=>{osc('sawtooth',f,t,2.4,.12,fxb,f*1.01,.4)})},
    dawn(){if(!ac)return;const t=ac.currentTime;[146.8,220,293.7,370,440,587,740,880].forEach((f,i)=>{osc('triangle',f,t+i*.35,7,.09,mus,0,1);osc('sine',f*2,t+i*.35,6,.03,verb,0,1)})},
  };
  return{init,vol,seq,...S,mood(i,b,l=0){intensity+=(i-intensity)*.02;foe=b;land=l;if(windG)windG.gain.value=.04+.05*(1-i)},gale(g){if(windG)windG.gain.value=g},get on(){return!!ac},get tune(){return{land,foe,bpm:cur.bpm,step}},suspend(){ac&&ac.suspend()},resume(){ac&&ac.resume()}};
})();
