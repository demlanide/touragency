// One day over five countries. The world is built procedurally; u is the flight position:
// 0..1 Kazakhstan, 1..2 Kyrgyzstan, 2..3 Uzbekistan, 3..4 Tajikistan, 4..5 Turkmenistan.
window.startWorld = async function (canvas, cfg) {
const T = THREE, L = 320, KEYS = ['kz','kg','uz','tj','tm'], CR = 4.7, CRR = 17, KD = cfg.mobile?23:31;
const mobile = cfg.mobile, still = cfg.still;
const ss = (a,b,x) => { x = Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); };
const mix = (a,b,t) => a+(b-a)*t, clamp = (x,a,b) => Math.min(b,Math.max(a,x));
let insts=[], grass=[], blocks=[], seed = 7; const rnd = () => { seed = (seed*16807)%2147483647; return seed/2147483647; };
const H = (x,y) => { let n = Math.imul(x,374761393)+Math.imul(y,668265263); n = Math.imul(n^(n>>>13),1274126177); return ((n^(n>>>16))>>>0)/4294967295; };
const noise = (x,y) => { const i=Math.floor(x), j=Math.floor(y), f=x-i, g=y-j, a=f*f*(3-2*f), b=g*g*(3-2*g); return mix(mix(H(i,j),H(i+1,j),a),mix(H(i,j+1),H(i+1,j+1),a),b); };
const fbm = (x,y,o=4) => { let s=0,a=.5; for(let i=0;i<o;i++){ s+=a*noise(x,y); x=x*2.03+17; y=y*2.03+9; a*=.5; } return s; };
const ridge = Mount.ridge(noise,5,.007);
const px = u => 9*Math.sin(u*2.1+.5);
const tick = () => { return cfg.shot?0:new Promise(r=>setTimeout(r,0)); };
await tick(.03);
const wt = (u,i) => (i===0?1:ss(i-.08,i+.08,u)) - (i===4?0:ss(i+1-.08,i+1+.08,u));
const clearing = (u,i) => Math.max(0,1-Math.abs(u-(i+.3))/.13);

/* ---------- terrain ---------- */
const NR=mobile?.6:1; // a phone sees a narrow slice, so the ranges stand closer to the route
const HF = [
 (x,z,u,d) => { let st = Math.max(-.75,fbm(x*.03,z*.03)*5-2) + ss(50,150,d)*fbm(x*.02+4,z*.02)*26; if(u<.36&&u>.1){ const q=Math.hypot((x-px(u)-KD)/15,(u-.235)*L/25)+(fbm(x*.1,z*.1)-.5)*.3; st=mix(-5.6,st,ss(.62,1.12,q)); }
   const e = ss(.5,.62,u)*(1-ss(.9,1.02,u)); if (!e) return st;
   const w = ss(10,24,d+(fbm(x*.09,z*.09)-.5)*22)*27*(.75+.5*fbm(x*.05+9,z*.05)), t = w/4.4, f = Math.floor(t);
   return mix(st,(f+ss(.45,1,t-f))*4.4-2.6,e); },
 (x,z,u,d) => { const c = clearing(u,1), m = ss((30+c*22)*NR,100*NR,d)*Math.pow(ridge(x*.0175+3,z*.0175),2.3)*92; const g = fbm(x*.04,z*.04)*3.4;
   const lx=(x-px(u))/33, lz=(u-1.57)*L/44, r=Math.sqrt(lx*lx+lz*lz)+(fbm(x*.08,z*.08)-.5)*.35; return mix(-6,g+m,ss(.8,1.12,r)); },
 (x,z,u,d) => .5+fbm(x*.05,z*.05)*.7*ss(26,50,d)+ss(70,170,d)*fbm(x*.02,z*.02)*22,
 (x,z,u,d) => { const c = clearing(u,3); const m = ss((11+c*32)*(mobile?.8:1),86*(mobile?.72:1),d)*Math.pow(ridge(x*.021+8,z*.021+2),1.7)*88; const rv = Math.abs(x-px(u)+5+Math.sin(z*.07)*2);
   return mix(-3.5,.6+fbm(x*.07,z*.07)*2+m,ss(2.2,6,rv)); },
 (x,z,u,d) => { const w = x*.055+z*.028+fbm(x*.02,z*.02)*3.4, f = w-Math.floor(w), s = f<.72 ? ss(0,.72,f) : 1-ss(.72,1,f);
   const dx=x-px(CR), dz=(u-CR)*L, r=Math.hypot(dx,dz)+(fbm(x*.2,z*.2)-.5)*3; const fl = ss(CRR+4,CRR+34,r);
   let h = mix(1.2, s*(4.6+ss(30,120,d)*7), fl*mix(.35,1,ss(10,40,d))); if (r<CRR+3) h = mix(-13,h+.8,ss(CRR-6,CRR+2.4,r)); return h; } ];
// level ground for the landmarks: [u, sideways, radius, height]
const SO=mobile?.76:1, PADS=[[1.87,-37,19,3.4],[2.24,-37,20,.75],[3.27,31,17,2.6],[3.83,-19,8,2.2],[4.215,-62,24,1.4]].map(([u,o,r,y])=>({ x:px(u)+o*SO, z:-u*L, r:r*(mobile?.9:1), y })), offPad=(x,z,k=1.1)=>PADS.every(p=>Math.hypot(x-p.x,z-p.z)>p.r*k);
function height(x,z) { const u=-z/L, d=Math.abs(x-px(u)); let h=0; for (let i=0;i<5;i++){ const w=wt(u,i); if(w>.001) h+=w*HF[i](x,z,u,d); } for(const p of PADS){ const a=z-p.z; if(a>40||a<-40) continue; const q=Math.hypot(x-p.x,a); if(q<p.r*1.75) h=mix(p.y,h,ss(p.r*.9,p.r*1.75,q)); } return h; }
const col = h => new T.Color(h);
const PAL = { steppe:[col('#b9b04c'),col('#e0c264'),col('#8ea548')], can:['#a8392b','#d9653a','#eea25f','#8f2f35','#e37b45'].map(col),
  kg:[col('#4e9a3f'),col('#86bb4a'),col('#84868e'),col('#ffffff')], uz:[col('#e9c98c'),col('#d8b06c')], tj:[col('#7a5570'),col('#b8745a'),col('#dca468'),col('#fff1ee'),col('#8a8a4c'),col('#a0705c')], tm:[col('#c98d52'),col('#e2ae6c'),col('#3a2a30')] };
const tmpC = new T.Color(), outC = new T.Color();
const rockC=new T.Color(), add2=(o,c,w)=>{ o.r+=c.r*w; o.g+=c.g*w; o.b+=c.b*w; return o; };
function groundColor(x,z,h,sl) { const u=-z/L, n=fbm(x*.06+3,z*.06), d=Math.abs(x-px(u)); outC.setRGB(0,0,0); { const a=wt(u,1), b=wt(u,3), w=a+b; outC.mt=w>.02&&h>4?[(rockC.setRGB(0,0,0),add2(rockC,PAL.kg[2],a/w),add2(rockC,PAL.tj[5],b/w)),w*(a>b?ss(9,22,h+n*7):ss(7,20,h+n*6)*.95),a>b?21:44]:null; }
  const add=(c,w)=>{ outC.r+=c.r*w; outC.g+=c.g*w; outC.b+=c.b*w; };
  for (let i=0;i<5;i++){ const w=wt(u,i); if(w<.001) continue;
    if(i===0){ const e=ss(.48,.6,u)*(1-ss(.92,1.02,u)); tmpC.copy(PAL.steppe[0]).lerp(PAL.steppe[1],ss(.3,.6,n)).lerp(PAL.steppe[2],ss(.55,.8,fbm(x*.02,z*.02+8))); if(e>0){ const k=Math.floor((h+3)/2.2+n*.5); tmpC.lerp(PAL.can[((k%5)+5)%5],e*ss(-1.4,-.6,h)*.96); } }
    if(i===1){ tmpC.copy(PAL.kg[0]).lerp(PAL.kg[1],ss(.3,.62,n)); if(h<.2) tmpC.lerp(PAL.uz[0],.7*ss(.6,-.4,h)); }
    if(i===2) tmpC.copy(PAL.uz[0]).lerp(PAL.uz[1],ss(.3,.7,n));
    if(i===3){ tmpC.copy(PAL.tj[4]).lerp(PAL.tj[1],ss(2,9,h+n*3)).lerp(PAL.tj[2],ss(.45,.7,fbm(x*.03,z*.05+4))*.8).lerp(PAL.tj[0],ss(18,42,h)); }
    if(i===4){ tmpC.copy(PAL.tm[0]).lerp(PAL.tm[1],ss(.3,.7,n)); const r=Math.hypot(x-px(CR),(u-CR)*L); tmpC.lerp(PAL.tm[2],1-ss(CRR-5,CRR+6,r)); }
    add(tmpC,w); }
  return outC; }

/* ---------- scene ---------- */
const R = new T.WebGLRenderer({ canvas, antialias:false, powerPreference:'high-performance', preserveDrawingBuffer:!!cfg.shot });
R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.info.autoReset = false; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping;
let dpr = Math.min(devicePixelRatio||1, mobile?2:1.75);
const S = new T.Scene(), cam = new T.PerspectiveCamera(46,1,.5,900); S.fog = new T.Fog(0xffffff,70,330);
const sun = new T.DirectionalLight(0xffffff,3), hemi = new T.HemisphereLight(0xffffff,0x888888,1.5); S.add(sun,sun.target,hemi);
sun.castShadow = true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-58,right:58,top:58,bottom:-58,near:1,far:320}); sun.shadow.bias=-.0005; sun.shadow.normalBias=.3; sun.shadow.radius=2.5;
const time = { value:0 };

