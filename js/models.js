// Procedural low-poly models. A Kit collects primitives into one vertex-coloured, flat-shaded geometry.
const T3=THREE;
const _c=new T3.Color(),_m=new T3.Matrix4(),_q=new T3.Quaternion(),_e=new T3.Euler(),_v=new T3.Vector3(),_s=new T3.Vector3();
class Kit{
  constructor(){this.p=[];this.c=[];this.g=[];this.l=[]}
  // o: {r:[x,y,z] rotation, s:[x,y,z] scale, glow, limb:[swing amplitude, hip height], j: jitter}
  add(geo,x,y,z,col,o={}){
    let g=geo.index?geo.toNonIndexed():geo;_e.set(...(o.r||[0,0,0]));_m.compose(_v.set(x,y,z),_q.setFromEuler(_e),_s.set(...(o.s||[1,1,1])));
    const a=g.attributes.position;_c.set(col);const base=[_c.r,_c.g,_c.b];
    for(let i=0;i<a.count;i++){
      _v.fromBufferAttribute(a,i);
      if(o.j){const k=Math.sin(_v.x*12.9+_v.y*78.2+_v.z*37.7)*43758.5,f=(k-Math.floor(k)-.5)*o.j;_v.multiplyScalar(1+f)}
      _v.applyMatrix4(_m);this.p.push(_v.x,_v.y,_v.z);
      const v=o.glow?1:.9+.2*((Math.sin((i/3|0)*91.7)*999)%1+1)/2;this.c.push(base[0]*v,base[1]*v,base[2]*v);
      this.g.push(o.glow||0);this.l.push(...(o.limb||[0,0]));
    }return this}
  box(w,h,d,x,y,z,c,o){return this.add(new T3.BoxGeometry(w,h,d),x,y,z,c,o)}
  cone(r,h,x,y,z,c,o,n=5){return this.add(new T3.ConeGeometry(r,h,n),x,y,z,c,o)}
  cyl(a,b,h,x,y,z,c,o,n=6){return this.add(new T3.CylinderGeometry(a,b,h,n),x,y,z,c,o)}
  ico(r,x,y,z,c,o,d=0){return this.add(new T3.IcosahedronGeometry(r,d),x,y,z,c,o)}
  oct(r,x,y,z,c,o){return this.add(new T3.OctahedronGeometry(r),x,y,z,c,o)}
  // Chain of tapered cylinders through points: antlers, tusks, tails, branches
  tube(pts,r0,r1,c,o={},n=5){for(let i=0;i<pts.length-1;i++){const a=new T3.Vector3(...pts[i]),b=new T3.Vector3(...pts[i+1]),d=b.clone().sub(a),L=d.length(),k=i/(pts.length-1),k2=(i+1)/(pts.length-1);
    const g=new T3.CylinderGeometry(lerp(r0,r1,k2),lerp(r0,r1,k),L*1.06,n);g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0,1,0),d.normalize()));this.add(g,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,c,o)}return this}
  build(){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T3.Float32BufferAttribute(this.c,3));g.setAttribute('aGlow',new T3.Float32BufferAttribute(this.g,1));g.setAttribute('aLimb',new T3.Float32BufferAttribute(this.l,2));g.computeVertexNormals();return g}
}
function litMat(inst,o={}){
  const m=new T3.MeshLambertMaterial({vertexColors:true,...o});
  m.dim={value:0}; // 0 to 1: puts out the lights on this material one at a time
  m.onBeforeCompile=s=>{
    s.uniforms.uDim=m.dim;s.vertexShader='attribute float aGlow;varying float vGlow;varying float vFlash;varying vec3 vLp;'+(inst?'attribute vec2 aLimb;attribute vec4 aInst;':'')+'\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=aGlow;vLp=position;vFlash=0.;'+(inst?`vFlash=aInst.y;
        float an=aLimb.x*sin(aInst.x)*aInst.z;float cy=cos(an),sy=sin(an);vec2 q=vec2(transformed.y-aLimb.y,transformed.z);
        if(aLimb.x!=0.){transformed.y=aLimb.y+q.x*cy-q.y*sy;transformed.z=q.x*sy+q.y*cy;}`:''));
    s.fragmentShader='varying float vGlow;varying float vFlash;varying vec3 vLp;uniform float uDim;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','float lh=fract(sin(dot(floor(vLp*.5+.5),vec3(12.9,78.2,37.7)))*43758.5)*.88+.06;totalEmissiveRadiance+=vColor.rgb*vGlow*smoothstep(uDim-.05,uDim+.05,lh)+vec3(1.,.92,.8)*vFlash;');
  };m.customProgramCacheKey=()=>'lit'+inst;return m;
}
const HIDE=0xc9b795,HIDE2=0xddd0b6,SHELL=0x5c6b4c,SKIN=0x8b9470,INK=0x1c2645,INK2=0x2b3962,INK3=0x3c4f7e,BONE=0xdde9e4,EYE=0xc8fff0,DANGER=0xff3f8e,FUR=0x6b4a3c,FUR2=0x8a614a,FUR3=0x4d3531,WOOD=0x7a5238,FLAME=0xff7a3c,GOLD=0xffc35a,SNOW=0xd8ecec;
const eyes=(k,y,z,w=.16,r=.08,c=EYE)=>k.box(r*1.6,r,r,w,y,z,c,{glow:2.6}).box(r*1.6,r,r,-w,y,z,c,{glow:2.6});
const GEO={
  shade(){const k=new Kit();k.cone(.62,1.7,0,.95,0,INK,{},6).ico(.36,0,1.75,.08,INK2).cone(.42,.6,0,2.05,-.06,INK,{r:[-.3,0,0]});
    k.box(.16,1,.16,.52,1.1,.1,INK2,{limb:[.9,1.55],r:[-.5,0,.2]}).box(.16,1,.16,-.52,1.1,.1,INK2,{limb:[-.9,1.55],r:[-.5,0,-.2]});return eyes(k,1.76,.4).build()},
  wolf(){const k=new Kit();k.box(.6,.62,1.5,0,1,0,INK,{}).box(.72,.74,.7,0,1.08,.45,INK2).box(.44,.44,.55,0,1.38,1.02,INK2).box(.26,.24,.42,0,1.28,1.42,INK3).cone(.13,.36,.16,1.72,.92,INK).cone(.13,.36,-.16,1.72,.92,INK).cone(.16,.9,0,1.15,-1.1,INK3,{r:[-1.9,0,0]});
    for(const[x,z,a]of[[.24,.55,1],[-.24,.55,-1],[.24,-.55,-1],[-.24,-.55,1]])k.box(.17,.85,.2,x,.42,z,INK,{limb:[a*.9,.85]});return eyes(k,1.44,1.3,.13).build()},
  weeper(){const k=new Kit();k.cone(.55,2.1,0,1.7,0,INK3,{r:[Math.PI,0,0]},7).ico(.42,0,2.85,0,BONE,{s:[1,1.25,.9]});for(let i=0;i<6;i++){const a=i/6*TAU;k.box(.08,1.3,.08,Math.cos(a)*.42,1.5,Math.sin(a)*.42,INK2,{limb:[.3,2.4],r:[.1,a,.1]})}
    k.oct(.2,0,1.9,.62,DANGER,{glow:2.4});return eyes(k,2.85,.36,.16,.1,INK).build()},
  brute(){const k=new Kit();k.ico(1.35,0,2.5,0,INK2,{s:[1.15,1,.85],j:.16},1).ico(.55,0,3.45,.65,INK);k.cone(.3,1.1,.75,3.6,-.2,0x9fd9dc,{r:[-.4,0,-.5]}).cone(.36,1.4,0,3.95,-.4,0x9fd9dc,{r:[-.5,0,0]}).cone(.3,1.1,-.75,3.6,-.2,0x9fd9dc,{r:[-.4,0,.5]});
    for(const s of[1,-1]){k.box(.6,1.9,.65,s*1.55,2,.2,INK3,{limb:[s*.6,3.1]}).ico(.52,s*1.6,.95,.3,0x9fd9dc,{limb:[s*.6,3.1]}).box(.66,1.5,.7,s*.6,.75,0,INK,{limb:[-s*.55,1.5]})}return eyes(k,3.5,1.16,.2,.12).build()},
  gnawer(){const k=new Kit();k.ico(.7,0,.75,-.2,INK3,{s:[1,.75,1.35],j:.15},1).cone(.34,.8,0,.72,.95,INK,{r:[Math.PI/2,0,0]});for(let i=0;i<5;i++)k.cone(.1,.5,0,1.3-.1*Math.abs(i-2),-.8+i*.32,BONE,{r:[-.5,0,0]});
    for(const s of[1,-1])for(let i=0;i<3;i++)k.box(.7,.1,.12,s*.75,.42,-.5+i*.45,INK,{limb:[(i%2?-1:1)*s*.7,.5],r:[0,s*(i-1)*.3,-s*.5]});return eyes(k,.88,1.0,.2,.1).build()},
  burster(){const k=new Kit();k.ico(.62,0,1.3,0,INK2,{j:.1},1).ico(.4,0,1.3,.3,DANGER,{glow:1.7});for(let i=0;i<7;i++){const a=i/7*TAU;k.cone(.16,.75,Math.cos(a)*.68,1.3+Math.sin(a)*.68,-.1,0x9fd9dc,{r:[0,0,a-Math.PI/2]})}
    for(const s of[1,-1])k.box(.17,.8,.2,s*.25,.4,0,INK,{limb:[s,.85]});return k.build()},
  warden(){const k=new Kit();k.cone(.85,2.6,0,1.35,0,INK,{},7).cyl(.55,.75,.4,0,2.35,0,INK3,{},7).ico(.36,0,2.85,.05,BONE,{s:[1,1.2,1]}).tube([[.2,3.1,0],[.7,3.7,0],[.6,4.3,.1]],.09,.03,BONE).tube([[-.2,3.1,0],[-.7,3.7,0],[-.6,4.3,.1]],.09,.03,BONE);
    k.cyl(.06,.06,3.6,1,1.9,.3,WOOD).oct(.36,1,3.9,.3,DANGER,{glow:2});return eyes(k,2.88,.4,.13,.09,INK).build()},
  drift(){const k=new Kit();k.ico(1,0,1,0,0xb9dfe0,{s:[1.1,.95,1.1],j:.18},1).ico(.55,.6,1.7,.1,0xb9dfe0,{j:.2}).ico(.5,-.55,1.55,-.2,SNOW,{j:.2}).box(.5,.16,.1,0,1.15,1,INK,{});return eyes(k,1.4,.98,.3,.13,INK).build()},
  // the attacks of the weapon pairs. A wing reaches out along x and is the same front and back, so one model serves both sides
  bird(){const k=new Kit(),a=0xc93a12,b=0xf0781c;k.ico(.62,0,0,0,a,{s:[.8,.75,1.7],glow:0.42},1).ico(.36,0,.42,1.15,b,{glow:0.5},1).cone(.13,.5,0,.4,1.65,0xfff0c0,{r:[Math.PI/2,0,0],glow:0.67}).cone(.09,.6,0,.9,.95,b,{r:[-.6,0,0],glow:0.59});
    for(const s of[-1,0,1])k.cone(.3,2.3,s*.42,-.08,-1.9,s?0xb82c10:b,{r:[-Math.PI/2,0,s*.22],s:[1,1,.35],glow:0.5});return k.build()},
  wing(){const k=new Kit();k.box(1.5,.12,.9,.95,0,0,0xc93a12,{glow:0.42}).box(1.3,.1,.62,2.2,.02,0,0xe8641a,{glow:0.5});for(let i=0;i<5;i++)for(const s of[1,-1])k.cone(.17,1.1,.9+i*.48,0,s*.5,i%2?0xf08a24:0xb82c10,{r:[s*Math.PI/2,0,0],s:[1,1,.35],glow:0.55});return k.cone(.24,1.1,3.2,.02,0,0xffe0a0,{r:[0,0,-Math.PI/2],s:[1,1,.8],glow:0.67}).build()},
  hart(){const k=new Kit(),a=0xc93a12,b=0xee7420;k.box(.62,.7,1.7,0,1.55,0,a,{glow:0.34}).box(.42,1,.42,0,2.15,.85,b,{r:[.5,0,0],glow:0.38}).box(.34,.38,.72,0,2.65,1.3,b,{glow:0.42}).cone(.14,.6,0,1.8,-1,FLAME,{r:[-2.2,0,0],glow:0.59});
    for(const s of[1,-1])k.tube([[s*.12,2.8,1.1],[s*.5,3.4,.9],[s*.62,4.1,1.1]],.07,.03,0xfff0c0,{glow:0.76},4).tube([[s*.45,3.3,.92],[s*.85,3.6,1.3]],.05,.03,0xfff0c0,{glow:0.76},4);
    for(const[x,z,s]of[[.22,.65,1],[-.22,.65,-1],[.22,-.65,-1],[-.22,-.65,1]])k.box(.16,1.3,.18,x,.65,z,a,{limb:[s*1,1.3],glow:0.29});return k.build()},
  hound(){const k=new Kit(),a=0xf6b27a,b=0xffe2b0;k.box(.5,.5,1.4,0,1,0,a,{glow:.7}).box(.6,.6,.6,0,1.08,.42,b,{glow:.7}).box(.38,.4,.6,0,1.36,1,b,{glow:.8}).cone(.12,.34,.13,1.68,.85,a,{glow:.8}).cone(.12,.34,-.13,1.68,.85,a,{glow:.8}).cone(.16,1,0,1.2,-1.1,FLAME,{r:[-1.9,0,0],glow:1.2});
    for(const[x,z,s]of[[.2,.5,1],[-.2,.5,-1],[.2,-.5,-1],[-.2,-.5,1]])k.box(.14,.8,.16,x,.4,z,a,{limb:[s*1,.8],glow:.5});return k.build()},
  // one figure per trade: coat colour, hat and tool all differ
  folk(role='archer'){const c=TRADES[role].col,k=new Kit(),A={limb:[.8,1.05]};k.cone(.42,1.15,0,.6,0,c,{},7).ico(.24,0,1.3,0,0xe9c19c).box(.1,.55,.1,.32,.85,.12,c,A).box(.1,.55,.1,-.32,.85,.12,c,{limb:[-.8,1.05]});
    if(role==='archer')k.cone(.3,.42,0,1.55,-.03,0x4d7f86,{r:[-.15,0,0]}).tube([[.45,.4,.3],[.62,.85,.42],[.62,1.25,.42],[.45,1.7,.3]],.05,.05,WOOD);
    if(role==='healer')k.cone(.36,.5,0,1.5,-.08,c,{r:[-.2,0,0]}).box(.12,.4,.06,0,.85,.36,0xd0433f).box(.36,.12,.06,0,.88,.36,0xd0433f);
    if(role==='woodcutter')k.cyl(.27,.27,.18,0,1.5,0,0x7a3f2c).box(.09,1.5,.09,.48,1,.25,WOOD).box(.1,.3,.5,.48,1.65,.4,0xc3d2d6);
    if(role==='smith')k.box(.5,.7,.1,0,.7,.36,0x7a5238).cyl(.26,.26,.12,0,1.5,0,INK).box(.08,.9,.08,.48,.95,.25,WOOD).box(.26,.26,.5,.48,1.42,.25,0x8793a3);
    if(role==='scout')k.cyl(.5,.5,.06,0,1.46,0,0x7a5238,{},8).cone(.26,.35,0,1.62,0,0x7a5238,{},7).box(.06,.75,.1,.1,1.75,-.2,0xffffff,{r:[-.5,0,-.3]});
    if(role==='drover')k.cone(.28,.6,0,1.62,0,c,{r:[-.25,0,0]}).tube([[.48,0,.25],[.48,1.9,.25],[.6,2.2,.25],[.85,2.1,.25],[.85,1.9,.25]],.06,.05,WOOD);
    return k.build()},
  // scenery
  pine(){const k=new Kit();k.cyl(.2,.34,1.6,0,.7,0,FUR3);for(let i=0;i<4;i++){const r=2.1-i*.43;k.cone(r,2.3,0,2.1+i*1.35,0,[0x1f5a5c,0x256866,0x2d7670,0x38857b][i],{r:[0,i*.7,0]},7).cone(r*.72,1.2,0,2.95+i*1.35,0,SNOW,{r:[0,i*.7+.2,0]},7)}return k.build()},
  // what grows once the snow is gone
  birch(){const k=new Kit();k.tube([[0,0,0],[.12,2,0],[-.05,4.2,.1],[.1,6,0]],.24,.1,0xe8e4d6);for(let i=0;i<4;i++)k.box(.34,.12,.1,(i%2-.5)*.1,.9+i*1.05,.14,0x3a3436);k.ico(1.5,.2,5.3,0,0x7fb04a,{j:.3,s:[1,.85,1]},1).ico(1.15,-.8,4.4,.4,0x94c258,{j:.3},1).ico(1,.8,4.2,-.5,0x6a9c44,{j:.3},1);return k.build()},
  reed(){const k=new Kit();for(let i=0;i<9;i++){const a=i*2.4,r=.18+i*.07;k.cone(.07,1.5+(i%4)*.35,Math.cos(a)*r,.75,Math.sin(a)*r,[0x8fae4c,0xa9bd5e,0x74953f][i%3],{r:[Math.sin(a)*.2,0,-Math.cos(a)*.2]},4)}k.cyl(.09,.09,.45,.1,2,.1,0x7a4e30).cyl(.09,.09,.45,-.3,1.7,.2,0x7a4e30).ico(.16,.5,.25,.3,0xf7d94c).ico(.14,-.45,.2,-.3,0xf4f0e6);return k.build()},
  // the crest of a flood
  foam(){return new Kit().ico(1,0,0,0,0x4f9fb4,{j:.35},1).ico(.62,0,.62,0,0xe6f6f4,{j:.4},1).build()},
  dead(){const k=new Kit();k.tube([[0,0,0],[.1,1.7,0],[-.1,3.2,.1],[.15,4.8,0]],.3,.07,FUR3).tube([[0,2,0],[1,3,.3],[1.3,4,.2]],.13,.03,FUR3).tube([[0,2.7,0],[-1,3.5,-.3],[-1.2,4.4,0]],.12,.03,FUR3);return k.build()},
  ember(){const k=new Kit(),g={glow:1.3};k.tube([[0,0,0],[.15,1.4,0],[-.12,2.7,.1],[.1,3.6,0]],.42,.16,0x8c4632).tube([[0,1.7,0],[1.1,2.6,.2],[1.6,3.7,0]],.2,.05,0x8c4632).tube([[0,2.2,0],[-1.1,3.1,-.2],[-1.4,4.1,.2]],.2,.05,0x8c4632).tube([[.18,.2,.36],[.3,1.4,.3],[.05,2.7,.32]],.07,.05,FLAME,g);
    for(const[x,y,z,r]of[[1.6,3.9,0,.65],[-1.4,4.3,.2,.7],[.1,4.2,0,.85],[.8,3.1,.5,.42]])k.ico(r,x,y,z,0xff9a4a,{glow:.55,j:.25},1);return k.build()},
  rock(){return new Kit().ico(1.5,0,.7,0,0x4c6d7c,{j:.35,s:[1.1,.9,1]},1).ico(1.1,0,1.5,-.1,SNOW,{j:.2,s:[1.15,.5,1]},1).build()},
  shard(){const k=new Kit();k.cone(.9,5,0,2.2,0,0x8fdcdc,{r:[.12,0,.1],glow:.12},5).cone(.6,3.4,1,1.4,.3,0xa9ece6,{r:[.1,0,-.4],glow:.12},5).cone(.5,2.5,-.8,1,.2,0x79c8d0,{r:[0,0,.45],glow:.12},5);return k.build()},
  ship(){const k=new Kit();for(let i=0;i<7;i++){const z=-5+i*1.7,w=2.4*Math.sin((i+1)/8*Math.PI)+.4;k.tube([[0,-.2,z],[w,.9,z],[w*1.15,3,z]],.22,.13,FUR3).tube([[0,-.2,z],[-w,.9,z],[-w*1.15,2.4,z]],.22,.13,FUR3)}k.box(.4,.5,13,0,0,0,WOOD).cyl(.16,.28,9,0,4.2,-.5,WOOD,{r:[.12,0,.22]}).box(5,.16,.16,-.9,6.8,0,WOOD,{r:[0,0,.22]}).box(3.4,2.6,.08,-.8,5.4,.1,0xc9b9a6,{r:[.1,0,.22]});return k.build()},
  tower(){const k=new Kit(),a=0x5f5b78,b=0x757090;k.cyl(1.9,2.3,8,0,4,0,a,{},8).cyl(2.2,2.1,.9,0,8.2,0,b,{},8).cone(1.9,1.4,.3,8.9,0,SNOW,{},7);for(let i=0;i<4;i++)k.box(.5,1.1,.2,Math.cos(i*1.6)*2.05,3+i*1.2,Math.sin(i*1.6)*2.05,0x231f38,{r:[0,-i*1.6+1.57,0]});return k.build()},
  arch(){const k=new Kit(),a=0x68637f;k.box(1.2,6,1.4,-2.6,3,0,a).box(1.2,5,1.4,2.6,2.5,0,a).box(3.8,1.1,1.5,-1.2,6.1,0,0x7b7694,{r:[0,0,.12]}).box(3.6,.5,1.6,-1.2,6.8,0,SNOW,{r:[0,0,.12]}).box(1.6,1,1.2,1.4,.4,1.6,a,{r:[.3,.5,.2]});return k.build()},
  bone(){const k=new Kit();for(let i=0;i<6;i++){const z=i*2-5,h=5.5*Math.sin((i+1)/7*Math.PI)+1;for(const s of[1,-1])k.tube([[0,.2,z],[s*2.6,h*.5,z],[s*2.2,h,z+.4],[s*.8,h*1.15,z+.6]],.3,.1,BONE)}k.box(.7,.7,12.5,0,.2,0,BONE);return k.build()},
  // small things
  gem(){return new Kit().oct(.3,0,0,0,0x64f0c0,{s:[1,1.5,1],glow:.9}).build()},
  log(){return new Kit().cyl(.2,.22,1.1,0,0,0,WOOD,{r:[0,0,Math.PI/2]},7).cyl(.13,.13,1.14,0,0,0,FLAME,{r:[0,0,Math.PI/2],glow:1.3},6).build()},
  bolt(){return new Kit().oct(.34,0,0,0,0xffd890,{s:[.7,.7,2.6],glow:2.2}).build()},
  orb(){return new Kit().ico(.36,0,0,0,Look.hue(DANGER),{glow:2},1).ico(.2,0,.2,.12,0xffffff,{glow:3}).build()},
  lantern(){const k=new Kit();k.ico(.36,0,0,0,GOLD,{glow:2},1);for(let i=0;i<4;i++)k.box(.07,.9,.07,Math.cos(i*1.57+.8)*.36,0,Math.sin(i*1.57+.8)*.36,0x5b3428);return k.box(.72,.12,.72,0,.48,0,0x5b3428).box(.72,.12,.72,0,-.48,0,0x5b3428).build()},
  bellframe(){const k=new Kit(),a=0x5f5b78;for(const s of[1,-1])k.box(.7,5,.8,s*2,2.4,0,a).box(1.1,.7,1.2,s*2,.2,0,0x757090);return k.box(5.2,.6,1,0,5.1,0,WOOD).box(5.3,.3,1.1,0,5.5,0,SNOW).build()},
  bell(){return new Kit().cyl(.12,.12,.5,0,-.2,0,0x4a5160).cyl(.55,.95,1.2,0,-1,0,0xc79a4a,{},9).cyl(.95,1.3,.6,0,-1.9,0,0xc79a4a,{},9).cyl(1.34,1.34,.16,0,-2.2,0,GOLD,{},9).ico(.3,0,-2.45,0,0x4a5160).build()},
  // stops beside the road
  shrine(){const k=new Kit(),a=0x68637f,b=0x8a86a6;k.cyl(2.1,2.4,.5,0,.2,0,a,{},8).cyl(1.5,1.7,.4,0,.62,0,b,{},8).cyl(.45,.65,1.5,0,1.5,0,a,{},6).cyl(1.05,.5,.6,0,2.5,0,b,{},8);for(let i=0;i<4;i++){const c=i/4*TAU+.785;k.box(.45,3.1-(i%2)*.9,.45,Math.cos(c)*1.9,1.6-(i%2)*.45,Math.sin(c)*1.9,a,{r:[0,-c,0]}).cone(.42,.4,Math.cos(c)*1.9,3.3-(i%2)*.9,Math.sin(c)*1.9,SNOW,{r:[0,-c,0]},4)}return k.build()},
  beacon(){const k=new Kit();for(const s of[[1,1],[1,-1],[-1,1],[-1,-1]])k.tube([[s[0]*1.4,0,s[1]*1.4],[s[0]*.8,4.4,s[1]*.8]],.2,.15,WOOD);k.box(2.3,.2,2.3,0,2.2,0,WOOD).box(2.2,.25,2.2,0,4.4,0,WOOD).cyl(1.25,.75,.9,0,5,0,0x59606e,{},8).cyl(1.3,1.3,.16,0,5.45,0,0x8793a3,{},8);for(let i=0;i<4;i++)k.cyl(.12,.14,1.7,Math.cos(i*1.6)*.35,5.7,Math.sin(i*1.6)*.35,0x4a2c26,{r:[Math.sin(i*1.6)*.6,0,-Math.cos(i*1.6)*.6]});return k.build()},
  sled(){const k=new Kit(),t={r:[0,0,.16]};for(const s of[1,-1])k.tube([[-1.9,.25,s*.75],[1.4,.3,s*.75],[2.2,.75,s*.75],[2.3,1.25,s*.6]],.1,.08,WOOD);k.box(3.3,.16,1.7,-.2,.62,0,0xa8743f,t).box(1.1,.9,1,-1,1.1,.1,WOOD,{r:[0,.3,.16]}).box(.8,.7,.8,.2,1.15,-.25,0xa8743f,{r:[0,-.4,.2]}).ico(.55,.9,1.1,.35,0xb5433e,{s:[1,.8,1],j:.2},1).ico(.8,-1.5,.35,1.2,SNOW,{s:[1.3,.5,1],j:.2},1);return k.box(.12,2.3,.12,2,1.1,-1.3,WOOD,{r:[.2,0,-.7]}).build()},
  camp(){const k=new Kit();k.cone(1.9,2.5,-.6,.9,0,0xb5533e,{r:[.1,.6,-.12]},5).cone(1.35,1.7,1.5,.5,.9,0x4d7f86,{r:[-.1,.2,.2]},5).cyl(.05,.06,3.2,-.75,1.6,0,WOOD).box(.05,.5,.9,-.85,2.9,.45,GOLD);for(const[x,z,r]of[[-1.9,1,1],[.4,1.6,.9],[2.5,.2,.9],[.6,-1.4,1.1],[-2,-1,.9]])k.ico(r,x,.15,z,SNOW,{s:[1.3,.6,1.1],j:.2},1);return k.build()},
  spring(){const k=new Kit();for(let i=0;i<11;i++){const a=i/11*TAU,r=2.75+(i%3)*.14;k.ico(.55+(i%4)*.09,Math.cos(a)*r,.12,Math.sin(a)*r,i%2?0x5d7480:0x4c6d7c,{s:[1.1,.8,1],j:.3,r:[0,i,0]},1)}return k.build()},
  idol(){const k=new Kit();k.cyl(1.2,1.5,.6,0,.25,0,INK3,{},7).box(1.2,2.3,.9,0,1.7,0,INK2).ico(1,0,3.5,.05,BONE,{s:[1,1.2,.85],j:.06},1).box(.34,.3,.2,.36,3.6,.85,GOLD,{glow:2}).box(.34,.3,.2,-.36,3.6,.85,GOLD,{glow:2}).box(.6,.12,.2,0,2.95,.8,INK);for(const s of[1,-1])k.tube([[s*.6,4.2,0],[s*1.5,4.8,0],[s*1.7,5.9,.2]],.2,.05,BONE).box(.3,1.6,.35,s*.75,1.9,.25,INK3,{r:[-.4,0,s*.15]});return k.build()},
  snowb(){return new Kit().ico(1,0,0,0,0xe9f6f5,{j:.4},1).build()},
  coal(){return new Kit().ico(.8,0,0,0,0xff8a45,{glow:1.6,j:.3},1).build()},
  chest(){return new Kit().box(1.5,.8,1,0,.5,0,WOOD).box(1.6,.4,1.1,0,1.05,0,0xa8743f).box(.3,.5,.2,0,.8,.55,GOLD,{glow:1.2}).box(.16,1.3,1.14,.5,.62,0,GOLD,{glow:.3}).box(.16,1.3,1.14,-.5,.62,0,GOLD,{glow:.3}).build()},
};
const solid=new Set(['rock','tower','ship']);
const SOLID_R={rock:1.7,tower:2.5,ship:3};

