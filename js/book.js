// The field guide. Studio draws small live scenes with the game's own models; GUIDE holds what each page says.
// Numbers come from data.js, so the guide stays right when the balance changes.
const Studio=(()=>{
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,W=1100,HH=1100;
  let gl,sc,cam,lit,inst,sun,hemi,lamp,hero,base,segs,segN=0,decs=[],decN=0,live=null;const kinds={},herd={},boss={},faces={},queue=[];
  const dm=new T3.Matrix4(),dq=new T3.Quaternion(),de=new T3.Euler(0,0,0,'YXZ'),dv=new T3.Vector3(),ds=new T3.Vector3(),c=new T3.Color(),fwd=new T3.Vector3(0,0,1);
  function init(){
    gl=new T3.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});gl.setSize(W,HH);gl.setScissorTest(true);gl.setClearColor(0,0);gl.toneMapping=T3.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;gl.shadowMap.enabled=true;gl.shadowMap.type=T3.PCFShadowMap;
    sc=new T3.Scene();cam=new T3.PerspectiveCamera(34,1,.5,400);lit=litMat(false);inst=litMat(true);
    hemi=new T3.HemisphereLight(0xbfe6e6,0x4a4a63,1.9);sun=new T3.DirectionalLight(0xffe9cf,2.3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.001;sun.shadow.normalBias=.05;lamp=new T3.PointLight(0xffa050,0,0,1.6);
    base=new T3.Mesh(new T3.CylinderGeometry(1,.93,1,40),new T3.MeshLambertMaterial({color:0xcfe6e6}));base.receiveShadow=true;
    segs=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),new T3.MeshBasicMaterial({toneMapped:false}),160);segs.frustumCulled=false;segs.setColorAt(0,c);
    // the game's own danger shapes, on flat ground
    const fs=FX.dec.material.fragmentShader,pg=new T3.PlaneGeometry(2,2).rotateX(-Math.PI/2);
    for(let i=0;i<40;i++){const m=new T3.Mesh(pg,new T3.ShaderMaterial({transparent:true,depthWrite:false,blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.OneMinusSrcAlphaFactor,blendEquation:T3.AddEquation,uniforms:{t:{value:0},b:{value:new T3.Vector4()},cc:{value:new T3.Vector4()}},
      vertexShader:'uniform vec4 b,cc;varying vec2 p,w;varying vec4 vB,vC;void main(){p=position.xz;vB=b;vC=cc;vec4 q=modelMatrix*vec4(position,1.);w=q.xz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:fs}));m.renderOrder=3;m.frustumCulled=false;decs.push(m);sc.add(m)}
    hero=makePlayer(lit);sc.add(hemi,sun,sun.target,lamp,base,segs,hero);
  }
  // flames for the small beast: the game draws its fire with sparks, which a still picture cannot show
  const FIRE=c=>()=>new Kit().cone(.55,1.5,0,0,0,c,{glow:.55},5).build(),OWN={flame:FIRE(0xe8401c),flame2:FIRE(0xff8a2a)};
  const G={
    // one model: kind, place, facing, size, then stride, flash and whether it walks
    put(k,x,y,z,yaw=0,s=1,o={}){let m=kinds[k];if(!m){const g=(OWN[k]?OWN[k]():k.startsWith('folk_')?GEO.folk(k.slice(5)):GEO[k]()).clone();const a=new T3.InstancedBufferAttribute(new Float32Array(80*4),4);g.setAttribute('aInst',a);m=kinds[k]=new T3.InstancedMesh(g,inst,80);m.a=a;m.castShadow=!/gem|bolt|orb|lantern|coal|flame/.test(k);m.frustumCulled=false;m.count=0;sc.add(m)}
      if(m.count>=80)return;const i=m.count++;de.set(o.rx||0,yaw,o.rz||0);dm.compose(dv.set(x,y,z),dq.setFromEuler(de),ds.set(s,s*(o.sy||1),s));m.setMatrixAt(i,dm);m.a.setXYZW(i,o.ph||0,o.fl||0,o.mv||0,0)},
    // flat shapes: 0 filling disc, 1 rolling ring, 2 filling lane, 3 glow, 4 fire, 5 dashed ring, 6 open water
    flat(k,x,z,rx,rz=rx,pr=0,col=DANGER,al=.95,th=.1,rot=0){const m=decs[decN];if(!m||rx<=.01)return;decN++;m.visible=true;m.position.set(x,.03+decN*.004,z);m.scale.set(rx,1,rz);m.rotation.y=rot;const u=m.material.uniforms;u.b.value.set(k,pr,th,0);c.set(Look.hue(col)).convertLinearToSRGB();u.cc.value.set(c.r,c.g,c.b,al);u.t.value=G.t},
    beam(x1,y1,z1,x2,y2,z2,w,col){if(segN>=160)return;ds.set(x2-x1,y2-y1,z2-z1);const L=ds.length()||.01;dq.setFromUnitVectors(fwd,ds.normalize());dm.compose(dv.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2),dq,ds.set(w,w,L));segs.setMatrixAt(segN,dm);segs.setColorAt(segN,c.set(col));segN++},
    ground(r,col=0xc4dedf){base.visible=true;base.scale.set(r,1,r);base.position.y=-.5;base.material.color.set(col).multiplyScalar(.5);G.r=r},
    hero(id,x,z,yaw=0,o={}){hero.visible=true;hero.position.set(x,o.y||0,z);hero.rotation.set(o.lean||0,yaw,0,'YXZ');for(const k in hero.cloaks)hero.cloaks[k].visible=k===id;hero.legs.forEach((l,i)=>l.rotation.x=o.walk?Math.sin(G.t*11+i*Math.PI)*.8:0);hero.arm.rotation.x=Math.sin(G.t*3)*.05-.1;hero.gold.visible=!!o.gold;hero.logs.forEach((l,i)=>l.visible=i<(o.logs||0));lamp.position.set(x,3.4,z+.4);lamp.intensity=26},
    beast(x,z,yaw,s,o={}){const kd=o.kind||'ember';for(const q in herd)herd[q].visible=false;const beast=herd[kd]||(sc.add(herd[kd]=makeBeast(lit,kd)),herd[kd]);const w=o.walk?1:0,ph=G.t*1.5;beast.visible=true;beast.scale.setScalar(s);beast.position.set(x,0,z);beast.rotation.y=yaw;const ro=o.roar||0;beast.body.rotation.x=-ro*.16;beast.head.rotation.x=Math.sin(ph*2+1)*.04-ro*.55;beast.head.rotation.y=Math.sin(G.t*.5)*.12;
      beast.legsB.forEach((l,i)=>{const a=ph+[0,.5,.75,.25][i]*TAU,lift=Math.max(0,-Math.sin(a));l.rotation.x=(-Math.cos(a)*.3-lift*.16)*w;l.shin.rotation.x=lift*.75*w});for(const n in beast.gear)beast.gear[n].forEach((l,i)=>{for(const m of l)m.visible=(o.bb&&o.bb[n]||0)>i});for(const n in beast.paths)for(const m of beast.paths[n])m.visible=o.path===n;
      const S1=Math.sin(yaw),C1=Math.cos(yaw),hx=x-S1*1.3*s,hz=z-C1*1.3*s;for(let i=0;i<16;i++){const k=(G.t*.9+i/16)%1,a=i*2.4,r=1.5*s*(1-k);G.put(i%2?'flame':'flame2',hx+Math.cos(a)*r,(15+k*5)*s,hz+Math.sin(a)*r,i,s*2.1*(1-k*.8))}lamp.position.set(hx,19*s,hz);lamp.intensity=380*s},
    boss(id,fn){const key=id+(G.alt?'2':'');let m=boss[key];if(!m){const mt=G.alt?litMat(false):lit;m=boss[key]=BOSSMESH[id](mt);if(G.alt)altBoss(id,m,mt);sc.add(m)}m.visible=true;m.position.set(0,0,0);m.rotation.set(0,0,0);fn&&fn(m)},
    // camera: distance, height, aim height, turn, lens
    view(d,h,y=1,turn=0,fov=34,x=0,z=0){G.v={d:d*.86,h:h*.86,y,turn,fov,x,z}},t:0,bright(k){hemi.intensity=k},
  };
  function paint(cv,fn,t,dt,st,opt){
    if(!gl)init();const w=cv.width,h=cv.height;for(const k in kinds)kinds[k].count=0;for(const k in boss)boss[k].visible=false;for(const d of decs)d.visible=false;hero.visible=base.visible=false;for(const q in herd)herd[q].visible=false;segN=decN=0;lamp.intensity=0;hemi.intensity=1.9;G.t=t;G.r=6;G.view(16,8);
    fn(G,{t,dt,st,...opt});for(const k in kinds){kinds[k].instanceMatrix.needsUpdate=true;kinds[k].a.needsUpdate=true}segs.count=segN;segs.instanceMatrix.needsUpdate=true;segs.instanceColor.needsUpdate=true;
    const v=G.v,a=v.turn+(opt.spin||0),as=w/h,q=v.d*Math.max(1,1.25/as);cam.fov=v.fov;cam.aspect=as;cam.updateProjectionMatrix();cam.position.set(v.x+Math.sin(a)*q,v.h*q/v.d,v.z+Math.cos(a)*q);cam.lookAt(v.x,v.y,v.z);
    const R0=Math.max(G.r,v.d*.45);sun.position.set(R0*.8,R0*1.7,R0*1.1);const s=sun.shadow.camera;if(s.right!==R0){s.left=s.bottom=-R0;s.right=s.top=R0;s.near=.1;s.far=R0*5;s.updateProjectionMatrix()}
    gl.setViewport(0,0,w,h);gl.setScissor(0,0,w,h);gl.render(sc,cam);const o=cv.getContext('2d');o.clearRect(0,0,w,h);o.drawImage(gl.domElement,0,HH-h,w,h,0,0,w,h);
  }
  // still pictures are drawn once, one a frame, then kept
  function next(){const q=queue.shift();if(!q)return;try{if(!faces[q.k]){const cv=document.createElement('canvas');cv.width=cv.height=168;paint(cv,PICS(q.k),1.3,0,{},{still:true});faces[q.k]=cv}show(q.cv,q.k)}catch(e){console.warn('picture',q.k,e)}if(queue.length)requestAnimationFrame(next)}
  const show=(cv,k)=>{cv.getContext('2d').drawImage(faces[k],0,0);cv.classList.add('in')};
  const frame=now=>{const L=live;if(!L)return;if(!L.cv.isConnected){live=null;return}requestAnimationFrame(frame);const dt=Math.min(.05,(now-L.last)/1000||0);L.last=now;if(document.hidden)return;
    const q=Math.min(devicePixelRatio||1,1.5),w=Math.min(W,Math.round(L.cv.clientWidth*q)),h=Math.min(HH,Math.round(L.cv.clientHeight*q));if(!w||!h)return;if(L.cv.width!==w||L.cv.height!==h){L.cv.width=w;L.cv.height=h}
    L.t+=dt;if(L.turns&&!L.grab&&!still)L.spin+=dt*.35;try{paint(L.cv,L.fn,L.t,dt,L.st,{...L.opt,spin:L.spin})}catch(e){console.error('scene',e);live=null}};
  return{
    // fill every waiting picture inside an element
    fill(root){queue.length=0;for(const cv of root.querySelectorAll('canvas[data-pic]')){const k=cv.dataset.pic;cv.width=cv.height=168;if(faces[k])show(cv,k);else queue.push({cv,k})}if(queue.length)requestAnimationFrame(next)},
    // run a scene in a canvas until it leaves the page. turns: a model you can spin
    play(cv,fn,opt={},turns=false){const was=live;live={cv,fn,opt,turns,t:0,spin:0,st:{},last:performance.now()};if(!was)requestAnimationFrame(frame);
      if(turns){cv.classList.add('turn');cv.onpointerdown=e=>{const L=live;if(!L||L.cv!==cv)return;cv.setPointerCapture(e.pointerId);L.grab=e.clientX;L.from=L.spin};cv.onpointermove=e=>{const L=live;if(L&&L.cv===cv&&L.grab)L.spin=L.from-(e.clientX-L.grab)*.012};cv.onpointerup=cv.onpointercancel=()=>{if(live)live.grab=0}}},
    get busy(){return!!live&&live.cv.isConnected},
    // pictures already drawn, and the orb, hold the old danger colour
    recolour(){for(const k in faces)delete faces[k];if(kinds.orb){sc.remove(kinds.orb);kinds.orb.geometry.dispose();delete kinds.orb}},get left(){return queue.length},faces,
  };
})();
const pic=(k,cls='')=>`<canvas class="pic ${cls}" data-pic="${k}" width="168" height="168" aria-hidden="true"></canvas>`;