const skyU = { top:{value:new T.Color()}, hor:{value:new T.Color()}, sunC:{value:new T.Color()}, sunD:{value:new T.Vector3(0,1,0)}, st:{value:0}, time };
// Shared finish for every surface: strata and fibre on the ground, rim light, sun-tinted air
const NOISE='float hh(vec2 p){p=fract(p*vec2(.3183,.3678)+.1);p*=17.;return fract(p.x*p.y*(p.x+p.y));}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}';
function fx(m,o={}) { m.customProgramCacheKey=()=>'fx'+JSON.stringify(o); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ uHor:skyU.hor,uSC:skyU.sunC,uSD:skyU.sunD,uSt:skyU.st,uTop:skyU.top,tm:time }); const gd=o.gd??(o.bump&&1.5); if(gd) Ground.use(T,s);
  let v=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float tm;');
  if(o.wind) v=v.replace('#include <begin_vertex>',`#include <begin_vertex>\nvec3 ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);float wd=sin(tm*1.7+ip.x*.13+ip.z*.17)+.5*sin(tm*3.1+ip.x*.5);float far=1.-smoothstep(75.,120.,distance(ip,cameraPosition));transformed*=far;transformed.x+=wd*${o.wind.toFixed(2)}*position.y*position.y;transformed.z+=wd*.06*position.y;`);
  if(o.mt) v=Mount.vert+v.replace('#include <begin_vertex>','#include <begin_vertex>\n'+Mount.vmain);
  s.vertexShader=v.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;');
  let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform vec3 uHor,uSC,uSD,uTop;uniform float uSt,tm;'+NOISE+(o.mt?Mount.frag:'')+(gd?Ground.frag:''));
  let c=o.mt?'vec3 mBase=diffuseColor.rgb;\n':'';
  if(o.bands) c+=`float bh=vW.y/3.1+vn(vW.xz*.16)*.9+vn(vW.xz*.6)*.16;float fb=fract(bh);float fw=fwidth(bh);float edg=smoothstep(0.,.1+fw*1.5,fb);diffuseColor.rgb*=mix(.8,1.,edg)*(1.+.06*step(.5,fract(floor(bh)*.5)));
    float cn=smoothstep(1.9,3.4,diffuseColor.r/max(diffuseColor.g,.01));float sq=vW.y/1.5+vn(vW.xz*.12)*1.3+vn(vW.xz*.7)*.18;float bi=floor(sq);float b3=fract(sin(bi*12.9)*437.5);vec3 bc=b3<.28?vec3(.33,.05,.04):b3<.5?vec3(.84,.38,.15):b3<.78?vec3(.62,.12,.05):vec3(.93,.62,.36);diffuseColor.rgb=mix(diffuseColor.rgb,bc*mix(.7,1.,smoothstep(0.,.22,fract(sq)))*(.9+.2*vn(vec2(vW.x+vW.z,vW.y*7.))),cn*.82);`;
  if(o.grain) c+='float gd=length(vW-cameraPosition);diffuseColor.rgb*=1.-.1*(1.-smoothstep(20.,90.,gd))*(vn(vec2(vW.x+vW.z*.6,vW.z-vW.x*.6+vW.y*3.)*4.)-.35);';
  if(o.mt) c+=Mount.color(mobile,1.15); if(gd) c+=Ground.color(gd,o.mt,mobile);
  f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+c);
  if(o.up||o.wind) f=f.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  if(o.bump) f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{vec3 wn=inverseTransformDirection(normal,viewMatrix);float nf=(1.-smoothstep(25.,110.,length(vW-cameraPosition)))*smoothstep(.35,.8,wn.y);if(nf>0.){vec2 q=vW.xz*.9+vW.y*vec2(1.1,.7);const float e=.14;\n#define FB(p) (vn(p)*.62+vn((p)*2.9)*.26)\nfloat a0=FB(q);vec3 g=vec3(FB(q+vec2(e,0.))-a0,0.,FB(q+vec2(0.,e))-a0)/e;normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*${o.bump.toFixed(2)}*nf*(1.-uSt*.75));}}`);
  if(gd&&!mobile) f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+Ground.normal(gd*1.6));
  if(o.mt) f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+Mount.normal+(gd&&!mobile?Ground.rock:''));
  if(!o.flat) f=f.replace('#include <opaque_fragment>',(o.env?Shine(o.env):'')+`float rm=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.2);outgoingLight+=(uHor*.55+uSC*.25)*rm*${(o.rim??.32).toFixed(2)};${o.leaf?'vec3 lv=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSC*pow(max(dot(lv,uSD),0.),3.)*1.1*(1.-uSt);':''}\n#include <opaque_fragment>`);
  s.fragmentShader=f.replace('#include <fog_fragment>','{float d=length(vW-cameraPosition);vec3 fv=(vW-cameraPosition)/d;float q=max(dot(fv,uSD),0.);vec3 fc=mix(uHor,uTop,pow(smoothstep(0.,.62,max(fv.y,0.)*.8),.62))+uSC*(pow(q,9.)*.2+pow(q,60.)*.3)*(1.-uSt);gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,pow(smoothstep(fogNear,fogFar,d),1.3));}');
}; return m; }
const lam=(p,o)=>fx(new T.MeshLambertMaterial(p),o), phong=(p,o)=>fx(new T.MeshPhongMaterial(p),o);
const matGround = lam({ vertexColors:true },{bands:1,mt:1,grain:1,bump:.34,rim:.12}), matObj = lam({ vertexColors:true, side:T.DoubleSide },{grain:1});

{ // terrain strips, denser near the flight path
  const nx = mobile?150:190, dz = mobile?1.9:1.55, W = 190, len = mobile?123.5:124, nz=Math.round(len/dz), n1=nx+1, rows=nz+9, X=new Float32Array(n1);
  for(let i=0;i<=nx;i++){ const t=i/nx*2-1; X[i]=Math.sign(t)*Math.pow(Math.abs(t),1.55)*W; }
  const total=Math.ceil((130+5.75*L)/len); let k=0;
  for (let z0=130; z0>-5.75*L; z0-=len, k++) { const hs=new Float32Array(n1*rows), cx=new Float32Array(rows);
    for (let j=0;j<rows;j++) { const z=z0-(j-4)*dz; cx[j]=px(-z/L); for (let i=0;i<=nx;i++) hs[j*n1+i]=height(cx[j]+X[i],z); }
    const N=n1*(nz+1), pos=new Float32Array(N*3), nor=new Float32Array(N*3), cc=new Float32Array(N*3), mt=[], idx=new Uint32Array(nx*nz*6); let p=0,q=0;
    for (let j=0;j<=nz;j++) { const J=j+4, z=z0-j*dz; for (let i=0;i<=nx;i++,p+=3) { const a=J*n1+i, h=hs[a], i0=Math.max(0,i-1), i1=Math.min(nx,i+1), ax=X[i1]-X[i0], ah=hs[J*n1+i1]-hs[J*n1+i0], bx=cx[J+1]-cx[J-1], bh=hs[a+n1]-hs[a-n1], bz=-2*dz;
      let nX=ah*bz, nY=-ax*bz, nZ=ax*bh-ah*bx; const l=Math.hypot(nX,nY,nZ); nor[p]=nX/l; nor[p+1]=nY/l; nor[p+2]=nZ/l; const x=cx[J]+X[i]; pos[p]=x; pos[p+1]=h; pos[p+2]=z;
      const I0=Math.max(0,i-4), I1=Math.min(nx,i+4), av=(hs[J*n1+I0]+hs[J*n1+I1]+hs[a+4*n1]+hs[a-4*n1])/4-h, ao=clamp(1-Math.max(0,av-.15)*.16,.55,1); const c=groundColor(x,z,h,Math.hypot(nX,nZ)/nY); cc[p]=c.r*ao; cc[p+1]=c.g*ao; cc[p+2]=c.b*ao; mt.push(c.mt&&[c.mt[0].clone(),c.mt[1],c.mt[2]]); } }
    for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) { const a=j*n1+i, b=a+n1; if(Math.abs(pos[a*3+1]-pos[b*3+4])<Math.abs(pos[a*3+4]-pos[b*3+1])){ idx[q++]=a; idx[q++]=a+1; idx[q++]=b+1; idx[q++]=a; idx[q++]=b+1; idx[q++]=b; } else { idx[q++]=a; idx[q++]=a+1; idx[q++]=b; idx[q++]=a+1; idx[q++]=b+1; idx[q++]=b; } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('normal',new T.BufferAttribute(nor,3)); g.setAttribute('color',new T.BufferAttribute(cc,3)); g.setIndex(new T.BufferAttribute(idx,1));
    Mount.attr(T,g,mt); const m=new T.Mesh(g,matGround); m.receiveShadow=true; m.castShadow=true; S.add(m); blocks.push([m,z0-len,z0]); await tick(.05+.55*k/total); } }

// sky
const sky = new T.Mesh(new T.SphereGeometry(600,32,20), new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, uniforms:skyU,
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 top,hor,sunC,sunD;uniform float st,time;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec3 v=normalize(d);float e=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,e),.62));float s=max(dot(v,sunD),0.);
  c+=sunC*(pow(s,9.)*.22+pow(s,60.)*.3)*(1.-st);c=mix(c,sunC*1.25,smoothstep(.9975,.9982,s)*(1.-min(1.,st*2.)));
  {vec2 q=v.xz/(e+.22)*1.3+time*.006;float ci=n(q*vec2(1.,2.6))*.55+n(q*vec2(2.3,5.)+4.)*.3+n(q*vec2(5.,11.))*.15;c=mix(c,mix(hor,sunC,.45)*1.12,smoothstep(.52,.86,ci)*.5*smoothstep(.05,.3,e)*(1.-st));}
  if(st>.3){vec3 md=normalize(vec3(.36,.27,-.9));float a=dot(v,md),b=dot(v,normalize(md+vec3(.016,.009,0.)));c+=vec3(1.,.93,.78)*1.35*smoothstep(.99945,.99955,a)*(1.-smoothstep(.99945,.99955,b))*smoothstep(.3,.9,st)+vec3(.5,.5,.8)*pow(max(a,0.),260.)*.3*st;}
  if(st>0.){vec2 g=vec2(atan(v.x,-v.z)*46.,v.y*62.);vec2 i=floor(g);float r=h(i);vec2 o=fract(g)-vec2(h(i+3.),h(i+7.))*.7-.15;float tw=.6+.4*sin(time*2.+r*50.);c+=st*step(.72,r)*smoothstep(.13*r,0.,length(o))*tw*vec3(1.,.95,.85)*smoothstep(.02,.2,e);
  float b=v.y*.8+v.x*.55-.42+(n(v.xy*6.)-.5)*.2;c+=st*exp(-b*b*30.)*(.07+.42*pow(n(v.xy*9.+v.z*5.),1.5)*n(v.xy*31.-v.z*17.))*smoothstep(.0,.25,e)*vec3(.75,.68,1.);}
  gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); sky.frustumCulled=false; S.add(sky);