// The bearer: a cloaked figure with a torch and room for logs on the back
function makePlayer(mat){
  const g=new T3.Group(),mk=(k,p=g)=>{const m=new T3.Mesh(k.build(),mat);m.castShadow=true;p.add(m);return m};
  g.cloaks={};
  for(const id in BEARERS){const c=BEARERS[id].col,k=new Kit();k.cone(.72,1.6,0,1.15,-.05,c,{},8).cyl(.42,.5,.3,0,1.75,0,BONE,{},8).ico(.33,0,2.12,.04,0xe9c19c).cone(.46,.75,0,2.4,-.1,c,{r:[-.25,0,0]},7).box(.12,.07,.05,.12,2.13,.34,INK).box(.12,.07,.05,-.12,2.13,.34,INK).box(.5,1.3,.08,0,1.1,-.55,c,{r:[.28,0,0]});
    if(id==='smith')k.box(.7,.5,.3,0,1.5,.35,0x5b3428);if(id==='seer')k.tube([[.2,2.6,0],[.6,3.1,0],[.55,3.5,0]],.06,.02,BONE).tube([[-.2,2.6,0],[-.6,3.1,0],[-.55,3.5,0]],.06,.02,BONE);
    if(id==='lamp')k.cyl(.66,.72,.08,0,2.42,-.05,0x23474d,{},9).cyl(.3,.4,.5,0,2.66,-.05,0x23474d,{},8).cyl(.41,.42,.1,0,2.5,-.05,GOLD,{},8).tube([[.45,1,-.45],[.62,3.1,-.5],[1.05,3.4,-.3]],.05,.04,WOOD).ico(.2,1.05,3.08,-.3,GOLD,{glow:2.2}).box(.3,.07,.3,1.05,3.3,-.3,0x5b3428);
    if(id==='keeper'){for(let i=0;i<9;i++){const a=i/9*TAU;k.cone(.24,.62,Math.cos(a)*.5,1.6,Math.sin(a)*.46-.02,i%2?0x8a614a:0xc9ab8c,{r:[Math.PI,a,0]},4)}k.cone(.15,.5,.3,2.82,-.1,0x8a614a,{r:[0,0,-.3]},4).cone(.15,.5,-.3,2.82,-.1,0x8a614a,{r:[0,0,.3]},4).tube([[.5,1.25,.3],[.62,1,.42],[.55,.8,.62]],.05,.13,BONE)}
    if(id==='dawn'){k.cyl(.62,.62,.12,0,1.4,-.68,GOLD,{r:[Math.PI/2,0,0]},10);for(let i=0;i<8;i++){const a=i/8*TAU;k.cone(.12,.42,Math.cos(a)*.82,1.4+Math.sin(a)*.82,-.68,GOLD,{r:[0,0,a-Math.PI/2],glow:.4},4)}k.cone(.14,.75,0,2.98,-.05,GOLD,{glow:.5},4).box(.72,.12,.5,0,1.78,.05,GOLD).cyl(.045,.045,3.4,.56,1.7,.2,WOOD).cone(.13,.55,.56,3.6,.2,0xfff0c0,{glow:1.2},4)}
    g.cloaks[id]=mk(k)}
  // worn by a mastered hero
  {const k=new Kit(),o={glow:.35};k.cyl(.47,.62,.2,0,1.62,-.02,GOLD,o,8).cyl(.74,.77,.16,0,.46,-.05,GOLD,o,8).oct(.15,0,1.56,.6,0xfff0c0,{glow:1.8});for(const s of[1,-1])k.cone(.2,.42,s*.58,1.62,-.02,GOLD,{r:[0,0,-s*1.9],glow:.35},4);g.gold=mk(k);g.gold.visible=false}
  g.legs=[1,-1].map(s=>{const p=new T3.Group();p.position.set(s*.22,.7,0);mk(new Kit().box(.22,.72,.26,0,-.36,.02,0x3c2f3a),p);g.add(p);return p});
  g.arm=new T3.Group();g.arm.position.set(-.5,1.6,.1);mk(new Kit().box(.16,.16,.7,0,0,.3,0x5b3428).cyl(.06,.08,1.4,0,.35,.62,WOOD).ico(.24,0,1.15,.62,GOLD,{glow:2.4}),g.arm);g.add(g.arm);
  g.logs=[];for(let i=0;i<14;i++){const m=new T3.Mesh(GEO._log||(GEO._log=GEO.log()),mat);m.position.set((i%2-.5)*.1,1.25+(i>>1)*.3,-.72-(i%2)*.3);m.visible=false;g.add(m);g.logs.push(m)}
  return g;
}
// Emberback: part mammoth, part elk, part hill. Built facing +Z.
// kind: a key of STEEDS. Every beast has the same moving parts and wears the same gear
function makeBeast(mat,kind='ember'){
  const g=new T3.Group(),mk=(k,p)=>{const m=new T3.Mesh(k.build(),mat);m.castShadow=true;m.receiveShadow=true;p.add(m);return m};
  const rig=STEEDS[kind],elk=kind==='elk',tort=kind==='tortoise',body=new T3.Group();g.add(body);g.body=body;g.kind=kind;
  let k=new Kit();
  if(elk){
    // lean and pale, with a deep chest, a long neck and a dark saddle of fur
    k.ico(1,0,.8,.2,HIDE,{s:[2.9,2.7,7],j:.05},2).ico(1,0,.7,4,HIDE2,{s:[2.7,3.1,3.2],j:.06},2).ico(1,0,1,-5,HIDE,{s:[2.5,2.6,3],j:.05},2).ico(1,0,-.5,1,0xd9d2c0,{s:[2.2,1.9,5.4],j:.05},1);
    k.tube([[0,1.6,5.2],[0,3.1,6.9],[0,4.7,8],[0,5.7,8.7]],2,1.05,HIDE,{},9);
    for(let i=0;i<20;i++){const a=(i/19-.5)*Math.PI*1.25,q=i%3;k.cone(.62,2.7+Math.sin(i*4.1)*.6,Math.sin(a)*1.75,1.5-q*.8,5.6+Math.cos(a)*1.5-q*.3,[0xf1ece0,HIDE2,0xe6dccb][q],{r:[Math.PI-.25,a,0]},4)}
    for(let i=0;i<9;i++)k.cone(.5,1.5,0,5.6-i*.52,7.1-i*.52,0x5a4438,{r:[-.9,0,0]},4);
    k.cone(.8,2,0,1.6,-7.7,0xf1ece0,{r:[-2.2,0,0]},5)
  }else if(tort){
    // a mossy dome of plates, with a rim of old stone and two pines that never fell off
    k.ico(1,0,-1.6,-.2,SHELL,{s:[6.4,5.2,8.6],j:.02},3).ico(1,0,-3.2,-.2,0x8a8264,{s:[5.6,2.4,7.8],j:.04},2);
    for(let i=0;i<22;i++){const a=i/22*TAU;k.box(1.9,1.1,1.5,Math.cos(a)*6.1,-2.5,-.2+Math.sin(a)*8.2,i%2?0x6f6a58:0x83795f,{r:[0,-a,.18]})}
    for(const[r,y,n,q]of[[5.5,.3,11,1.55],[3.7,2,8,1.4]])for(let i=0;i<n;i++){const a=(i+.5)/n*TAU;k.cone(q,1,Math.cos(a)*r,y,-.2+Math.sin(a)*r*1.35,[0x6f8a58,0x5d7a56,0x7d7a52][i%3],{r:[Math.sin(a)*.75,0,-Math.cos(a)*.75]},6)}
    for(const[x,z,h]of[[4.6,-6,3],[-4.3,-6.6,2.3],[-5,5.2,1.8]])k.cyl(.16,.2,1.2,x,.5,z,0x4a2c26).cone(1.15,h,x,1.2+h/2,z,0x3f7466,{},6).cone(.8,h*.7,x,1.9+h*.72,z,0x4c8a78,{},6).cone(.5,h*.3,x,2.3+h*.95,z,SNOW,{},6);
    k.ico(1,0,1.7,5.4,SNOW,{s:[3.1,.6,1.8],j:.12},1).ico(1,3.9,.8,2.4,SNOW,{s:[1.4,.5,2.2],j:.12},1).tube([[0,-2.6,7.4],[0,-2,8.8],[0,-1.7,9.8]],2,1.7,SKIN,{},8).cone(.8,2.6,0,-3.4,-8.9,SKIN,{r:[-1.9,0,0]},6)
  }else{
    k.ico(1,0,0,0,FUR,{s:[4.4,4.1,7.4],j:.07},2).ico(1,0,1.7,3.4,FUR2,{s:[3.7,3.6,3.8],j:.09},2).ico(1,0,.7,-4.6,FUR,{s:[3.6,3.4,3.6],j:.08},2);
    for(let i=0;i<34;i++){const a=i/34*TAU,x=Math.cos(a)*4.1,z=Math.sin(a)*7;k.cone(.95,3.4+Math.sin(i*5.3)*.7,x,-2.5,z,[FUR3,FUR,FUR2][i%3],{r:[Math.PI,a,0]},4)}
    for(let i=0;i<16;i++){const a=i/16*TAU;k.cone(.8,2.6,Math.cos(a)*3.5,.2,4.6+Math.sin(a)*2.6,i%2?FUR2:0xa3785b,{r:[Math.PI,a,0]},4)}
    k.tube([[0,1,-7.6],[0,-.5,-9],[.3,-2.6,-9.4]],.45,.7,FUR3);
    // snow on the shoulders
    k.ico(1,0,4.3,4,SNOW,{s:[2.4,.8,2.2],j:.12},1);
  }
  // blankets, deck and houses
  k.box(8.6,.25,5.6,0,3.4,-1.8,WOOD).box(8.9,2.6,3.6,0,2.2,-1.8,0xb5433e).box(8.95,.5,3.62,0,1.2,-1.8,GOLD);
  for(let i=0;i<9;i++)for(const s of[1,-1])k.box(.16,1,.16,s*4.2,4,-4.4+i*.65,FUR3);
  k.box(.12,.14,5.6,4.2,4.4,-1.8,WOOD).box(.12,.14,5.6,-4.2,4.4,-1.8,WOOD);
  for(const[x,z,c]of[[2.9,-3.6,0x4d7f86],[-2.9,-3.4,0xb5533e]])k.box(1.9,1.5,1.7,x,4.3,z,0xa8794f).cone(1.7,1.4,x,5.7,z,c,{r:[0,.785,0]},4).cone(1.2,.7,x,6.15,z,SNOW,{r:[0,.785,0]},4).box(.5,.55,.1,x,4.4,z+.87,GOLD,{glow:1.6});
  // hearth bowl
  k.cyl(2.2,1.4,1.6,0,4.3,-1.3,0x59606e,{},9).cyl(2.35,2.35,.4,0,5.1,-1.3,0x757e8c,{},9).ico(1.5,0,5,-1.3,FLAME,{glow:1.5,s:[1.2,.55,1.2],j:.3},1);
  for(let i=0;i<5;i++){const a=i/5*TAU;k.cyl(.17,.2,2.7,Math.cos(a)*.8,5.8,-1.3+Math.sin(a)*.8,0x4a2c26,{r:[Math.sin(a)*.5,0,-Math.cos(a)*-.5]})}
  mk(k,body);
  const head=new T3.Group();head.position.set(...rig.head);body.add(head);g.head=head;k=new Kit();
  if(elk){
    k.ico(1,0,.1,.6,HIDE,{s:[1.15,1.25,1.7],j:.05},2).ico(1,0,-.35,2.3,HIDE2,{s:[.75,.75,1.5],j:.05},1).box(.8,.4,.4,0,-.3,3.7,0x3a2c2e).cone(.5,1.9,0,-1.5,1.2,0xf1ece0,{r:[Math.PI,0,0]},5);
    for(const s of[1,-1]){
      k.cone(.35,1.5,s*1.4,.7,-.1,HIDE,{r:[0,0,-s*1.25]},4).ico(.17,s*.95,.35,1.4,0xffe9b8,{glow:1.5});
      k.tube([[s*.55,1,0],[s*1.6,2.7,-.9],[s*3.2,4.4,-1.5],[s*4.1,6.7,-1.1],[s*3.7,8.8,0]],.36,.1,0xe4cfa8,{},6);
      for(const[a,b]of[[[1.4,2.4,-.8],[2,3.7,1.1]],[[2.4,3.6,-1.3],[4.6,4,.2]],[[3.4,4.8,-1.5],[5.6,5.9,-.6]],[[4,6.2,-1.2],[5.7,7.9,-.4]]])k.tube([[s*a[0],a[1],a[2]],[s*b[0],b[1],b[2]]],.23,.06,0xe4cfa8);
      k.box(.05,.9,.05,s*4.4,3.5,.1,FUR3).ico(.32,s*4.4,2.9,.1,GOLD,{glow:2.4}).box(.05,1,.05,s*5.4,5.2,-.6,FUR3).ico(.28,s*5.4,4.6,-.6,GOLD,{glow:2.4})}
  }else if(tort){
    k.ico(1,0,0,.8,SKIN,{s:[2,1.75,2.5],j:.05},2).ico(1,0,-.35,2.7,0x9aa37c,{s:[1.5,1.05,1.4],j:.05},1).cone(.55,.8,0,-.1,4.1,BONE,{r:[2.2,0,0]},4).ico(1,0,1.2,.3,0x6f8a58,{s:[1.5,.5,1.6],j:.14},1);
    for(let i=0;i<7;i++)k.cone(.3,1.5+(i%3)*.4,(i-3)*.36,-1.7,2.2+Math.abs(i-3)*-.15,i%2?SNOW:0xb9c2a4,{r:[Math.PI,0,0]},4);
    for(const s of[1,-1])k.ico(.24,s*1.45,.45,2.1,0xffe9b8,{glow:1.4}).ico(1,s*1.45,.95,2,0x7f8a66,{s:[.45,.22,.7]},1).tube([[s*1.5,1.1,.2],[s*2.6,1.7,.4],[s*3.1,.9,.7]],.12,.08,FUR3).ico(.34,s*3.1,.4,.7,GOLD,{glow:2.4})
  }else{
  k.ico(1,0,0,.9,FUR2,{s:[2.1,2.2,2.4],j:.08},2).ico(1,0,-.9,2.8,FUR,{s:[1.35,1.4,1.7],j:.08},1).ico(1,0,1.4,.6,0xa3785b,{s:[1.7,1.1,1.6],j:.16},1).box(1,.5,.5,0,-.7,4.2,FUR3);
    for(let i=0;i<7;i++)k.cone(.5,2.3+(i%3)*.5,(i-3)*.42,-2.7,1.9+Math.abs(i-3)*-.15,i%2?FUR3:FUR,{r:[Math.PI,0,0]},4);
    for(const s of[1,-1]){
      k.tube([[s*1.1,-1.3,2.8],[s*2.1,-2.6,4],[s*2.4,-2.8,5.6],[s*1.9,-1.7,7]],.45,.1,BONE,{},7);
      k.tube([[s*1,1.7,.4],[s*2.6,3.3,0],[s*4.7,4.3,.3],[s*6,6.2,.9]],.42,.13,0xcdb596,{},6).tube([[s*2.6,3.3,0],[s*2.8,5.4,.9]],.26,.07,0xcdb596).tube([[s*3.7,3.9,.1],[s*4.1,6.2,.6]],.24,.07,0xcdb596).tube([[s*4.7,4.3,.3],[s*6.7,4.6,1.4]],.22,.07,0xcdb596);
      k.box(.05,.9,.05,s*4.4,3.7,.2,FUR3).ico(.33,s*4.4,3.1,.2,GOLD,{glow:2.4}).box(.05,1,.05,s*2.5,2.8,0,FUR3).ico(.28,s*2.5,2.2,0,GOLD,{glow:2.4});
      k.ico(.2,s*1.45,.1,2.6,0xffe9b8,{glow:1.5}).cone(.45,1.5,s*2.3,.5,.2,FUR,{r:[0,0,-s*1.8]},4);
    }
  }
  mk(k,head);
  const[fx,f1,f2]=rig.feet;
  g.legsB=[[fx,f1],[-fx,f1],[fx,f2],[-fx,f2]].map(([x,z])=>{const p=new T3.Group();p.position.set(x,8,z);const n=new T3.Group();n.position.y=-3.8;p.add(n);
    if(elk){mk(new Kit().cyl(1,.5,4.6,0,-1.6,0,HIDE,{},7).ico(1,0,.3,0,HIDE,{s:[1.15,1.7,1.7],j:.05},1),p);mk(new Kit().ico(.56,0,.1,0,HIDE2).cyl(.42,.36,3.9,0,-1.8,0,0x5a4438,{},6).box(.42,.8,1,.3,-3.8,.2,0x2f2430).box(.42,.8,1,-.3,-3.8,.2,0x2f2430).cone(.4,.9,0,-2.9,-.4,0xf1ece0,{r:[2.6,0,0]},4),n)}
    else if(tort){mk(new Kit().cyl(1.7,1.6,4.6,0,-1.8,0,SKIN,{},8),p);k=new Kit().cyl(1.55,1.9,3.6,0,-1.7,0,SKIN,{},8).cyl(1.95,2.1,.7,0,-3.7,0,0x5d654c,{},8);for(const q of[-.9,0,.9])k.cone(.4,.8,q,-3.9,1.8,BONE);for(let i=0;i<5;i++)k.ico(.5,Math.cos(i*1.3)*1.6,-1-i*.4,Math.sin(i*1.3)*1.6,0x6f8a58,{s:[1,.8,1],j:.1});mk(k,n)}
    else{mk(new Kit().cyl(1.35,1.05,4.4,0,-1.7,0,FUR,{},7).cone(1.5,2.6,0,-3.3,0,FUR3,{r:[Math.PI,0,0]},7),p);mk(new Kit().cyl(.95,1.05,3.8,0,-1.7,0,FUR3,{},7).cyl(1.25,1.45,.7,0,-3.8,0,0x2f2430,{},8).cone(.3,.6,.6,-3.9,1.2,BONE).cone(.3,.6,-.6,-3.9,1.2,BONE).cone(.3,.6,0,-3.9,1.35,BONE),n);}
    p.shin=n;g.add(p);return p});
  // gifts: gear[id][level-1] appears once that level is owned
  const I1=0x59606e,I2=0x8793a3,RED=0xa63a35,gear=g.gear={},add=(id,l,k,p=body)=>{const m=mk(k,p);m.visible=false;if(p===head)m.scale.setScalar(rig.helm);else if(id==='thick')m.scale.x=rig.side;else if(id==='tread')m.scale.set(rig.leg,1,rig.leg);((gear[id]=gear[id]||[])[l]=gear[id][l]||[]).push(m)};
  k=new Kit();for(const s of[1,-1])for(let i=0;i<3;i++)k.box(.4,1.5,3.3-i*.3,s*(4.15-i*.28),1.1+i*1.15,3.9,i%2?I2:I1,{r:[0,0,s*(.05+i*.17)]}).ico(.17,s*(4.42-i*.3),1.1+i*1.15,4.9,GOLD).ico(.17,s*(4.42-i*.3),1.1+i*1.15,2.9,GOLD);add('thick',0,k);
  k=new Kit();for(const s of[1,-1])for(let i=0;i<3;i++)k.box(.4,1.5,2.8,s*(4-i*.3),.7+i*1.1,-5.3,i%2?I2:I1,{r:[0,s*.22,s*(.05+i*.2)]}).ico(.17,s*(4.25-i*.3),.7+i*1.1,-5.3,GOLD);add('thick',1,k);
  k=new Kit().box(2.7,.4,2.5,0,2.45,.7,I1,{r:[.15,0,0]}).box(2.1,.4,1.6,0,1.55,2.3,I2,{r:[.75,0,0]}).cone(.42,2,0,2.9,2.3,GOLD,{r:[.9,0,0]},6);add('thick',2,k,head);
  k=new Kit();for(const s of[1,-1])for(let i=0;i<5;i++)k.cone(.42,1.9,s*3.3,4.1-Math.abs(i-1)*.22,5.6-i*.95,i%2?I2:BONE,{r:[0,0,-s*.75]},5);add('thick',3,k);
  k=new Kit().cyl(3.1,2.3,1,0,4.75,-1.3,I1,{},10);for(let i=0;i<10;i++){const a=i/10*TAU;k.box(.3,.7,.3,Math.cos(a)*2.95,5.5,-1.3+Math.sin(a)*2.95,GOLD)}add('deep',0,k);
  const braz=z=>{const q=new Kit();for(const s of[1,-1])q.cyl(.12,.16,2.6,s*4.35,4.9,z,I1).cyl(.75,.42,.65,s*4.35,6.4,z,I1,{},7).ico(.6,s*4.35,6.85,z,FLAME,{glow:1.9,j:.3,s:[1,1.25,1]},1);return q};add('deep',1,braz(1.3));add('deep',2,braz(-4.9));
  k=new Kit();for(let i=0;i<6;i++){const a=i/6*TAU+.5;k.tube([[Math.cos(a)*3,4.8,-1.3+Math.sin(a)*3],[Math.cos(a)*3.5,6.9,-1.3+Math.sin(a)*3.5],[Math.cos(a)*2.5,8.9,-1.3+Math.sin(a)*2.5]],.24,.08,I2).ico(.24,Math.cos(a)*2.5,9,-1.3+Math.sin(a)*2.5,GOLD,{glow:2})}add('deep',3,k);
  [[.95,5.7],[-.95,5.7],[2.45,5],[-2.45,5]].forEach(([x,y],i)=>add('mortar',i,new Kit().cyl(.66,.84,2.5,x,y+.2,2.1,0x1d2129,{r:[.55,0,0]},9).cyl(.82,.82,.28,x,y+1.15,2.68,0x7a4a1c,{r:[.55,0,0]},9).cyl(.5,.5,.1,x,y+1.28,2.76,0xff5a20,{r:[.55,0,0],glow:.5},9).box(1.3,.7,1.1,x,y-.8,1.6,WOOD)));
  for(const l of g.legsB){add('tread',0,new Kit().cyl(1.5,1.65,1,0,-3.4,0,I1,{},8).cyl(1.68,1.68,.22,0,-3.05,0,GOLD,{},8),l.shin);k=new Kit();for(let i=0;i<7;i++){const a=i/7*TAU;k.cone(.3,1.1,Math.cos(a)*1.8,-3.5,Math.sin(a)*1.8,I2,{r:[Math.sin(a)*1.57,0,-Math.cos(a)*1.57]},5)}add('tread',1,k,l.shin);add('tread',2,new Kit().cyl(1.3,1.42,1.2,0,-1.5,0,I2,{},8),l.shin);add('tread',3,new Kit().cyl(1.62,1.72,.28,0,-2.7,0,FLAME,{glow:1.7},8).cyl(1.45,1.5,.22,0,-.8,0,FLAME,{glow:1.7},8),l.shin)}
  k=new Kit();for(const s of[1,-1])for(const z of[-5.1,-7.3])k.tube([[s*1.5,2.4,z],[s*1.15,7.4,z+(z<-6?.25:-.25)]],.2,.16,WOOD);k.box(3.3,.3,3.1,0,7.4,-6.2,WOOD).box(3.3,.55,.14,0,7.95,-4.7,RED).box(3.3,.55,.14,0,7.95,-7.7,RED).box(.14,.55,3.1,1.6,7.95,-6.2,RED).box(.14,.55,3.1,-1.6,7.95,-6.2,RED);add('tower',0,k);
  k=new Kit();for(const s of[1,-1])for(const z of[-4.9,-7.5])k.box(.16,2.4,.16,s*1.45,8.8,z,WOOD);k.cone(2.9,1.7,0,10.8,-6.2,0x4d7f86,{r:[0,.785,0]},4).cone(1.7,1,0,11.35,-6.2,SNOW,{r:[0,.785,0]},4);add('tower',1,k);
  k=new Kit();for(const s of[1,-1])k.box(.22,.22,3.6,s*2.6,8.1,-5.5,WOOD).tube([[s*3.6,8.2,-4.6],[s*2.6,8.3,-3.8],[s*1.7,8.2,-4.6]],.12,.1,I2).cone(.16,.7,s*2.6,8.2,-3.4,GOLD,{r:[1.57,0,0]});add('tower',2,k);
  k=new Kit().cyl(.09,.09,3.2,0,13,-6.2,WOOD).box(.08,1.3,2.5,0,13.8,-7.5,RED).box(.1,.25,2.5,0,13.3,-7.5,GOLD);for(const s of[1,-1])k.ico(.34,s*1.7,9.4,-4.6,GOLD,{glow:2.4});add('tower',3,k);
  const drum=(s,x,y,z,r)=>{const q={r:[0,0,Math.PI/2]};return new Kit().cyl(r,r,1.3,s*x,y,z,RED,q,10).cyl(r*1.07,r*1.07,.22,s*(x+.55),y,z,GOLD,q,10).cyl(r*.92,r*.92,.12,s*(x+.7),y,z,BONE,q,10)};
  const dx=4.9+rig.drumX,dz=4.3+rig.drumX;add('drum',0,drum(1,dx,3.2,1.6,1.35));add('drum',1,drum(-1,dx,3.2,1.6,1.35));add('drum',2,drum(1,dz,3.5,-5.6,1.1));add('drum',3,drum(-1,dz,3.5,-5.6,1.1));
  // what it becomes halfway: paths[id] is shown whole. fit: how far the flanks and head are drawn in on a leaner beast
  const paths=g.paths={},grow=(id,k,p=body,fit=0)=>{const m=mk(k,p);m.visible=false;if(p===head)m.scale.setScalar(rig.helm);else if(fit)m.scale.x=rig.side;else if(p!==body)m.scale.set(rig.leg,1,rig.leg);(paths[id]=paths[id]||[]).push(m)};
  const S1=0x8d97a4,S2=0x727c8c,S3=0xa9b2bb,HOT=0xff6a20,TEAL=0x3fa79a,wide=elk?4.5:4.9;
  // Fortress: ramparts along the deck, four round towers and a stone brow
  k=new Kit();for(const s of[1,-1]){k.box(.8,2.1,6.4,s*wide,4,-1.8,S1);for(let i=0;i<5;i++)k.box(.95,.8,.75,s*wide,5.4,-4.4+i*1.3,i%2?S3:S2);for(let i=0;i<7;i++)k.box(.12,.5,.8,s*(wide+.42),3.4+(i%2)*.95,-4.5+i*.9,i%3?S2:S3);k.box(.96,.18,6.5,s*wide,5.02,-1.8,SNOW)}
  for(const s of[1,-1])for(const z of[1.7,-5.2]){const x=s*(wide+.1);k.cyl(1.05,1.25,4.4,x,4.9,z,S2,{},9).cyl(1.35,1.1,.6,x,7.2,z,S1,{},9);for(let i=0;i<5;i++){const a=i/5*TAU;k.box(.5,.7,.5,x+Math.cos(a)*1.05,7.8,z+Math.sin(a)*1.05,S3)}k.box(.3,.8,.3,x+s*1.02,5.4,z,GOLD,{glow:1.7})}
  grow('fortress',k);
  k=new Kit().box(3.3,1.1,1.1,0,1.9,2.3,S1,{r:[.35,0,0]}).box(2.3,1.3,.9,0,.7,3.4,S2,{r:[.6,0,0]}).box(3.5,.25,1.2,0,2.5,2.1,SNOW,{r:[.35,0,0]});for(const s of[1,-1])k.box(.7,2.2,2,s*1.9,.3,1.3,S1,{r:[0,0,s*.12]});grow('fortress',k,head);
  k=new Kit();for(const s of[1,-1])for(let i=0;i<4;i++)k.box(.5,2.9,1.55,s*(4.25-(i%2)*.12),-.6,-4.6+i*1.75,i%2?S1:S2,{r:[0,0,s*-.06]});grow('fortress',k,body,1);
  // Furnace: iron stacks behind the hearth, a banked fire twice the size, and heat showing through its sides
  k=new Kit().cyl(2.9,2.3,1.1,0,5.6,-1.3,0x3a3f4a,{},10).cyl(3,3,.25,0,6.15,-1.3,HOT,{glow:1.5},10).ico(2.1,0,6.7,-1.3,FLAME,{glow:1.8,s:[1.1,.9,1.1],j:.32},1);
  for(const[x,z,h]of[[2.9,1.3,4.6],[-2.9,1.3,5.4],[3.9,-5.1,3.8],[-3.9,-5.1,3.2]])k.cyl(.62,.9,h,x,4+h/2,z,0x3a3f4a,{},8).cyl(.85,.85,.35,x,4+h*.55,z,0x7a4a1c,{},8).cyl(.86,.7,.55,x,4+h,z,0x4c5260,{},8).cyl(.55,.55,.2,x,4.3+h,z,HOT,{glow:2.2},8);
  grow('furnace',k);
  k=new Kit();for(const s of[1,-1])for(let i=0;i<4;i++){const z=-4.4+i*2;k.box(.35,2.7,1.5,s*4.25,-.5,z,0x3a3f4a,{r:[0,0,s*-.06]});for(let j=0;j<3;j++)k.box(.2,.32,1.05,s*4.45,.35-j*.8,z,HOT,{glow:2,r:[0,0,s*-.06]})}grow('furnace',k,body,1);
  k=new Kit().box(2.6,.4,.7,0,-1.5,3.2,0x3a3f4a,{r:[.3,0,0]}).box(1.9,.5,.35,0,-1.05,3.65,HOT,{glow:2.3});for(const s of[1,-1])k.cone(.3,1.2,s*1,-.8,3.7,0x4c5260,{r:[.5,0,s*.25]},4).tube([[s*1.5,1.4,2],[s*2,.2,1.6],[s*1.7,-1.2,1.8]],.16,.12,HOT,{glow:1.8});grow('furnace',k,head);
  // Runner: swept plumes, long streamers and gold at the ankles
  k=new Kit();for(const s of[1,-1])for(let i=0;i<6;i++)k.cone(.8,6.2-i*.5,s*(4.5+i*.2),5.3-i*.62,2.2-i*.3,[TEAL,0xf1ece0,GOLD][i%3],{r:[-1.2-i*.1,0,-s*(.55+i*.09)]},4);
  for(const s of[1,-1]){k.cyl(.13,.16,5.4,s*3.9,6.6,-4.9,WOOD,{},6).ico(.3,s*3.9,9.4,-4.9,GOLD,{glow:1.8});for(const[j,y,c]of[[0,8.2,RED],[1,6.8,TEAL]])for(let i=0;i<5;i++){const h=1.25-i*.2;k.box(.12,h,1.75,s*(3.9+Math.sin(i*1.1+j)*.45),y+Math.sin(i*1.25+j)*.35,-5.8-i*1.65,c,{r:[Math.cos(i*1.25+j)*-.22,Math.cos(i*1.1+j)*.25*s,0]}).box(.15,.16,1.75,s*(3.9+Math.sin(i*1.1+j)*.45),y-h/2+Math.sin(i*1.25+j)*.35,-5.8-i*1.65,GOLD,{r:[Math.cos(i*1.25+j)*-.22,Math.cos(i*1.1+j)*.25*s,0]})}}
  grow('runner',k);
  k=new Kit();for(let i=0;i<7;i++)k.cone(.42,3.6-Math.abs(i-3)*.45,(i-3)*.42,2.6,-.7,[TEAL,0xf1ece0,GOLD][i%3],{r:[-1.05,0,-(i-3)*.16]},4);k.box(2.6,.5,.4,0,1.5,2.1,GOLD,{r:[.3,0,0]});grow('runner',k,head);
  for(const l of g.legsB){k=new Kit().cyl(1.35,1.45,.4,0,-2.6,0,GOLD,{glow:.4},8).cyl(1.3,1.38,.4,0,-1.7,0,TEAL,{},8);for(const s of[1,-1])k.cone(.38,2.6,s*1.2,-1.9,-1.3,0xf1ece0,{r:[-2.1,0,-s*.3]},4);grow('runner',k,l.shin)}
  body.position.y=9.6;
  return g;
}
// Bosses are groups with named moving parts; bosses.js drives them.
// the second shape of a great foe: other colours, and something more to it
function altBoss(id,g,mat){
  const mk=(k,p)=>{const m=new T3.Mesh(k.build(),mat);m.castShadow=true;p.add(m);return m},k=new Kit();mat.color.setRGB(...ALTS[id].tint);
  if(id==='stag'){for(const s of[1,-1])k.tube([[s*.3,.7,-.2],[s*1.1,2.6,-1.6],[s*1.7,5,-2],[s*.9,7,-1.4]],.24,.05,0xd8c8ff,{glow:.8}).tube([[s*1.1,2.6,-1.6],[s*2.8,3.6,-2.2]],.16,.04,0xd8c8ff,{glow:.8});mk(k,g.head)}
  else if(id==='wyrm'){for(const s of[1,-1])for(let i=0;i<4;i++)k.cone(.42,3.6-i*.5,s*(1.7+i*.12),1-i*.5,-.9-i*.3,0xffe2a0,{r:[-.9,0,-s*(.5+i*.35)],glow:.5},5);mk(k,g.segs[0]);for(let i=2;i<14;i+=2){const q=new Kit();for(const s of[1,-1])q.cone(.35,2.6*(1-i/22),s*1.6*(1-i/22),.9,0,0xffe2a0,{r:[0,0,-s*.9],glow:.4},5);mk(q,g.segs[i])}}
  else if(id==='king'){for(let i=0;i<6;i++){const a=(i/5-.5)*2.6;k.cyl(.3,.75,1.1,Math.sin(a)*3.9,9+Math.cos(a)*2.4,-1.5,0xd9b45a,{glow:.35},8).box(.09,2.5,.09,Math.sin(a)*2.9,8+Math.cos(a)*1.8,-1.6,WOOD,{r:[0,0,-a]})}mk(k,g.torso)}
  else if(id==='thaw'){for(let i=0;i<7;i++){const a=(i/6-.5)*2.7;k.cone(.6,5.5-Math.abs(i-3)*.6,Math.sin(a)*3.4,9.6+Math.cos(a)*2.2,-1.8,0xe2dcff,{r:[-.25,0,-a],glow:.7},5)}mk(k,g.torso)}
  else if(id==='night'){for(let i=0;i<14;i++){const a=i/14*TAU;k.cone(.55,i%2?5:3.2,Math.cos(a)*7,Math.sin(a)*7+.5,-1.4,0xff9a50,{r:[0,0,a-Math.PI/2],glow:1.6},4)}k.oct(1,0,.5,-2.2,INK,{s:[5.6,5.6,.3]});mk(k,g.mask)}
  return g}