// ---- scenes ----
const face2=(ax,az,bx,bz)=>Math.atan2(bx-ax,bz-az),ease=k=>k*k*(3-2*k);
const SCENE={
  heroPic:id=>G=>{G.view(8.2,2.9,1.85,.35,27);G.hero(id,0,0,0)},
  hero:id=>G=>{G.ground(3.2);G.view(10,3.6,1.75,.3,30);G.hero(id,0,0,0,{gold:Mastery.rank(id)>3})},
  // stage: the hero in the middle of a few shades, using a weapon exactly as strong as the numbers say
  weapon:(id)=>(G,A)=>{
    const s=BONDS[id]||WEAPONS[id].s(A.lv||1,!!A.evo),q=A.st,dt=A.dt,R0=13;G.ground(R0,0xbcd8dc);G.view(29,23,.4,0,37);
    if(!q.f){q.f=[];q.b=[];q.x=[];q.cd=.6;q.a=0;for(let i=0;i<13;i++)q.f.push({a:i*2.4,d:6+i%4*2,fl:0,hp:3,ph:i,born:9})}
    const p={x:0,z:0};if(id==='trail'){p.x=Math.cos(A.t*.95)*6;p.z=Math.sin(A.t*.95)*6}
    for(const e of q.f){e.d=Math.max(id==='trail'?1:2.6,e.d-dt*1.1);if(e.x===undefined||id!=='trail'){e.x=Math.cos(e.a)*e.d;e.z=Math.sin(e.a)*e.d}else{const m=hyp(p.x-e.x,p.z-e.z)||1;if(m>1.6){e.x+=(p.x-e.x)/m*dt*3.4;e.z+=(p.z-e.z)/m*dt*3.4}}e.fl=Math.max(0,e.fl-dt*6);e.ph+=dt*7;e.born+=dt;e.cool=(e.cool||0)-dt;
      if(e.hp<=0){G.beam(e.x,1,e.z,e.x,1.1,e.z,.1,0xc8fff0);q.x.push({k:'puff',x:e.x,z:e.z,t:0});e.a+=2.2;e.d=11.4;e.hp=3;e.born=0;e.x=Math.cos(e.a)*e.d;e.z=Math.sin(e.a)*e.d}
      const g=Math.min(1,e.born*3);G.put('shade',e.x,Math.abs(Math.sin(e.ph))*.12,e.z,face2(e.x,e.z,p.x,p.z),.95*g,{ph:e.ph,fl:e.fl,mv:1})}
    const hit=(e,n=1,push=1)=>{e.hp-=n;e.fl=1.2;e.d=Math.min(11.5,e.d+push)},by=q.f.filter(e=>e.born>.4).map(e=>[hyp(e.x-p.x,e.z-p.z),e]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]),area=(x,z,r,n,push)=>{for(const e of by)if(hyp(e.x-x,e.z-z)<r+.5)hit(e,n,push)};
    let yaw=by[0]?face2(p.x,p.z,by[0].x,by[0].z):0;q.cd-=dt;const go=q.cd<=0&&by.length;if(go)q.cd=s.cd||1;
    if(id==='brand'){if(go)for(let i=0;i<s.n;i++)q.b.push({x:0,z:0,e:by[i%by.length],hit:s.pierce+1});for(const b of q.b){const a=face2(b.x,b.z,b.e.x,b.e.z);b.x+=Math.sin(a)*dt*23;b.z+=Math.cos(a)*dt*23;G.put('bolt',b.x,1.4,b.z,a,1.2);G.beam(b.x,1.4,b.z,b.x-Math.sin(a)*1.6,1.4,b.z-Math.cos(a)*1.6,.12,0xff9a50);if(hyp(b.x-b.e.x,b.z-b.e.z)<.7){if(s.blast){area(b.x,b.z,s.blast,2,.6);q.x.push({k:'boom',x:b.x,z:b.z,r:s.blast,t:0})}else hit(b.e,1.5,.8);b.dead=1}}q.b=q.b.filter(b=>!b.dead)}
    if(id==='ring'){q.a+=dt*s.spd;const add=(n,r,d)=>{for(let i=0;i<n;i++){const a=q.a*d+i/n*TAU,x=Math.cos(a)*r,z=Math.sin(a)*r;G.put('lantern',x,1.5,z,A.t*2,1);G.flat(3,x,z,2,2,0,0xffb050,.5);for(const e of by)if(e.cool<=0&&hyp(e.x-x,e.z-z)<1.2){e.cool=.38;hit(e,1,.9)}}};add(s.n,s.r,1);if(A.evo)add(s.n,s.r*1.75,-1)}
    if(id==='coal'){if(go)for(let i=0;i<s.n;i++){const e=by[(i*3+(A.t|0))%by.length];q.b.push({x:e.x,z:e.z,y:15+i*3})}for(const b of q.b){b.y-=dt*24;G.put('coal',b.x,Math.max(.4,b.y),b.z,A.t*5,A.evo?1.6:1);G.flat(1,b.x,b.z,s.r,s.r,.9,0xffb060,.6,.08);if(b.y<.5){b.dead=1;area(b.x,b.z,s.r,3,1);q.x.push({k:'boom',x:b.x,z:b.z,r:s.r,t:0});if(A.evo)q.x.push({k:'fire',x:b.x,z:b.z,r:s.r*.8,t:0,life:3})}}q.b=q.b.filter(b=>!b.dead)}
    if(id==='storm'&&go)for(let i=0;i<s.n;i++){let x=0,z=0,y=2.6;const seen=new Set();for(let j=0;j<Math.min(s.jumps,9);j++){let b=null,bd=8;for(const e of by){const d=hyp(e.x-x,e.z-z);if(!seen.has(e)&&d<(j?bd:12)&&(j||by.indexOf(e)>=i)){b=e;if(!j)break;bd=d}}if(!b)break;seen.add(b);q.x.push({k:'bolt',x,y,z,x2:b.x,z2:b.z,t:0});hit(b,1.5,0);x=b.x;z=b.z;y=1.3}}
    if(id==='pulse'&&go){area(0,0,s.r,1.5,2);q.x.push({k:'wave',x:0,z:0,r:s.r*1.1,t:0})}
    if(id==='lance'&&go)for(let i=0;i<s.n;i++){const a=yaw+i/s.n*TAU,L=Math.min(s.len,R0-.4);q.x.push({k:'ray',a,L,w:s.w,t:0});for(const e of by){const al=e.x*Math.sin(a)+e.z*Math.cos(a);if(al>0&&al<L&&Math.abs(e.x*Math.cos(a)-e.z*Math.sin(a))<s.w+.5)hit(e,2,1)}}
    if(id==='bird'){if(!q.b.length)q.b.push({x:3,z:0,vx:9,vz:9,tr:0});const b=q.b[0],e=by.length?by[(A.t*1.3|0)%by.length]:{x:0,z:0},a=face2(b.x,b.z,e.x,e.z);b.vx=lerp(b.vx,Math.sin(a)*13,dt*4);b.vz=lerp(b.vz,Math.cos(a)*13,dt*4);b.x+=b.vx*dt;b.z+=b.vz*dt;const w=Math.atan2(b.vx,b.vz),h=2.7+Math.sin(A.t*4)*.5,f=Math.sin(A.t*11)*.55+.18;G.put('bird',b.x,h,b.z,w,1.15);for(const k of[0,Math.PI])G.put('wing',b.x,h+.2,b.z,w+k,1.15,{rz:f});G.flat(3,b.x,b.z,4.5,4.5,0,0xff8a40,.8);
      for(const e of by)if(e.cool<=0&&hyp(e.x-b.x,e.z-b.z)<2.6){e.cool=.4;hit(e,1.6,.5)}if((b.tr-=dt)<0){b.tr=.13;q.x.push({k:'fire',x:b.x,z:b.z,r:1.5,t:0,life:1.7})}}
    if(id==='pillar'){if(!q.b.length)q.b.push({x:4,z:2,tr:0});const b=q.b[0],e=by.map(e=>[hyp(e.x-b.x,e.z-b.z),e]).sort((a,c)=>a[0]-c[0])[0];if(e&&e[0]>.3){b.x+=(e[1].x-b.x)/e[0]*dt*5;b.z+=(e[1].z-b.z)/e[0]*dt*5}const w=1.1+Math.sin(A.t*31)*.25;G.beam(b.x,0,b.z,b.x,26,b.z,w*1.3,0x9be4ff);G.beam(b.x,0,b.z,b.x,26,b.z,w*.7,0xffffff);G.flat(3,b.x,b.z,5.4,5.4,0,0xaef6ff,1);G.flat(5,b.x,b.z,3.1,3.1,0,0x3fa9c8,.9);
      if((b.tr-=dt)<0){b.tr=.28;area(b.x,b.z,2.8,1,0);const a=A.t*7;q.x.push({k:'bolt',x:b.x+Math.cos(a)*3,y:9,z:b.z+Math.sin(a)*3,x2:b.x,z2:b.z,t:0})}}
    if(id==='halo'){const T=(A.t%2.4)/1.5;if(T<1){const r=Math.max(.1,9.5*Math.sin(T*Math.PI));G.flat(1,0,0,r/.94,r/.94,1,0xff8a40,5,Math.min(.45,1.3/Math.max(1,r)));for(let i=0,n=Math.max(6,r*4|0);i<n;i++){const a=i/n*TAU+A.t*.7,x=Math.cos(a)*r,z=Math.sin(a)*r;G.beam(x,0,z,x,1.3+Math.sin(A.t*17+i*2.3)*.5,z,.28,i%2?0xffb050:0xff6a2a)}for(const e of by)if(e.cool<=0&&Math.abs(hyp(e.x,e.z)-r)<1.1){e.cool=.5;hit(e,1.6,T<.5?1.8:-.6)}}}
    if(id==='herd'){const T=(A.t%3)/1.7,a=(A.t/3|0)*2.1;if(T<1)for(let i=0;i<7;i++){const s=(i-3)*1.75,k=-13+T*27-Math.abs(i-3)*1.2,x=Math.sin(a)*k+Math.cos(a)*s,z=Math.cos(a)*k-Math.sin(a)*s;if(hyp(x,z)>12.5)continue;G.put('hart',x,Math.abs(Math.sin(A.t*8+i))*.35,z,a,1.1,{ph:A.t*17+i,mv:1});for(const e of by)if(e.cool<=0&&hyp(e.x-x,e.z-z)<1.6){e.cool=.4;hit(e,2,.6)}if(i%3===0&&(q.a-=dt)<0){q.a=.06;q.x.push({k:'fire',x,z,r:1.6,t:0,life:1.6})}}}
    if(id==='hound'){while(q.b.length<s.n)q.b.push({x:q.b.length-1,z:2,ph:0,cd:0,i:q.b.length});for(const h of q.b){h.cd-=dt;if(!h.e||h.e.born<.4||h.n>3){h.e=by[h.i%Math.max(1,by.length)];h.n=0}if(!h.e)continue;const a=face2(h.x,h.z,h.e.x,h.e.z),d=hyp(h.e.x-h.x,h.e.z-h.z);if(d>1){h.x+=Math.sin(a)*Math.min(d,dt*s.spd);h.z+=Math.cos(a)*Math.min(d,dt*s.spd);h.ph+=dt*s.spd*1.4}else if(h.cd<=0){h.cd=s.cd;h.n++;hit(h.e,1,.3)}G.put('hound',h.x,Math.abs(Math.sin(h.ph))*.25,h.z,a,A.evo?1.4:1,{ph:h.ph,mv:1})}}
    if(id==='trail'){yaw=-A.t*.95;if((q.tr=(q.tr||0)-dt)<0){q.tr=.17;q.x.push({k:'fire',x:p.x,z:p.z,r:s.r,t:0,life:Math.min(4.6,s.life)})}for(const f of q.x)if(f.k==='fire')for(const e of by)if(e.cool<=0&&hyp(e.x-f.x,e.z-f.z)<f.r+.3){e.cool=.33;hit(e,.6,0)}}
    for(const f of q.x){f.t+=dt;if(f.k==='fire')G.flat(4,f.x,f.z,f.r*1.15,f.r*1.15,0,0xff6a2a,Math.min(1,(f.life-f.t)*2,f.t*6));
      else if(f.k==='boom'){G.flat(1,f.x,f.z,f.r*1.15,f.r*1.15,Math.min(1,f.t/.38),0xffa050,2,.16);G.flat(3,f.x,f.z,f.r*1.4,f.r*1.4,0,0xff8a40,1.2*(1-f.t/.45))}else if(f.k==='wave')G.flat(1,0,0,f.r,f.r,Math.min(1,f.t/.42),0xff9a50,2.4,.2);
      else if(f.k==='ray'){const k=1-f.t/.32,x=Math.sin(f.a)*f.L,z=Math.cos(f.a)*f.L;G.beam(0,1.5,0,x,1.5,z,f.w*.8*k,0xffd070);G.beam(0,1.55,0,x,1.55,z,f.w*.35*k,0xffffff)}
      else if(f.k==='bolt'){let x=f.x,y=f.y,z=f.z;const m=mulberry(f.x2*99+(A.t*24|0));for(let i=1;i<=4;i++){const k=i/4,j=i<4?1.3:0,a=lerp(f.x,f.x2,k)+(m()-.5)*j,b=lerp(f.y,1.3,k)+(m()-.5)*j,c=lerp(f.z,f.z2,k)+(m()-.5)*j;G.beam(x,y,z,a,b,c,.17*(1-f.t/.26),0xaef6ff);x=a;y=b;z=c}}
      else if(f.k==='puff')for(let i=0;i<7;i++){const a=i*.9,k=f.t/.45;G.put('snowb',f.x+Math.cos(a)*k*1.8,1+k*(1.2-k*1.8),f.z+Math.sin(a)*k*1.8,i,.24*(1-k))}}
    q.x=q.x.filter(f=>f.t<(f.life||{boom:.44,wave:.42,ray:.32,bolt:.26,puff:.45}[f.k]));G.hero('hunter',p.x,p.z,yaw,{walk:id==='trail'});
  },
  foePic:(id,s=1)=>G=>{const[d,y]={brute:[14,2.4],warden:[14,2.4],weeper:[11,2],drift:[9.500,1.2],gnawer:[8,.8],wolf:[9,1.1]}[id]||[8.500,1.3];G.view(d,y+d*.24,y,.62,27);G.bright(4.2);G.put(id,0,0,0,0,s,{ph:.8,mv:1})},
  foe:id=>(G,A)=>{
    const t=A.t,q=A.st;G.ground(8.5);G.view(21,12.5,1.1,.25,33);const walk=t*1.1,hx=Math.cos(walk)*4.6,hz=Math.sin(walk)*4.6;
    if(id==='shade'){for(let i=0;i<3;i++){const a=walk-1.1-i*.42,r=4.4+(i%2)*.9;G.put('shade',Math.cos(a)*r,Math.abs(Math.sin(t*7+i))*.12,Math.sin(a)*r,-a,1.05,{ph:t*7+i,mv:1})}G.hero('hunter',hx,hz,-walk,{walk:1})}
    if(id==='wolf'){const c=t%4.2,n=t/4.2|0,s=n%2?-1:1;let x,z,y=0,o={ph:t*12,mv:1},yaw;if(c<2.6){const a=c*1.1*s;x=Math.cos(a)*5.4*s;z=Math.sin(a)*5.4;yaw=-a*1+(s>0?0:Math.PI)}else{const a=2.6*1.1*s,ax=Math.cos(a)*5.4*s,az=Math.sin(a)*5.4;yaw=face2(ax,az,0,0);if(c<3.1){x=ax;z=az;o={ph:0,mv:0,sy:.72,rx:.25}}else{const k=Math.min(1,(c-3.1)/.42);x=lerp(ax,-ax,k);z=lerp(az,-az,k);y=Math.sin(k*Math.PI)*1}}G.put('wolf',x,y,z,yaw,1.15,o);for(const i of[1,2]){const a=t*.9+i*2.1;G.put('wolf',Math.cos(a)*6.4,0,Math.sin(a)*6.4,-a,1,{ph:t*12+i,mv:1})}G.hero('hunter',c>3?Math.min(1,(c-3)*4)*1.9:0,0,yaw?yaw+Math.PI:0)}
    if(id==='weeper'){const c=t%2.6,wx=-5.2+Math.sin(t*.8)*.8,wz=Math.cos(t*.8)*1.6,y=.5+Math.sin(t*3)*.25;G.put('weeper',wx,y,wz,face2(wx,wz,4.2,0),1.05,{ph:t*3,mv:1});if(c<1.5){const k=c/1.5,x=lerp(-4.4,8,k);G.put('orb',x,1.2,lerp(q.z||0,0,k),t*3,1.2);G.flat(3,x,lerp(q.z||0,0,k),1.5,1.5,0,DANGER,.9)}else q.z=wz;G.hero('hunter',4.2,Math.sin(clamp((c-.3)*2.4,0,1)*Math.PI)*2.4,-Math.PI/2,{walk:c>.3&&c<.7})}
    if(id==='brute'){const c=t%4,x=c<1.6?lerp(-6.4,-1.8,c/1.6):-1.8,go=c<1.6;G.put('brute',x,go?Math.abs(Math.sin(t*5))*.1:0,0,Math.PI/2,1,{ph:t*5,mv:go?1:0,rx:c>1.6&&c<2.5?-.18:c<2.9&&c>2.5?.2:0});if(c>1.6&&c<2.5)G.flat(0,1.5,0,3.6,3.6,(c-1.6)/.85);if(c>=2.5&&c<3){const k=(c-2.5)/.5;G.flat(1,1.5,0,4.4,4.4,k,0xffb0d0,2,.18);for(let i=0;i<12;i++)G.put('snowb',1.5+Math.cos(i)*k*4,Math.sin(k*Math.PI)*1.6,Math.sin(i)*k*4,i,.4*(1-k))}G.hero('hunter',c<1.8?1.8:lerp(1.8,6.4,Math.min(1,(c-1.8)*2)),.3,c<1.8?-Math.PI/2:c<2.4?Math.PI/2:-Math.PI/2,{walk:c>1.8&&c<2.3})}
    if(id==='gnawer'){G.ground(11);G.view(29,14,3.2,.35,34);G.beast(2.5,-.5,Math.PI/2,.62);for(let i=0;i<4;i++){const c=(t*.35+i*.25)%1,k=Math.min(1,c*2.2),a=2.2+i*.75,x=2.5+Math.cos(a)*lerp(10,3.4,k),z=1.2+Math.sin(a)*lerp(8,2.7,k);if(k>=1)G.flat(5,x,z,1.5,1.5,0,DANGER,1);G.put('gnawer',x,k<1?0:Math.abs(Math.sin(t*14))*.12,z,face2(x,z,2.5,-.5),1.15,{ph:t*16+i,mv:1})}}
    if(id==='burster'){const c=t%3.6,x=c<1.4?lerp(-7,-1.4,c/1.4):-1.4;if(c<2)G.put('burster',x,c<1.4?Math.abs(Math.sin(t*9))*.2:0,0,Math.PI/2,1.15*(c>1.4?1+(c-1.4)*.3:1),{ph:t*11,mv:c<1.4?1:0,fl:c>1.4?.5+.5*Math.sin(t*30):0});if(c>1.4&&c<2.4)G.flat(0,-1.4,0,3.6,3.6,(c-1.4)/1);if(c>=2.4&&c<2.9){const k=(c-2.4)/.5;G.flat(1,-1.4,0,4.4,4.4,k,DANGER,2.4,.2);for(let i=0;i<14;i++)G.put('shard',-1.4+Math.cos(i*2)*k*4,.3,Math.sin(i*2)*k*4,i,.16*(1-k))}G.hero('hunter',c<1.5?1:lerp(1,5.6,Math.min(1,(c-1.5)*2)),0,c<1.5||c>2?-Math.PI/2:Math.PI/2,{walk:c>1.5&&c<2})}
    if(id==='warden'){G.put('warden',0,0,0,.2+Math.sin(t*.5)*.3,1.05,{ph:t*2,mv:.4});G.flat(1,0,0,7,7,.95,0xc65cff,2.6,.05);for(let i=0;i<5;i++){const a=i/5*TAU+t*.12+.4,x=Math.cos(a)*4.6,z=Math.sin(a)*4.6;G.flat(3,x,z,1.7,1.7,0,0xc65cff,1);G.put(i%3?'shade':'wolf',x,0,z,.2,1,{ph:t*6+i,mv:1})}}
    if(id==='drift'){const c=t%4;if(c<2){const x=lerp(-3,0,c/2);G.put('drift',x,Math.abs(Math.sin(t*4))*.5,0,.6,1.35,{fl:c>1.75?1:0})}else{const k=ease(Math.min(1,(c-2)*1.6));for(let i=0;i<3;i++){const a=i/3*TAU+.4;G.put('shade',Math.cos(a)*4*k,Math.sin(k*Math.PI)*.9,Math.sin(a)*4*k,Math.PI/2-a,1,{ph:t*7+i,mv:1})}if(k<1)for(let i=0;i<9;i++)G.put('snowb',Math.cos(i*.7)*k*3,1+Math.sin(k*Math.PI),Math.sin(i*.7)*k*3,i,.5*(1-k))}}
    if(id==='great'){G.view(25,13,2,.25,33);G.flat(5,-2,0,3.9,3.9,0,DANGER,.95);G.put('brute',-2,Math.abs(Math.sin(t*4))*.12,0,.7,1.75,{ph:t*4,mv:1});G.put('chest',5,0,2,t*.6,1.2);G.flat(3,5,2,3.4,3.4,0,GOLD,.9);G.beam(5,0,2,5,9,2,.12,GOLD);G.put('shade',4.6,0,-3.4,.7,1,{ph:t*6,mv:1})}
  },
  bossPic:id=>(G,A)=>{SCENE.boss(id)(G,A);const v={stag:[27,6.6,.75,27],wyrm:[30,3,.5,27],king:[25,5.4,.45,27],night:[46,8,.25,27],thaw:[34,7,.45,27]}[id];G.view(v[0],v[1]+4,v[1],v[2],v[3]);G.ground(.01)},
  boss:id=>(G,A)=>{const t=A.t;G.alt=!!A.evo;
    if(id==='stag'){G.ground(9);G.view(31,9,6.2,.7,31);G.boss('stag',m=>{m.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*2.4+(i%3?Math.PI:0))*.18);m.head.rotation.x=.1+Math.sin(t*.9)*.12})}
    if(id==='wyrm'){G.ground(12,0x9fd2d2);G.view(38,19,2,.4,33);G.flat(6,0,0,10.5,10.5,0,0xffffff,1);G.boss('wyrm',m=>{const P=u=>[Math.cos(u)*7,1.4+Math.sin(u*2+t*.4)*3.1,Math.sin(u)*7];m.segs.forEach((s,i)=>{const u=t*.55-i*.21,a=P(u),b=P(u+.12);s.position.set(...a);s.visible=a[1]>-1.6;s.scale.setScalar(.82);s.lookAt(...b)})})}
    if(id==='king'){G.ground(8,0xb9b6c8);G.view(31,10,5.4,.45,33);G.boss('king',m=>{m.arm.rotation.x=-.35+Math.sin(t*1.1)*.35;m.armL.rotation.x=Math.sin(t*2)*.12;m.torso.rotation.z=Math.sin(t*1.1)*.03})}
    if(id==='thaw'){G.ground(9,0x9ab070);G.view(38,11,6.6,.45,33);G.flat(6,-6,3,2.6,2.6,0,0x7a5433,1);G.boss('thaw',m=>{m.arm.rotation.x=-.5+Math.sin(t*.9)*.4;m.armL.rotation.x=Math.sin(t*1.4)*.14;m.torso.rotation.z=Math.sin(t*.9)*.03})}
    if(id==='night'){G.ground(12,0x9db0c4);G.view(52,13,9,.25,33);G.boss('night',m=>{m.mask.position.set(0,10.5+Math.sin(t*1.3)*.6,0);m.mask.rotation.set(.1,Math.sin(t*.5)*.12,Math.sin(t*.8)*.05);m.hands.forEach((h,i)=>{const c=(t+i*1.6)%3.2,k=c<.5?ease(c/.5):c<1.1?1:c<1.7?1-ease((c-1.1)/.6):0,s=i?-1:1;h.position.set(s*9.5,lerp(7,.9,k),5);h.rotation.set(k>.5?0:-.35,0,0);if(c>2.3||c<.5)G.flat(0,s*9.5,6.5,4.6,4.6,c>2.3?(c-2.3)/1.4:(c+.9)/1.4)})})}
  },
  folkPic:id=>G=>{G.view(6,2.4,.98,.4,27);G.put('folk_'+id,0,0,0,0,1,{ph:.4,mv:.4})},
  folk:id=>(G,A)=>{G.ground(3);G.view(9,3.6,1.15,.35,30);G.put('folk_'+id,0,Math.abs(Math.sin(A.t*3))*.05,0,0,1.25,{ph:A.t*3,mv:.35});G.flat(5,0,0,2.3,2.3,0,GOLD,.6)},
  steed:id=>G=>{G.ground(12);G.view(id==='tortoise'?44:48,14,id==='elk'?9.5:7.500,.75,34);G.beast(0,0,0,1,{walk:1,kind:id})},
  path:id=>G=>{G.ground(12);G.view(46,17,8.500,.8,34);G.beast(0,0,0,1,{walk:1,path:id,kind:S.steed})},
  // key: path/beast
  pathPic:id=>G=>{const[p,k]=id.split('/');G.ground(.01);G.view(k==='tortoise'?43:41,17,9,.8,33);G.beast(0,0,0,1,{kind:k,path:p})},
  steedPic:id=>G=>{G.ground(.01);const v={ember:[30,8.500],elk:[33,11],tortoise:[33,6.500]}[id];G.view(v[0],v[1]+3,v[1],.62,30,0,2);G.beast(0,0,0,1,{kind:id})},
  gift:id=>(G,A)=>{G.ground(12);const v={thick:[46,.85],deep:[44,.6],tower:[48,2.5],mortar:[42,.45],drum:[46,1],tread:[40,.8]}[id];G.view(v[0],id==='tread'?11:21,id==='tread'?7:10.500,v[1],34);G.beast(0,0,0,1,{bb:{[id]:A.lv||1}})},
  find:id=>(G,A)=>{const t=A.t;G.ground(4.4);G.view(13,6.5,1.2,.3,31);
    if(id==='gem')for(let i=0;i<9;i++){const a=i*2.4,r=i?1+i*.3:0;G.put('gem',Math.cos(a)*r,.65+Math.sin(t*3+i)*.12,Math.sin(a)*r,t*2+i,i?1:1.9)}
    if(id==='wood'){G.view(17,8,2.2,.3,31);G.put('ember',-.8,0,-.6,.4,1,{rz:Math.sin(t*50)*(t%1<.12?.03:0)});G.flat(3,-.8,-.6,4,4,0,0xff8a45,.7);for(let i=0;i<3;i++)G.put('log',2.1+i*.5,.5+Math.sin(t*3+i)*.12,1.2-i*.9,t+i,1.25)}
    if(id==='heart'){G.flat(3,0,0,2.6,2.6,0,0x5dffb8,1);G.flat(1,0,0,1.3,1.3,.8,0x9dffd8,2,.2);for(let i=0;i<10;i++){const k=(t*.6+i/10)%1;G.beam(Math.cos(i*2.4)*.7,k*2.6,Math.sin(i*2.4)*.7,Math.cos(i*2.4)*.7,k*2.6+.2,Math.sin(i*2.4)*.7,.13*(1-k),0x7dffc8)}}
    if(id==='relic'){G.put('chest',0,0,0,.35,1.5);G.flat(3,0,0,3.6,3.6,0,GOLD,.9);G.beam(0,1,0,0,12,0,.16,GOLD)}},
  // signs: the shapes and colours that mean something
  sign:id=>(G,A)=>{const t=A.t,c=t%3.4;G.ground(8.5);G.view(21,14,.6,.2,33);
    if(id==='disc'){if(c<1.9)G.flat(0,0,0,4,4,c/1.9);else if(c<2.4){G.flat(1,0,0,5,5,(c-1.9)*2,0xffb0d0,2,.18);for(let i=0;i<12;i++)G.put('shard',Math.cos(i*2)*3,-.2,Math.sin(i*2)*3,i,.3*Math.sin((c-1.9)*2*Math.PI))}const k=ease(clamp((c-.5)*1.5,0,1));G.hero('hunter',k*6,0,Math.PI/2,{walk:k>0&&k<1})}
    if(id==='lane'){if(c<1.8)G.flat(2,0,0,1.9,8,c/1.8,DANGER,.95,0,Math.PI/2);else if(c<2.2)G.beam(-8,1.5,0,8,1.5,0,2.4*(1-(c-1.8)/.4),0xff6aa8);const k=ease(clamp((c-.5)*1.6,0,1));G.hero('hunter',1,k*4.4,0,{walk:k>0&&k<1})}
    if(id==='wave'){const r=c*4.6;if(r<9)G.flat(1,-1,0,r/.94,r/.94,1,DANGER,3,Math.min(.4,1.1/Math.max(1,r)));const d=clamp((c-.95)*4.5,0,1),x=lerp(4.6,1.4,ease(d));G.hero('hunter',c>2.7?lerp(1.4,4.6,(c-2.7)/.7):x,0,c>2.7?Math.PI/2:-Math.PI/2,{lean:d>0&&d<1?.5:0,walk:c>2.7})}
    if(id==='orb'){for(let i=0;i<5;i++){const a=Math.PI/2+(i-2)*.24,r=2+c*4;if(r<10){const x=-7+Math.sin(a)*r,z=Math.cos(a)*r;G.put('orb',x,1.2,z,t*3,1.2);G.flat(3,x,z,1.4,1.4,0,DANGER,.9)}}G.hero('hunter',3,1.45,-Math.PI/2)}
    if(id==='pink')SCENE.foe('great')(G,A);if(id==='violet')SCENE.foe('warden')(G,A);
    if(id==='gold'){const q=c%3.4;G.flat(5,0,0,3.6,3.6,0,GOLD,.95);const k=ease(clamp(q/.9,0,1)),h=clamp((q-.9)/1.1,0,1);if(h>0&&h<1)G.flat(0,0,0,3.6*h,3.6*h,0,GOLD,.7);G.put('folk_archer',0,Math.abs(Math.sin(t*(h>=1?9:3)))*(h>=1?.25:.05),0,1.2,1.25,{ph:t*3,mv:.3});G.beam(0,3,0,0,10,0,.1,GOLD);G.hero('hunter',lerp(7,2,k),.6,-Math.PI/2,{walk:k<1})}
    if(id==='light'){G.ground(13);G.view(36,19,3,.35,34);G.beast(0,0,.9,.55);const r=10+Math.sin(t*.7)*.8;G.flat(1,0,0,r,r,.96,0xff7a30,3,.07);G.flat(3,0,0,r,r,0,0xff8a45,.45);const a=.8,d=9.7+Math.sin(t*.9)*2;G.hero('hunter',Math.sin(a)*d,Math.cos(a)*d,a+Math.PI,{walk:1})}},
  land:i=>(G,A)=>{const t=A.t,R0=11;G.ground(R0,_c.set(REGIONS[i].ground).lerp(new T3.Color(0xffffff),.25).getHex());G.view(33,17,2.6,.25,33);const at=(k,l)=>l.forEach(([x,z,s=1],n)=>G.put(k,x,-.1,z,n*2.1,s));
    if(i===0){at('pine',[[-7,-5,1],[-3.500,-8,1.1],[2,-8.500,.9],[7,-5.500,1.1],[-8.600,.5,.8],[8.600,1,.75]]);at('ember',[[-1.5,-3.4,1]]);at('rock',[[5,4,.6]]);G.flat(3,-1.5,-3.4,4,4,0,0xff8a45,.7);G.hero('hunter',.8,-2,-2.2)}
    if(i===1){at('shard',[[-7,-5,1],[-4.500,-7.500,.8],[6.500,-6,1.1],[8.500,-1.500,.7]]);const c=t%5,r=c<1.5?0:Math.min(1,(c-1.5)*4)*3.4;if(c<1.5)G.flat(0,-1,2,3.7,3.7,c/1.5);else G.flat(6,-1,2,r*1.15,r*1.15,0,0xffffff,Math.min(1,(5-c)*2));const k=clamp((c-1.7)/1.2,0,1);if(k<1)G.put('wolf',lerp(-6,-1,Math.min(1,c/1.6)),-k*2.4,2,Math.PI/2,1.1,{ph:t*12,mv:1});G.hero('hunter',5,3,-1.6)}
    if(i===2){at('tower',[[-7,-5.500,.8]]);at('arch',[[7,-5,.8]]);at('dead',[[-9,1.5,.8],[3,-9,.8]]);const c=t%4,s=Math.sin(t*4.5)*Math.exp(-c*.7);G.put('bellframe',0,0,-1);G.put('bell',0,4.9,-1,0,1,{rz:s*.7});G.flat(1,0,-1,c*7,c*7,.7,0xc65cff,c<1.5?2:0,.07);G.flat(5,0,-1,3.6,3.6,0,GOLD,.95);for(let n=0;n<5;n++){const a=n/5*TAU+.6;G.put('shade',Math.cos(a)*6,-1.6*(1-Math.min(1,c)),-1+Math.sin(a)*6,-a,1,{ph:t*6+n,mv:1})}}
    if(i===3){at('rock',[[-8,-5,1.2],[8,-5.500,1.3],[-8.500,3,.7]]);at('dead',[[6.500,-8,.8]]);const c=t%5;if(c<3.4)G.flat(2,0,0,4,10,Math.min(1,c/2.2),DANGER,.85);if(c>1.9){const f=-14+(c-1.9)*11;for(let n=0;n<46;n++){const u=(n*.618)%1,v=(n*.755)%1,z=f-v*6;if(Math.abs(z)<R0-1)G.put('snowb',(u*2-1)*3.8,.7+Math.abs(Math.sin(t*9+n*2))*1.2,z,n,.6+(n*.37%1),{rx:t*8+n})}}G.hero('hunter',lerp(0,6.4,ease(clamp(c-.5,0,1))),3,Math.PI/2,{walk:c>.5&&c<1.5})}
    if(i===4){at('birch',[[-8,-5,1],[-4,-8.500,.9],[8,-5,1.05],[4.500,-8.500,.85]]);at('reed',[[-6,2,1.1],[-7,3.5,1],[7.500,2,1.1],[2,-6,1]]);G.flat(6,6,4.6,2.6,2.6,0,0x7a5433,1);const c=t%5;if(c<3)G.flat(2,-1,0,3.4,10,Math.min(1,c/1.8),DANGER,.85);if(c>1.5){const f=-14+(c-1.5)*11;for(let n=0;n<40;n++){const u=(n*.618)%1,v=(n*.755)%1,z=f-v*6;if(Math.abs(z)<R0-1)G.put('foam',-1+(u*2-1)*3.2,.5+Math.abs(Math.sin(t*9+n*2))*.9,z,n,.6+(n*.37%1),{rx:t*8+n})}}G.hero('hunter',lerp(-1,5,ease(clamp(c-.4,0,1))),1.5,Math.PI/2,{walk:c>.4&&c<1.4})}},
  road:id=>G=>{const r=ROUTES[id],m=mulberry(id.length*77+id.charCodeAt(0));G.ground(12,_c.set(0x9fc0c6).lerp(new T3.Color(r.tint[0]),.55).getHex());G.view(36,19,2.4,.3,33);let n=0;
    for(let i=0;i<r.sets.length;i+=2)for(let j=Math.min(6,Math.ceil(r.sets[i+1]));j--;){const a=n*2.4+m()*.6,d=6.5+m()*3.4;n++;const big=/tower|arch|bone/.test(r.sets[i]);G.put(r.sets[i],Math.cos(a)*(big?6:d),-.1,Math.sin(a)*(big?-6:d),a,big?.7:.7+m()*.3)}
    if(r.wood>1){G.put('ember',-3,0,-2,0,1);G.put('ember',4,0,-4,2,.9)}const f=r.foes?Object.keys(r.foes):[];f.forEach((k,i)=>{for(let j=0;j<(k==='wolf'?4:2);j++)G.put(k,(i?2.6:-2.6)+j*1.5-1,0,1.5+j*1.3,.5,1,{ph:G.t*6+j+i,mv:1})});if(r.eliteT){G.flat(5,0,2,3.6,3.6,0,DANGER,.9);G.put('brute',0,0,2,.4,1.6,{ph:G.t*4,mv:1})}if(r.folkT)['healer','scout','smith'].forEach((k,i)=>G.put('folk_'+k,i*2.2-2.2,0,2,.3,1.25,{ph:G.t*3+i,mv:.35}));if(r.speed){G.beast(0,0,1.2,.5,{walk:1})}},
  // stops beside the road
  way:id=>(G,A)=>{const t=A.t,c=t%6,k=ease(clamp(c/1.4,0,1)),R0=3.6;G.ground(9);G.view(25,13,2,.25,32);const x=lerp(7.6,2.7,k),walk=c<1.4,h=clamp((c-1.4)/1.8,0,1),done=c>3.2;
    if(id==='wisp'){const a=t*1.1,b=a-.75;G.put('gem',Math.cos(a)*5,1.8+Math.sin(t*3)*.3,Math.sin(a)*5,t*4,2.1);G.flat(3,Math.cos(a)*5,Math.sin(a)*5,3.6,3.6,0,0x7dffc8,1);for(let i=0;i<7;i++){const q=a-i*.07;G.put('gem',Math.cos(q)*5,1.7,Math.sin(q)*5,i,.5-i*.06)}G.hero('hunter',Math.cos(b)*5,Math.sin(b)*5,-b,{walk:1});return}
    if(!done||id==='spring')G.flat(5,0,0,R0,R0,0,GOLD,.95);if(!done&&h>0&&id!=='spring')G.flat(0,0,0,R0*h,R0*h,0,GOLD,.7);
    if(id==='giant'){G.put('brute',0,done?Math.abs(Math.sin(t*4))*.12:0,0,done?1:.3,1.5,{ph:done?t*4:0,mv:done?1:0,fl:done?0:.1});if(!done)for(let i=0;i<5;i++)G.put('shard',Math.cos(i*1.26+.5)*1.8,-.3,Math.sin(i*1.26+.5)*1.4,i,.55);else G.flat(5,0,0,2.8,2.8,0,DANGER,.9)}
    else G.put(id,0,0,0,id==='idol'||id==='sled'?.35:0,1);
    if(done&&(id==='shrine'||id==='beacon')){const y=id==='beacon'?5.4:2.7;for(let i=0;i<12;i++){const q=(t*.9+i/12)%1;G.put(i%2?'flame':'flame2',Math.cos(i*2.4)*.5*(1-q),y+q*2,Math.sin(i*2.4)*.5*(1-q),i,1-q*.8)}G.flat(3,0,0,7,7,0,0xff8a45,.7)}
    if(id==='spring'){G.flat(3,0,0,4.2,4.2,0,0x66e0d0,1);G.flat(1,0,0,2.3,2.3,(t*.4)%1,0xc8fff4,1,.12);for(let i=0;i<8;i++){const q=(t*.4+i/8)%1;G.put('snowb',Math.cos(i*2)*1.5,q*4,Math.sin(i*2)*1.5,i,.3*(1-q))}}
    if(done&&id==='sled')for(let i=0;i<5;i++)i<3?G.put('log',-1.4+i*1.2,.5,2.4,t+i,1.1):G.put('wolf',-6.5+(i-3)*1.6,0,-3.5,.9,1,{ph:t*10+i,mv:1});
    if(done&&id==='camp')for(let i=0;i<2;i++)G.put(i?'folk_healer':'folk_smith',3.6+i*1.5,Math.abs(Math.sin(t*8+i))*.15,2.2,1.2,1.2,{ph:t*8+i,mv:1});
    if(done&&id==='idol')for(let i=0;i<6;i++){const a=i/6*TAU+t*.1;G.put('shade',Math.cos(a)*7.4,0,Math.sin(a)*7.4,-a-Math.PI/2,1,{ph:t*7+i,mv:1})}
    G.hero('hunter',done&&id==='giant'?lerp(2.7,6.5,Math.min(1,(c-3.2)*2)):id==='spring'?lerp(7.6,1.2,k):x+.4,id==='spring'?.6:1.4,done&&id==='giant'&&c<3.7?Math.PI/2:-Math.PI/2,{walk:walk||done&&id==='giant'&&c<3.7,logs:EVENTS[id].wood&&!done?Math.ceil(EVENTS[id].wood*(1-h)):0})},
  // the walkthrough
  walk:(G,A)=>{G.ground(15);G.view(43,17,5,.55,34);G.beast(0,0,.9,.8,{walk:1});G.flat(1,0,0,13,13,.96,0xff7a30,3,.06);for(let i=0;i<5;i++){const a=A.t*.12+i*1.25+2;G.put(i%2?'wolf':'shade',Math.cos(a)*14,0,Math.sin(a)*14,-a-Math.PI/2+.6,1.2,{ph:A.t*7+i,mv:1})}G.hero('hunter',9.5,5.5,1.4,{walk:1})},
  wood:(G,A)=>{const c=A.t%8,a=[7.5,1.5],b=[-1.5,2.6];G.ground(12);G.view(34,18,3.2,.1,34);G.beast(-5.5,-1.5,.9,.55);G.flat(1,-5,-1,8,8,.96,0xff7a30,3,.07);G.put('ember',9,-.1,0,.4,1,{rz:c>2&&c<4?Math.sin(A.t*50)*.04:0});G.flat(3,9,0,4,4,0,0xff8a45,.6);const k=c<2?ease(c/2):c<4?1:c<6.5?1-ease((c-4)/2.5):0,back=c>=4;G.hero('hunter',lerp(b[0],a[0],k),lerp(b[1],a[1],k),c>2&&c<4?1.9:back?-Math.PI/2:Math.PI/2,{walk:k>0&&k<1,logs:c<2?0:c<4?Math.floor((c-2)*3):c<6.5?6:Math.max(0,6-Math.floor((c-6.5)*8))})},
  home:(G,A)=>{const c=A.t%6,k=ease(Math.min(1,c/4.6)),x=lerp(9,-2,k),z=lerp(5,3,k);G.ground(12);G.view(34,17,3.6,.1,34);G.beast(-5.5,-1.5,.9,.6,{bb:{tower:2,drum:1}});if(c<.8)G.flat(5,10,5.4,2.6,2.6,0,GOLD,.9);G.hero('hunter',x,z,-Math.PI/2-.2,{walk:c<4.6});['healer','archer','woodcutter'].forEach((f,i)=>G.put('folk_'+f,x+1.8+i*1.5,Math.abs(Math.sin(A.t*9+i))*.12,z+.4*(i%2?1:-1),-Math.PI/2-.2,1.2,{ph:A.t*9+i,mv:1}))},
};
// what a picture key means: 'hero:hunter', 'foe:wolf' and so on
const PICS=k=>{const[a,b]=k.split(':');return{hero:SCENE.heroPic,steed:SCENE.steedPic,path:SCENE.pathPic,foe:id=>id==='great'?SCENE.foePic('brute',1.02):SCENE.foePic(id),boss:SCENE.bossPic,folk:SCENE.folkPic,find:id=>(G,A)=>{SCENE.find(id)(G,A);G.ground(.01);const v={gem:[9,1],wood:[15,2.4],heart:[7.5,.9],relic:[9,1.1]}[id];G.view(v[0],v[1]+v[0]*.35,v[1],.3,27)},sign:SCENE.sign,land:i=>SCENE.land(+i),road:SCENE.road,way:id=>(G,A)=>{if(id==='wisp'){G.view(9,3.4,1.7,.3,27);G.put('gem',0,1.8,0,.4,2.6);G.flat(3,0,0,2.6,2.6,0,0x7dffc8,1.4);for(let i=1;i<6;i++)G.put('gem',-i*.42,1.8+Math.sin(i)*.25,-i*.3,i,1.1-i*.17);return}SCENE.way(id)(G,{...A,t:.7});G.ground(.01);G.view(17,7.5,id==='beacon'||id==='idol'?2.8:1.8,.25,30)}}[a](b)};

