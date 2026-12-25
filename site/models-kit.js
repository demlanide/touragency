// Opens the model library a piece at a time. m/index.js says what every model is made of, so a scene can be built at once
// from empty shapes; the shapes, then the pictures, then the fine relief arrive in order of need and fill themselves in.
// const kit = ModelKit(THREE, { relief:1024, material:(name,map,relief,gloss)=>Material }); await kit.load(['horse']); scene.add(kit.make('horse'))
window.ModelKit = (T, opt={}) => {
const IX=window.KIT, REL=IX.relief, base=opt.base||'', ver=IX.v?'?v='+IX.v:'', parts={}, maps={}, mats={}, flats={}, lin=Float32Array.from({length:256},(_,i)=>{ const c=i/255; return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4); }), small=opt.small||(opt.relief||1024)<=512;
/* ---------- the queue: a few downloads at a time, the most needed first ---------- */
const jobs=[], LANES=4; let busy=0, paused=false, held=false, idle=[];
const nap=ms=>new Promise(r=>setTimeout(r,ms)), online=()=>navigator.onLine===false?new Promise(r=>addEventListener('online',r,{once:true})):null;
async function get(url,say) { for(let n=0;;n++) { try { await online(); const ab=new AbortController(); let tm; const alive=()=>{ clearTimeout(tm); tm=setTimeout(()=>ab.abort(),25000); }; alive(); // give up on a line that has gone quiet, not on a slow one
    try { const r=await fetch(url,{signal:ab.signal}); if(!r.ok) throw Object.assign(new Error(url+' '+r.status),{gone:r.status===404}); if(!r.body) return await r.blob(); const rd=r.body.getReader(), bits=[]; let got=0; for(;;){ const {done,value}=await rd.read(); if(done) break; alive(); bits.push(value); got+=value.length; say&&say(got); } return new Blob(bits); } finally { clearTimeout(tm); } }
  catch(e) { if(e.gone||n>=5) throw e; say&&say(0); await nap(700*2**n); } } }