const BOSSMESH={
  stag(mat){const g=new T3.Group(),mk=(k,p=g)=>{const m=new T3.Mesh(k.build(),mat);m.castShadow=true;p.add(m);return m},W=0xe6f3ee,W2=0xb7d4d6;
    mk(new Kit().ico(1,0,4.4,0,W,{s:[1.25,1.35,2.6],j:.08},2).ico(1,0,4.9,1.8,W,{s:[1.35,1.6,1.3],j:.1},1).tube([[0,5,2.3],[0,6.3,3.2],[0,7.2,3.6]],.95,.55,W2,{},7).cone(.5,1.6,0,4.8,-2.8,W,{r:[-2.2,0,0]}).cone(1.15,3.2,0,4.3,2.5,W2,{r:[Math.PI-.25,0,0]},6).cone(.8,2.6,.7,4.2,1.9,W,{r:[Math.PI,.4,0]},5).cone(.8,2.6,-.7,4.2,1.9,W,{r:[Math.PI,-.4,0]},5));
    g.legs=[[.8,1.7],[-.8,1.7],[.8,-1.7],[-.8,-1.7]].map(([x,z])=>{const p=new T3.Group();p.position.set(x,3.8,z);mk(new Kit().cyl(.42,.2,2,0,-1,0,W,{},6).cyl(.17,.2,2,0,-2.8,.1,W2,{},6),p);g.add(p);return p});
    const h=new T3.Group();h.position.set(0,7.2,3.5);g.add(h);g.head=h;const k=new Kit();k.ico(1,0,.15,.1,W,{s:[.72,.8,.95],j:.05},1).cyl(.36,.62,1.9,0,-.2,1.25,W,{r:[1.75,0,0]},7).box(.62,.5,.5,0,-.42,2.2,W2,{r:[.15,0,0]}).box(.44,.16,.1,0,-.3,2.47,INK).cone(.34,1.6,0,-1,1.3,W2,{r:[Math.PI-.3,0,0]},5).box(.12,.24,.34,.62,.3,.75,DANGER,{glow:3}).box(.12,.24,.34,-.62,.3,.75,DANGER,{glow:3}).cone(.2,1.1,.95,.35,-.2,W2,{r:[0,0,-1.9]},4).cone(.2,1.1,-.95,.35,-.2,W2,{r:[0,0,1.9]},4);
    for(const s of[1,-1])k.tube([[s*.3,.6,.1],[s*1.6,2,-.6],[s*2.5,4,-.3],[s*2,5.8,.6]],.22,.05,0x9ce6e2,{glow:.35}).tube([[s*1.6,2,-.6],[s*3.2,2.6,.4],[s*4,4,.9]],.17,.04,0x9ce6e2,{glow:.35}).tube([[s*2.2,3.2,-.4],[s*1.2,4.6,.4]],.13,.03,0x9ce6e2,{glow:.35});mk(k,h);return g},
  wyrm(mat){const g=new T3.Group();g.segs=[];for(let i=0;i<16;i++){const k=new Kit(),r=i?2.1*(1-i/22):2.3;
      if(!i){k.ico(1,0,.25,.4,0x4d6f9e,{s:[2.1,1.35,2.9],j:.08},2).ico(1,0,-1.35,1.2,0x35507e,{s:[1.6,.5,2.1],j:.06},1).ico(1,0,-.75,1.5,DANGER,{s:[1.2,.35,1.7],glow:.5},1).cone(.5,1.5,0,1.4,2.2,0x9ce6e2,{r:[.7,0,0],glow:.3}).cone(.35,2.8,1.3,1.6,-.8,0x9ce6e2,{r:[-1,0,-.3],glow:.3}).cone(.35,2.8,-1.3,1.6,-.8,0x9ce6e2,{r:[-1,0,.3],glow:.3});for(let j=0;j<7;j++)k.cone(.23,1.15,(j-3)*.48,-.75,3-Math.abs(j-3)*.32,BONE,{r:[Math.PI,0,0]}).cone(.17,.7,(j-3)*.4,-.95,2.75-Math.abs(j-3)*.3,BONE);for(const s of[1,-1])k.ico(.28,s*1.25,.6,2,DANGER,{glow:3}).ico(.18,s*1.55,.4,1.2,DANGER,{glow:3})}
      else{k.ico(r,0,0,0,i%2?0x35507e:0x4d6f9e,{s:[1,.9,1.15],j:.08},1).cone(.4,1.8*(1-i/20),0,r*1.15,-.2,0x9ce6e2,{r:[-.5,0,0],glow:.3}).ico(r*.72,0,-.35,.1,0x8fb6c4,{s:[1.1,.9,1.2]},1)}
      const m=new T3.Mesh(k.build(),mat);m.castShadow=true;g.add(m);g.segs.push(m)}return g},
  king(mat){const g=new T3.Group(),mk=(k,p=g)=>{const m=new T3.Mesh(k.build(),mat);m.castShadow=true;p.add(m);return m},A=0x4b4766,B=0x6d6790;
    const b=new T3.Group();g.add(b);g.torso=b;mk(new Kit().cone(3,6,0,3,0,INK,{},9).cyl(1.9,1.5,2.4,0,6.2,0,A,{},8).ico(1,1.9,7.1,0,B,{s:[1.2,.9,1.2]},1).ico(1,-1.9,7.1,0,B,{s:[1.2,.9,1.2]},1).box(1.8,6,.16,0,3.7,-1.9,0x8c2f4c,{r:[.24,0,0]}).ico(.75,0,8.2,.2,BONE,{s:[1,1.25,1],j:.05},1).box(.22,.2,.1,.26,8.3,.92,DANGER,{glow:3}).box(.22,.2,.1,-.26,8.3,.92,DANGER,{glow:3}).cyl(.85,.8,.35,0,8.95,.15,0xd9b45a,{},8),b);
    const cr=new Kit();for(let i=0;i<8;i++){const a=i/8*TAU;cr.cone(.16,1,Math.cos(a)*.8,9.5,Math.sin(a)*.8+.15,0xd9b45a)}mk(cr,b);
    g.arm=new T3.Group();g.arm.position.set(-2.2,7,0);b.add(g.arm);mk(new Kit().box(.7,3,.7,0,-1.2,.4,A,{r:[-.4,0,0]}).cyl(.17,.17,8.5,0,-1.2,2.4,WOOD,{r:[1.2,0,0]}).cyl(.6,1.9,2.6,0,.2,6.8,0xb98a4a,{r:[1.2,0,0]},10).cyl(1.95,2.05,.4,0,-.4,8,0xd9b45a,{r:[1.2,0,0],glow:.15},10).ico(.6,0,-.55,8.4,DANGER,{glow:1.6}),g.arm);
    const l=new T3.Group();l.position.set(2.2,7,0);b.add(l);g.armL=l;mk(new Kit().box(.7,3.2,.7,0,-1.4,.3,A,{r:[-.2,0,0]}).ico(.55,0,-3,.6,BONE),l);return g},
  // Old Winter: slabs of old ice held together by roots, with moss where it has begun to give
  thaw(mat){const g=new T3.Group(),mk=(k,p=g)=>{const m=new T3.Mesh(k.build(),mat);m.castShadow=true;p.add(m);return m},A=0x8fc3d4,B=0xbfe2ea,C=0x5e93ab,R0=0x4d3a30,M=0x7fa04a;
    const b=new T3.Group();g.add(b);g.torso=b;let k=new Kit();k.cone(3.4,3.4,0,1.5,0,R0,{r:[Math.PI,0,0]},9).ico(1,0,4.1,0,C,{s:[2.9,2.6,2.3],j:.14},1).ico(1,0,6.7,-.3,A,{s:[3.5,2.4,2.5],j:.15},1).ico(1,2.7,7.6,-.2,B,{s:[1.7,1.4,1.6],j:.2},1).ico(1,-2.7,7.6,-.2,B,{s:[1.7,1.4,1.6],j:.2},1).ico(1,.9,7.9,-1.7,M,{s:[1.8,.7,1.2],j:.2},1).ico(1,-1.9,4.8,1.5,M,{s:[.9,.6,.6],j:.2},1);
    for(let i=0;i<9;i++){const a=i/9*TAU;k.tube([[Math.cos(a)*2.2,3.4,Math.sin(a)*1.9],[Math.cos(a)*3.1,1.5,Math.sin(a)*2.8],[Math.cos(a+.3)*3.9,.1,Math.sin(a+.3)*3.6]],.42,.14,R0,{},5)}for(let i=0;i<9;i++)k.cone(.42,2.4+(i%3)*.8,(i-4)*.72,9.2+Math.cos(i-4)*.3,-1.4,i%2?B:A,{r:[-.5,0,-(i-4)*.17]},5);mk(k,b);
    k=new Kit().ico(1,0,8.3,1.7,B,{s:[1.35,1.5,1.35],j:.08},1).box(.55,.3,.2,.55,8.55,2.85,INK,{r:[0,.3,.2]}).box(.55,.3,.2,-.55,8.55,2.85,INK,{r:[0,-.3,-.2]}).box(.24,.2,.12,.55,8.52,2.98,DANGER,{glow:3}).box(.24,.2,.12,-.55,8.52,2.98,DANGER,{glow:3});for(let i=0;i<9;i++)k.cone(.26,1.7+(i%3)*.7,(i-4)*.28,6.7-(i%2)*.2,2.6-Math.abs(i-4)*.12,i%2?0xe8f8fa:B,{r:[Math.PI,0,0]},5);
    for(const s of[1,-1])k.tube([[s*.9,9.2,1.4],[s*2.2,10.8,1],[s*2.9,12.8,1.4]],.34,.08,0xe8f8fa,{glow:.25},5).tube([[s*2.2,10.8,1],[s*3.6,11.2,1.8]],.22,.05,0xe8f8fa,{glow:.25},5);mk(k,b);
    const arm=(s,big)=>{const h=new T3.Group();h.position.set(s*3.5,7.4,0);b.add(h);const q=new Kit().ico(1,s*.3,-1.4,.3,A,{s:[1,1.9,1],j:.16},1).ico(1,s*.4,-3.8,1.1,C,{s:[1.15,1.7,1.2],j:.16},1).ico(1,s*.4,-5.4,1.8,B,{s:[1.5,1.1,1.5],j:.2},1);for(let i=0;i<4;i++)q.cone(.32,1.5,s*.4+(i-1.5)*.7,-6.2,2.4,0xe8f8fa,{r:[Math.PI-.5,0,0]},4);if(big)q.tube([[s*.4,-5.4,1],[s*.4,-5.8,4],[s*.4,-5,7.4]],.45,.8,R0,{},7).ico(1.7,s*.4,-4.8,8,C,{j:.3},1).ico(.9,s*.4,-3.6,7.8,M,{j:.3},1);mk(q,h);return h};
    g.arm=arm(-1,true);g.armL=arm(1,false);return g},
  night(mat){const g=new T3.Group(),mk=(k,p=g)=>{const m=new T3.Mesh(k.build(),mat);m.castShadow=true;p.add(m);return m};
    const c=new T3.Group();g.add(c);g.mask=c;let k=new Kit();k.ico(1,0,0,0,BONE,{s:[3.4,4.6,1.8],j:.05},2).box(1.7,.8,.6,1.35,.7,1.5,INK,{r:[0,0,.25]}).box(1.7,.8,.6,-1.35,.7,1.5,INK,{r:[0,0,-.25]}).ico(.34,1.3,.7,1.9,DANGER,{glow:4}).ico(.34,-1.3,.7,1.9,DANGER,{glow:4}).box(.35,2.2,.5,0,-1,1.75,INK2).box(2,.18,.5,0,-2.9,1.35,INK);
    for(const s of[1,-1])k.tube([[s*1.6,3.6,0],[s*4,6.5,-.6],[s*6.8,8,0],[s*8,11,1]],.5,.1,INK,{},6).tube([[s*4,6.5,-.6],[s*3.8,10,.4]],.3,.08,INK).tube([[s*6.8,8,0],[s*10,8.5,1]],.3,.08,INK);mk(k,c);
    k=new Kit();for(let i=0;i<22;i++){const a=i/22*TAU;k.cone(1.5,9+Math.sin(i*3)*3,Math.cos(a)*2.9,-5.5,Math.sin(a)*1.3-1.6,i%2?INK:INK2,{r:[Math.PI,a,Math.cos(a)*.25]},4)}mk(k,c);
    g.hands=[1,-1].map(s=>{const h=new T3.Group();const k=new Kit();k.ico(1,0,0,0,INK3,{s:[1.7,.8,1.7],j:.1},1);for(let i=0;i<4;i++)k.tube([[(i-1.5)*.8,0,1.3],[(i-1.5)*1,.5,2.6],[(i-1.5)*1.05,-.5,3.7]],.34,.1,i%2?INK2:INK3);k.tube([[s*-1.5,0,.2],[s*-2.5,.2,1.1],[s*-2.6,-.4,2]],.34,.1,INK2).tube([[0,.3,-1.2],[0,1.4,-3.4],[0,3.2,-5.4]],.8,.12,INK);mk(k,h);g.add(h);return h});return g},
};