//      u     top       horizon   sun       power sky light ground light  power azim. elev. stars near far
const ENV = [
 [-.4,'#7f7fd0','#ffc6a0','#ffb56b',3.1,'#c9b8ff','#d98a5a',1.55, -.62,.17,.12, 60,330],
 [.35,'#6d9be0','#ffd9ae','#ffc987',3.4,'#d5d4ff','#d99c68',1.6, -.8,.34,0, 60,330],
 [.85,'#4a9be6','#ffe3c0','#ffe0b0',3.6,'#d9e8ff','#d98a5a',1.7, -.9,.6,0, 50,300],
 [1.3,'#2583dc','#cfeeff','#fff2d8',3.7,'#d3ecff','#8fae6a',1.8, .8,.75,0, 70,340],
 [2.0,'#1f7fd6','#e3f1f2','#fff3d6',3.8,'#e0f0ff','#d9b77a',1.8, .6,.95,0, 70,330],
 [2.5,'#1c74cf','#ffeac4','#fff0cc',3.8,'#e4f0ff','#e0b878',1.8, .75,.85,0, 60,330],
 [2.95,'#4d62c4','#ffc98c','#ffc27a',3.6,'#d8c9ff','#d08e60',1.6, -.7,.4,0, 60,320],
 [3.5,'#3c2f8c','#ff8a52','#ff8f4a',3.6,'#b49af0','#c0605a',1.55, -.62,.2,.1, 50,330],
 [3.95,'#1b1a5c','#d4548a','#ff6a60',2.2,'#8a78e0','#7a3a6a',1.5, -.5,.12,.6, 50,310],
 [4.3,'#060a2e','#2b2a72','#8fa0ff',1.1,'#5a68d0','#2a2550',1.35, .7,.7,1, 40,290],
 [5,'#040724','#25235f','#8fa0ff',1.0,'#5560c8','#2a2550',1.3, .7,.7,1, 40,290] ].map(r=>r.map((v,i)=>typeof v==='string'?col(v):v));
function env(u) { let i=0; while(i<ENV.length-2&&ENV[i+1][0]<u) i++; const a=ENV[i], b=ENV[i+1], t=ss(a[0],b[0],u), m=k=>mix(a[k],b[k],t);
  skyU.top.value.lerpColors(a[1],b[1],t); skyU.hor.value.lerpColors(a[2],b[2],t); skyU.sunC.value.lerpColors(a[3],b[3],t); sun.color.copy(skyU.sunC.value); sun.intensity=m(4);
  hemi.color.lerpColors(a[5],b[5],t); hemi.groundColor.lerpColors(a[6],b[6],t); hemi.intensity=m(7); const az=m(8), el=m(9); skyU.sunD.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize(); skyU.st.value=m(10);
  S.fog.color.copy(skyU.hor.value); S.fog.near=m(11); S.fog.far=m(12); }

/* ---------- part builder: everything is stitched into one geometry ---------- */
const V=(...a)=>new T.Vector3(...a);
function bake(parts) { const P=[],Nn=[],Cc=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();
  for (const [g0,c,p=[0,0,0],r=[0,0,0],s=[1,1,1]] of parts) { const g=(g0.index?g0.toNonIndexed():g0.clone()); m.compose(V(...p),q.setFromEuler(e.set(...r)),V(...(Array.isArray(s)?s:[s,s,s]))); g.applyMatrix4(m);
    const cc=typeof c==='function'?null:col(c), pa=g.attributes.position.array; for(let i=0;i<pa.length;i++) P.push(pa[i]); const na=g.attributes.normal.array; for(let i=0;i<na.length;i++) Nn.push(na[i]); for(let i=0;i<g.attributes.position.count;i++){ const q=cc||col(c(pa[i*3],pa[i*3+1],pa[i*3+2])); Cc.push(q.r,q.g,q.b); } }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3)); g.setAttribute('color',new T.Float32BufferAttribute(Cc,3)); return g; }
const box=new T.BoxGeometry(1,1,1), sph=new T.SphereGeometry(1,16,12), ico=new T.IcosahedronGeometry(1,2), cyl=(a,b,h,n=14,open)=>new T.CylinderGeometry(a,b,h,n,1,open), cone=(r,h,n=9)=>new T.ConeGeometry(r,h,n);
const lathe=(pts,n=24)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);
const put=(g,x,y,z,o={})=>{ const m=new T.Mesh(g,o.m||matObj); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.s) m.scale.setScalar(o.s); m.castShadow=o.cast!==false; m.receiveShadow=true; (o.to||S).add(m); return m; };
const inst=(g,list,o={})=>{ const m=new T.InstancedMesh(g,o.m||matObj,list.length), M=new T.Matrix4(), q=new T.Quaternion(), e=new T.Euler(); list.forEach((a,i)=>{ M.compose(V(a.x,a.y,a.z),q.setFromEuler(e.set(a.rx||0,a.ry||0,a.rz||0)),V(a.sx||a.s||1,a.sy||a.s||1,a.sz||a.s||1)); m.setMatrixAt(i,M); if(a.c) m.setColorAt(i,col(a.c)); }); m.castShadow=o.cast!==false; if(o.shell) m.layers.set(1); m.receiveShadow=true; m.frustumCulled=false; S.add(m); m.z0=Math.min(...list.map(a=>a.z)); m.z1=Math.max(...list.map(a=>a.z)); m.cs=m.castShadow; insts.push(m); return m; };
// long rows are cut into stretches along the route, so only what is near the camera is drawn
const rows=(g,list,o={},len=50)=>{ const c={}; list.forEach(a=>{ const k=Math.floor(-a.z/len); (c[k]=c[k]||[]).push(a); }); return Object.values(c).map(l=>{ const m=inst(g,l,o); m.far=o.far; return m; }); };
// Smooth body along a curve in the YZ plane. Ring: [y, z, half width, half height]
function loft(rings,seg=14,sub=4) { const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t), R2=[]; for(let i=0;i<rings.length-1;i++) for(let k=0;k<sub;k++){ const g=j=>rings[clamp(j,0,rings.length-1)], t=k/sub; R2.push([0,1,2,3].map(n=>cr(g(i-1)[n],g(i)[n],g(i+1)[n],g(i+2)[n],t))); } R2.push(rings[rings.length-1]);
  const P=[],I=[]; R2.forEach((q,i)=>{ const a=R2[Math.max(0,i-1)], b=R2[Math.min(R2.length-1,i+1)]; let ty=b[0]-a[0], tz=b[1]-a[1]; const l=Math.hypot(ty,tz)||1; ty/=l; tz/=l; for(let k=0;k<=seg;k++){ const an=k/seg*Math.PI*2, x=Math.cos(an)*Math.max(.001,q[2]), h=Math.sin(an)*Math.max(.001,q[3]); P.push(x,q[0]-h*tz,q[1]+h*ty); } });
  const n=seg+1; for(let i=0;i<R2.length-1;i++) for(let k=0;k<seg;k++){ const a=i*n+k; I.push(a,a+n,a+1,a+1,a+n,a+n+1); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); return g; }
const tube=(pts,rad,n=14,seg=9)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,rad,seg);
const blob=(rx,ry,rz,k=.12,d=3,f=3)=>{ const g=new T.IcosahedronGeometry(1,d), p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i), q=1+(noise(x*f+7,y*f+z*f*1.3)-.5)*k*2; p.setXYZ(i,x*rx*q,y*ry*q,z*rz*q); const e=.04, nq=(a,b,c)=>(noise(a*f+7,b*f+c*f*1.3)-.5)*k*2, l=[(nq(x+e,y,z)-nq(x-e,y,z))/(2*e),(nq(x,y+e,z)-nq(x,y-e,z))/(2*e),(nq(x,y,z+e)-nq(x,y,z-e))/(2*e)], N=[x/rx-l[0]/rx,y/ry-l[1]/ry,z/rz-l[2]/rz], L2=Math.hypot(...N); g.attributes.normal.setXYZ(i,N[0]/L2,N[1]/L2,N[2]/L2); } return g; };
const at=(u,off)=>{ const z=-u*L, x=px(u)+off; return { x, z, y:height(x,z) }; };
/* ---------- model library: sculpted in Blender, see models.js ---------- */
const leafM=lam({ vertexColors:true, side:T.DoubleSide },{leaf:1,rim:.1,up:1}), BOTH=new Set(['linen','ikat','felt','hull']);
const kit=ModelKit(T,{ small:cfg.lean, shellLayer:1, fur:n=>n==='sheep'?(mobile?3:6):n==='horse'||n==='camel'?(mobile?5:10):mobile?10:16, relief:cfg.lean>1?0:mobile?512:1024, anisotropy:Math.min(8,R.capabilities.getMaxAnisotropy()), material:(n,map,nm,g)=> n==='toy'?matObj : n==='leaf'?leafM : n==='cut'?lam({ map, vertexColors:true },{leaf:1,rim:.08,up:1}) : n==='metal'?phong({vertexColors:true,shininess:95,specular:'#ffe2a0',emissive:'#3a2200'},{rim:.18,env:'metal'}) : n==='glow'?new T.MeshBasicMaterial({color:'#ffcf7a'}) : n==='satin'?phong({vertexColors:true,side:T.DoubleSide,shininess:45,specular:'#556070'},{env:.35}) : n==='glaze_dome'?phong({vertexColors:true,side:T.DoubleSide,shininess:85,specular:'#8fb8c4'},{rim:.25,env:.8})
  : g<.2?lam({map,normalMap:nm,vertexColors:true,side:BOTH.has(n)?T.DoubleSide:T.FrontSide},{rim:.26}) : phong({map,normalMap:nm,vertexColors:true,side:BOTH.has(n)?T.DoubleSide:T.FrontSide,shininess:14+g*70,specular:new T.Color(.72*g,.82*g,.95*g).multiplyScalar(.55)},{rim:.24,env:+(g*.7).toFixed(2)}) });
// Everything is placed at once as empty shapes. What is under your nose comes down first, then the countries in the order you are likely to meet them
const NEAR=['traveller','hat_kz','teapot','bowl','bread','melon','backpack','lantern','tassel','spruce','feather','meadow','tulip','horse'], ZONE=[['rocket','kd_tree_a','kd_tree_b','yurt','cloud_a','cloud_b','cloud_c','yarn'],['hat_kg','sheep','eagle','tr_out','spruce_lo'],['hat_uz','madrasa','madrasa_great','house_a','house_b','house_c','mulberry','stall','bk_out','bk_kalyan','mq_ship'],['hat_tj','truck','pj_ruin','mv_house_a','mv_house_b'],['hat_tm','camel','saxaul','mv_kyz','blossom']];
let bar=.05; const say=p=>{ bar=Math.max(bar,p); cfg.onProgress&&cfg.onProgress(bar); }, core=kit.load(NEAR,p=>say(.05+.85*p)); core.catch(()=>{});
const gap=k=>()=>{ const d=(tuNow?tuNow():0)-.4-k; return 1.5+Math.min(4,d>0?d*1.4:-d); }; let tuNow=null; const here=ZONE.map(()=>false); ZONE.forEach((l,k)=>Promise.allSettled(l.map(n=>kit.open(n,gap(k)))).then(()=>{ here[k]=true; cfg.onZone&&cfg.onZone(); })); ['rock_a','rock_b','rock_c','ash'].forEach(n=>kit.stub(n)&&kit.open(n,0).catch(()=>{}));
const model=(n,x=0,y=0,z=0,o={})=>{ const g=kit.make(n,o); g.position.set(x,y,z); if(o.ry) g.rotation.y=o.ry; if(o.s) g.scale.setScalar(o.s); (o.to||S).add(g); return g; };
const many=(n,list,o={})=>list.length?kit.parts[n].flatMap(q=>rows(q.geo,list,{m:q.mat,...o,...(q.shell?{cast:false,shell:1}:{})})):[];

