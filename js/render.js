// Turns simulation state into pictures.
let R_m;
const R=(()=>{
  const cv=document.getElementById('gl'),ov=document.getElementById('ov'),o2=ov.getContext('2d');
  const gl=new T3.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});
  gl.shadowMap.enabled=true;gl.shadowMap.type=T3.PCFShadowMap;gl.toneMapping=T3.ACESFilmicToneMapping;gl.toneMappingExposure=1.05;
  const sc=new T3.Scene(),cam=new T3.PerspectiveCamera(42,1,.5,900);sc.fog=new T3.Fog(0x4f8a94,45,150);
  const lit=litMat(false),inst=litMat(true),beastMat=litMat(false);
  const hemi=new T3.HemisphereLight(0x9fd3d6,0x6d8794,1.5),moon=new T3.DirectionalLight(0xd8f4ee,1.9),fireL=new T3.PointLight(0xff7a35,900,60,1.6),torch=new T3.PointLight(0xffa050,40,16,1.6),torch2=torch.clone();torch2.visible=false;
  moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:1,far:170});moon.shadow.bias=-.0008;moon.shadow.normalBias=.06;
  sc.add(hemi,moon,moon.target,fireL,torch,torch2,...FX.group);
  // sky
  const skyU={top:{value:new T3.Color()},fog:{value:new T3.Color()},t:{value:0},dawn:{value:0}};
  const sky=new T3.Mesh(new T3.SphereGeometry(600,32,20),new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 top,fog;uniform float t,dawn;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(fog,top,pow(smoothstep(0.,.55,y),.7));
      float a=atan(n.z,n.x);float st=0.;vec2 g=vec2(a*70.,n.y*90.);vec2 gi=floor(g);float r=h(gi);if(r>.965){vec2 o=fract(g)-.5;st=smoothstep(.22,.0,length(o))*(.5+.5*sin(t*2.+r*400.))*smoothstep(.1,.4,y);}
      float w=sin(a*3.+t*.12)*.06+sin(a*7.-t*.2)*.03;float b=smoothstep(.0,.1,y-.17-w)*exp(-(y-.17-w)*6.5);b*=.55+.45*sin(a*38.+sin(a*9.+t*.4)*4.);
      vec3 au=mix(vec3(.25,1.,.72),vec3(.95,.45,.62),smoothstep(.18,.5,y))*b*.6;
      c+=(au+st)*(1.-dawn);
      float s=max(dot(n,normalize(vec3(1.,.13+.02*dawn,-.1))),0.);
      c=mix(c,mix(vec3(.86,.38,.22),vec3(.2,.4,.6),smoothstep(0.,.5,y)),dawn*.92);
      c+=dawn*(vec3(1.,.55,.2)*pow(s,10.)*.32+vec3(1.,.75,.4)*pow(s,120.)*.7+vec3(2.2,1.7,1.)*smoothstep(.9965,.998,s));
      c+=(1.-dawn)*vec3(.9,.4,.2)*pow(s,14.)*.12;
      gl_FragColor=vec4(c,1.);}`}));sc.add(sky);
  // mountains on the horizon
  {const k=new Kit(),r=mulberry(5);for(let i=0;i<46;i++){const a=i/46*TAU+r()*.1,D=250+r()*90,s=34+r()*62;k.cone(s*.9,s*1.25,Math.cos(a)*D,s*.4,Math.sin(a)*D,0x3f6b7c,{r:[0,r()*3,0],j:.1},6).cone(s*.36,s*.5,Math.cos(a)*D,s*.8,Math.sin(a)*D,0xcfe4e4,{r:[0,r()*3,0]},6)}
    const G=k.build(),nn=G.attributes.normal,cc=G.attributes.color,pp=G.attributes.position;for(let i=0;i<cc.count;i++){const s=(.72+.4*Math.max(0,nn.getX(i)*-.5+nn.getY(i)*.6+nn.getZ(i)*.3))*lerp(1.5,1,clamp(pp.getY(i)/30,0,1));cc.setXYZ(i,cc.getX(i)*s+.12,cc.getY(i)*s+.14,cc.getZ(i)*s+.14)}const m=new T3.Mesh(G,new T3.MeshBasicMaterial({vertexColors:true,fog:false}));m.name='mts';sc.add(m);R_m=m}
  // ground with footprints that hold for a while
  const TN=512,TW=128,trail=new Uint8Array(TN*TN),tTex=new T3.DataTexture(trail,TN,TN,T3.RedFormat);tTex.wrapS=tTex.wrapT=T3.RepeatWrapping;tTex.magFilter=tTex.minFilter=T3.LinearFilter;
  const stamp=(x,z,r,v)=>{const s=TN/TW,cx=x*s,cz=z*s,q=r*s,R2=Math.ceil(q);for(let j=-R2;j<=R2;j++)for(let i=-R2;i<=R2;i++){const d=hyp(i,j)/q;if(d<1){const n=(((Math.floor(cz)+j)%TN+TN)%TN)*TN+((Math.floor(cx)+i)%TN+TN)%TN,u=v*(1-d*d);if(trail[n]<u)trail[n]=u}}};
  const gU={uB:{value:new T3.Vector3()},uTr:{value:tTex},uIce:{value:0},uT:{value:0},uCold:{value:0}};
  const gm=new T3.MeshLambertMaterial({color:0x86b4bd});gm.onBeforeCompile=s=>{Object.assign(s.uniforms,gU);
    s.vertexShader=GLSL_H+'varying vec2 wP;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','vec2 wq=(modelMatrix*vec4(position,1.)).xz;wP=wq;float e_=.4;vec3 objectNormal=normalize(vec3(hgt(wq-vec2(e_,0))-hgt(wq+vec2(e_,0)),2.*e_,hgt(wq-vec2(0,e_))-hgt(wq+vec2(0,e_))));').replace('#include <begin_vertex>','vec3 transformed=vec3(position.x,hgt(wq),position.z);');
    s.fragmentShader=`varying vec2 wP;uniform vec3 uB;uniform sampler2D uTr;uniform float uIce,uT,uCold;
      float n1(vec2 x){return fract(sin(dot(floor(x),vec2(12.98,78.23)))*43758.5);}float sn(vec2 x){vec2 f=fract(x);f=f*f*(3.-2.*f);return mix(mix(n1(x),n1(x+vec2(1,0)),f.x),mix(n1(x+vec2(0,1)),n1(x+vec2(1,1)),f.x),f.y);}\n`+s.fragmentShader.replace('#include <color_fragment>',`
      float drift=sn(wP*.09)*.6+sn(wP*vec2(.35,.8))*.25+sn(wP*2.3)*.15;diffuseColor.rgb*=.8+.36*drift;
      vec2 cr=wP*.11+sn(wP*.22)*1.1;float v=abs(sn(cr*2.)-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.92,.98),uIce*.75*smoothstep(.35,.7,sn(wP*.06+7.)));diffuseColor.rgb+=uIce*vec3(.25,.4,.4)*smoothstep(.022,.0,v)*.6;
      float tr=texture2D(uTr,wP/${TW}.).r;diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.62,.74),tr);`)
      .replace('#include <emissivemap_fragment>',`float dB=distance(wP,uB.xy),kk=dB/uB.z;float wob=sn(wP*.7+uT)*.5;
      totalEmissiveRadiance+=vec3(1.,.42,.16)*(.13*smoothstep(1.,.15,kk)+.34*smoothstep(.55,0.,abs(dB-uB.z+wob)-.05)*(.8+.2*sin(uT*3.)));
      float sp=n1(wP*7.);totalEmissiveRadiance+=step(.9965,sp)*(.35+.35*sin(uT*2.+sp*9000.))*(1.-tr);`)};
  const gg=new T3.PlaneGeometry(460,460,150,150).rotateX(-Math.PI/2),ground=new T3.Mesh(gg,gm);ground.receiveShadow=true;ground.frustumCulled=false;sc.add(ground);
  // falling snow, wrapped around the camera on the GPU
  const SN=2600,sp=new Float32Array(SN*3);for(let i=0;i<sp.length;i++)sp[i]=Math.random();const sG=new T3.BufferGeometry();sG.setAttribute('position',new T3.BufferAttribute(sp,3));
  const sU={t:{value:0},c:{value:new T3.Vector3()},w:{value:0},px:{value:1},af:{value:1}};const snow=new T3.Points(sG,new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:sU,
    vertexShader:'uniform float t,w,px;uniform vec3 c;varying float a;void main(){vec3 b=vec3(80.,44.,80.);vec3 p=position*b;p.y-=t*(3.+position.x*3.);p.x-=t*(2.+w*26.)+sin(t+position.z*30.)*.8;p.z+=t*w*5.+cos(t*.8+position.x*30.)*.6;p=mod(p-c,b)-b*.5+c;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min((.8+position.y*1.2)*px*(1.+w*.7)/-m.z,8.);a=smoothstep(1.,6.,-m.z)*(.5+w*.4);}',
    fragmentShader:'varying float a;uniform float af;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.93,1.,1.,smoothstep(1.,.2,d)*a*af);}'}));snow.frustumCulled=false;snow.renderOrder=7;sc.add(snow);
  // instancing
  const dm=new T3.Matrix4(),dq=new T3.Quaternion(),de=new T3.Euler(0,0,0,'YXZ'),dv=new T3.Vector3(),dsv=new T3.Vector3();
  const mkI=(geo,n,mat=inst,sh=true)=>{const g=geo.clone();const a=new T3.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T3.DynamicDrawUsage);g.setAttribute('aInst',a);const m=new T3.InstancedMesh(g,mat,n);m.castShadow=sh;m.frustumCulled=false;m.count=0;m.a=a;m.cap=n;sc.add(m);return m};
  const put=(m,x,y,z,yaw,s,ph=0,fl=0,mv=0,rx=0,sy=s,rz=0)=>{const i=m.count;if(i>=m.cap)return;de.set(rx,yaw,rz);dm.compose(dv.set(x,y,z),dq.setFromEuler(de),dsv.set(s,sy,s));m.setMatrixAt(i,dm);m.a.setXYZW(i,ph,fl,mv,0);m.count++};
  const done=m=>{if(!m.count&&!m.was)return;m.was=m.count;m.instanceMatrix.needsUpdate=true;m.a.needsUpdate=true};
  const foes=FOES.map(f=>mkI(GEO[f.id](),320)),I={hound:mkI(GEO.hound(),12),...Object.fromEntries(Object.keys(TRADES).map(k=>['folk_'+k,mkI(GEO.folk(k),30)])),gem:mkI(GEO.gem(),340,inst,false),log:mkI(GEO.log(),60),bolt:mkI(GEO.bolt(),330,inst,false),orb:mkI(GEO.orb(),270,inst,false),lantern:mkI(GEO.lantern(),24,inst,false),coal:mkI(GEO.coal(),40,inst,false),bird:mkI(GEO.bird(),8,inst,false),wing:mkI(GEO.wing(),16,inst,false),hart:mkI(GEO.hart(),40,inst,false),chest:mkI(GEO.chest(),12),ice:mkI(GEO.shard(),150),foam:mkI(GEO.foam(),90),bellframe:mkI(GEO.bellframe(),8),bell:mkI(GEO.bell(),8),...Object.fromEntries(['shrine','beacon','sled','camp','spring','idol'].map(k=>[k,mkI(GEO[k](),1)])),snowb:mkI(GEO.snowb(),90)};
  const PC={pine:1600,dead:400,ember:260,rock:500,shard:500,ship:30,tower:90,arch:90,bone:150,birch:700,reed:700},P={};for(const k in PC)P[k]=mkI(GEO[k](),PC[k]);
  const pls=[makePlayer(lit),makePlayer(lit)],beasts={};let be=null;sc.add(...pls);
  // only the beast of this journey is built, and it is kept for the next time
  function mount(){const k=S.steed||'ember';if(be&&be.kind===k)return;if(be)be.visible=false;be=beasts[k]||(sc.add(beasts[k]=makeBeast(beastMat,k)),beasts[k]);be.visible=true}

  const bossM={};let bm=null;FX.ices=[];FX.fly=[];FX.ice=(x,z,r)=>FX.ices.length<140&&FX.ices.push({x,z,r,t:0,y:Math.random()*6});FX.toss=(x,z,t)=>FX.fly.push({x,z,t});
  // post
  let comp,bloom,fin,W=1,HH=1,pr=1;
  const cs=getComputedStyle(document.documentElement);
  const rt=new T3.WebGLRenderTarget(4,4,{type:T3.HalfFloatType,samples:4});comp=new POST.EffectComposer(gl,rt);comp.addPass(new POST.RenderPass(sc,cam));
  bloom=new POST.UnrealBloomPass(new T3.Vector2(4,4),.55,.55,.92);comp.addPass(bloom);comp.addPass(new POST.OutputPass());
  fin=new POST.ShaderPass({uniforms:{tDiffuse:{value:null},cold:{value:0},hurt:{value:0},t:{value:0},asp:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform float cold,hurt,t,asp;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float vo(vec2 x){vec2 n=floor(x),f=fract(x);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 o=vec2(h(n+g),h(n+g+7.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
    void main(){vec2 c=u-.5;float e=max(abs(c.x),abs(c.y))*2.;vec4 q=texture2D(tDiffuse,u);vec3 k=q.rgb;k=mix(k,k*k*(3.-2.*k),.28);float r=length(c*vec2(1.,.9));k*=1.-.42*smoothstep(.42,.82,r);
      if(cold>.01){float v=vo(u*vec2(asp,1.)*13.)+.5*vo(u*vec2(asp,1.)*29.);float f=smoothstep(1.25-cold*.75,1.35-cold*.25,e+.16*(1.-v));k=mix(k,vec3(.8,.95,.97)*(.62+.5*smoothstep(.16,.0,v)),f*.85);}
      k=mix(k,vec3(1.,.2,.5),hurt*.55*smoothstep(.3,.75,r));gl_FragColor=vec4(k,1.);}`});comp.addPass(fin);
  function size(w=innerWidth,h=innerHeight,p=0){W=w;HH=h;pr=p||Math.min(devicePixelRatio||1,OPT.quality>=1?1.5:1)*(OPT.quality<1?.75:1);gl.setPixelRatio(pr);gl.setSize(W,HH,false);comp.setPixelRatio(pr);comp.setSize(W,HH);cam.aspect=W/HH;cam.updateProjectionMatrix();const q=Math.min(devicePixelRatio||1,2);ov.width=W*q;ov.height=HH*q;o2.setTransform(q,0,0,q,0,0);
    const px=HH*pr/(2*Math.tan(cam.fov*Math.PI/360));FX.pts.material.uniforms.px.value=px;sU.px.value=px*.22;fin.uniforms.asp.value=W/HH;moon.shadow.mapSize.setScalar(OPT.quality<1?1024:2048);if(moon.shadow.map){moon.shadow.map.dispose();moon.shadow.map=null}}
  addEventListener('resize',()=>size());
  // region palette, blended
  const pal={ground:new T3.Color(REGIONS[0].ground),fog:new T3.Color(REGIONS[0].fog),top:new T3.Color(REGIONS[0].top),hemi:new T3.Color(REGIONS[0].hemi),moon:new T3.Color(REGIONS[0].moon)},tc=new T3.Color(),DAWN={ground:0xd9b49c,fog:0xd07a55,top:0x6f9fc0,hemi:0xffdcc0,moon:0xffc48a};
  function palette(dt,snap){const r=REGIONS[S.region],rt=!S.endless&&S.routes[S.region],tn=rt&&ROUTES[rt.id].tint,k=snap?1:Math.min(1,dt*.5);for(const n in pal){tc.set(r[n]);if(tn&&(n==='ground'||n==='fog'))tc.lerp(_c.set(tn[0]),tn[1]);if(S.dawn>0)tc.lerp(_c.set(DAWN[n]),S.dawn);pal[n].lerp(tc,S.dawn>0?1:k)}
    gm.color.copy(pal.ground);sc.fog.color.copy(pal.fog);skyU.fog.value.copy(pal.fog);skyU.top.value.copy(pal.top);hemi.color.copy(pal.hemi);moon.color.copy(pal.moon);gU.uIce.value=lerp(gU.uIce.value,S.region===1?1:0,k)}
  const look=new T3.Vector3(),eye=new T3.Vector3(),v3=new T3.Vector3();const ducked=new Set();let first=true,time=0,pkey='',blastT=0;
  // is this tree or tower between a scene's camera and what it is looking at?
  const blocks=(o,[x,z,X,Z])=>{const dx=X-x,dz=Z-z,L=dx*dx+dz*dz||1,k=clamp(((o.x-x)*dx+(o.z-z)*dz)/L,0,.8);return hyp(o.x-x-dx*k,o.z-z-dz*k)<3.5+k*3};
  const api={cam,cine:null,sight:null,scene:sc,gl,size,get time(){return time},
    reset(){first=true;ducked.clear();pkey='';trail.fill(0);FX.ices.length=0;FX.fly.length=0;palette(0,true);if(bm){sc.remove(bm);bm=null}},
    proj(x,y,z){v3.set(x,y,z).project(cam);return{x:(v3.x*.5+.5)*W,y:(-v3.y*.5+.5)*HH,on:v3.z<1&&Math.abs(v3.x)<1&&Math.abs(v3.y)<1,b:v3.z>1}},
    // the orbs carry their colour in their shape
    recolour(){const m=I.orb,g=GEO.orb();g.setAttribute('aInst',m.a);m.geometry.dispose();m.geometry=g},
    cut(){first=true},tint(){palette(0,true)},
    // one picture of the world as it stands, at any size, with its own camera
    still(w,h,fn,g){const c=api.cine,l=api.lk&&api.lk.clone(),s=api.sight,e=cam.position.clone();api.cine={t:0,dur:1e9,snap:true,ease:0,fn};api.lk=null;fn(0,eye,look);api.sight=[[eye.x,eye.z,look.x,look.z]];S.propDirty=true;
      try{size(w,h,1);api.frame(0);g.drawImage(cv,0,0,w,h)}finally{api.cine=c;api.lk=l;api.sight=s;cam.position.copy(e);S.propDirty=true;size()}},
    frame(dt,draw=true){
      time+=dt;const p=S.p,b=S.b,fo=view();FX.begin();palette(dt);
      // camera
      const por=Math.max(1,1.25/cam.aspect),zf=api.zf=lerp(first?1:api.zf||1,Math.max((S.boss?1.16:1)*Math.min(1.28,por),shared()&&!S.demo?fit(fo):0),first?1:Math.min(1,dt*3));let k=first?1:1-Math.exp(-dt*7);
      if(api.cine){api.cine.t+=dt;api.cine.fn(api.cine.t,eye,look);if(api.cine.snap){cam.position.copy(eye);api.cine.snap=false}cam.position.lerp(eye,api.cine.ease?1-Math.exp(-dt*api.cine.ease):1);if(!api.lk)api.lk=look.clone();api.lk.lerp(look,api.cine.ease?1-Math.exp(-dt*api.cine.ease):1);if(api.cine&&api.cine.t>api.cine.dur){const f=api.cine.end;api.cine=null;f&&f()}}
      else{const[lx,lz]=aim(fo);look.set(lx,1,lz-2.5);eye.set(lx,29*zf,lz+25*zf);cam.position.lerp(eye,k);if(!api.lk)api.lk=look.clone();api.lk.lerp(look,k)}
      first=false;const tr=FX.trauma*FX.trauma*1.7;const sx=Math.sin(time*47)*tr,sy=Math.sin(time*53+2)*tr;cam.position.x+=sx;cam.position.y+=sy;cam.lookAt(api.lk);cam.position.x-=sx;cam.position.y-=sy;cam.updateMatrixWorld();
      const fx=api.cine?api.lk.x:fo.x,fz=api.cine?api.lk.z:fo.z;{const e=shared()&&!api.cine&&zf>1.2?66:46,c=moon.shadow.camera;if(c.right!==e){c.left=c.bottom=-e;c.right=c.top=e;c.updateProjectionMatrix()}}
      ground.position.set(Math.round(fx/3.0667)*3.0667,0,Math.round(fz/3.0667)*3.0667);sky.position.copy(cam.position);R_m.position.set(cam.position.x,-14,cam.position.z);R_m.material.color.copy(pal.fog).multiplyScalar(2.1);
      moon.target.position.set(fx,0,fz-6);moon.position.set(fx-26+S.dawn*86,62-S.dawn*36,fz-6+34);moon.intensity=1.9+S.dawn*.9;hemi.intensity=1.45-S.dawn*.5-S.storm*.3;
      const cd=cam.position.distanceTo(api.lk);sc.fog.near=lerp(cd+16,cd+3,S.storm);sc.fog.far=lerp(api.cine?330:cd+130,cd+48,S.storm);skyU.t.value=time;skyU.dawn.value=S.dawn;gU.uT.value=time;sU.t.value=time;sU.c.value.set(api.lk.x,14,api.lk.z);sU.w.value=S.storm;
      // scenery
      const cx=Math.floor(fx/CH),cz=Math.floor(fz/CH),wide=api.cine?1:0,key=cx+','+cz+','+wide;
      if(key!==pkey||S.propDirty){pkey=key;S.propDirty=false;for(const n in P)P[n].count=0;const a=wide?8:4;for(let i=-a;i<=a;i++)for(let j=-(wide?8:5);j<=(wide?6:2);j++)for(const o of World.chunk(cx+i,cz+j)){if(o.gone||api.sight&&o.k!=='rock'&&api.sight.some(q=>blocks(o,q))||S.demo&&o.z>pathZ(o.x)+7&&o.z<pathZ(o.x)+60&&o.k!=='rock')continue;o.i=P[o.k].count;o.pk=pkey;put(P[o.k],o.x,H(o.x,o.z)-.15,o.z,o.rot,o.s)}for(const n in P)done(P[n])}
      // duck tall scenery that would hide the player
      if(!S.demo&&!api.cine){const seen=new Set();for(const p of S.ps)World.near(p.x,p.z+5,8,o=>{if(/pine|tower|arch|dead|shard/.test(o.k)&&Math.abs(o.x-p.x)<3.4&&o.z>p.z-2.6&&o.z<p.z+10){seen.add(o);ducked.add(o)}});
        for(const o of ducked){o.dk=lerp(o.dk??1,seen.has(o)?.28:1,Math.min(1,dt*9));const m=P[o.k];if(o.pk===pkey){const c=m.count;m.count=o.i;put(m,o.x,H(o.x,o.z)-.15,o.z,o.rot,o.s,0,0,0,0,o.s*o.dk);m.count=c;done(m)}if(!seen.has(o)&&o.dk>.985)ducked.delete(o)}}
      for(const p of S.ps)if(p.tree){const o=p.tree;o.shake*=Math.exp(-dt*9);if(!o.gone&&o.pk===pkey){const m=P.ember,c=m.count;m.count=o.i;put(m,o.x,H(o.x,o.z)-.15,o.z,o.rot,o.s,0,o.shake*.5,0,0,o.s,Math.sin(time*50)*o.shake*.07);m.count=c;done(m)}}
      if(!S.demo&&!api.cine)World.near(fo.x,fo.z,32+fo.dx*.4,o=>{if(o.k==='ember'){FX.draw(3,o.x,o.z,4.5,4.5,0,0xff8a45,.55+.15*Math.sin(time*3+o.x));if(Math.random()<dt*2.5)FX.p(o.x+(Math.random()-.5)*2,3+Math.random()*2,o.z+(Math.random()-.5)*2,0,1.6,0,1.1,.3,0xffb060,{b:2,d:.5})}});
      // player
      const drifts=[];
      pls.forEach((pl,n)=>{const p=S.ps[n],tl=n?torch2:torch;tl.visible=n===0||!!p;if(!p){pl.visible=false;return}const py=H(p.x,p.z);pl.visible=!!p&&(!S.demo&&S.mode!=='dead'||S.mode==='dead'&&S.deadBy==='b');pl.position.set(p.x,py+(p.moving?Math.abs(Math.sin(p.ph))*.13:0),p.z);let ya=Math.atan2(p.fx,p.fz)-pl.rotation.y;ya-=Math.round(ya/TAU)*TAU;pl.rotation.y+=ya*Math.min(1,dt*13);pl.rotation.x=p.dash>0?.5:p.moving?.12:0;pl.rotation.order='YXZ';if(p.down>0&&!api.cine){pl.visible=true;pl.rotation.x=-1.45;pl.position.y+=.45;pl.legs.forEach(l=>l.rotation.x=0);for(const id in pl.cloaks)pl.cloaks[id].visible=id===p.bearer;pl.gold.visible=!!p.gold&&!S.demo;pl.logs.forEach(l=>l.visible=false);pl.scale.setScalar(1.12);tl.intensity=12;tl.position.set(p.x,py+3,p.z);FX.draw(5,p.x,p.z,3.6,3.6,0,PCOL[n],1);if(p.rez>0)FX.draw(0,p.x,p.z,3.6*Math.min(1,p.rez),3.6*Math.min(1,p.rez),0,PCOL[n],.8);FX.seg(p.x,py+1,p.z,p.x,py+16,p.z,.2,PCOL[n],.02,1.6);return}
      for(const id in pl.cloaks)pl.cloaks[id].visible=id===p.bearer;pl.gold.visible=!!p.gold&&!S.demo;pl.legs.forEach((l,i)=>l.rotation.x=p.moving?Math.sin(p.ph+i*Math.PI)*.8:0);pl.arm.rotation.x=Math.sin(time*3)*.05-.1;pl.logs.forEach((l,i)=>l.visible=i<p.logs);pl.scale.setScalar(1.12);
      tl.position.set(p.x,py+3.4,p.z);tl.intensity=(S.demo?0:34+Math.sin(time*13)*4)*(1-(S.out||0)*(.9+.1*Math.sin(time*31)));lit.dim.value=S.out||0;
      if(S.mode==='dead'&&api.cine&&S.deadBy!=='b'){const o=S.out||0;pl.visible=true;pl.rotation.x=-1.45;pl.position.y=py+.42-o*.25;pl.legs.forEach(l=>l.rotation.x=0);tl.position.y=py+3;tl.intensity*=.35;drifts.push([p.x,py-.1,p.z,o*.5],[p.x+Math.sin(pl.rotation.y+.4)*-1.5,py-.2,p.z+Math.cos(pl.rotation.y+.4)*-1.2,o*.42],[p.x+Math.sin(pl.rotation.y-.6)*-2.4,py-.2,p.z+Math.cos(pl.rotation.y-.6)*-2,o*.36])}
      if(!S.demo&&!api.cine){FX.draw(1,p.x,p.z,1.25,1.25,.9,p.inv>0&&p.hurtT>0?0xff3f8e:S.co?PCOL[n]:0xffe0a0,S.co?1.5:.8,S.co?.24:.16);if(p.dash<=0&&Math.random()<dt*14)FX.p(p.x+Math.sin(pl.rotation.y-.45)*1.05,py+3.1,p.z+Math.cos(pl.rotation.y-.45)*1.05,0,2.2,0,.4,.4,0xff9a50,{b:2.2});if(p.moving)stamp(p.x,p.z,.55,190);if(p.inv>.05&&p.hurtT>0)pl.visible=Math.sin(time*45)>-.3}});
      // snow over a fallen beast
      if(S.bury){const c=Math.cos(b.yaw),s=Math.sin(b.yaw);for(const[r,f,y,q]of[[-4.6,4,0,3.6],[4.6,3,0,3.4],[-4.9,-2,0,3.8],[4.9,-3,0,3.9],[-3.6,-7,0,3.6],[3.4,-7.5,0,3.3],[2.6,8,0,2.9],[-2.4,8.500,0,2.7],[0,4.6,7.7,2.1],[-1.6,5.8,7.1,1.5],[1.8,3.6,7.4,1.6]])drifts.push([b.x+r*c+f*s,H(b.x,b.z)+y-.6,b.z-r*s+f*c,q])}
      // beast
      mount();const bob=Math.sin(b.ph*2)*.22*Math.min(1,b.spd);be.position.set(b.x,H(b.x,b.z)*.5-(S.lie||0)*4.9,b.z);beastMat.dim.value=S.dim||0;be.rotation.y=b.yaw;be.body.position.y=9.6+bob;be.body.rotation.z=Math.sin(b.ph)*.025;const ro=b.roarT>0?Math.sin(Math.min(1,(2-b.roarT)*3)*Math.PI/2)*Math.min(1,b.roarT*2):0;be.body.rotation.x=-ro*.16;be.head.rotation.x=Math.sin(b.ph*2+1)*.04-ro*.55+(S.lie||0)*.35;be.head.rotation.y=Math.sin(time*.5)*.13;
      be.legsB.forEach((l,i)=>{const a=b.ph+[0,.5,.75,.25][i]*TAU,w=Math.min(1,b.spd/1.6),s=Math.cos(a),lift=Math.max(0,-Math.sin(a));l.rotation.x=-s*.3*w-lift*.16*w;l.shin.rotation.x=lift*.75*w;if(lift<.05&&b.spd>.3){const f=footPos(i);stamp(f[0],f[1],1.7*steed().leg,240)}});
      for(const n in be.gear)be.gear[n].forEach((l,i)=>{const v=(S.bb[n]||0)>i;for(const m of l)m.visible=v});
      for(const n in be.paths)for(const m of be.paths[n])m.visible=S.path===n;be.head.rotation.x+=S.dashB>0?.22:0;
      const hide=!api.cine&&!S.demo&&(S.net?[S.ps[S.me]]:S.ps).some(p=>Math.abs(p.x-b.x)<9.5&&b.z>p.z-3&&b.z<p.z+(S.bb.tower||S.path==='furnace'?25:19));beastMat.opacity=api.cine?1:lerp(beastMat.opacity,hide?.3:1,Math.min(1,dt*7));const tp=beastMat.opacity<.98;if(tp!==beastMat.transparent){beastMat.transparent=tp;beastMat.needsUpdate=true}
      const fu=b.fuel/100,sy1=Math.sin(b.yaw),cy1=Math.cos(b.yaw),hx=b.x-sy1*1.3,hz=b.z-cy1*1.3,hy=15.3-(S.lie||0)*4.9,glim=1-(S.dim||0);fireL.position.set(hx,hy+4,hz);fireL.intensity=glim*(240+620*fu)*(1+Math.sin(time*11)*.06+Math.sin(time*23)*.04)*(b.roarT>0?1.35:1)*(1-S.dawn*.75);bloom.strength=.55-S.dawn*.25;sU.af.value=S.region===4?S.gale?1:S.boss?.35:.1:1-S.dawn*.75;fireL.distance=S.demo||api.cine?75:26+36*fu;
      const Rg=S.demo?26:stat.light();gU.uB.value.set(b.x,b.z,Math.max(.4,Rg*glim));
      blastT+=glim*dt*(14+60*fu)*(b.roarT>0?3:1)*(1+(S.bb.deep||0)*.16)*(OPT.quality<1?.5:1);while(blastT>1){blastT--;const a=Math.random()*TAU,r=Math.random()*1.5;FX.p(hx+Math.cos(a)*r,hy+Math.random(),hz+Math.sin(a)*r,(Math.random()-.5)*2-b.spd*.4,4+Math.random()*(3+6*fu),(Math.random()-.5)*2,.5+Math.random()*(.4+.7*fu),(1+Math.random()*1.5)*(.45+.75*fu),[0xff6a2a,0xff8a3a,0xffc060][Math.random()*3|0],{b:1.7,cov:.45,d:.6});if(S.path==='furnace'&&Math.random()<.5){const s=Math.random()<.5?1:-1,f=Math.random()<.5?1.3:-5.1,x=(f>0?2.9:3.9)*s;FX.p(b.x+x*cy1+f*sy1,(f>0?18.6:17.6)-(S.lie||0)*4.9,b.z-x*sy1+f*cy1,(Math.random()-.5)-b.spd*.4,4+Math.random()*3,Math.random()-.5,1.1,.7,0xff8a3a,{b:1.6,cov:.4,d:.5})}if(Math.random()<.12)FX.p(hx,hy+3,hz,(Math.random()-.5)*5-2,6+Math.random()*5,(Math.random()-.5)*5,1.8,.28,0xffc060,{b:3,d:.4})}
      for(const f of FX.fly){f.t+=dt*2.2;const k=Math.min(1,f.t);FX.p(lerp(f.x,hx,k),lerp(2,hy+2,k)+Math.sin(k*Math.PI)*5,lerp(f.z,hz,k),0,0,0,.35,1,0xffa050,{b:2.4});if(k>=1)FX.burst(hx,hy+1,hz,14,0xffa050,8,1)}FX.fly=FX.fly.filter(f=>f.t<1);
      // crowds
      for(const m of foes)m.count=0;for(const n in I)I[n].count=0;for(const q of drifts)put(I.snowb,...q.slice(0,3),0,q[3],0,0,0,0,q[3]*.55);
      for(const e of S.en){if(e.part)continue;const gr=Math.min(1,e.born*3.5),y=H(e.x,e.z),hop=e.k===F.wolf&&e.st===2?.6:e.k===F.weeper?.5+Math.sin(e.t*3)*.25:e.k===F.drift?Math.abs(Math.sin(e.ph*.5))*.5:e.mv?Math.abs(Math.sin(e.ph))*.12:0;
        put(foes[e.k],e.x,y+hop-(1-gr)*1.2,e.z,e.yaw,e.scale*(.4+.6*gr),e.ph,Math.min(1.4,e.flash*1.2)+(e.stun>.3?.12:0),e.mv,e.k===F.wolf&&e.st===1?.25:e.mv?.1:0,e.scale*(.4+.6*gr)*(e.k===F.wolf&&e.st===1?.75:1));
        if(e.elite)FX.draw(5,e.x,e.z,e.r*1.7,e.r*1.7,0,0xff3f8e,.9);if(e.k===F.warden)FX.draw(1,e.x,e.z,7,7,.95,0xc65cff,.35,.05);else if(S.alert&&S.t-e.bite<2)FX.draw(5,e.x,e.z,e.r*2,e.r*2,0,0xff3f8e,1.2);else if(e.ward>0)FX.draw(3,e.x,e.z,1.5,1.5,0,0xc65cff,.7)}
      for(const q of S.ps)if(q.w.hound)for(const h of q.hounds)put(I.hound,h.x,H(h.x,h.z)+Math.abs(Math.sin(h.ph))*.25,h.z,h.yaw,q.w.hound.evo?1.5:1.05,h.ph,0,1);
      for(const o of S.ps)if(!(o.down>0)&&o.w.ring&&o.w.ring.pts)for(const q of o.w.ring.pts){put(I.lantern,q[0],1.5+H(q[0],q[1]),q[1],time*2,1);FX.draw(3,q[0],q[1],2,2,0,0xffb050,.45)}
      for(const i of S.items){const y=H(i.x,i.z),bo=Math.sin(time*3+i.x)*.12;if(i.k==='gem')put(I.gem,i.x,y+.65+bo,i.z,time*2+i.x,Math.min(2,.75+Math.log2(1+i.v)*.17));else if(i.k==='log'){put(I.log,i.x,y+.5+bo,i.z,time+i.x,1.25);FX.draw(3,i.x,i.z,1.6,1.6,0,0xff9a50,.6)}
        else if(i.k==='chest'){put(I.chest,i.x,y,i.z,time*.6,1.15);FX.draw(3,i.x,i.z,3.5,3.5,0,GOLD,.9);FX.seg(i.x,y,i.z,i.x,y+16,i.z,.28,0xffc35a,.02,1.6)}else{FX.draw(3,i.x,i.z,2.2,2.2,0,0x5dffb8,1);FX.draw(1,i.x,i.z,1.1,1.1,.8,0x9dffd8,1,.2);if(Math.random()<dt*8)FX.p(i.x,y+.4,i.z,0,2,0,.8,.5,0x7dffc8,{b:2})}}
      for(const q of S.pr){if(q.bond){bond(q);continue}if(q.coal||q.arc){put(I.coal,q.x,q.y,q.z,time*5,q.star?1.7:1);if(q.coal)FX.draw(1,q.x,q.z,q.blast,q.blast,.9,0xffb060,.5,.08)}else put(I.bolt,q.x,q.y+H(q.x,q.z)*.6,q.z,Math.atan2(q.vx,q.vz),q.big?2.3:q.src==='folk'?.75:1.1)}
      for(const q of S.es){put(I.orb,q.x,H(q.x,q.z)+1.2,q.z,time*3,1.15+Math.sin(time*12+q.x)*.12);FX.draw(3,q.x,q.z,1.5,1.5,0,0xff3f8e,.9)}
      for(const f of S.folk){const y=H(f.x,f.z);put(I['folk_'+f.role],f.x,y,f.z,f.yaw||0,1.25,f.ph,0,f.mv?1:.25);if(!f.st){FX.draw(5,f.x,f.z,3.6,3.6,0,0xffc35a,.95);if(f.t>0)FX.draw(0,f.x,f.z,3.6*Math.min(1,f.t/1.1),3.6*Math.min(1,f.t/1.1),0,0xffc35a,.7);if(!api.cine)FX.seg(f.x,y+2.5,f.z,f.x,y+15,f.z,.18,0xffc35a,.02,1.5)}}
      const bc=Math.cos(b.yaw),bs=Math.sin(b.yaw);S.saved.forEach((n,i)=>{if(i<(S.off||0))return;const s=i%2?1:-1,lx=s*(3.55-(i>>4)*.7),lz=1-(i>>1)*.62;put(I['folk_'+n.role],b.x+lx*bc+lz*bs,be.position.y+be.body.position.y+3.5,b.z-lx*bs+lz*bc,b.yaw+s*1.3,.95,time*5+i,0,.35)});
      for(const c of FX.ices){c.t+=dt;const k=c.t<.12?c.t/.12:c.t>.8?Math.max(0,1-(c.t-.8)/.5):1;put(I.ice,c.x,H(c.x,c.z)-.4,c.z,c.y,c.r*.42,0,.15*(1-c.t),0,0,c.r*.4*k+.01)}FX.ices=FX.ices.filter(c=>c.t<1.3);
      // region hazards
      const Ld=S.land;for(const q of Ld.pools)FX.draw(6,q.x,q.z,q.open*1.15,q.open*1.15,0,S.region===4?0x7a5433:0xffffff,1);
      for(const q of Ld.bells){const y=H(q.x,q.z);put(I.bellframe,q.x,y,q.z,0,1);put(I.bell,q.x,y+4.9,q.z,0,1,0,q.st===1?.1:0,0,0,1,Math.sin(time*4.5)*q.sw*.7);if(q.st===1){FX.draw(5,q.x,q.z,3.6,3.6,0,0xffc35a,.95);if(q.hold>0)FX.draw(0,q.x,q.z,3.6*Math.min(1,q.hold),3.6*Math.min(1,q.hold),0,0xffc35a,.7);if(!api.cine)FX.seg(q.x,y+6,q.z,q.x,y+17,q.z,.18,0xc65cff,.02,1.6)}}
      if(S.way)wayside(S.way,dt);
      const Av=Ld.av;if(Av){if(Av.t<Av.warn+1.3)FX.draw(2,Av.x,Av.z,Av.w,50,Math.min(1,Av.t/Av.warn),0xff3f8e,.8);
        if(Av.t>Av.warn-.5){for(let i=0;i<80;i++){const u=(i*.6180)%1,v=(i*.7548)%1,x=Av.x+(u*2-1)*Av.w,z=Av.f-v*9+Math.sin(time*7+i)*.6,s=.8+((i*.37)%1)*1.7;put(S.region===4?I.foam:I.snowb,x,H(x,z)+s*.5+Math.abs(Math.sin(time*9+i*2.1))*(1.6-v),z,i,s,0,0,0,time*8+i)}for(let i=0;i<4;i++){const x=Av.x+(Math.random()*2-1)*Av.w;FX.p(x,1+Math.random()*4,Av.f-Math.random()*8,(Math.random()-.5)*5,2+Math.random()*4,12,.7,2.4,S.region===4?0xa8dbe4:0xe6f4f2,{cov:.7,g:2,d:2})}}}
      for(const m of foes)done(m);for(const n in I)done(I[n]);
      for(const f of S.fires)FX.draw(4,f.x,f.z,f.r*1.15,f.r*1.15,0,0xff6a2a,Math.min(1,(f.life-f.t)*2,f.t*6));
      for(const h of S.hz){if(h.k==='disc')FX.draw(0,h.x,h.z,h.r,h.r,h.t/h.dur,0xff3f8e,.95);else if(h.k==='wave'){if(h.r>0)FX.draw(1,h.x,h.z,h.r/.94,h.r/.94,1,0xff3f8e,3,Math.min(.4,1.1/Math.max(1,h.r)))}else FX.draw(2,h.x+Math.sin(h.a)*h.len/2,h.z+Math.cos(h.a)*h.len/2,h.w,h.len/2,h.t/h.dur,0xff3f8e,.95,0,h.a)}
      boss(dt);
      if(S.b.roarT>1&&!api.cine)FX.draw(3,b.x,b.z,30,30,0,0xff9a50,(b.roarT-1)*.28);
      if(((time*20)|0)%4===0&&(time*20|0)!==api.tk){api.tk=time*20|0;for(let i=0;i<trail.length;i++)if(trail[i])trail[i]=trail[i]>4?trail[i]-3:0}tTex.needsUpdate=true;
      FX.update(dt,time);
      const f=fin.uniforms;f.t.value=time;const cw=S.demo||S.mode==='win'?0:Math.max(...mine().map(p=>p.down>0?0:Math.max(0,1-p.warm/62)*(p.cold?1:.75)))*(shared()?.75:1);f.cold.value=lerp(f.cold.value,cw,Math.min(1,dt*4));f.hurt.value=S.demo?0:Math.max(...mine().map(p=>p.hurtT*(shared()?.45:.7)),mine().some(p=>!(p.down>0)&&p.hp/p.max<.3)&&S.mode==='play'?.3+.15*Math.sin(time*6):0);
      if(draw){comp.render(dt);overlay()}
    }};
  // the attacks of the weapon pairs
  function bond(q){const id=BKIND[q.bond],y=H(q.x,q.z),yaw=Math.atan2(q.vx,q.vz);
    if(id==='bird'){const f=Math.sin(time*11)*.55+.18,h=y+q.y;put(I.bird,q.x,h,q.z,yaw,1.15,0,0,0,-.08);for(const s of[0,Math.PI])put(I.wing,q.x+Math.sin(yaw)*.25,h+.2,q.z+Math.cos(yaw)*.25,yaw+s,1.15,0,0,0,0,1.15,f);FX.draw(3,q.x,q.z,q.blast*1.9,q.blast*1.9,0,0xff7a30,.4)}
    else if(id==='pillar'){const w=1.1+Math.sin(time*31)*.25;FX.seg(q.x,y,q.z,q.x,y+34,q.z,w*1.5,0x7fd8ff,.02,.9);FX.seg(q.x,y,q.z,q.x,y+34,q.z,w*.6,0xffffff,.02,3.5);FX.draw(3,q.x,q.z,q.blast*1.7,q.blast*1.7,0,0x8fe4ff,.5);FX.draw(5,q.x,q.z,q.blast,q.blast,0,0xdffcff,.7)}
    else if(id==='halo'){const r=q.blast;FX.draw(1,q.x,q.z,r/.94,r/.94,1,0xff9a50,5,Math.min(.45,1.3/Math.max(1,r)));FX.draw(3,q.x,q.z,r*1.1,r*1.1,0,0xff7a3c,.35);const n=Math.max(6,r*4|0);for(let i=0;i<n;i++){const a=i/n*TAU+time*.7,x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r,h=H(x,z);FX.seg(x,h,z,x,h+1.3+Math.sin(time*17+i*2.3)*.5,z,.3,i%2?0xffb050:0xff6a2a,.02,1.8)}}
    else{put(I.hart,q.x,y+Math.abs(Math.sin(time*8+q.x*.2))*.35,q.z,yaw,1.15,time*17+q.x*.3,0,1);FX.draw(3,q.x,q.z,2,2,0,0xff7a30,.22)}}
  // a stop beside the road
  function wayside(v,dt){const E=EVENTS[v.id],y=H(v.x,v.z),done=v.st===2,gold=0xffc35a;
    if(v.id==='wisp'){if(done)return;const h=y+1.7+Math.sin(time*3)*.3;put(I.gem,v.x,h,v.z,time*4,2.1,0,.8);FX.draw(3,v.x,v.z,4.2,4.2,0,0x7dffc8,1.1);for(let i=0;i<2;i++)if(Math.random()<dt*30)FX.p(v.x+(Math.random()-.5)*.6,h,v.z+(Math.random()-.5)*.6,0,1,0,.9,.6,0x9dffd8,{b:2.4})}
    else{if(v.id==='giant'){if(!done){put(foes[F.brute],v.x,y,v.z,.3,1.7,0,.1,0);for(let i=0;i<5;i++)put(I.ice,v.x+Math.cos(i*1.26+.5)*1.9,y-.3,v.z+Math.sin(i*1.26+.5)*1.5,i,.62)}}
      else put(I[v.id],v.x,y-.05,v.z,v.id==='idol'||v.id==='sled'?.35:0,v.id==='idol'?1.1:1);
      if(v.id==='spring'&&!done){FX.draw(3,v.x,v.z,4.6,4.6,0,0x66e0d0,.9);FX.draw(1,v.x,v.z,2.3,2.3,(time*.4)%1,0xc8fff4,1,.12);if(Math.random()<dt*22)FX.p(v.x+(Math.random()-.5)*4,y+.4,v.z+(Math.random()-.5)*4,0,2.2,0,1.6,1.5,0xdff6f2,{cov:.35,b:.6,d:.5})}
      if(v.id==='shrine'&&done||v.id==='beacon'&&v.st===1){const h=y+(v.id==='beacon'?5.6:2.8),n=v.id==='beacon'?70:26;for(let i=0;i<3;i++)if(Math.random()<dt*n/3)FX.p(v.x+(Math.random()-.5)*1.1,h,v.z+(Math.random()-.5)*1.1,(Math.random()-.5),4+Math.random()*3,(Math.random()-.5),.7,1.5,[0xff6a2a,0xff8a3a,0xffc060][i],{b:1.8,cov:.4})}
      if(v.id==='beacon'&&v.st===1){FX.draw(1,v.x,v.z,Wayside.LIT,Wayside.LIT,.95,0xff8a50,.9,.03);FX.draw(3,v.x,v.z,Wayside.LIT*1.2,Wayside.LIT*1.2,0,0xff8a45,.4)}
      if(v.id==='idol'&&S.curse>0)FX.draw(3,v.x,v.z,5,5,0,gold,.7)}
    if(v.st)return;if(v.id!=='wisp'){FX.draw(5,v.x,v.z,Wayside.R,Wayside.R,0,gold,.95);if(v.h>0&&v.id!=='spring')FX.draw(0,v.x,v.z,Wayside.R*Math.min(1,v.h),Wayside.R*Math.min(1,v.h),0,gold,.7)}
    if(!api.cine)FX.seg(v.x,y+(v.id==='wisp'?3:6.5),v.z,v.x,y+17,v.z,.18,gold,.02,1.4)}
  const mine=()=>S.net?[S.ps[S.me]]:S.ps;
  function boss(dt){const B=S.boss;if(!B||B.hide){if(bm){sc.remove(bm);if(bm.shades)for(const s of bm.shades)s.visible=false;bm=null}return}
    const key=B.id+(B.alt?'2':'');if(!bm||bm.id_!==key){if(bm)sc.remove(bm);bm=bossM[key];if(!bm){const mt=litMat(false);bm=bossM[key]=BOSSMESH[B.id](mt);if(B.alt)altBoss(B.id,bm,mt);if(key==='stag2')bm.shades=[0,1].map(()=>{const m2=litMat(false),s=altBoss('stag',BOSSMESH.stag(m2),m2);m2.transparent=true;m2.opacity=.55;sc.add(s);return s})}bm.id_=key;sc.add(bm)}
    if(bm.shades)bm.shades.forEach((s,i)=>{const e=B.parts[i+1];s.visible=!!e&&e.y>-5&&!B.dying;if(!s.visible)return;const dx=e.x-(s.ox??e.x),dz=e.z-(s.oz??e.z),v=hyp(dx,dz);s.ox=e.x;s.oz=e.z;s.position.set(e.x,H(e.x,e.z)+(v>.05?Math.abs(Math.sin(time*18+i))*.4:0),e.z);s.rotation.y=v>.05&&v<4?Math.atan2(dx,dz):Math.atan2(S.p.x-e.x,S.p.z-e.z);s.legs.forEach((l,j)=>l.rotation.x=v>.05?Math.sin(time*18+(j%3?Math.PI:0))*.7:0);s.head.rotation.x=.8})
    const fl=Math.max(...B.parts.map(e=>e.flash))*.16+(B.dying?api.cine?.07+.07*Math.sin(time*30):.3+.3*Math.sin(time*40):0);bm.traverse(o=>{if(o.isMesh)o.material.emissive.setScalar(fl)});const sink=B.dying?Math.min(1,B.dying/2.6):0;
    if(B.id==='stag'){bm.position.set(B.x,H(B.x,B.z)-sink*4,B.z);bm.rotation.set(0,B.yaw,sink*.6);const w=B.mv?1:0;B.ph=(B.ph||0)+dt*(B.mv===2?20:9);bm.legs.forEach((l,i)=>l.rotation.x=lerp(l.rotation.x,w?Math.sin(B.ph+(i%3?Math.PI:0))*.7:0,.3));bm.head.rotation.x=lerp(bm.head.rotation.x,B.st==='charge'?.9:B.st==='spikes'?-.5:.1,.12);bm.position.y+=w*Math.abs(Math.sin(B.ph))*.4}
    else if(B.id==='wyrm'){bm.position.set(0,0,0);bm.segs.forEach((m,i)=>{const e=B.parts[i],n=B.parts[i-1];m.position.set(e.x,e.y+.6-sink*4,e.z);m.visible=e.y>-5;if(i)m.lookAt(n.x,n.y+.6,n.z);else{const q=B.trail[8];dv.set(e.x*2-q[0],(e.y*2-q[1])+.6,e.z*2-q[2]);m.lookAt(dv)}})}
    else if(B.id==='king'||B.id==='thaw'){bm.position.set(B.x,H(B.x,B.z)+B.y-sink*5,B.z);bm.rotation.y=B.yaw;bm.arm.rotation.x=B.arm;bm.armL.rotation.x=Math.sin(time*2)*.15+(B.arm<-1?-.9:0);bm.torso.rotation.z=B.mv?Math.sin(time*6)*.05:0;bm.torso.rotation.x=B.arm>.3?.25:sink*.5}
    else{bm.mask.position.set(B.x,B.y+5-sink*9,B.z);bm.mask.rotation.set(.15+sink,B.yaw,Math.sin(time*.8)*.06);bm.hands.forEach((h,i)=>{const q=B.hands[i];h.position.set(q.x,q.y+.4-sink*5,q.z);h.rotation.set(q.y>4?-.35:0,B.yaw,0);h.scale.setScalar(1.25)});if(!api.cine&&Math.random()<dt*40)FX.p(B.x+(Math.random()-.5)*7,Math.random()*9,B.z+(Math.random()-.5)*4,0,2,0,1.2,2.4,0x1c2645,{cov:.8,b:1,d:.4});if(!api.cine)FX.draw(3,B.x,B.z,9,9,0,0xff3f8e,.45)}}
  // keeps arrows and name tags clear of the HUD and the alert banner
  let used=[];
  const topY=()=>{const n=W<600;return(n?120:96)+(S.boss?(n?56:58):0)+(S.alert?(n?84:62):0)};
  function arrow(x,z,col,label,big,far){const q=api.proj(x,2,z);if(q.on&&!far)return;let dx=q.x-W/2,dy=q.y-HH/2;if(q.b){dx=-dx;dy=-dy}const m=W<600?34:54,top=topY(),bt=W<600?190:120,k=Math.min((W/2-m)/Math.abs(dx||.01),(dy<0?HH/2-top:HH/2-bt)/Math.abs(dy||.01)),px=W/2+dx*k,y0=HH/2+dy*k,a=Math.atan2(dy,dx),s=big===true?13:big?13*big:9;let py=y0;while(used.some(u=>Math.abs(u[0]-px)<150&&Math.abs(u[1]-py)<46))py+=dy>0&&y0>HH*.7?-48:48;used.push([px,py]);
    o2.save();o2.translate(px,py);o2.rotate(a);o2.beginPath();o2.moveTo(s*1.3,0);o2.lineTo(-s*.7,s);o2.lineTo(-s*.2,0);o2.lineTo(-s*.7,-s);o2.closePath();o2.fillStyle=col;o2.strokeStyle='#10283a';o2.lineWidth=3;o2.stroke();o2.fill();o2.restore();
    o2.font=`700 ${14*Look.big}px "Alegreya Sans",sans-serif`;o2.textAlign='center';o2.lineWidth=4;o2.strokeStyle='#10283a';o2.fillStyle=col;const ly=py+(dy>0&&y0>HH*.7?-18:28),hw=o2.measureText(label).width/2+8,lx=Math.max(hw,Math.min(W-hw,px));o2.strokeText(label,lx,ly);o2.fillText(label,lx,ly)}
  function tag(x,y,z,t,c){const q=api.proj(x,y,z);if(!q.on)return;o2.font=`700 ${16*Look.big}px "Alegreya Sans",sans-serif`;o2.textAlign='center';o2.lineWidth=4;o2.strokeStyle='#10283a';o2.strokeText(t,q.x,q.y);o2.fillStyle=c;o2.fillText(t,q.x,q.y)}
  function aim(fo){let lx=fo.x+fo.fx*1.6,lz=fo.z+fo.fz*1.2+(shared()?fo.dz*.12:0);if(S.boss){lx=lerp(lx,S.boss.x,.2);lz=lerp(lz,S.boss.z,.2)}return[lx,lz]}
  // smallest zoom that keeps every standing player on screen and clear of the status panels
  function fit(fo){const[lx,lz]=aim(fo),t=Math.tan(cam.fov*Math.PI/360);
    for(let z=.9;z<2.6;z+=.04){let fy=1-29*z,fz=-2.5-25*z;const L=hyp(fy,fz);fy/=L;fz/=L;
      if(S.ps.every(p=>{if(p.down>0&&upP().length)return true;const x=p.x-lx,y=2-29*z,w=p.z-lz-25*z,d=y*fy+w*fz,ny=(w*fy-y*fz)/(d*t),nx=x/(d*t*cam.aspect);return Math.abs(nx)<.86&&ny<.74&&ny>(Math.abs(nx)>.5?-.42:-.6)}))return z}
    return 2.6}
  const capOf=p=>6+(p.pas.axe||0)*2;
  function overlay(){used=[];o2.clearRect(0,0,W,HH);
    if(FX.flashA>0){o2.globalAlpha=FX.flashA;o2.fillStyle=FX.flashC;o2.fillRect(0,0,W,HH);o2.globalAlpha=1}
    if(S.demo||api.cine||S.mode==='win')return;
    o2.textAlign='center';o2.lineJoin='round';for(const n of FX.nums){const q=api.proj(n.x,n.y+n.t*2.6,n.z);if(!q.on)continue;const k=1-n.t/.75,s=(n.big?25:17)*Look.big*(n.t<.09?.6+n.t*6:1);o2.globalAlpha=Math.min(1,k*2.2);o2.font=`800 ${s}px "Alegreya Sans",sans-serif`;o2.lineWidth=4;o2.strokeStyle='#15293d';o2.strokeText(n.txt,q.x,q.y);o2.fillStyle=n.colr;o2.fillText(n.txt,q.x,q.y)}o2.globalAlpha=1;
    const p=view();if(S.co)S.ps.forEach((q,i)=>{const me=S.net&&i===S.me;if(me&&!(q.down>0))return;const t=me?`You are down, ${Math.ceil(q.down)}s`:q.down>0?`Help player ${i+1}, ${Math.ceil(q.down)}s`:'Player '+(i+1),h=api.proj(q.x,q.down>0?2.5:4.3,q.z);if(h.on&&h.y>topY()-10)tag(q.x,(q.down>0?2.5:4.3)+(i&&Math.abs(q.x-S.ps[0].x)<5&&Math.abs(q.z-S.ps[0].z)<2.5?1.3:0),q.z,t,PCSS[i]);else if(q.down>0)arrow(q.x,q.z,PCSS[i],t,1.4,true);else if(S.net)arrow(q.x,q.z,PCSS[i],t,false,true)});
    const full=mine().every(q=>q.down>0||q.logs>=capOf(q));for(const p of S.ps)if(!(p.down>0)&&p.tree&&p.logs>=capOf(p)){const q=api.proj(p.x,S.co?5.2:4,p.z);o2.font=`700 ${15*Look.big}px "Alegreya Sans",sans-serif`;o2.lineWidth=4;o2.strokeStyle='#15293d';o2.strokeText('Arms full',q.x,q.y);o2.fillStyle='#ffc35a';o2.fillText('Arms full',q.x,q.y)}
    if(S.boss&&!S.boss.dying)arrow(S.boss.x,S.boss.z,Look.text,S.boss.name,true);
    for(const f of S.folk)if(!f.st){const l=f.name+', '+TRADES[f.role].name+(f.left?' '+Math.ceil(f.left)+'s':''),c=f.left?Look.soft:'#ffd070';const h=api.proj(f.x,3.6,f.z),g=api.proj(f.x,.5,f.z);if(h.on&&g.on&&h.y>topY()-10)tag(f.x,3.6,f.z,l,c);else arrow(f.x,f.z,c,l,f.left?1.4:false,true)}{let c=null,q=1e9;for(const i of S.items)if(i.k==='chest'){const d=hyp(i.x-p.x,i.z-p.z);if(d<q){q=d;c=i}}if(c)arrow(c.x,c.z,'#ffc35a','Relic')}
    const al=S.alert,pu=.5+.5*Math.sin(time*9),bm_=Math.round(hyp(S.b.x-p.x,S.b.z-p.z))+' m';
    if(al&&!api.proj(S.b.x,8,S.b.z).on){ // warm the screen edge on the side the beast is on
      const q=api.proj(S.b.x,2,S.b.z),s=q.b?-1:1,dx=(q.x-W/2)*s,dy=(q.y-HH/2)*s,h=Math.abs(dx)/W>Math.abs(dy)/HH,g=h?o2.createLinearGradient(dx>0?W:0,0,dx>0?W-130:130,0):o2.createLinearGradient(0,dy>0?HH:0,0,dy>0?HH-130:130);
      g.addColorStop(0,`rgba(${Look.rgb},${.35+.3*pu})`);g.addColorStop(1,`rgba(${Look.rgb},0)`);o2.fillStyle=g;o2.fillRect(0,0,W,HH)}
    arrow(S.b.x,S.b.z,al?(pu>.5?'#ffffff':Look.text):'#ff8a50',al?'Help the beast, '+bm_:bm_,al?1.6:true);
    for(const q of S.land.bells)if(q.st===1){const h=api.proj(q.x,6.6,q.z);if(h.on&&h.y>topY()-10)tag(q.x,6.6,q.z,'Bell','#e3b5ff');else arrow(q.x,q.z,'#e3b5ff','Bell',false,true)}
    if(S.way&&!S.way.st){const v=S.way,t=Wayside.label(v),q={wisp:3.4,beacon:7.2,idol:7,giant:7.4}[v.id]||5,h=api.proj(v.x,q,v.z),g=api.proj(v.x,.5,v.z);if(h.on&&g.on&&h.y>topY()-10)tag(v.x,q,v.z,t,'#ffe9b8');else arrow(v.x,v.z,'#ffe9b8',t,false,true)}
    if((S.b.fuel<62||S.lesson==='wood')&&!full){let t=null,d=70;World.near(p.x,p.z,70,o=>{if(o.k==='ember'){const q=hyp(o.x-p.x,o.z-p.z)+hyp(o.x-S.b.x,o.z-S.b.z)*.4;if(q<d){d=q;t=o}}});if(t)arrow(t.x,t.z,'#ffb27a','Emberwood')}}
  size();return api;
})();