function add(rank,run,mine) { return new Promise((ok,no)=>{ jobs.push({ rank:typeof rank==='function'?rank:()=>rank, run, ok, no, must:mine }); setTimeout(pump); }); }
function pump() { if(held) return; while(busy<LANES&&jobs.length) { let b=-1, r=1e9; jobs.forEach((j,i)=>{ if(paused&&!j.must) return; const q=j.rank(); if(q<r){ r=q; b=i; } }); if(b<0||(r>=9&&busy>=2)) break; const j=jobs.splice(b,1)[0]; busy++; j.run().then(j.ok,j.no).finally(()=>{ busy--; pump(); if(!busy&&!jobs.length){ document.documentElement.dataset.relief=1; idle.forEach(f=>f()); idle=[]; } }); } }
/* ---------- pictures: a flat colour, then a thumbnail, then the real one ---------- */
const swap=(t,im)=>{ if(t.image) t.dispose(); t.flipY=false; t.image=im; t.needsUpdate=true; opt.onRelief&&opt.onRelief(t.name); };
const dot=c=>{ const v=document.createElement('canvas'); v.width=v.height=1; const x=v.getContext('2d'); x.fillStyle=c; x.fillRect(0,0,1,1); return v; };
const bitmap=(b,o={})=>createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none',...o});
const raw=s=>{ const a=atob(s), b=new Uint8Array(a.length); for(let i=0;i<a.length;i++) b[i]=a.charCodeAt(i); return b; };
function tex(n) { if(maps[n]) return maps[n]; const t=maps[n]=new T.Texture(n.startsWith('cut')?dot('rgba(0,0,0,0)'):dot('#'+(IX.avg[n]||'c8b090'))); t.name=n; t.q=0; t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=n.startsWith('cut')?T.ClampToEdgeWrapping:T.RepeatWrapping; t.anisotropy=opt.anisotropy||4; t.needsUpdate=true; return t; }
async function thumb(n,s) { const t=tex(n); if(t.q) return; t.q=1; try { const im=await bitmap(new Blob([raw(s)],{type:'image/webp'})); if(t.q===1) swap(t,im); } catch {} }
const asked=new Set(); function picture(n,rank=5) { const t=tex(n); if(asked.has(n)) return t; asked.add(n); add(rank,async()=>{ const im=await bitmap(await get(base+'t/'+n+(small&&IX.half.includes(n)?'_s':'')+'.webp'+ver)); t.q=2; swap(t,im); }).catch(e=>console.warn('picture',n,e.message)); return t; }
const texture=async n=>picture(n,2);
// relief (normal maps) starts flat and is filled in last
let sharp=false; const later=[];
function relief(n) { if(!(n in REL)||opt.relief===0) return null; if(flats[n]) return flats[n]; const t=flats[n]=new T.Texture(dot('#8080ff')); t.name=n; t.flipY=false; t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=Math.min(4,opt.anisotropy||4); t.needsUpdate=true; later.push([n+'_n',t]); if(sharp) sharpen(); return t; }
const scaled=async(f,max)=>{ const b=await get(base+'t/'+f+'.webp'+ver), o={imageOrientation:'flipY',colorSpaceConversion:'none'}; let im=await createImageBitmap(b,o); const k=max/Math.max(im.width,im.height); if(k<1){ const w=Math.round(im.width*k), h=Math.round(im.height*k); im.close(); im=await createImageBitmap(b,{...o,resizeWidth:w,resizeHeight:h,resizeQuality:'high'}); } return im; };
function sharpen() { sharp=true; for(const [f,t] of later.splice(0)) add(()=>12+(parts_[f.slice(0,-2)]?.()??0),async()=>swap(t,await scaled(f,opt.relief||1024))).catch(()=>{}); return new Promise(r=>{ idle.push(r); if(!busy&&!jobs.length) add(0,async()=>{},1); }); }
// Painted twigs and grass (cut.webp): edges are cut out by the picture's alpha, kept full in the distance and smoothed by multisampling
function cut(m) { const was=m.onBeforeCompile, key=m.customProgramCacheKey?.bind(m), soft=opt.softCut!==false; m.alphaTest=.5; m.alphaToCoverage=soft; m.side=T.DoubleSide; m.customProgramCacheKey=()=>(key?key():'')+'cut'+soft+(m.map&&m.map.name);
  m.onBeforeCompile=(s,r)=>{ was&&was.call(m,s,r); s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`float cutA=diffuseColor.a;{vec2 q=vMapUv*${m.map&&m.map.name==='cut'?'2048.':'1024.'};float l=.5*log2(max(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q))),1.));cutA*=1.+l*.2;}${soft?'cutA=clamp((cutA-.5)/max(fwidth(cutA),1e-3)+.5,0.,1.);if(cutA<.04)discard;':'if(cutA<.5)discard;cutA=1.;'}`).replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=cutA;'); }; return m; }
/* ---------- shapes ---------- */
const parts_={}; // how soon each picture is needed: the nearest model that wears it
function matOf(d) { if(!mats[d.mat]) { if(!d.uv) mats[d.mat]=opt.material(d.mat,null,null,0); else { const m=opt.material(d.mat,tex(d.mat),relief(d.mat),REL[d.mat]??.1); mats[d.mat]=d.mat.startsWith('cut')?cut(m):m; } } return mats[d.mat]; }
// the model with nothing in it yet: right size, right bones, right materials
function stub(name) { if(parts[name]) return parts[name]; const got=IX.m[name][1].map(d=>{ const g=new T.BufferGeometry(), a=new T.Vector3(...d.lo), b=new T.Vector3(...d.sc).add(a); g.boundingBox=new T.Box3(a,b); g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere()); return { d, geo:g, mat:matOf(d), name:d.mat, bones:d.bones, mask:null, fur:d.fur, then:[] }; });
  // layered pile: the same skin drawn several times, each copy a little further out and cut by the height picture
  for(const q of got.filter(q=>q.fur)) { const n=opt.fur?opt.fur(name,q.name):8, key=q.name+q.fur, set=piles[key+n]=piles[key+n]||Array.from({length:n+1},(_,i)=>pile(q.name,i/n,q.fur)); q.mat=set[0]; for(let i=1;i<=n;i++) got.push({ of:q, geo:q.geo, mat:set[i], name:q.name, bones:q.bones, shell:i }); }
  return parts[name]=got; }