/* ---------- carpet and passenger ---------- */
const texOf = cv => { const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy()); return t; };
const rugTex = KEYS.map(k => { const cv=document.createElement('canvas'); cv.width=1024; cv.height=1648; WEAVE.rug(cv,[{k,n:1}],{cols:64,fringe:4}); return texOf(cv); });
let mine=null; // a carpet the visitor wove
const CW=5, CL=8, rugG=new T.PlaneGeometry(CW,CL,16,40); rugG.rotateX(-Math.PI/2); const rugBase=rugG.attributes.position.array.slice();
const rugU={ B:{value:rugTex[0]}, p:{value:0} };
const rugM=new T.MeshLambertMaterial({ map:rugTex[0], side:T.DoubleSide, alphaTest:.4 }); rugM.alphaToCoverage=!cfg.shot;
rugM.onBeforeCompile=s=>{ s.uniforms.B=rugU.B; s.uniforms.nt=skyU.st; s.uniforms.wp=rugU.p; s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D B;uniform float wp,nt;').replace('#include <map_fragment>',`vec4 ta=texture2D(map,vMapUv),tb=texture2D(B,vMapUv);float ed=wp*1.12-.06+.012*sin(vMapUv.x*201.);float k=step(vMapUv.y,ed);diffuseColor*=mix(ta,tb,k);`).replace('#include <opaque_fragment>','float gl=smoothstep(.035,0.,abs(vMapUv.y-ed))*step(.002,wp)*step(wp,.998);outgoingLight+=vec3(1.,.75,.3)*gl*1.2+diffuseColor.rgb*nt*.42;\n#include <opaque_fragment>'); };
const rider=new T.Group(), rug=new T.Mesh(rugG,rugM); rug.castShadow=true; rug.receiveShadow=true; rug.frustumCulled=false; rider.add(rug); S.add(rider);
const wave=(x,z,t)=>Math.sin(z*.95+t*3.1)*(.09+.035*Math.abs(z))+Math.cos(x*1.2+t*2.1)*.05+Math.pow(Math.abs(x)/2.5,3)*.12+Math.pow(Math.max(0,-z/4),3)*.5;
const tassels=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>{ const m=model('tassel',0,0,0,{to:rider,s:.95}); m.a=[a*2.46,b*3.7]; return m; });
rider.items=[['teapot',1.15,-1.35,.5,.95],['bowl',.55,-.62,0,1],['bowl',1.9,-.75,1,1],['bread',.35,-1.95,.4,1],['melon',-.35,-2.75,.7,1],['backpack',1.5,1.55,-.35+Math.PI,.98]].map(([n,X,Z,ry,s])=>[model(n,0,0,0,{to:rider,ry,s}),X,Z]);
// The passenger. The hat changes with the country, like the carpet
const guy=model('traveller',-.75,0,.35,{to:rider,s:1.08}), GB=guy.bones, hatG=new T.Group(), hats=['kz','kg','uz','tj','tm'].map(k=>{ const h=model('hat_'+k,0,0,0,{to:hatG,s:1}); h.visible=false; return h; }); let hatN=-1, hatT=1; hatG.position.set(0,.5,.01); hatG.scale.setScalar(1.07); GB.head.add(hatG);
const lamp=model('lantern',0,0,0,{to:rider,s:1.05}), lampL=new T.PointLight('#ffb35c',0,16,1.6), glowM=kit.parts.lantern.find(p=>p.name==='glow').mat; lampL.position.set(0,.9,0); lamp.add(lampL); lamp.children.forEach(m=>{ if(m.material===glowM) m.castShadow=false; });
const scarf=(()=>{ const c=document.createElement('canvas'); c.width=64; c.height=512; const x=c.getContext('2d'); x.fillStyle='#ff5d7e'; x.fillRect(0,0,64,470); for(const [y,h,q] of [[380,14,'#fff0df'],[400,22,'#1d3fb0'],[428,8,'#f6b021'],[442,14,'#fff0df']]){ x.fillStyle=q; x.fillRect(0,y,64,h); } for(let i=0;i<64;i+=7){ x.fillStyle=i%2?'#ff5d7e':'#ff8aa0'; x.fillRect(i,468,4,44); } const g=new T.PlaneGeometry(.38,2.4,4,24), m=new T.Mesh(g,lam({map:texOf(c),side:T.DoubleSide,alphaTest:.5},{})); m.castShadow=true; m.frustumCulled=false; guy.add(m); return m; })();

await tick(.66);
/* ---------- Kazakhstan ---------- */
{  const gm=kit.cut(lam({map:kit.mat('cut').map,vertexColors:true},{wind:.16,leaf:1,rim:0})), feather=kit.parts.feather[0].geo, green=kit.parts.meadow[0].geo, l=[], l2=[]; grass=[];
  for(let i=0;i<(mobile?5200:10500);i++){ const u=-.42+rnd()*1.0, off=(rnd()*2-1), o=Math.sign(off)*Math.pow(Math.abs(off),1.45)*64, q=at(u,o); if(q.y>7||q.y<-1.2||(noise(q.x*.09,q.z*.09)<.28&&rnd()<.6)) continue; (rnd()<.24?l2:l).push({...q,ry:rnd()*6,s:.6+rnd()*.95}); }
  for(let i=0;i<(mobile?3800:7600);i++){ const u=1.02+rnd()*.94, off=rnd()*2-1, q=at(u,Math.sign(off)*Math.pow(Math.abs(off),1.3)*62); if(q.y>.35&&q.y<14) l2.push({...q,ry:rnd()*6,s:.45+rnd()*.7}); }
  for(let i=0;i<(mobile?380:560);i++){ const u=3.05+rnd()*.85, q=at(u,(rnd()*2-1)*24); if(q.y>.3&&q.y<8) l.push({...q,ry:rnd()*6,s:.35+rnd()*.5}); }
  grass.push(...rows(feather,l,{m:gm,cast:false,far:128},25),...rows(green,l2,{m:gm,cast:false,far:128},25));
  const tl=[]; for(let i=0;i<560;i++){ const cu=[-.18,.06,.3][i%3], q=at(cu+(rnd()-.5)*.14,(i%2?1:-1)*(9+rnd()*16)); tl.push({...q,s:.8+rnd()*.7,ry:rnd()*6}); } many('tulip',tl,{cast:false}); }
// four-legged rig: f(phase, leg) drives hips, knees and hoofs
const stride=(h,q,A,K,F)=>{ for(let k=0;k<4;k++){ const p=q(k), fr=k<2; h.bones['up'+k].rotation.x=Math.sin(p)*A+(fr?.06:-.04)*A; const b=Math.max(0,Math.sin(p+1.85)); h.bones['lo'+k].rotation.x=(fr?-1:1)*b*K+(fr?-.04:-Math.max(0,Math.sin(p))*.25*A); h.bones['ft'+k].rotation.x=-b*F+Math.max(0,-Math.sin(p+.6))*.3*A; } };
const herd=[['#8a4726','#2b1a14','#3a221a'],['#e3bd92','#fff3dd','#fff3dd'],['#4a3028','#17100e','#fff3e4'],['#b9632f','#4a2614','#4a2614'],['#f3ebdf','#c9baa6','#d9ccba'],['#9a5530','#2a1810','#fff3e4'],['#d4954f','#5a3018','#5a3018']].map((tint,i)=>{ const h=model('horse',0,0,0,{tint}); h.o=[(i%2?1:-1)*(9.5+((i*37)%7)*1.1),-13-((i*53)%9)*2.6,i*1.3]; h.scale.setScalar(1.1); return h; });
const rocket=new T.Group(); { model('rocket',0,0,0,{to:rocket}); put(cone(1.25,6,14),0,-3.2,0,{to:rocket,m:new T.MeshBasicMaterial({color:'#ffd27a',fog:false})}).rotation.x=Math.PI; S.add(rocket); rocket.scale.setScalar(1.05); }
const RK=at(.62,mobile?-52:-88), PUFF=34, puffs=new T.InstancedMesh(ico,new T.MeshLambertMaterial({color:'#fff1e6',emissive:'#ff9d70',emissiveIntensity:.22}),PUFF); puffs.frustumCulled=false; S.add(puffs);

await tick(.72);
/* ---------- yurts, spruces, clouds ---------- */
[[.12,17,.5],[.15,22,-.4],[.09,-20,1]].forEach(([u,o,r])=>{ const q=at(u,o); model('yurt',q.x,q.y-.1,q.z,{ry:r,s:1.2}); });
const camp=[]; [[1.3,-34,1.1],[1.325,-41,.7],[1.35,-36,1.4],[1.37,-44,.9],[1.4,35,-1.2],[1.425,42,-.8],[1.78,-30,2.2],[1.8,-23,2.7],[1.82,26,-2.4]].forEach(([u,o,r])=>{ const q=at(u,o*(mobile?.64:1)); model('yurt',q.x,q.y-.15,q.z,{ry:r,s:1.25}); camp.push(V(q.x,q.y+4,q.z)); });
{ const l=[]; for(let i=0;i<1700&&l.length<(mobile?430:820);i++){ const u=1.04+rnd()*.95, s=rnd()<.5?-1:1, q=at(u,s*(36+rnd()*46)*(mobile?.66:1)); if(q.y>2.5&&q.y<20&&Math.abs(u-1.3)>.05&&offPad(q.x,q.z,1.25)) l.push({...q,y:q.y-.2,s:.9+rnd()*1.3,ry:rnd()*6,far:Math.abs(q.x-px(u))>(mobile?31:43)}); } many('spruce',l.filter(a=>!a.far)); many('spruce_lo',l.filter(a=>a.far));
  const sl=[]; for(let i=0;i<46;i++){ const q=at(1.2+rnd()*.08,(i%3?-1:1)*(14+rnd()*14)); sl.push({...q,ry:rnd()*6,s:1.1}); } many('sheep',sl); }
{ const R3=[[],[],[]]; for(let i=0;i<(mobile?560:900);i++){ const k=i%3, u=k===0?.5+rnd()*.46:k===1?1.4+rnd()*.5:3.05+rnd()*.88, s=rnd()<.5?-1:1, q=at(u,s*(k===1?26+rnd()*30:6+Math.pow(rnd(),1.6)*46)); if(q.y<-1.7||!offPad(q.x,q.z)||q.y>(k?26:9)||(k===2&&Math.abs(q.x-px(u)-13-Math.sin(u*46)*5.5)<4)) continue; const z=.18+Math.pow(rnd(),3)*1.5; R3[k].push({...q,y:q.y+z*.18,s:z,sy:z*(.6+rnd()*.5),ry:rnd()*6,rx:rnd()*.4}); } R3.forEach((l,k)=>['rock_a','rock_b','rock_c'].forEach((n,j)=>many(n,l.filter((_,i)=>i%3===j).map(a=>({...a,c:['#c4603a','#9aa7b4','#b27a68'][k]})))));
  const al=[]; for(let i=0;i<150;i++){ const u=.56+rnd()*.38, q=at(u,(rnd()<.5?-1:1)*(6+rnd()*9)); if(q.y>-1&&q.y<3) al.push({...q,y:q.y-.25,s:.7+rnd()*.8,ry:rnd()*6}); } many('ash',al); }
