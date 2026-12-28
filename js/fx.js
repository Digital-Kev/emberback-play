// Transient visuals: particles, ground decals, light ribbons, floating numbers, camera shake.
const FX=(()=>{
  const N=5000,pos=new Float32Array(N*3),dat=new Float32Array(N*4),col=new Float32Array(N*4),vel=new Float32Array(N*3),lif=new Float32Array(N),max=new Float32Array(N),siz=new Float32Array(N),grv=new Float32Array(N),drg=new Float32Array(N);
  let head=0;const c=new T3.Color(),cache={};
  const rgb=h=>cache[h]||(c.set(Look.hue(h)),cache[h]=[c.r,c.g,c.b]);
  const g=new T3.BufferGeometry();
  const aP=new T3.BufferAttribute(pos,3),aD=new T3.BufferAttribute(dat,4),aC=new T3.BufferAttribute(col,4);for(const a of[aP,aD,aC])a.setUsage(T3.DynamicDrawUsage);
  g.setAttribute('position',aP);g.setAttribute('dat',aD);g.setAttribute('col',aC);
  const blend={transparent:true,depthWrite:false,blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.OneMinusSrcAlphaFactor,blendEquation:T3.AddEquation};
  const pts=new T3.Points(g,new T3.ShaderMaterial({...blend,uniforms:{px:{value:600}},
    vertexShader:'attribute vec4 dat,col;varying vec4 vC;varying float vA;uniform float px;void main(){vC=col;vA=dat.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=dat.x>0.?min(dat.x*px/-m.z,220.):0.;if(dat.x<=0.)gl_Position=vec4(9.);}',
    fragmentShader:'varying vec4 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.25,d)*vA;if(a<.01)discard;gl_FragColor=vec4(vC.rgb*a,a*vC.a);}'}));
  pts.frustumCulled=false;pts.renderOrder=6;
  // decals conform to the terrain height function
  const DN=420,dg=new T3.InstancedBufferGeometry().copy(new T3.PlaneGeometry(2,2,14,14).rotateX(-Math.PI/2));
  const dA=new T3.InstancedBufferAttribute(new Float32Array(DN*4),4),dB=new T3.InstancedBufferAttribute(new Float32Array(DN*4),4),dC=new T3.InstancedBufferAttribute(new Float32Array(DN*4),4);
  dg.setAttribute('a',dA);dg.setAttribute('b',dB);dg.setAttribute('cc',dC);dg.instanceCount=0;
  const dec=new T3.Mesh(dg,new T3.ShaderMaterial({...blend,uniforms:{t:{value:0}},
    vertexShader:GLSL_H+`attribute vec4 a,b,cc;varying vec2 p;varying vec4 vB,vC;varying vec2 w;void main(){p=vec2(position.x,position.z);vB=b;vC=cc;vec2 q=p*a.zw;float s=sin(b.w),c=cos(b.w);w=a.xy+vec2(q.x*c+q.y*s,-q.x*s+q.y*c);gl_Position=projectionMatrix*viewMatrix*vec4(w.x,hgt(w)+.16,w.y,1.);}`,
    fragmentShader:`uniform float t;varying vec2 p,w;varying vec4 vB,vC;
      float n(vec2 x){return fract(sin(dot(floor(x),vec2(12.98,78.23)))*43758.5);}float sn(vec2 x){vec2 f=fract(x);f=f*f*(3.-2.*f);return mix(mix(n(x),n(x+vec2(1,0)),f.x),mix(n(x+vec2(0,1)),n(x+vec2(1,1)),f.x),f.y);}
      void main(){float k=vB.x,pr=vB.y,d=length(p),a=0.;float cov=.85;
      if(k<.5){if(d>1.)discard;a=.2+.34*step(d,pr)+.8*smoothstep(.9,.97,d);}
      else if(k<1.5){if(d>1.)discard;float e=abs(d-pr*.94);a=smoothstep(vB.z,0.,e)*(1.-pr*pr*.7);cov=.3;}
      else if(k<2.5){vec2 e=abs(p);a=.2+.36*step((p.y+1.)*.5,pr)+.7*max(smoothstep(.86,.96,e.x),smoothstep(.985,.995,e.y));}
      else if(k<3.5){a=pow(max(0.,1.-d),1.6);cov=.35;}
      else if(k<4.5){float f=sn(w*1.6+vec2(0,-t*2.))*.6+sn(w*3.7-vec2(t,t*3.))*.4;a=smoothstep(1.,.35,d+f*.55-.2);cov=.45;gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.85,.4),f*f)*a*vC.a*1.5,a*vC.a*cov);return;}
      else if(k>5.5){float e=d+(sn(w*1.4)-.5)*.3;if(e>1.)discard;float o=smoothstep(1.,.9,e);vec3 q=mix(vec3(.015,.07,.12),vec3(.05,.2,.27),sn(w*.9+vec2(t*.35,t*.2)));if(vC.b<.5)q=vC.rgb*(.55+.6*sn(w*1.3+vec2(t*.1,0.)))+vec3(.35,.4,.38)*smoothstep(.72,.8,sn(w*.8+vec2(t*.08,4.)));q=mix(q,vC.b<.5?vC.rgb*.5:vec3(.75,.95,.95),smoothstep(.8,.9,e));gl_FragColor=vec4(q*o,o)*vC.a;return;}
      else{if(d>1.)discard;a=smoothstep(.93,.97,d)*(.55+.45*step(.5,fract(atan(p.y,p.x)*3.8197+t*.4)));}
      a*=vC.a;gl_FragColor=vec4(vC.rgb*a,a*cov);}`}));
  dec.frustumCulled=false;dec.renderOrder=3;
  let dn=0;const fixed=[];
  // k 0 disc telegraph, 1 wave, 2 line telegraph, 3 glow, 4 burning ground, 5 dashed marker, 6 open water
  function draw(k,x,z,rx,rz,pr,colr,al,th=.1,rot=0){if(dn>=DN)return;const i=dn++,q=rgb(colr);dA.setXYZW(i,x,z,rx,rz);dB.setXYZW(i,k,pr,th,rot);dC.setXYZW(i,q[0],q[1],q[2],al)}
  // ribbons
  const SN=500,sg=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),new T3.MeshBasicMaterial({toneMapped:true}),SN);sg.frustumCulled=false;sg.count=0;sg.setColorAt(0,new T3.Color());const segs=[],up=new T3.Vector3(0,0,1),a=new T3.Vector3(),b=new T3.Vector3(),sq=new T3.Quaternion(),sm=new T3.Matrix4(),ss=new T3.Vector3();
  const nums=[];
  const F={
    group:[pts,dec,sg],recolour(){for(const k in cache)delete cache[k]},pts,dec,rgb,nums,trauma:0,flashA:0,flashC:'#fff',stop:0,
    p(x,y,z,vx,vy,vz,life,size,colr,o){const i=head;head=(head+1)%N;pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;vel[i*3]=vx;vel[i*3+1]=vy;vel[i*3+2]=vz;lif[i]=max[i]=life;siz[i]=size;const q=rgb(colr),b=o&&o.b||1;col[i*4]=q[0]*b;col[i*4+1]=q[1]*b;col[i*4+2]=q[2]*b;col[i*4+3]=o&&o.cov!==undefined?o.cov:.35;grv[i]=o&&o.g||0;drg[i]=o&&o.d||1.5},
    burst(x,y,z,n,colr,spd,size,o){if(OPT.quality<1)n=Math.ceil(n*.5);for(let i=0;i<n;i++){const a=Math.random()*TAU,u=Math.random(),s=spd*(.4+Math.random()*.6);F.p(x,y,z,Math.cos(a)*s*(1-u*.5),u*s*.9,Math.sin(a)*s*(1-u*.5),.35+Math.random()*.4,size*(.6+Math.random()*.7),colr,o||{b:2,g:9})}},
    snow(x,z,n,spd,size=.7){for(let i=0;i<n;i++){const a=i/n*TAU+Math.random();F.p(x+Math.cos(a)*size,H(x,z)+.3,z+Math.sin(a)*size,Math.cos(a)*spd,1+Math.random()*spd*.5,Math.sin(a)*spd,.5+Math.random()*.5,size*(1+Math.random()),0xe6f4f2,{cov:.8,g:3,d:3})}},
    ring(x,z,r,life,colr,th=.12,al=1){fixed.push({k:1,x,z,r,t:0,life,colr,th,al})},
    glow(x,z,r,life,colr,al=1){fixed.push({k:3,x,z,r,t:0,life,colr,th:0,al})},
    draw,
    seg(x1,y1,z1,x2,y2,z2,w,colr,life=.15,b=4){if(segs.length<SN)segs.push({x1,y1,z1,x2,y2,z2,w,q:rgb(colr),life,t:0,b})},
    zig(x1,y1,z1,x2,y2,z2,w,colr,life=.18){let px=x1,py=y1,pz=z1;const L=hyp(x2-x1,z2-z1,y2-y1),n=Math.max(2,Math.min(9,L/1.6|0));for(let i=1;i<=n;i++){const k=i/n,j=i<n?.8:0,x=lerp(x1,x2,k)+(Math.random()-.5)*j*1.6,y=lerp(y1,y2,k)+(Math.random()-.5)*j*1.6,z=lerp(z1,z2,k)+(Math.random()-.5)*j*1.6;F.seg(px,py,pz,x,y,z,w,colr,life);px=x;py=y;pz=z}},
    num(x,y,z,txt,colr,big){if(nums.length>70)nums.shift();nums.push({x:x+(Math.random()-.5)*.8,y,z,txt,colr,big,t:0})},
    shake(a){if(a>=.28)Buzz(a);if(OPT.shake)F.trauma=Math.min(1,F.trauma+a)},
    flash(colr,a){F.flashC=colr;F.flashA=OPT.shake?a:a*.3},
    hit(t){F.stop=Math.max(F.stop,t)},
    begin(){dn=0},
    update(dt,time){
      for(let i=0;i<N;i++){if(lif[i]<=0){if(dat[i*4]){dat[i*4]=0}continue}lif[i]-=dt;const k=Math.max(0,lif[i]/max[i]),j=i*3,dr=Math.exp(-drg[i]*dt);vel[j]*=dr;vel[j+2]*=dr;vel[j+1]=vel[j+1]*dr-grv[i]*dt;pos[j]+=vel[j]*dt;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt;dat[i*4]=lif[i]>0?siz[i]*(.35+.65*k):0;dat[i*4+1]=Math.min(1,k*1.8)}
      aP.needsUpdate=aD.needsUpdate=aC.needsUpdate=true;
      for(let i=fixed.length-1;i>=0;i--){const f=fixed[i];f.t+=dt;const k=f.t/f.life;if(k>=1){fixed.splice(i,1);continue}const e=1-(1-k)*(1-k);draw(f.k,f.x,f.z,f.r,f.r,e,f.colr,f.al*(f.k===3?1-k:1)*2,f.th)}
      dg.instanceCount=dn;dA.needsUpdate=dB.needsUpdate=dC.needsUpdate=true;dec.material.uniforms.t.value=time;
      let n=0;for(let i=segs.length-1;i>=0;i--){const s=segs[i];s.t+=dt;if(s.t>s.life){segs.splice(i,1);continue}const k=1-s.t/s.life;a.set(s.x1,s.y1,s.z1);b.set(s.x2,s.y2,s.z2);const L=a.distanceTo(b);b.sub(a).normalize();sq.setFromUnitVectors(up,b);a.addScaledVector(b,L/2);sm.compose(a,sq,ss.set(s.w*k,s.w*k,L));sg.setMatrixAt(n,sm);c.setRGB(s.q[0]*s.b,s.q[1]*s.b,s.q[2]*s.b);sg.setColorAt(n,c);n++}
      sg.count=n;sg.instanceMatrix.needsUpdate=true;sg.instanceColor.needsUpdate=true;
      for(let i=nums.length-1;i>=0;i--){nums[i].t+=dt;if(nums[i].t>.75)nums.splice(i,1)}
      F.trauma=Math.max(0,F.trauma-dt*1.5);F.flashA=Math.max(0,F.flashA-dt*2);
    },
    clear(){lif.fill(0);dat.fill(0);segs.length=nums.length=fixed.length=0;F.trauma=F.flashA=F.stop=0},
  };
  return F;
})();