async function inflate(s) { return new Uint8Array(await new Response(new Blob([raw(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
function fill(q,B,at) { const d=q.d, n=d.n, wide=n<65536?2:4, g=q.geo, u32=new Uint32Array(n);
  // byte planes and differences back into plain numbers, see models/split.py
  const idx=n<65536?new Uint16Array(d.i):new Uint32Array(d.i); { let hi=0; for(let i=0;i<d.i;i++){ let v=0; for(let b=0;b<wide;b++) v|=B[at+b*d.i+i]<<(8*b); v=hi-v; idx[i]=v; if(v>=hi) hi=v+1; } at+=wide*d.i; }
  const col=(by)=>{ let p=0; const m=by===2?65535:255; for(let i=0;i<n;i++){ let v=B[at+i]; if(by===2) v|=B[at+n+i]<<8; p=(p+(v&1?-((v+1)>>1):v>>1))&m; u32[i]=p; } at+=by*n; return u32; };
  const P=new Float32Array(n*3), N=new Float32Array(n*3), C=new Float32Array(n*3), mask=new Uint8Array(n); let c,i;
  for(let k=0;k<3;k++){ c=col(2); for(i=0;i<n;i++) P[i*3+k]=d.lo[k]+c[i]/16383*d.sc[k]; }
  for(let k=0;k<2;k++){ c=col(1); for(i=0;i<n;i++) N[i*3+k]=c[i]/63-1; } for(i=0;i<n;i++){ let x=N[i*3],y=N[i*3+1]; const z=1-Math.abs(x)-Math.abs(y), t=Math.max(-z,0); x+=x>=0?-t:t; y+=y>=0?-t:t; const l=Math.hypot(x,y,z)||1; N[i*3]=x/l; N[i*3+1]=y/l; N[i*3+2]=z/l; }
  for(let k=0;k<4;k++){ c=col(1); if(k<3) for(i=0;i<n;i++) C[i*3+k]=lin[Math.round(c[i]/127*255)]; else for(i=0;i<n;i++) mask[i]=c[i]; }
  if(d.uv){ const U=new Float32Array(n*2), m=2**d.ub-1; for(let k=0;k<2;k++){ c=col(2); for(i=0;i<n;i++) U[i*2+k]=d.uv[k]+c[i]/m*d.uv[k+2]; } g.setAttribute('uv',new T.BufferAttribute(U,2)); }
  if(d.skin){ const J=new Uint8Array(n*4), W=new Uint8Array(n*4); for(let k=0;k<4;k++){ c=col(1); for(i=0;i<n;i++) J[i*4+k]=c[i]; } W.fill(0); for(i=0;i<n;i++) W[i*4]=255; for(let k=1;k<4;k++){ c=col(1); for(i=0;i<n;i++){ const w=Math.min(W[i*4],Math.round(c[i]/31*255)); W[i*4+k]=w; W[i*4]-=w; } } g.setAttribute('skinIndex',new T.BufferAttribute(J,4)); g.setAttribute('skinWeight',new T.BufferAttribute(W,4,true)); }
  g.setAttribute('normal',new T.BufferAttribute(N,3)); g.setAttribute('color',new T.BufferAttribute(C,3)); g.setIndex(new T.BufferAttribute(idx,1)); g.setAttribute('position',new T.BufferAttribute(P,3)); q.mask=mask; q.then.splice(0).forEach(f=>f()); return at; }
const files={}, ready={}; let need=0, have={};
function open(name,rank=0,say) { const f=IX.m[name][0], near=typeof rank==='function'?rank:()=>rank; stub(name); if(!ready[name]) { const wore=ready[name]=(files[f]=files[f]||add(near,async()=>{ const j=JSON.parse(await (await get(base+'m/'+f+'.json'+ver,n=>{ have[f]=n; files[f].say&&files[f].say(); })).text()); have[f]=IX.size[f]; files[f].say&&files[f].say(); for(const k in j.t) thumb(k,j.t[k]); return j.m; },rank===0)).then(async m=>{ const B=await inflate(m[name]); let at=0; for(const q of parts[name]) if(!q.of) at=fill(q,B,at); opt.onRelief&&opt.onRelief(name); });
    wore.catch(()=>{ delete ready[name]; delete files[f]; }); for(const q of parts[name]) if(q.d&&q.d.uv) { const was=parts_[q.name]; parts_[q.name]=was?()=>Math.min(was(),near()):near; picture(q.name,()=>3+parts_[q.name]()); if(q.fur) height(q.name); } }
  if(say) files[f].say=say; return ready[name]; }
// waits for the shapes; pictures keep arriving afterwards
async function load(names,say) { names=[...new Set(names)]; const fs=[...new Set(names.map(n=>IX.m[n][0]))], all=fs.reduce((a,f)=>a+IX.size[f],0), tell=say&&(()=>say(Math.min(1,fs.reduce((a,f)=>a+(have[f]||0),0)/all))); await Promise.all(names.map(n=>open(n,0,tell))); say&&say(1); }
const piles={}, hmap={}, tall=new Set();
function height(n) { if(tall.has(n)) return; tall.add(n); add(()=>8+parts_[n](),async()=>swap(hmap[n],await scaled(n+'_h',Math.min(1024,opt.relief||1024)))).catch(()=>{}); }
function pile(n,k,[len,lean]) { const m=opt.material(n,tex(n),relief(n),0), was=m.onBeforeCompile, key=m.customProgramCacheKey?.bind(m); let h=hmap[n]; if(!h){ const c=document.createElement('canvas'); c.width=c.height=1; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,1,1); h=hmap[n]=new T.CanvasTexture(c); h.wrapS=h.wrapT=T.RepeatWrapping; h.anisotropy=4;
    }
  m.side=T.FrontSide; m.customProgramCacheKey=()=>(key?key():'')+'pile';
  m.onBeforeCompile=(s,r)=>{ was&&was.call(m,s,r); s.uniforms.pH={value:h}; s.uniforms.pK={value:k}; s.uniforms.pL={value:new T.Vector2(len,lean)};
    s.vertexShader='uniform float pK;uniform vec2 pL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 pn=normalize(objectNormal),pg=vec3(0.,-1.,0.)+pn*pn.y;transformed+=(pn*pK*(1.-.25*pL.y*pK)+pg*pL.y*pK*pK)*pL.x;}');
    s.fragmentShader='uniform sampler2D pH;uniform float pK;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(pK>0.&&texture2D(pH,vMapUv).r<pK*.97)discard;diffuseColor.rgb*=mix(.5,1.16,pow(pK,.7));'); }; return m; }
// recolours parts marked in the mask: 1 coat, 2 mane, 3 socks
function tint(q,cols) { const g=new T.BufferGeometry(), s=q.geo, L=cols.map(h=>h&&new T.Color(h)); g.boundingBox=s.boundingBox; g.boundingSphere=s.boundingSphere; const go=()=>{ const c=s.attributes.color.array.slice(), mask=q.mask; for(let i=0;i<mask.length;i++){ const k=L[mask[i]-1]; if(k){ c[i*3]*=k.r; c[i*3+1]*=k.g; c[i*3+2]*=k.b; } } for(const n in s.attributes) if(n!=='color'&&n!=='position') g.setAttribute(n,s.attributes[n]); g.setAttribute('color',new T.BufferAttribute(c,3)); g.setIndex(s.index); g.setAttribute('position',s.attributes.position); }; q.mask?go():q.then.push(go); return g; }
function make(name,o={}) { const G=new T.Group(); G.bones={}; const tinted=new Map(); let sk=null; for(const q of parts[name]) { let geo=q.geo; if(o.tint){ geo=tinted.get(q.geo); if(!geo) tinted.set(q.geo,geo=tint(q.of||q,o.tint)); } const  mat=(o.mats&&o.mats[q.name])||q.mat; let m;
    if(q.bones){ m=new T.SkinnedMesh(geo,mat); if(!sk){ const B={}; q.bones.forEach(([n,p,par])=>{ const b=B[n]=new T.Bone(); b.name=n; b.w=p; const r=par?B[par].w:[0,0,0]; b.position.set(p[0]-r[0],p[1]-r[1],p[2]-r[2]); (par?B[par]:G).add(b); }); G.bones=B; G.updateMatrixWorld(true); sk=new T.Skeleton(Object.values(B)); } m.bind(sk,new T.Matrix4()); m.frustumCulled=false; m.boundingSphere=geo.boundingSphere.clone(); m.boundingBox=geo.boundingBox.clone(); }
    else m=new T.Mesh(geo,mat); m.castShadow=o.cast!==false&&!q.shell; if(q.shell&&opt.shellLayer) m.layers.set(opt.shellLayer); m.receiveShadow=true; G.add(m); } return G; }
// raises the traveller's right arm and waves, palm to whoever he is facing: k 0..1, t seconds
const I=new T.Quaternion(), Qa=new T.Quaternion(), Qf=new T.Quaternion(), Qh=new T.Quaternion(), Eu=new T.Euler(), v0=new T.Vector3(-.317,-.455,-.832).normalize(), v1=new T.Vector3(), hD=new T.Vector3(), hU=new T.Vector3(), hT=new T.Vector3(), M4=new T.Matrix4();
const hand=(d,u)=>{ hD.copy(d).normalize(); hU.copy(u).addScaledVector(hD,-u.dot(hD)).normalize(); hT.crossVectors(hU,hD); return new T.Quaternion().setFromRotationMatrix(M4.makeBasis(hT,hU,hD)); }, rest=hand(new T.Vector3(-.36,-.47,-.8),new T.Vector3(.25,.9,-.35)).invert(), wd=new T.Vector3(), wu=new T.Vector3();
function wave(b,k,t) { const A=1.2, w=Math.sin(t*8), lag=Math.sin(t*8-.7); b.armR.rotation.set(-.1*k,0,A*k); Qa.setFromEuler(Eu.set(-.1,0,A));
  const f=.1+w*.24; v1.set(Math.sin(f),Math.cos(f),-.16).normalize().applyQuaternion(Qf.copy(Qa).invert()); Qf.setFromUnitVectors(v0,v1); b.foreR.quaternion.copy(I).slerp(Qf,k);
  if(b.handR) { const g=.06+lag*.42; Qh.copy(Qa).multiply(Qf).invert().multiply(hand(wd.set(Math.sin(g),Math.cos(g),-.1),wu.set(0,.1,1))).multiply(rest); b.handR.quaternion.copy(I).slerp(Qh,k); } }
return { cut, mat:n=>{ if(!mats[n]&&n in IX.avg){ matOf({ mat:n, uv:1 }); parts_[n]=parts_[n]||(()=>0); picture(n,()=>3); } return mats[n]; }, wave, relief, sharpen, open, stub, make, parts, texture, load, pause(v){ paused=v; pump(); }, hold(v){ held=v; pump(); }, get left(){ return jobs.length+busy; } };
};

// Mountains. ridge: sharp crests with spurs running off them. The material then works out, pixel by pixel,
// which way each slope drains, cuts gullies along that line, lays rock in beds and leaves snow only where it can hold.
// Ground colour carries c.mt = [rock colour, how rocky 0..1, height of the snow line]
window.Mount = { ridge:(noise,o=6,e=.0025)=>(x,y)=>{ const u=noise(x*1.3+31,y*1.3+7)-.5, v=noise(x*1.3-11,y*1.3+23)-.5; x+=u*.8; y+=v*.8; let s=0,a=1,w=1; for(let i=0;i<o;i++){ const q=noise(x,y)*2-1; let n=1-Math.sqrt(q*q+e); n=n*n*(.55+.45*n)*w; w=Math.min(1,n*1.8+.12); s+=n*a; a*=.52; const t=x*1.62-y*1.22+5.3; y=x*1.22+y*1.62+3.1; x=t; } return .33+(6-o)*.018+.385*s; },
 attr(T,g,C) { const n=C.length, r=new Uint8Array(n*4), s=new Float32Array(n), b=v=>Math.max(0,Math.min(255,Math.round((v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055)*255))); for(let i=0;i<n;i++){ const m=C[i]; if(!m){ s[i]=1e4; continue; } r[i*4]=b(m[0].r); r[i*4+1]=b(m[0].g); r[i*4+2]=b(m[0].b); r[i*4+3]=Math.max(0,Math.min(255,m[1]*255)); s[i]=m[2]; } g.setAttribute('rk',new T.BufferAttribute(r,4,true)); g.setAttribute('sl',new T.BufferAttribute(s,1)); },
 vert:'attribute vec4 rk;attribute float sl;varying vec4 vRk;varying float vSl;\n', vmain:'vRk=vec4(pow(rk.rgb,vec3(2.2)),rk.a);vSl=sl;',
 frag:`varying vec4 vRk;varying float vSl;vec3 mG;float mK,mS;
vec2 mh2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
vec3 gully(vec2 p,vec2 dir){vec2 i=floor(p),f=fract(p);vec3 s=vec3(0.);float wt=0.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(a,b);vec2 q=o+mh2(i+o)*.8-f+.1;float w=exp(-dot(q,q)*2.6);float m=dot(q,dir)*6.2832;s+=vec3(cos(m),sin(m)*dir)*w;wt+=w;}return s/wt;}
`,
 color:(lite,hold=0)=>`mG=vec3(0.);mK=0.;mS=0.;if(vRk.a>.004){vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix);float ds=length(vW-cameraPosition);vec2 dn=wn.xz/max(wn.y,.2);float st=length(dn);vec2 ac=vec2(-dn.y,dn.x)/max(st,.05)*smoothstep(.12,.7,st);
 float big=vn(vW.xz*.045+3.),mid=vn(vW.xz*.31);
 vec3 e1=gully(vW.xz*.075,ac*.95);vec3 e2=gully(vW.xz*.23+e1.x*.35,ac*.95-e1.zy*vec2(-.16,.16));float f2=1.-smoothstep(120.,260.,ds);${lite?'vec3 e3=vec3(0.);float f3=0.;':'float f3=1.-smoothstep(45.,130.,ds);vec3 e3=f3>0.?gully(vW.xz*.66+e2.x*.3,ac*.95-e2.zy*vec2(-.2,.2)):vec3(0.);'}
 float cut=e1.x*.55+e2.x*.32*f2+e3.x*.2*f3;
 mK=smoothstep(.36,.62,vRk.a+(st-.55)*.3+(mid-.5)*.34+cut*.12);
 float bed=vW.y*.15+dot(vW.xz,vec2(.055,-.035))+vn(vW.xz*.05+5.)*2.4+vn(vW.xz*.22)*.55+vn(vW.xz*.9+vW.y*.5)*.14+cut*.12;float bp=smoothstep(.42,.7,vn(vW.xz*.035+vW.y*.02+9.));float bf=fract(bed),bi=floor(bed);float hb=fract(sin(bi*12.9898)*43758.5);float lod=1.-smoothstep(.25,.9,fwidth(bed));
 vec3 rc=vRk.rgb*(.8+.42*big)*mix(vec3(1.),mix(vec3(1.12,1.,.88),vec3(.84,.92,1.08),hb),.5*bp+.12);rc*=mix(1.,mix(.8,1.06,smoothstep(0.,.22,bf))*(.9+.2*hb),bp*lod*smoothstep(.35,.9,st));rc*=.7+.58*smoothstep(-.75,.7,cut);rc*=.9+.2*vn(vec2(vW.x+vW.z*.7,vW.z-vW.x*.7+vW.y*2.)*1.1);
 float scree=smoothstep(.2,.75,-cut)*smoothstep(1.25,.5,st);rc=mix(rc,vRk.rgb*1.28+.03,scree*.5);
 mS=smoothstep(-2.5,3.5,vW.y-vSl+(big-.5)*15.+(mid-.5)*5.-cut*4.5)*smoothstep(${(1.62+hold).toFixed(2)},${(.95+hold).toFixed(2)},st+cut*.55-smoothstep(4.,34.,vW.y-vSl)*.5);
 diffuseColor.rgb=mix(mBase,rc,mK);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.955,1.)*(.93+.07*smoothstep(-.6,.6,cut)),mS);mK=max(mK,mS);
 mG=vec3(e1.yz*1.25+e2.yz*.95*f2+e3.yz*.6*f3,0.)*mK*mix(1.,.55,mS);}`,
 normal:'if(mK>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix);wn=normalize(wn+vec3(mG.x,0.,mG.y)*wn.y);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}' };

// Picks picture sharpness from real frame times. A phone capped at 30 frames a second is not a slow phone:
// a step down is kept only when it truly makes frames faster, and never goes below the first level.
window.Pace = (levels, start, slow, apply) => { const R=window.devicePixelRatio||1, seen={}; levels=levels.map(l=>({...l,d:Math.min(l.d,R)})).filter(l=>!seen[l.d+'/'+l.m]&&(seen[l.d+'/'+l.m]=1)); let i=Math.min(start,levels.length-1), n=[], skip=30, was=0, dir=0, noDown=false, noUp=false, calm=0;
  const set=k=>{ i=k; n=[]; skip=14; calm=0; apply(levels[i]); };
  return { get level(){ return levels[i]; }, tick(ms) { if(ms>400||ms<=0){ skip=8; return; } if(skip-->0) return; n.push(ms); if(n.length<40) return; const m=n.sort((a,b)=>a-b)[20]; n=[];
    if(dir<0){ dir=0; if(m>was*.9){ noDown=true; set(i+1); return; } } else if(dir>0){ dir=0; if(m>21){ noUp=true; set(i-1); return; } }
    if(m>slow&&i>0&&!noDown){ was=m; dir=-1; noUp=true; set(i-1); } else if(m<18.5&&i<levels.length-1&&!noUp){ if(++calm>2){ dir=1; set(i+1); } } else calm=0; } }; };

// Ground. Grey photographs of real sand, grass and rock laid over the painted terrain, with their own fine relief close to the eye
window.Ground = (()=>{ const u={ gS:{value:null}, gG:{value:null}, gR:{value:null} }; let on=false;
function use(T,s) { if(!on){ on=true; const px=()=>{ const t=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1); t.needsUpdate=true; return t; }; for(const k in u) u[k].value=px();
    const go=()=>[['gS','sand'],['gG','grass'],['gR','rock']].forEach(([k,n])=>{ const i=new Image(); i.onload=()=>{ const t=new T.Texture(i); t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=8; t.needsUpdate=true; u[k].value=t; }; i.src='t/gd_'+n+'.webp'+(window.KIT.v?'?v='+window.KIT.v:''); });
    window.__shot?go():setTimeout(go,1800); }
  Object.assign(s.uniforms,u); }
return { use,
  frag:'uniform sampler2D gS,gG,gR;float gd2(sampler2D t,vec2 p){return (texture2D(t,p*.19).r-.5)+(texture2D(t,p.yx*vec2(.053,-.053)+.31).r-.5)*.8;}float gGw,gRw,gMh;vec3 gN,gB;float gtr(vec3 p,float k){p*=k;return texture2D(gR,p.zy).r*gB.x+texture2D(gR,p.xz).r*gB.y+texture2D(gR,p.xy).r*gB.z-.5;}',
  color:(k,mt,lite)=>`{gN=inverseTransformDirection(normalize(vNormal),viewMatrix);gGw=smoothstep(-.03,.05,diffuseColor.g-diffuseColor.r);gRw=1.-smoothstep(.6,.82,abs(gN.y));float a=mix(gd2(gS,vW.xz),gd2(gG,vW.xz),gGw);gB=abs(gN);gB*=gB;gB/=gB.x+gB.y+gB.z;float r=0.;gMh=0.;float d=length(vW-cameraPosition);${mt?`if(mK>.01){gRw=max(gRw,mK);gMh=gtr(vW,.021)*1.25+gtr(vW+7.,.0058)*.9;float m=gMh*(1.-smoothstep(500.,1400.,d)*.6);diffuseColor.rgb*=1.+m*1.9*mix(.6*mK,.16,mS);a*=1.-mK;}`:''}if(gRw>.01&&d<140.)r=gtr(vW,.13)${lite?'':'+gtr(vW.zxy,.041)*.8'};diffuseColor.rgb*=1.+mix(a,r,gRw)*${k.toFixed(2)}*mix(1.,.45,smoothstep(20.,160.,d))${mt?'*(1.-mS*.75)':''};}`,
  // the same photograph as relief on the rock faces
  rock:`if(mK>.01){float d=length(vW-cameraPosition),q=(1.-smoothstep(130.,330.,d))*mK*mix(1.,.3,mS);if(q>.02){const float e=.3;float h=gtr(vW,.021);vec3 gr=vec3(gtr(vW+vec3(e,0.,0.),.021)-h,gtr(vW+vec3(0.,e,0.),.021)-h,gtr(vW+vec3(0.,0.,e),.021)-h)/e*1.5*q;vec3 n0=inverseTransformDirection(normal,viewMatrix);n0=normalize(n0-(gr-n0*dot(gr,n0)));normal=normalize((viewMatrix*vec4(n0,0.)).xyz);}}`,
  normal:k=>`{float d=length(vW-cameraPosition),nf=(1.-smoothstep(14.,60.,d))*(1.-gRw);if(nf>0.){vec2 p=vW.xz*.19;const float e=.0035;vec3 c=vec3(texture2D(gS,p).r,texture2D(gS,p+vec2(e,0.)).r,texture2D(gS,p+vec2(0.,e)).r),g=vec3(texture2D(gG,p).r,texture2D(gG,p+vec2(e,0.)).r,texture2D(gG,p+vec2(0.,e)).r);c=mix(c,g,gGw);normal=normalize(normal-(viewMatrix*vec4(c.y-c.x,0.,c.z-c.x,0.)).xyz*${k.toFixed(2)}*nf);}}` }; })();

// Shine: metal and glaze pick up the sky, the ground and the sun around them. k = 'metal' or how glossy 0..1
window.Shine = k=>`{vec3 sN=inverseTransformDirection(normal,viewMatrix),sV=normalize(cameraPosition-vW),sR=reflect(-sV,sN);float sf=pow(1.-clamp(dot(sN,sV),0.,1.),4.);vec3 sG=mix(uHor*.34,uHor*.16,smoothstep(0.,-.7,sR.y)),sS=mix(uHor*1.15,uTop,smoothstep(.02,.75,sR.y));vec3 sE=mix(sG,sS,smoothstep(-.09,.07,sR.y));float ss=max(dot(sR,uSD),0.);sE+=uSC*(pow(ss,18.)*.55+pow(ss,160.)*2.2);`+(k==='metal'?'outgoingLight=outgoingLight*.42+diffuseColor.rgb*sE*1.25+sE*sf*.35;}':`outgoingLight+=sE*(${(k*.1).toFixed(3)}+sf*${(.12+k*.5).toFixed(3)})*(.35+.65*clamp(dot(diffuseColor.rgb,vec3(1.)),0.,1.));}`);