const eagle=model('eagle');
const clouds=(()=>{ const l=[]; for(let i=0;i<66;i++){ const u=-.3+i/66*4.5+rnd()*.06, s=i%2?1:-1; if(u>2.5&&u<2.62) continue; const k=Math.floor(clamp(u,0,4)); const hi=k===1||k===3; l.push({x:px(u)+s*(30+rnd()*85),y:(hi?40:32)+rnd()*24,z:-u*L,s:.9+rnd()*1.3,ry:rnd()*.6}); } const m=lam({vertexColors:true,emissive:'#fff',emissiveIntensity:.34},{rim:.5}); return ['cloud_a','cloud_b','cloud_c'].flatMap((n,j)=>many(n,l.filter((_,i)=>i%3===j),{m,cast:false})); })();
// water with a real mirror: Charyn river, Song-Kul, the Panj
const WY=-1.1, mirrorRT=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType}), mU={ time, hor:skyU.hor, top:skyU.top, sunC:skyU.sunC, sunD:skyU.sunD, st:skyU.st, fn:{value:0}, ff:{value:1}, tM:{value:mirrorRT.texture}, mM:{value:new T.Matrix4()}, mir:{value:0} };
const waterM=new T.ShaderMaterial({ uniforms:mU, transparent:true, vertexShader:'attribute float dp;varying vec3 w;varying float d0;varying vec4 mp;uniform mat4 mM;void main(){w=(modelMatrix*vec4(position,1.)).xyz;d0=dp;mp=mM*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:NOISE+`varying vec3 w;varying float d0;varying vec4 mp;uniform vec3 hor,top,sunC,sunD;uniform float time,fn,ff,mir,st;uniform sampler2D tM;
  float wv(vec2 p){return vn(p*vec2(.55,1.1)+vec2(time*.35,time*.5))*.6+vn(p*vec2(1.5,2.6)-vec2(time*.5,time*.2))*.3+vn(p*4.3+time*.6)*.1;}
  void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;const float e=.18;float near=1.-smoothstep(30.,140.,d);float a=wv(w.xz);vec2 g=vec2(wv(w.xz+vec2(e,0.))-a,wv(w.xz+vec2(0.,e))-a)/e;vec3 n=normalize(vec3(-g.x*.16*near,1.,-g.y*.16*near));
  vec3 r=reflect(v,n);r.y=abs(r.y);vec3 sk=mix(hor,top,pow(clamp(r.y*1.6,0.,1.),.62));vec3 rf=sk;
  if(mir>.5){vec2 uv=mp.xy/mp.w+n.xz*vec2(.22,.3)*(.35+.65*near);rf=mix(sk,texture2D(tM,clamp(uv,.002,.998)).rgb,.92);}
  float f=.06+.94*pow(1.-max(dot(-v,n),0.),3.6);vec3 deep=mix(vec3(.004,.15,.2),vec3(.01,.02,.07),st),sh=mix(vec3(.05,.5,.46),vec3(.05,.08,.16),st);vec3 body=mix(sh,deep,smoothstep(.1,3.2,d0))*(.55+.6*max(sunD.y,.25));
  vec3 c=mix(body,rf,clamp(f*1.15,0.,1.));float sp=pow(max(dot(r,sunD),0.),240.);c+=sunC*sp*3.*(1.-st);c+=sunC*step(.985,vn(w.xz*7.+time*1.3)*vn(w.xz*5.-time))*near*.5;
  float fo=smoothstep(.55,.0,d0+(.5-vn(w.xz*1.7+time*.25))*.5)*(.55+.45*sin(d0*16.-time*1.6));c=mix(c,vec3(1.,.98,.94)*mix(1.,.35,st),clamp(fo,0.,.8));
  c=mix(c,hor,smoothstep(fn,ff,d));gl_FragColor=vec4(c,smoothstep(-.05,.12,d0));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
const waters=[[.1,.37],[.42,1.95],[2.98,3.99]].map(([a,b])=>{ const nx=mobile?46:80, nz=Math.round((b-a)*L/(mobile?2.4:1.5)), P=[],D=[],I=[]; for(let j=0;j<=nz;j++){ const u=a+(b-a)*j/nz, z=-u*L, cx=px(u); for(let i=0;i<=nx;i++){ const x=cx+(i/nx*2-1)*46; P.push(x,WY,z); D.push(WY-height(x,z)); } } for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const q=j*(nx+1)+i, w=q+nx+1; if(Math.max(D[q],D[q+1],D[w],D[w+1])<-.3) continue; I.push(q,q+1,w,q+1,w+1,w); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('dp',new T.Float32BufferAttribute(D,1)); g.setIndex(I); const m=new T.Mesh(g,waterM); m.frustumCulled=false; m.a=a; m.b=b; S.add(m); return m; });

await tick(.8);
/* ---------- Uzbekistan: the Registan ---------- */
const RG=2.56, rgx=px(RG+.03); { const a=model('madrasa'), b=model('madrasa'), c=model('madrasa_great'); const z=-RG*L; a.position.set(rgx-27,.7,z); a.rotation.y=Math.PI/2; b.position.set(rgx+27,.7,z); b.rotation.y=-Math.PI/2; c.position.set(rgx,.7,z-29); for(const q of [a,b,c]) blocks.push([q,z-45,z+30]);
  const pt=await kit.texture('plaza');
  const pl=put(new T.PlaneGeometry(44,48).rotateX(-Math.PI/2),rgx,1.32,z-2,{m:phong({map:pt,normalMap:kit.relief('plaza'),color:'#d8ccc2',shininess:30,specular:'#2a2418'},{}),cast:false}); }
{ const hs=[[],[],[]], ts=[]; for(let i=0;i<(mobile?230:370);i++){ const u=2.04+rnd()*.77, s=rnd()<.5?-1:1, near=Math.abs(u-RG)<.14, o=s*((near?54:18)+rnd()*66), k=rnd(), a=rnd(), b=rnd(); if(Math.abs(u-2.3)<.035&&Math.abs(o)<56) continue; const q=at(u,o); if(!offPad(q.x,q.z)) continue; if(k<.55) hs[i%3].push({...q,y:q.y-.15,s:.95+a*.4,ry:-s*(Math.PI/2)+(b-.5)*.9,c:['#ffffff','#fff1dc','#f6e6d2'][i%3]}); else ts.push({...q,s:1.0+a*1.0,ry:b*6}); }
  many('house_a',hs[0]); many('house_b',hs[1]); many('house_c',hs[2]); many('mulberry',ts);
  const st=[]; for(let i=0;i<14;i++){ const s=i<7?-1:1, q=at(2.355+(i%7)*.0215,s*(11.5+(i%2)*4.6)); st.push({...q,y:q.y-.05,s:1.12,ry:-s*Math.PI/2+(i%3-1)*.12}); } many('stall',st); }

await tick(.88);
/* ---------- Tajikistan: the Pamir Highway ---------- */
const road=[]; { const N=520, W=1.5, pos=[], c=[], idx=[], a=col('#5b4a57'), b=col('#ffd98a'); for(let i=0;i<=N;i++){ const u=3.12+i/N*.86, z=-u*L, x=px(u)+13+Math.sin(u*46)*5.5; road.push(V(x,0,z)); }
  road.forEach((p,i)=>{ const q=road[Math.min(N,i+1)], r=road[Math.max(0,i-1)], t=V().subVectors(q,r).normalize(), n=V(-t.z,0,t.x); p.y=Math.max(height(p.x,p.z),height(p.x+n.x*W,p.z+n.z*W),height(p.x-n.x*W,p.z-n.z*W))+.12; for(const [s,cc] of [[-W,a],[-.12,a],[-.12,b],[.12,b],[.12,a],[W,a]]){ pos.push(p.x+n.x*s,p.y,p.z+n.z*s); const k=cc===b&&i%8<4?b:a; c.push(k.r,k.g,k.b); } });
  for(let i=0;i<N;i++) for(const k of [0,2,4]){ const o=i*6+k, w=o+6; idx.push(o,o+1,w,o+1,w+1,w); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(c,3)); g.setIndex(idx); g.computeVertexNormals(); const m=new T.Mesh(g,lam({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2},{rim:0})); m.receiveShadow=true; S.add(m); }
const truck=new T.Group(); { model('truck',0,0,0,{to:truck}); for(const x of [-.62,.62]) put(sph,x,1.12,-2.46,{to:truck,s:.1,m:new T.MeshBasicMaterial({color:'#fff3b8'}),cast:false}); S.add(truck); }

/* ---------- Turkmenistan: Darvaza ---------- */
const CX=px(CR), CZ=-CR*L; const fireL=new T.PointLight('#ff7a2a',2600,130,1.7); fireL.position.set(CX,7,CZ); S.add(fireL);
const FN=mobile?220:420, fireG=new T.BufferGeometry(); { const p=[],s=[]; for(let i=0;i<FN;i++){ const r=Math.sqrt(rnd())*(CRR-2), a=rnd()*6.283; const rim=rnd()<.35; const rr=rim?CRR-3-rnd()*2:r; p.push(CX+Math.cos(a)*rr,rim?-7+rnd()*3:-12,CZ+Math.sin(a)*rr); s.push(rnd(),rnd(),rnd()); } fireG.setAttribute('position',new T.Float32BufferAttribute(p,3)); fireG.setAttribute('s',new T.Float32BufferAttribute(s,3)); }
const fireM=new T.ShaderMaterial({ transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{ time, px:{value:1} }, vertexShader:'attribute vec3 s;uniform float time,px;varying float a;varying float q;void main(){float l=fract(time*(.35+s.x*.5)+s.y);vec3 p=position;p.y+=l*(4.+s.z*7.);p.x+=sin(time*2.+s.y*30.)*l*.9;a=l;q=s.z;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(1.-l*.75)*(2.+s.z*2.4)/-m.z;}',
  fragmentShader:'varying float a,q;void main(){vec2 p=gl_PointCoord-.5;p.x*=1.25;float d=length(p);float k=smoothstep(.5,.0,d);vec3 c=mix(vec3(1.,.78,.3),vec3(1.,.16,.02),smoothstep(.05,.75,a+d*.5));gl_FragColor=vec4(c*k,k*(1.-a)*.75);}' });
const fire=new T.Points(fireG,fireM); fire.frustumCulled=false; S.add(fire);
const flames=(()=>{ const n=mobile?60:120, g=new T.PlaneGeometry(1,1); g.translate(0,.5,0); const l=[]; const m=new T.ShaderMaterial({ transparent:true, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide, uniforms:{time}, vertexShader:'uniform float time;varying vec2 q;varying float sd;void main(){vec3 c=instanceMatrix[3].xyz;float s=length(instanceMatrix[0].xyz);sd=fract(c.x*1.37+c.z*2.11);q=uv;vec4 m=viewMatrix*vec4(c,1.);m.xy+=vec2(position.x*s*.75,position.y*s*(1.25+.25*sin(time*5.+sd*40.)));gl_Position=projectionMatrix*m;}',
  fragmentShader:NOISE+'uniform float time;varying vec2 q;varying float sd;void main(){float y=q.y,x=(q.x-.5)*2.;x+=(vn(vec2(q.x*2.+sd*31.,y*2.4-time*2.1))-.5)*1.5*y;float n=vn(vec2(q.x*4.+sd*17.,y*3.4-time*3.));float w=(1.-y)*(.32+y*1.3);float a=smoothstep(w,w*.15,abs(x))*smoothstep(0.,.1,y)*smoothstep(1.02,.45,y+n*.42);vec3 c=mix(vec3(1.,.13,.02),vec3(1.,.72,.24),smoothstep(.25,.95,a*(1.15-y*.7)));gl_FragColor=vec4(c*a*1.5,a);}' });
  for(let i=0;i<n;i++){ const rim=i%3===0, a=rnd()*6.283, rr=rim?CRR-3.4-rnd()*1.6:Math.sqrt(rnd())*(CRR-5); l.push({x:CX+Math.cos(a)*rr,y:rim?-8+rnd()*3:-12.4,z:CZ+Math.sin(a)*rr,s:rim?2.2+rnd()*3:4+rnd()*6.5}); } const q=inst(g,l,{m,cast:false}); q.receiveShadow=false; return q; })();
{ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'), gr=g.createRadialGradient(64,64,2,64,64,64); gr.addColorStop(0,'rgba(255,130,50,.6)'); gr.addColorStop(.4,'rgba(255,90,40,.2)'); gr.addColorStop(1,'rgba(255,60,30,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); const s=new T.Sprite(new T.SpriteMaterial({map:texOf(c),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false})); s.scale.set(74,46,1); s.position.set(CX,3,CZ); S.add(s);
  const sl=[]; for(let i=0;i<230;i++){ const q=at(4.05+rnd()*.85,(rnd()<.5?-1:1)*(7+rnd()*55)); if(Math.hypot(q.x-CX,q.z-CZ)>CRR+6) sl.push({...q,s:.7+rnd()*1.1,ry:rnd()*6}); } many('saxaul',sl); }
const caravan=[0,1,2,3,4].map(i=>{ const h=model('camel'); h.scale.setScalar(1.15); h.i=i; return h; });
[[4.62,-31,.9],[4.645,-36,1.2],[4.63,33,-1],[4.66,38,-1.3]].forEach(([u,o,r])=>{ const q=at(u,o); model('yurt',q.x,q.y-.1,q.z,{ry:r,s:1.1}); });

/* ---------- landmarks of the stops ---------- */
{ const P=i=>PADS[i], mark=(n,x,y,z,o)=>{ const g=model(n,x,y,z,o); blocks.push([g,z-40,z+36]); return g; };
  // Kaindy: bare spruces standing in the water
  { const l=[[],[]]; for(let i=0;i<200&&l[0].length+l[1].length<34;i++){ const u=.235+(rnd()-.5)*.11, q=at(u,KD+(rnd()-.5)*22); if(q.y<-2.4) l[i%2].push({ ...q, y:q.y-.2, s:.62+rnd()*.5, ry:rnd()*6 }); } many('kd_tree_a',l[0]); many('kd_tree_b',l[1]); many('spruce',[...Array(16)].map(()=>{ const a=rnd()*6.28, q=at(.235+Math.sin(a)*.085,KD+Math.cos(a)*19); return { ...q, y:q.y-.2, s:1.3+rnd()*.8, ry:rnd()*6 }; }).filter(q=>q.y>-.9&&q.x-px(.235)>(mobile?9:14))); }
  mark('tr_out',P(0).x+2,P(0).y-.2,P(0).z+13,{ s:.82, ry:.35 });
  mark('bk_out',P(1).x+4,P(1).y-.1,P(1).z+4,{ s:.8, ry:.5 }); mark('bk_kalyan',P(1).x-13,height(P(1).x-13,P(1).z-16)-.3,P(1).z-16,{ s:.8 });
  [[2.845,17,.9],[2.875,-19,-1.1],[2.905,24,2.2],[2.925,-30,.4]].forEach(([u,o,r],i)=>{ const q=at(u,o); const g=mark('mq_ship',q.x,q.y-.35,q.z,{ ry:r, s:1.05 }); g.rotation.z=[.1,-.12,.08,.1][i]; });
  mark('pj_ruin',P(2).x,P(2).y-.1,P(2).z,{ s:.98, ry:.3 });
  mark('mv_house_a',P(3).x,P(3).y-.1,P(3).z,{ ry:.7, s:1.15 }); mark('mv_house_b',P(3).x-9,height(P(3).x-9,P(3).z-7)-.3,P(3).z-7,{ ry:.3 });
  mark('mv_kyz',P(4).x,P(4).y-.4,P(4).z,{ ry:.45, s:.86 }); [[4.165,20,-.8],[4.19,27,-1.2],[4.225,19,-1.5],[4.24,29,-.6]].forEach(([u,o,r],i)=>{ const q=at(u,o); mark(i%2?'mv_house_b':'mv_house_a',q.x,q.y-.2,q.z,{ ry:r }); }); many('blossom',[...Array(12)].map((_,i)=>{ const q=at(4.155+(i%6)*.013,12.5+Math.floor(i/6)*3.4); return { ...q, y:q.y-.05, s:.9+rnd()*.4, ry:rnd()*6 }; })); }

await tick(.93);
/* ---------- letters as gates ---------- */
const NAMES={ kz:['KAZAKH','#ffd04a','#c4551f'], kg:['KYRGYZ','#fffaf0','#c9182b'], uz:['UZBEKI','#2450d8','#0b1f66'], tj:['TAJIKI','#ff5d7e','#7a1a4c'], tm:['TURKMENI','#ff9440','#8a1420'] };
const words=[], glyphG={}, knit=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,64,64); for(let y=0;y<64;y+=16) for(let x=0;x<64;x+=16){ g.fillStyle='rgba(60,20,30,.13)'; g.fillRect(x,y+12,16,4); g.fillStyle='rgba(60,20,30,.09)'; g.fillRect(x+13,y,3,16); g.fillStyle='rgba(255,255,255,.8)'; g.fillRect(x+2,y+2,8,3); } const t=texOf(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(9,9); return t; })();
function letter(ch) { if(glyphG[ch]) return glyphG[ch]; const G=GLYPHS[ch], p=new T.ShapePath(); for(const [c,...a] of G.d){ if(c==='M') p.moveTo(...a); else if(c==='L') p.lineTo(...a); else if(c==='Q') p.quadraticCurveTo(...a); else if(c==='C') p.bezierCurveTo(...a); }
  const g=new T.ExtrudeGeometry(p.toShapes(false),{depth:.26,bevelEnabled:true,bevelSize:.018,bevelThickness:.03,bevelSegments:3,curveSegments:8}); g.translate(-G.w/2,0,-.13); return glyphG[ch]={g,w:G.w}; }