// ---- words ----
const FOEBOOK={
  shade:['Shade','Walks straight at you, and comes in threes.','Keep walking. A crowd in a line is an easy target.'],
  wolf:['Ice wolf','Runs in packs of four. It circles, crouches, then leaps in a straight line.','When it crouches, step sideways or dash.'],
  gnawer:['Gnawer','Ignores you. It chews on the beast and eats fuel from the hearth.','Clear them off the beast first. They fall quickly.'],
  weeper:['Weeper','Keeps its distance and throws slow magenta orbs.','Step between the orbs. It backs away if you come close.'],
  burster:['Burster','Runs up close, swells and explodes. It also bursts where it dies.','Kill it at a distance and stay clear of the shape it leaves.'],
  brute:['Brute','Slow and very tough. It slams the ground in front of it.','Leave the magenta circle, then come back while it recovers.'],
  drift:['Snowdrift','A walking snowbank. It breaks into three shades when it falls.','Give yourself room before you finish it.'],
  warden:['Warden','Shields every foe inside its violet ring, so they take 60% less damage.','Bring down the warden first. It has no shield of its own.'],
  great:['Great one','A giant brute, warden, wolf or snowdrift with 14 times the health and a dashed ring under it.','It always drops a relic. Fight it near the beast.'],
};
const BOSSBOOK={
  stag:['It hunts at the end of the Hollow Pines.',[['lane','Charge','Lowers its head and runs down the lane. Step to the side.'],['disc','Ice spikes','Circles follow your feet. Keep moving in one direction.'],['orb','Fan of frost','A spread of orbs. Stand in a gap.']]],
  wyrm:['She waits under the Sleeping Sea. Only her head takes full damage.',[['disc','Dive','She goes under and bursts up beneath you, throwing a ring of orbs.'],['orb','Spit','Several fans of orbs from her mouth.'],['orb','Coil','She circles you while orbs fly from her back.']]],
  king:['He rules the Drowned City with a great bell.',[['disc','Bell slam','A circle, then a ring rolls out. Leave the circle, then dash through the ring.'],['wave','Toll','Several rings in a row. He calls snowdrifts afterwards.'],['disc','Leap','He lands on the marked circle and sends out a ring.'],['disc','Falling ice','Many small circles around you.']]],
  thaw:['It waits at the end of the Thawing Shore, past the dawn.',[['lane','Surge','Lanes of meltwater side by side, then again in the gaps. Stand between them.'],['disc','Stomp','A circle, then two rings one after the other. Dash through each.'],['disc','Hail','Many small circles. Some leave mud behind.'],['light','The cold returns','For a few seconds you freeze outside the firelight. Go back to the beast.'],['gold','Melting','It stops to rest and takes far more damage.']]],
  night:['It stands at the top of the Last Mountain. Its hands can be hurt when they come down.',[['disc','Hand slams','One hand after the other, aimed where you are heading.'],['orb','Spiral','Turning streams of orbs. Walk around with them.'],['lane','Dark beams','Lanes from its mask, which chill you badly.'],['light','Snuff','It drinks the hearth fire. Hit it hard and have wood ready.'],['disc','Falling ice','Many circles around you.']]],
};
// the extra attack on Hard
const HARDBOOK={
  thaw:['disc','Closing floes','A ring of ice falls around you with one gap in it. Leave by the gap before the middle breaks.'],
  stag:['lane','The herd','Two shadows join it in a ring around you, and all three charge. Step out between two lanes.'],
  wyrm:['disc','Broken road','She cracks the ice in a line towards you. The open water stays, so move sideways.'],
  king:['wave','Four bells','Bells rise around you and ring one by one. Dash through each ring, or walk out past the bells.'],
  night:['lane','Eclipse','Lanes in every direction, then again in the gaps. Stand between them and step across as they change.'],
};
const SIGNBOOK={
  disc:['Magenta circle','Something is about to hit here. The colour spreads outwards, and it strikes when the shape is full.','Walk out, or dash if you are late.'],
  lane:['Magenta lane','A charge or a beam will run down this strip.','Step sideways, across the lane.'],
  wave:['Rolling ring','A shockwave rolling outwards. You cannot outrun it.','Dash through it as it reaches you.'],
  orb:['Magenta orb','A shot in flight. It hurts and chills you.','Step between them. A roar clears them all.'],
  pink:['Dashed magenta ring','Marks a great one. The same ring marks foes that are biting the beast.','Deal with these first.'],
  gold:['Dashed gold ring','Stand inside and wait. It rescues a person, silences a bell or wakes a stop beside the road.','Stay until the circle is full.'],
  violet:['Violet ring','A warden is shielding everything inside. Foes with a violet glow are shielded.','Find the warden in the middle.'],
  light:['The firelight','The coral ring on the snow. Inside it you warm up, and outside it you freeze.','It shrinks as the fire burns down, so feed the hearth.'],
};
const FINDBOOK={
  gem:['Green shards','Experience. Every foe leaves some. Fill the green bar at the top to gain a level and choose an upgrade.','Bigger shards are worth more.'],
  wood:['Emberwood','Fuel for the hearth. Stand beside a glowing tree to chop it, then walk back to the beast with the logs.','You carry 6 logs, or more with Woodcutter. Logs also keep you a little warmer.'],
  heart:['Warm light','Restores 30 health and all your warmth.','Foes drop it rarely. Great foes and silenced bells always leave one.'],
  relic:['Relic','A chest under a beam of gold light. It gives a choice of upgrades that count twice.','Great ones and great foes always drop one.'],
};
const LANDBOOK=[
  ['Quiet woods and the first foes.','No hazard here. Learn the ground and gather wood.'],
  ['Thin ice cracks open after a magenta warning. Falling in freezes you and slows you down.','Lead foes over the ice. It drowns them too.'],
  ['Bells raise the dead every few seconds once the beast comes near.','Stand in the gold ring to silence a bell. It stuns foes and leaves shards and a warm light.'],
  ['Avalanches sweep down a marked lane.','Get out of the lane, or stand close behind the beast on the side away from the mountain. Foes are swept away.'],
  ['It lies past the dawn, and opens once you have reached the dawn on Hard. Nothing freezes here, but floods run down a marked lane and soak you, and mud slows everything that walks in it.','Shelter close behind the beast from a flood, and dry off in the firelight. Fight foes while they stand in mud.'],
];
// a weapon's numbers at a level, as [name, value] pairs. The guide and the upgrade cards both read these
const weaponStats=(id,lv,evo)=>{const s=WEAPONS[id].s(lv,evo),l=[['Damage',Math.round(s.dmg)]];if(s.cd)l.push([id==='hound'?'Bites every':'Fires every',s.cd.toFixed(2).replace(/0$/,'')+' s']);if(s.n&&id!=='storm')l.push([{brand:'Bolts',ring:'Lanterns',coal:'Coals',lance:'Beams',hound:'Hounds'}[id],id==='ring'&&evo?s.n*2:s.n]);if(s.jumps)l.push(['Leaps',s.jumps]);if(id==='storm'&&evo)l.push(['Storms',s.n]);if(s.blast)l.push(['Blast',s.blast.toFixed(1)+' m']);if(s.r)l.push(['Reach',s.r.toFixed(1)+' m']);if(s.len)l.push(['Length',s.len+' m']);if(s.life)l.push(['Burns for',s.life.toFixed(1)+' s']);return l};
const FIXBOOK={brand:'single foes',ring:'foes that get close',coal:'crowds',storm:'foes close together',pulse:'foes around you',lance:'foes in a line',hound:'foes near you',trail:'foes that chase you'};
const GIFTBOOK={
  tread:l=>`Each step hits everything within ${(5+l*1.3).toFixed(1)} m of the foot.`,mortar:l=>`${Math.ceil(l/2)===1?'One stone':Math.ceil(l/2)+' stones'} every ${(4.2-l*.5).toFixed(1)} seconds.`,
  thick:l=>`${l*200} more health, and ${l*7}% less damage taken.`,deep:l=>`Fire burns ${l*14}% slower and shines ${l*8}% farther.`,
  tower:l=>`Fires every ${(3.1-l*.4).toFixed(1)} seconds and passes through ${1+l} foes.`,drum:l=>`Beats every ${(6.4-l*.7).toFixed(1)} seconds and slows foes within ${13+l*2.5} m.`,
};

