// All sound is synthesised: no samples. Music is a small lookahead sequencer whose layers follow the danger level.
const Snd=(()=>{
  let ac,master,mus,fxb,verb,noiseBuf,next=0,step=0,intensity=0,boss=false,wind,windG;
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
  // D dorian-ish progression: D  B flat  F  C, boss: D  E flat
  const CH=[[146.8,174.6,220],[116.5,146.8,174.6],[174.6,220,261.6],[130.8,164.8,196]],CB=[[146.8,174.6,220],[155.6,196,233.1],[146.8,174.6,220],[138.6,174.6,207.7]];
  const SC=[293.7,349.2,392,440,523.3,587.3,698.5];
  function pad(ch,t,dur,g){for(const f of ch)for(const det of[-5,6]){const o=ac.createOscillator(),a=ac.createGain(),l=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;o.detune.value=det;l.type='lowpass';l.frequency.value=380+intensity*900;
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+dur*.35);a.gain.linearRampToValueAtTime(0,t+dur*1.15);o.connect(l);l.connect(a);a.connect(mus);a.connect(verb);o.start(t);o.stop(t+dur*1.2)}}
  function drum(t,g,f=78){osc('sine',f*1.7,t,.42,g,mus,f*.55);noise(t,.07,g*.5,'lowpass',900,mus)}
  function seq(){
    if(!ac)return;
    if(next<ac.currentTime-.5)next=ac.currentTime+.05;
    const bpm=boss?112:84+intensity*18,s16=60/bpm/4;
    while(next<ac.currentTime+.18){
      const t=next,b=step%16,bar=(step>>4),ch=(boss?CB:CH)[bar%4];
      if(b===0){pad(ch,t,s16*16,.022+intensity*.012);osc('sine',ch[0]/2,t,s16*15,.2,mus,0,.05)}
      if(intensity>.18||boss){if(b===0||b===10)drum(t,.5);if(b===6&&bar%2)drum(t,.32,100)}
      if(intensity>.45||boss){if(b%4===2)drum(t,.2,130);if(b%2)noise(t,.03,.05,'highpass',5000,mus)}
      if(intensity>.7||boss){if([0,3,6,8,11,14].includes(b))osc('sawtooth',ch[0]/2*(b===11?1.5:1),t,.16,.1,mus)}
      if(b%4===0&&((bar*7+b)%5<3)&&!boss){const f=SC[(bar*3+b*5+(bar%3))%7];osc('triangle',f,t,1.1,.06,mus);osc('triangle',f,t,1.1,.06,verb)}
      if(boss&&b%2===0)osc('square',ch[(b/2)%3]*2,t,.12,.022,mus);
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
    // a low, falling two-note call: the beast in trouble
    moan(){const t=ok('moan',3);if(t)for(const[d,f]of[[0,185],[.42,139]])for(const[m,g]of[[1,.2],[1.5,.09],[2,.06]])osc('sawtooth',f*m,t+d,.75,g,fxb,f*m*.82,.07)},
    crack(){const t=ok('crack',.4);if(t)for(let i=0;i<5;i++)noise(t+i*.09+Math.random()*.05,.07,.3,'bandpass',2200-i*250,fxb,700,4)},
    splash(){const t=ok('splash',.16);if(t)noise(t,.4,.26,'lowpass',1500,fxb,260)},
    rumble(){const t=ok('rumble',1);if(t){const a=ac.createGain();a.connect(fxb);for(let i=0;i<8;i++)noise(t+i*.55,1.1,.1+Math.min(i,5)*.07,'lowpass',150+i*28,a,90);osc('sine',41,t,4.6,.3,a,34,1.6)}},
    drum(){const t=ok('drum',.4);if(t)for(const d of[0,.2]){osc('sine',118,t+d,.5,.4,fxb,48);noise(t+d,.06,.16,'lowpass',700,fxb)}},
    horn(){const t=ok('horn',.5);if(t)[73.4,110,146.8].forEach(f=>{osc('sawtooth',f,t,2.4,.12,fxb,f*1.01,.4)})},
    dawn(){if(!ac)return;const t=ac.currentTime;[146.8,220,293.7,370,440,587,740,880].forEach((f,i)=>{osc('triangle',f,t+i*.35,7,.09,mus,0,1);osc('sine',f*2,t+i*.35,6,.03,verb,0,1)})},
  };
  return{init,vol,seq,...S,mood(i,b){intensity+=(i-intensity)*.02;boss=b;if(windG)windG.gain.value=.04+.05*(1-i)},gale(g){if(windG)windG.gain.value=g},get on(){return!!ac},suspend(){ac&&ac.suspend()},resume(){ac&&ac.resume()}};
})();