const wordM=KEYS.map(k=>{ const [,f,b]=NAMES[k]; return [lam({map:knit,color:f,emissive:f,emissiveIntensity:{tm:.62,tj:.4,kg:.46,uz:.3,kz:.42}[k]},{rim:.2}),lam({color:b,emissive:b,emissiveIntensity:.14},{})]; });
function buildWords() { words.forEach(w=>w.l.forEach(m=>S.remove(m))); words.length=0; const tall=cam.aspect<.9;
  KEYS.forEach((k,i)=>{ const a=NAMES[k][0], u=i+[.36,.3,.3,.3,.27][i], z=-u*L, cx=px(u-.12), lines=tall?[a,'STAN']:[a+'STAN'], gap=.03; const adv=lines.map(q=>[...q].map(c=>letter(c).w+gap)), wd=Math.max(...adv.map(q=>q.reduce((x,y)=>x+y,0))), vis=2*78*Math.tan(cam.fov*Math.PI/360)*cam.aspect*(tall?.92:.84), h=Math.min(tall?10:12.5,vis/wd), l=[];
    lines.forEach((q,li)=>{ const row=adv[li].reduce((x,y)=>x+y,0); let x=-row/2; [...q].forEach((ch,ci)=>{ const {g}=letter(ch), cw=adv[li][ci], m=new T.Mesh(g,wordM[i]); m.scale.set(h,h,h); m.o={x:(x+cw/2)*h,y:(lines.length-1-li)*h*1.14,n:ci}; x+=cw; m.castShadow=true; m.receiveShadow=true; m.frustumCulled=false; S.add(m); l.push(m); }); });
    words.push({ l, z, cx, base:[3.2,4.2,3,4.6,4.6][i], h:h*lines.length*1.14 }); }); }

/* ---------- yarn balls ---------- */
const yarnC=['#ffd04a','#ff5d7e','#12b5b0','#f0692a','#fff6e6'], balls=[.19,.7,1.17,1.64,2.2,2.44,3.2,3.62,4.1,4.4].map((u,i)=>{ const m=model('yarn',0,0,0,{tint:[yarnC[i%5]],mats:{toy:lam({vertexColors:true,emissive:yarnC[i%5],emissiveIntensity:.22},{})}}); m.i=i; m.u=u; m.off=(i%2?1:-1)*(i===1||i===5?3:3.7); m.got=0; return m; });