// ---- the book itself ----
const Book=(()=>{
  let ch='heroes',at={},lv=1,evo=false,from='title';
  const tag=k=>`<span class="ic">${icon(k)}</span>`,bar=(n,v)=>`<div><span>${n}</span><i><u style="width:${Math.round(clamp(v,.05,1)*100)}%"></u></i></div>`,when=s=>s?`${s/60|0}:${String(s%60).padStart(2,'0')}`:'the start';
  const recipe=(w,p)=>`<div class="recipe"><span>${tag(w)}<b>${WEAPONS[w].name}</b><small>level ${MAXW}</small></span><em>+</em><span>${tag(p)}<b>${PASSIVES[p].name}</b><small>any level</small></span><em>=</em><span class="evo">${tag(w)}<b>${WEAPONS[w].evo}</b><small>evolution</small></span></div>`;
  // the pair a weapon can make. Until it has been made once, only its shadow shows
  const pairing=id=>{const B=BONDS[id],W=k=>`<span>${tag(k)}<b>${WEAPONS[k].name}</b><small>level ${MAXW}</small></span>`,ok=Bonds.known(id);return`<div class="recipe">${W(B.a)}<em>+</em>${W(B.b)}<em>=</em><span class="pairs ${ok?'':'dark'}">${tag(id)}<b>${ok?B.name:'Not found yet'}</b><small>weapon pair</small></span></div>`};
  const levels=(n,e)=>`<div class="lv" role="group" aria-label="Level">${Array.from({length:n},(_,i)=>`<button data-a="booklv" data-v="${i+1}" aria-pressed="${!evo&&lv===i+1}">${i+1}</button>`).join('')}${e?`<button data-a="booklv" data-v="evo" class="ev" aria-pressed="${evo}">Evolved</button>`:''}</div>`;
  const nums=id=>`<dl>${weaponStats(id,lv,evo).map(q=>`<div><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join('')}</dl>`;
  const word=(d,tip)=>`<p>${d}</p>${tip?`<p class="tip">${tip}</p>`:''}`;
  const CH={
    heroes:{name:'Heroes',intro:'Who carries the torch. Three are ready from the start, and three are earned.',list:()=>Object.keys(BEARERS),pic:k=>pic('hero:'+k,Deeds.open(k)?'':'shut'),title:k=>BEARERS[k].name,scene:SCENE.hero,turn:1,
      body:k=>{const B=BEARERS[k],q=B.need,ok=Deeds.open(k);return`${ok?'':`<p class="goal"><b>Locked.</b> ${q.goal} Best so far: ${Deeds.got(k)} of ${q.n}.</p>`}<p>${B.desc}</p><div class="bars">${bar('Health',B.hp/140)}${bar('Speed',(B.spd-.8)/.3)}</div><p class="tip">${WEAPONS[B.weapon].name}: ${WEAPONS[B.weapon].desc}</p><h4>Mastery</h4><ul class="gifts"><li><b>${RANKS[0]} points:</b> start with ${WEAPONS[B.alt].name} if you like.</li>${[1,2].map(t=>`<li><b>${RANKS[t]} points:</b> ${TALENTS[k+t].name}. ${TALENTS[k+t].desc}</li>`).join('')}<li><b>${RANKS[3]} points:</b> a golden mantle.</li></ul><p class="fact">Rank ${Mastery.rank(k)} of ${RANKS.length}, with ${Mastery.points(k)} points. One talent is carried at a time.</p>${q&&ok?'<p class="won">You earned this hero.</p>':''}`}},
    foes:{name:'Foes',intro:'What comes out of the dark, in the order you meet it.',list:()=>[...WAVES.map(w=>w[1]),'great'],pic:k=>pic('foe:'+k),title:k=>FOEBOOK[k][0],scene:SCENE.foe,
      body:k=>{const f=FOES[F[k]],w=WAVES.find(w=>w[1]===k);return word(FOEBOOK[k][1],FOEBOOK[k][2])+(f?`<div class="bars">${bar('Health',Math.sqrt(f.hp/95))}${bar('Speed',f.spd/7.6)}${bar('Harm',f.dmg/20)}</div><p class="fact">Can appear from ${when(w[0])}. Foes grow stronger as time passes.</p>`:'<p class="fact">The first one comes after about 1:15, then roughly one a minute.</p>')}},
    bosses:{name:'Great foes',intro:'One guards the end of each land. Each grows furious twice as it weakens.',list:()=>REGIONS.map(r=>r.boss),pic:k=>pic('boss:'+k),title:k=>bossOf(k,evo?'hard':'').name,scene:SCENE.boss,turn:1,
      body:k=>`<p>${evo?`${ALTS[k].sub}. This is the shape it takes on Hard.`:BOSSBOOK[k][0]}</p><div class="lv" role="group" aria-label="Shape"><button data-a="booklv" data-v="1" class="ev" aria-pressed="${!evo}">Gentle and Normal</button><button data-a="booklv" data-v="evo" class="ev" aria-pressed="${evo}">On Hard</button></div><ul class="moves">${[...(evo?[HARDBOOK[k]]:[]),...BOSSBOOK[k][1]].map(m=>`<li>${mark(m[0])}<span><b>${m[1]}</b>${m[2]}</span></li>`).join('')}</ul><p class="fact">${BOSSES[k].hp.toLocaleString('en')} health. Falling, it leaves a relic, warm light and wood.</p>`},
    weapons:{name:'Attacks',intro:`Your weapons fire on their own. Carry up to ${SLOTW}, and raise each to level ${MAXW}.`,list:()=>Object.keys(WEAPONS),pic:tag,title:k=>evo?WEAPONS[k].evo:WEAPONS[k].name,scene:SCENE.weapon,
      body:k=>`<p>${evo?WEAPONS[k].evoDesc:WEAPONS[k].desc} Good against ${FIXBOOK[k]}.</p>${levels(MAXW,1)}${nums(k)}<h4>How to evolve it</h4>${recipe(k,WEAPONS[k].pair)}<h4>What it joins with</h4>${pairing(Bonds.of(k))}`},
    pairs:{name:'Weapon pairs',intro:`Some weapons belong together. Raise both to level ${MAXW} and they can join.`,list:()=>Object.keys(BONDS),pic:k=>`<span class="ic pairs ${Bonds.known(k)?'':'dark'}">${icon(k)}</span>`,title:k=>Bonds.known(k)?BONDS[k].name:'Not found yet',scene:SCENE.weapon,shut:k=>!Bonds.known(k),
      body:k=>{const B=BONDS[k],ok=Bonds.known(k);return`<p>${ok?B.desc:B.clue}</p><h4>How to join them</h4>${pairing(k)}<p class="tip">Both weapons keep firing after they join, and they share one weapon slot, so you have room for another.</p>${ok?`<p class="fact">Each partner that has also evolved makes the shared attack a quarter stronger.</p>`:'<p class="fact">Join them once on any journey and this page fills in.</p>'}`}},
    skills:{name:'Skills',intro:`Quiet strengths. Carry up to ${SLOTP}, each up to level ${MAXP}. Each one also lets a weapon evolve.`,list:()=>Object.keys(PASSIVES),pic:tag,title:k=>PASSIVES[k].name,scene:k=>SCENE.weapon(partner(k)),fix:{lv:MAXW,evo:true},
      body:k=>`<p>${PASSIVES[k].desc} for each level.</p><h4>The weapon it evolves</h4>${recipe(partner(k),k)}<p class="fact">Above: ${WEAPONS[partner(k)].evo}. ${WEAPONS[partner(k)].evoDesc}</p>`},
    steeds:{name:'Beasts',intro:'Who carries the fire. One is ready from the start, and two are earned.',list:()=>Object.keys(STEEDS),pic:k=>pic('steed:'+k,Deeds.open(k)?'':'shut'),title:k=>'The '+STEEDS[k].short,scene:SCENE.steed,turn:1,
      body:k=>{const B=STEEDS[k],q=B.need,ok=Deeds.open(k);return`${ok?'':`<p class="goal"><b>Locked.</b> ${q.goal} Best so far: ${Deeds.got(k)} of ${q.n}.</p>`}<p>${B.desc}</p><div class="bars">${bar('Health',B.hp/1.6)}${bar('Speed',B.spd/1.25)}${bar('Riders',1/B.folk/1.67)}</div><p class="tip">${{ember:'A good choice for any road, and the only beast of the daily journey. The weekly challenge changes beast each week.',elk:'You spend less time in each land, so gather wood and shards quickly. Iron Plates help it most.',tortoise:'People turn up far more often beside it, and a crowded deck fights well. Keep wood coming, because the journey is longer.'}[k]}</p>${q&&ok?'<p class="won">You earned this beast.</p>':''}`}},
    paths:{name:'Beast paths',intro:'After the second great foe, you choose what the beast becomes. It lasts for the rest of the journey.',list:()=>Object.keys(PATHS),pic:k=>pic(`path:${k}/ember`),title:k=>PATHS[k].name,scene:SCENE.path,turn:1,body:k=>`<p>${PATHS[k].gain}</p><p><b>The price:</b> ${PATHS[k].cost.replace(/^./,c=>c.toLowerCase())}</p><p class="tip">${PATHS[k].tip}</p>`},
    beast:{name:'Beast gifts',intro:`Gear for the beast. It carries ${SLOTB} of these 6 kinds, each up to level ${MAXB}, and every level shows on its body.`,list:()=>Object.keys(BEASTS),pic:tag,title:k=>BEASTS[k].name,scene:SCENE.gift,turn:1,body:k=>`<p>${BEASTS[k].desc}.</p>${levels(MAXB)}<p class="fact">${GIFTBOOK[k](lv)}</p>`},
    people:{name:'People',intro:'Stranded travellers. Each one you bring home rides on the beast and works.',list:()=>Object.keys(TRADES),pic:k=>pic('folk:'+k),title:k=>TRADES[k].name[0].toUpperCase()+TRADES[k].name.slice(1),scene:SCENE.folk,turn:1,body:k=>word(TRADES[k].desc+'.','More people of the same trade do more. If the beast is badly hurt it throws someone off, and you have seconds to fetch them.')},
    finds:{name:'Finds',intro:'Things worth walking to.',list:()=>Object.keys(FINDBOOK),pic:k=>pic('find:'+k),title:k=>FINDBOOK[k][0],scene:SCENE.find,turn:1,body:k=>word(FINDBOOK[k][1],FINDBOOK[k][2])},
    signs:{name:'Signs',intro:'Colours keep their meaning everywhere. Magenta hurts, gold helps and violet shields.',list:()=>Object.keys(SIGNBOOK),pic:mark,title:k=>SIGNBOOK[k][0],scene:SCENE.sign,body:k=>word(SIGNBOOK[k][1],SIGNBOOK[k][2])},
    lands:{name:'Lands',intro:'The journey crosses four lands, always in this order. A fifth lies past the dawn.',list:()=>REGIONS.map((_,i)=>String(i)),pic:k=>pic('land:'+k),title:k=>REGIONS[k].name,scene:k=>SCENE.land(+k),body:k=>word(LANDBOOK[k][0],LANDBOOK[k][1])+`<p class="fact">${BOSSES[REGIONS[k].boss].name} waits at the end.</p>`},
    roads:{name:'Roads',intro:'After each of the first three great foes the road splits, and you choose one of two.',list:()=>Object.keys(ROUTES),pic:k=>`<span class="ic" style="background:#${ROUTES[k].tint[0].toString(16)};color:var(--ink)">${icon(k)}</span>`,title:k=>ROUTES[k].name,scene:SCENE.road,turn:1,body:k=>`<p class="gain">${ROUTES[k].gain}</p><p class="cost">${ROUTES[k].cost}</p>`},
    stops:{name:'Stops',intro:'Gold rings beside the road. Five of these wait on each journey, and you can always walk past.',list:()=>Object.keys(EVENTS),pic:k=>pic('way:'+k),title:k=>EVENTS[k].name,scene:SCENE.way,turn:1,body:k=>{const E=EVENTS[k];return`<p>${E.wood?`Stand in the ring with wood. It needs ${E.wood} logs, and you can bring them in several trips.`:E.hold?`Stand in the ring for ${E.hold<2?'a moment':Math.round(E.hold)+' seconds'}.`:k==='wisp'?'Chase the light and touch it.':'Stand in the water.'}</p><p class="gain">${E.gain}</p><p class="cost">${E.cost}</p>`}},
  };
  const partner=p=>Object.keys(WEAPONS).find(w=>WEAPONS[w].pair===p);
  const cur=()=>{const l=CH[ch].list();return l.includes(at[ch])?at[ch]:l[0]};
  // the open entry
  function page(){const C=CH[ch],k=cur();$('bkpage').innerHTML=`<div class="plate"><canvas id="bkview" ${C.shut&&C.shut(k)?'class="shade"':''} role="img" aria-label="${Look.words(C.title(k))}, shown moving"></canvas></div><h3>${Look.words(C.title(k))}</h3>${Look.words(C.body(k))}`;UI.bind($('bkpage'));for(const b of document.querySelectorAll('.bk-list button'))b.setAttribute('aria-pressed',b.dataset.v===k);
    Studio.play($('bkview'),C.scene(k),C.fix||{lv,evo},!!C.turn)}
  const B={
    get on(){return!!$('bkpage')},
    open(c,id,back){if(back)from=back;if(c&&CH[c])ch=c;if(id)at[ch]=id;lv=1;evo=false;const C=CH[ch];
      UI.show('sheet field',`<div class="bk"><header><h2>Field guide</h2><button class="sub" data-a="bookback">Close the book</button></header><nav aria-label="Chapters">${Object.entries(CH).map(([k,o])=>`<button data-a="book" data-v="${k}" ${k===ch?'aria-current="page"':''}>${o.name}</button>`).join('')}</nav>
        <div class="spread"><section class="bk-list"><p>${C.intro}</p><div>${C.list().map(k=>`<button data-a="bookin" data-v="${k}">${C.pic(k)}<span>${CH[ch].title(k)}</span></button>`).join('')}</div></section><section id="bkpage" aria-live="polite"></section></div></div>`);page();Studio.fill($('screen'))},
    pick(id){at[ch]=id;lv=1;evo=false;page()},
    level(v){if(v==='evo')evo=true;else{evo=false;lv=+v}page();const b=document.querySelector(`#bkpage [data-v="${v}"]`);b&&b.focus({preventScroll:true})},
    turn(d){const l=CH[ch].list(),n=(l.indexOf(cur())+d+l.length)%l.length;B.pick(l[n]);const b=document.querySelector(`.bk-list [data-v="${l[n]}"]`);b&&b.focus()},
    get from(){return from},CH,
  };
  return B;
})();
// little drawings of the danger shapes, for lists
function mark(k){const m=Look.css,vio=OPT.clear?'#7d929c':'#a23be0',g='#e79a1c',s={disc:`<circle cx="12" cy="12" r="9" fill="${m}44" stroke="${m}"/><circle cx="12" cy="12" r="5" fill="${m}" stroke="none"/>`,lane:`<path d="M3 17 17 3l4 4L7 21Z" fill="${m}44" stroke="${m}"/><path d="M3 17 10 10l4 4-7 7Z" fill="${m}" stroke="none"/>`,wave:`<circle cx="12" cy="12" r="9" stroke="${m}" stroke-width="3"/><circle cx="12" cy="12" r="3.500" stroke="${m}"/>`,orb:`<g fill="${m}" stroke="none"><circle cx="6" cy="6" r="3"/><circle cx="17" cy="9" r="3"/><circle cx="9" cy="17" r="3"/></g>`,pink:`<circle cx="12" cy="12" r="8.500" stroke="${m}" stroke-width="3" stroke-dasharray="4.500 4.400" stroke-linecap="butt"/>`,gold:`<circle cx="12" cy="12" r="8.500" stroke="${g}" stroke-width="3" stroke-dasharray="4.500 4.400" stroke-linecap="butt"/>`,violet:`<circle cx="12" cy="12" r="9" stroke="${vio}" stroke-width="2.500" fill="#a23be022"/>`,light:`<circle cx="12" cy="12" r="9" fill="#ff8a5044" stroke="#f0602a" stroke-width="2.500"/><path d="M12 6c.5 3 3 3.500 3 6.500a3 3 0 0 1-6 0c0-2 2-3 3-6.500Z" fill="#f0602a" stroke="none"/>`};
  return`<span class="mk"><svg viewBox="0 0 24 24">${s[k]}</svg></span>`}