/* ---------- flight ---------- */
const PY=[[-.5,7.5],[.1,7.5],[.45,10],[.6,9],[.75,7],[.92,13],[1.08,14],[1.3,9.5],[1.5,5],[1.66,5],[1.85,11],[2,13],[2.25,10],[2.44,8.5],[2.55,10],[2.62,17],[2.69,25],[2.78,23],[2.95,15],[3.15,11],[3.45,9],[3.7,13],[3.95,17],[4.15,10],[4.38,11],[4.5,13],[5,16]];
const py=u=>{ let i=0; while(i<PY.length-2&&PY[i+1][0]<u) i++; return mix(PY[i][1],PY[i+1][1],ss(PY[i][0],PY[i+1][0],u)); };
let cheer=0, W=1,Hh=1, tu=cfg.at?.()??-.35, u=-.35, sx=0, tx=0, roll=0, t=0, last=0, dead=false, tall=false;
const cur=V(), look=V(), M4=new T.Matrix4(), Q=new T.Quaternion();
function resize(w,h) { W=w||innerWidth; Hh=h||innerHeight; cam.aspect=W/Hh; const wasTall=tall; tall=cam.aspect<.9; cam.fov=tall?60:46; cam.updateProjectionMatrix(); R.setPixelRatio(dpr); R.setSize(W,Hh,false); sizeRT(); fireM.uniforms.px.value=Hh*dpr*.95; if(!words.length||cam.aspect!==resize.a) buildWords(); resize.a=cam.aspect; }
const lerpT=(now,dt)=>1-Math.exp(-dt*now);
function step(dt, snap) { t+=still?0:dt; time.value=t; u=snap?tu:u+(tu-u)*lerpT(5,dt); sx=snap?tx:sx+(tx-sx)*lerpT(4,dt); const z=-u*L, x=px(u)+sx, y=py(u)+Math.sin(t*1.3)*.22; roll+=(-(tx-sx)*.09-(px(u+.02)-px(u))*.12-roll)*(snap?1:lerpT(5,dt)); env(u);
  rider.position.set(x,y,z); rider.rotation.set(clamp((py(u+.03)-py(u-.01))*.05,-.25,.3),-Math.atan2(px(u+.02)-px(u-.02),.04*L)-(tx-sx)*.03,roll);
  { const p=rugG.attributes.position; for(let i=0;i<p.count;i++) p.setY(i,wave(rugBase[i*3],rugBase[i*3+2],t)); p.needsUpdate=true; rugG.computeVertexNormals(); for(const [m,X,Z] of rider.items) m.position.set(X,wave(X,Z,t)+.02,Z); for(const m of tassels){ m.position.set(m.a[0],wave(...m.a,t)-.02,m.a[1]); m.rotation.set(.75+Math.sin(t*5+m.a[0])*.25,0,Math.sin(t*4+m.a[1])*.25-roll); }
    lamp.position.set(-1.9,wave(-1.9,-1,t)+.02,-1); lampL.intensity=skyU.st.value*14*(.92+.08*Math.sin(t*11)); glowM.color.setRGB(1,.62,.22).multiplyScalar(.55+skyU.st.value*1.5);
    guy.position.y=wave(-.75,.35,t)+.02; guy.rotation.z=-roll*.35; GB.head.rotation.set(Math.sin(t*.9)*.03,clamp(-(tx-sx)*.12+Math.sin(t*.4)*.12,-.7,.7),Math.sin(t*.55)*.03); GB.body.scale.y=1+Math.sin(t*1.7)*.006; cheer=Math.max(0,cheer-dt*1.1); const ch=ss(0,.35,cheer)*ss(1,.8,cheer); kit.wave(GB,ch,t*1.7); GB.armL.rotation.x=Math.sin(t*1.4)*.02;
    const hk=clamp(Math.floor(u+.06),0,4); if(hk!==hatN){ hatN=hk; hatT=snap?1:0; hats.forEach((h,i)=>h.visible=i===hk); } hatT=Math.min(1,hatT+dt*2.2); hats[hk].scale.setScalar(1+Math.sin(hatT*Math.PI)*.35); hats[hk].position.y=Math.sin(hatT*Math.PI)*.7; hats[hk].rotation.y=(1-hatT)*6;
    const sp=scarf.geometry.attributes.position; for(let j=0;j<=24;j++){ const k=j/24; for(let i=0;i<5;i++){ const X=(i-2)*.095*(1-k*.12); sp.setXYZ(j*5+i,.12+X+Math.sin(t*4.2-k*5)*.26*k-(sx*.03+roll*1.4)*k*1.5,1.53+Math.sin(t*5.6-k*6.5)*.2*k+k*.1+Math.cos(i*1.57)*.025,.24+k*2.15); } } sp.needsUpdate=true; scarf.geometry.computeVertexNormals(); }
  { const k=clamp(Math.floor(u+.12),0,4), p=clamp((u+.12-k)/.16,0,1), a=k&&p<1?k-1:k; rugM.map=mine||rugTex[a]; rugU.B.value=mine||rugTex[k]; rugU.p.value=a===k?0:p; }
  const dist=tall?15:12.8, up=tall?5.8:4.9; cur.set(px(u-dist/L)+sx*.55,y+up,z+dist); cam.position.copy(cur); look.set(px(u+.05)+sx*.4,y+(tall?2.2:2.6),z-14); cam.up.set(roll*.25,1,0); cam.lookAt(look);
  sky.position.copy(cam.position); mU.fn.value=S.fog.near; mU.ff.value=S.fog.far; waters.forEach(w=>w.visible=u>w.a-.85&&u<w.b+.1); for(const m of insts){ const cz=cam.position.z; m.visible=cz>m.z0-15&&cz-(m.far||330)<m.z1; m.castShadow=m.cs&&cz-125<m.z1; } for(const [m,z0,z1] of blocks) m.visible=cam.position.z>z0-20&&cam.position.z-345<z1; // the haze is solid by then
  sun.target.position.set(px(u+.12),y*.3,z-30); sun.position.copy(sun.target.position).addScaledVector(skyU.sunD.value,150); if(skyU.sunD.value.y<.35) sun.position.y+=22;
  // the herd runs alongside and peels off at the canyon
  herd.forEach((h,i)=>{ const on=u<.62; h.visible=on; if(!on) return; const hu=u-h.o[1]/L, away=ss(.3,.56,hu)*46*Math.sign(h.o[0]); const X=px(hu)+h.o[0]+away+Math.sin(t*.6+i)*1.2, Z=-hu*L, ph=t*9+h.o[2]; h.position.set(X,height(X,Z)+Math.abs(Math.sin(ph))*.35-.1,Z); h.rotation.set(Math.sin(ph+.6)*.09,-ss(.3,.5,hu)*.9*Math.sign(h.o[0]),0); stride(h,k=>ph+(k%2?.7:0)+(k>1?2.6:0),.78,1.35,.8); const B=h.bones; B.neck.rotation.x=-.38+Math.sin(ph+.9)*.13; B.head.rotation.x=.3-Math.sin(ph+.5)*.1; B.tail.rotation.set(-.7+Math.sin(ph)*.18,0,Math.sin(ph*.5)*.2); });
  { const on=u<.75; rocket.visible=puffs.visible=on; if(on){ const rt=still?6:Math.max(0,(t-1.2)%26), yy=RK.y+4+.62*rt*rt; rocket.position.set(RK.x+rt*rt*.06,yy,RK.z); rocket.rotation.z=-rt*.012; for(let i=0;i<PUFF;i++){ const r0=i/PUFF*9.5, age=rt-r0, s=age>0&&rt>.05?Math.min(1,age*2)*(1.2+Math.min(age,9)*.55)*(1-ss(16,25,rt)):0; M4.compose(V(RK.x+r0*r0*.06+Math.sin(i*2.4)*age*.12*(s?1:0),RK.y+1+.62*r0*r0,RK.z+Math.cos(i*1.7)*.8),Q.identity(),V(s,s*.9,s)); puffs.setMatrixAt(i,M4); } puffs.instanceMatrix.needsUpdate=true; } }
  eagle.visible=u>.9&&u<2.1; if(eagle.visible){ const a=t*.35, X=px(1.5)+Math.cos(a)*24, Z=-1.52*L+Math.sin(a)*30; eagle.position.set(X,21+Math.sin(t*.5)*2,Z); eagle.rotation.set(0,-a+Math.PI,.35); eagle.scale.setScalar(1.7); const f=Math.sin(t*3.2)*.35*ss(-.2,.6,Math.sin(t*.8)); const E=eagle.bones; E.wR.rotation.z=f+.1; E.wR2.rotation.z=f*.9-.04; E.wL.rotation.z=-f-.1; E.wL2.rotation.z=-f*.9+.04; E.head.rotation.y=Math.sin(t*.7)*.4; }
  truck.visible=u>2.8&&u<4.2; if(truck.visible){ const n=road.length-3, q=clamp((u-3.12)/.86+.16+Math.sin(t*.12)*.02,.02,.97)*n, i=Math.floor(q), a=road[i], b=road[i+2]; truck.position.lerpVectors(a,b,(q-i)/2); truck.lookAt(a.x*2-b.x,a.y*2-b.y,a.z*2-b.z); truck.scale.setScalar(.92); }
  caravan.forEach(h=>{ h.visible=u>3.9; if(!h.visible) return; const X=CX-34+h.i*5.4+((t*.5)%30), Z=CZ-CRR-10-Math.sin(h.i)*1.2; h.position.set(X,height(X,Z)-.05,Z); h.rotation.y=-Math.PI/2; const p0=t*2.4+h.i; stride(h,k=>p0+(k%2?3.1:0)+(k>1?1.2:0),.34,.5,.25); h.bones.neck.rotation.x=Math.sin(p0*2)*.05; h.bones.head.rotation.x=-Math.sin(p0*2+.4)*.07; h.bones.tail.rotation.z=Math.sin(p0*1.3)*.25; });
  fire.visible=flames.visible=u>3.7; fireL.intensity=u>3.8?2600*(.85+.12*Math.sin(t*9)+.08*Math.sin(t*23)):0;
  for(const w of words){ const D=z-w.z, v=D<190&&D>-24; for(const m of w.l){ m.visible=v; if(!v) continue; const o=m.o, r=ss(w.z>-120?76-o.n*2:188-o.n*2.6,w.z>-120?52-o.n*2:120-o.n*2.6,D), g=ss(42,5,D), sd=Math.sign(o.x)||1; m.position.set(w.cx+o.x*(1+g*.75)+sd*g*13,w.base+o.y-(1-r)*(w.h+8)+Math.sin(t*1.4+o.n*.7)*.22,w.z+g*4); m.rotation.set(0,-sd*g*1.05,Math.sin(t*1.1+o.n)*.02); } }
  for(const b of balls){ const X=px(b.u)+b.off, Y=py(b.u)+.9, Z=-b.u*L; if(b.got){ b.fl=(b.fl||0)+dt*2.4; b.visible=b.fl<1; b.position.lerpVectors(V(X,Y,Z),V(rider.position.x,rider.position.y+3*Math.sin(Math.min(1,b.fl)*3.1)+.6,rider.position.z),Math.min(1,b.fl)); b.scale.setScalar(1.25-Math.min(1,b.fl)*.9); continue; }
    b.visible=Math.abs(Z-z)<130; b.position.set(X,Y+Math.sin(t*2+b.i)*.25,Z); b.rotation.set(t*.8,t*1.1+b.i,0); b.scale.setScalar(1.3); if(!snap&&Math.abs(Z-z)<4.2&&Math.abs(X-x)<2.9){ b.got=1; cheer=1; cfg.onYarn&&cfg.onYarn(b.i); } }
}
/* ---------- picture finishing: mirror, bloom, sun shafts, grade ---------- */
const HF16={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter}, rt=new T.WebGLRenderTarget(4,4,{...HF16,samples:4}), q1=new T.WebGLRenderTarget(4,4,{...HF16,depthBuffer:false}), q2=q1.clone(), e1=q1.clone(), e2=q1.clone(), ry=q1.clone();
const pCam=new T.OrthographicCamera(-1,1,1,-1,0,1), pMesh=new T.Mesh(new T.PlaneGeometry(2,2)), pS=new T.Scene(); pMesh.frustumCulled=false; pS.add(pMesh);
const pass=(f,u)=>new T.ShaderMaterial({ uniforms:u, depthTest:false, depthWrite:false, vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader:'varying vec2 v;'+f });
const mBright=pass('uniform sampler2D a;uniform vec2 px;void main(){vec3 c=(texture2D(a,v+px*vec2(-1,-1)).rgb+texture2D(a,v+px*vec2(1,-1)).rgb+texture2D(a,v+px*vec2(-1,1)).rgb+texture2D(a,v+px).rgb)*.25;c=min(c,vec3(4.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.82,1.35,l),1.);}',{a:{value:null},px:{value:new T.Vector2()}});
const mBlur=pass('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.227;c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316;c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{a:{value:null},d:{value:new T.Vector2()}});
const mRays=pass('uniform sampler2D a;uniform vec2 s;void main(){vec2 d=(s-v)/22.;vec2 p=v;vec3 c=vec3(0.);float w=1.;for(int i=0;i<22;i++){p+=d*.92;c+=texture2D(a,clamp(p,0.,1.)).rgb*w;w*=.93;}gl_FragColor=vec4(c/14.,1.);}',{a:{value:null},s:{value:new T.Vector2()}});
const mOut=pass(`uniform sampler2D a,b,b2,r;uniform vec3 sc;uniform float rs,t,asp;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 c=texture2D(a,v).rgb+texture2D(b,v).rgb*.26+texture2D(b2,v).rgb*.3+texture2D(r,v).rgb*sc*rs;c=mix(c,.72+.28*(1.-exp(-(c-.72)/.28)),step(.72,c));
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.17);c=mix(c,c*c*(3.-2.*c),.2);vec2 q=(v-.5)*vec2(min(asp,1.2),1.);c*=1.-.15*smoothstep(.45,1.1,length(q)*1.3);c+=(h(v*917.+t)-.5)*.018;gl_FragColor=vec4(c,1.);}`,{a:{value:null},b:{value:null},b2:{value:null},r:{value:null},sc:skyU.sunC,rs:{value:0},t:time,asp:{value:1}});
const run=(m,to)=>{ pMesh.material=m; R.setRenderTarget(to); R.render(pS,pCam); };
let level=2, mW=1, mH=1; const vCam=new T.PerspectiveCamera(), plane=new T.Plane(), cp=new T.Vector4(), qv=new T.Vector4(), v1=V(), v2=V();
cam.layers.enable(1);
function mirror() { const on=level>1&&waters.some(w=>w.visible)&&cam.position.y>WY+.4; mU.mir.value=on?1:0; if(!on) return; cam.updateMatrixWorld(); vCam.projectionMatrix.copy(cam.projectionMatrix); v1.set(0,0,-1).transformDirection(cam.matrixWorld).multiplyScalar(10).add(cam.position); vCam.position.set(cam.position.x,2*WY-cam.position.y,cam.position.z); v1.y=2*WY-v1.y; v2.set(0,1,0).transformDirection(cam.matrixWorld); vCam.up.set(v2.x,-v2.y,v2.z); vCam.lookAt(v1); vCam.updateMatrixWorld(); vCam.matrixWorldInverse.copy(vCam.matrixWorld).invert();
  mU.mM.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(vCam.projectionMatrix).multiply(vCam.matrixWorldInverse);
  plane.setFromNormalAndCoplanarPoint(v2.set(0,1,0),v1.set(cam.position.x,WY-.02,cam.position.z)).applyMatrix4(vCam.matrixWorldInverse); cp.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant); const e=vCam.projectionMatrix.elements; qv.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]); cp.multiplyScalar(2/cp.dot(qv)); e[2]=cp.x; e[6]=cp.y; e[10]=cp.z+1; e[14]=cp.w;
  const hid=[...waters,...grass].filter(w=>w.visible); hid.forEach(m=>m.visible=false); const sp=sky.position.clone(); sky.position.copy(vCam.position); R.setRenderTarget(mirrorRT); R.clear(); R.render(S,vCam); sky.position.copy(sp); hid.forEach(m=>m.visible=true); }
const sv=V();
let odd=0; function draw(all) { R.info.reset(); odd^=1; if(all||!mobile||odd) R.shadowMap.needsUpdate=true; if(all||!mobile||!odd) mirror(); R.setRenderTarget(rt); R.clear(); R.render(S,cam);
  mBright.uniforms.a.value=rt.texture; mBright.uniforms.px.value.set(1/rt.width,1/rt.height); run(mBright,q1);
  sv.copy(skyU.sunD.value).multiplyScalar(500).add(cam.position).project(cam); const k=sv.z<1?Math.max(0,1-Math.max(0,Math.max(Math.abs(sv.x),Math.abs(sv.y))-1)*1.6)*(1-Math.min(1,skyU.st.value*1.7)):0; mOut.uniforms.rs.value=k*.36; if(k>.01){ mRays.uniforms.a.value=q1.texture; mRays.uniforms.s.value.set(sv.x*.5+.5,sv.y*.5+.5); run(mRays,ry); }
  const bl=(a,b,n)=>{ mBlur.uniforms.a.value=a.texture; mBlur.uniforms.d.value.set(n/a.width,0); run(mBlur,b); mBlur.uniforms.a.value=b.texture; mBlur.uniforms.d.value.set(0,n/b.height); run(mBlur,a); };
  bl(q1,q2,1); mBlur.uniforms.a.value=q1.texture; mBlur.uniforms.d.value.set(0,0); run(mBlur,e1); bl(e1,e2,1); bl(e1,e2,2.2);
  Object.assign(mOut.uniforms,{}); mOut.uniforms.a.value=rt.texture; mOut.uniforms.b.value=q1.texture; mOut.uniforms.b2.value=e1.texture; mOut.uniforms.r.value=ry.texture; run(mOut,null); }
function sizeRT() { const w=Math.max(2,Math.round(W*dpr)), h=Math.max(2,Math.round(Hh*dpr)); rt.setSize(w,h); for(const q of [q1,q2,ry]) q.setSize(w>>2||1,h>>2||1); for(const q of [e1,e2]) q.setSize(w>>4||1,h>>4||1); mirrorRT.setSize(w>>1||1,h>>1||1); mOut.uniforms.asp.value=W/Hh; }
const pins=(cfg.pins||[]).map(p=>{ const q=at(p.u,p.off); return { ...p, v:V(q.x,p.y,q.z) }; }), pv=V();
function placePins() { for(const p of pins){ const D=cam.position.z-p.v.z; pv.copy(p.v).project(cam); const on=D>p.min&&D<p.max&&Math.abs(pv.x)<.92&&pv.y<.8&&pv.y>-.8; p.el.style.opacity=on?1:0; if(on) p.el.style.transform=`translate(${((pv.x+1)/2*W).toFixed(1)}px,${((1-pv.y)/2*Hh).toFixed(1)}px)`; } }
const pace=Pace(mobile?[{d:1.5,m:1},{d:2,m:1},{d:2,m:2},{d:2.5,m:2}]:[{d:1,m:1},{d:1.25,m:2},{d:1.75,m:2},{d:2,m:2}],2,mobile?42:30,l=>{ level=l.m; if(dpr!==l.d){ dpr=l.d; resize(W,Hh); } });
let raf=0, on=true;
function loop(now) { raf=0; if(dead||!on) return; const dt=Math.min(.05,Math.max(0,(now-last)/1000||.016)), real=now-last; last=now; step(dt); draw(); placePins(); pace.tick(real); if(!still||Math.abs(tu-u)>.0004||Math.abs(tx-sx)>.01) raf=requestAnimationFrame(loop); }
const wake=()=>{ if(!raf&&on&&!dead){ last=performance.now(); raf=requestAnimationFrame(loop); } };
canvas.addEventListener('webglcontextlost',()=>{ dead=true; cfg.onLost&&cfg.onLost(); });
tuNow=()=>tu; resize(); await tick(.97); await core; R.compile(S,cam); addEventListener('resize',()=>{ if(mobile&&innerWidth===W) return; resize(); wake(); }); step(.016,true); draw(true); cfg.shot?await kit.sharpen():setTimeout(kit.sharpen,900); cfg.onProgress&&cfg.onProgress(1); if(!cfg.shot) wake();
addEventListener('fs-hold',e=>kit.hold(e.detail)); if(window.__held) kit.hold(true);
return { here, rug(cv){ mine=cv?texOf(cv):null; wake(); }, set(v){ tu=v; wake(); }, jump(){ u=tu; sx=tx; }, steer(v){ tx=clamp(v,-1,1)*5; wake(); }, active(v){ on=v; kit.pause(!v); if(v) wake(); }, got(list){ balls.forEach(b=>{ if(list.includes(b.i)){ b.got=1; b.fl=1; } }); },
  shot(o){ tu=o.u; tx=o.x||0; t=o.t??5; if(o.w){ dpr=1; resize(o.w,o.h); } step(0,true); if(o.env!=null) env(o.env); if(o.cam){ cam.position.set(px(o.u)+o.cam[0],o.cam[1],-o.u*L+o.cam[2]); cam.up.set(0,1,0); cam.lookAt(px(o.u)+o.at[0],o.at[1],-o.u*L+o.at[2]); sky.position.copy(cam.position); } if(o.nowords) words.forEach(w=>w.l.forEach(m=>m.visible=false)); rider.visible=!o.norug; balls.forEach(b=>{ if(o.nowords) b.visible=false; }); guy.visible=!o.noguy; draw(!o.half); return canvas.toDataURL('image/jpeg',o.q||.82); }, info:()=>R.info.render, scene:S,
  photo(w,h){ const s=[W,Hh,dpr,on]; on=false; dpr=1; resize(w,h); step(0,true); words.forEach(q=>q.l.forEach(m=>m.visible=false)); draw(true); const c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(canvas,0,0,w,h); dpr=s[2]; resize(s[0],s[1]); on=s[3]; draw(true); wake(); return c; } };
};
