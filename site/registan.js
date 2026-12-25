// The Registan on foot: Ulugh Beg (west), Tilya-Kori (north), Sher-Dor (east). Metres, about 0.85 of life size.
window.startRegistan = async function (canvas, cfg) {
const T=THREE, mobile=cfg.mobile, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), mix=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
let seed=11; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };

/* ---------- plan: each madrasa is laid out facing +z, then turned to the square ---------- */
const M={ ub:{ p:[-36,0], ry:Math.PI/2, w:(x,z)=>[-36+z,-x], l:(x,z)=>[-z,x+36], X:15.4, z0:-17, z1:-47.8, aw:6.7, back:-67.8, half:22.4 },
          sd:{ p:[36,0], ry:-Math.PI/2, w:(x,z)=>[36-z,x], l:(x,z)=>[z,36-x], X:15.4, z0:-17, z1:-56.6, aw:6.7, back:-63.6, half:22.4 },
          tk:{ p:[0,-40], ry:0, w:(x,z)=>[x,z-40], l:(x,z)=>[x,z+40], X:24.2, z0:-17, z1:-56.6, aw:5.9, back:-63.6, half:40.6 } };
const walk=[], block=[], rounds=[]; // rectangles you may stand in, rectangles and circles you may not
const rect=(k,x0,x1,z0,z1,to=walk)=>{ const f=k?M[k].w:(x,z)=>[x,z], a=f(x0,z0), b=f(x1,z1); to.push([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]); };
const items={}, put=(m,x,z,ry=0,y=0,s=1,g='x')=>{ ((items[g]=items[g]||{})[m]=items[g][m]||[]).push([x,y,z,ry,s]); };
const place=(k,m,x,z,ry=0,y=0,s=1,g)=>{ const q=M[k].w(x,z); put(m,q[0],q[1],ry+M[k].ry,y,s,g); };
// recess: a five-sided niche as three stacked rectangles; side = which way it opens in the madrasa's own frame
function recess(k,cx,cz,dir,aw,d1,d2,d3,open) { const R=(x0,x1,a,b)=>dir==='f'?rect(k,cx+x0,cx+x1,cz-a,cz-b):dir==='b'?rect(k,cx+x0,cx+x1,cz+a,cz+b):dir==='l'?rect(k,cx-a,cx-b,cz+x0,cz+x1):rect(k,cx+a,cx+b,cz+x0,cz+x1);
  R(-aw+.55,aw-.55,-1.7,d1); R(-aw*.72,aw*.72,d1-.4,d2); R(-aw*.45,aw*.45,d2-.4,d3); if(open) R(-1.65,1.65,d3-.5,open); }
for(const k in M) { const m=M[k], c=(m.z0+m.z1)/2, big=k==='tk';
  place(k,'rg_shell_'+k,0,0); place(k,'rg_portal_'+k,0,0); recess(k,0,0,'f',m.aw,2.6,4.6,6.5,12.5);
  if(big) for(const q of[1,-1]) for(let i=0;i<7;i++){ place(k,'rg_bay',q*(11.8+i*4.4),0); rect(k,q*(11.8+i*4.4)-1.1,q*(11.8+i*4.4)+1.1,.6,-1.4); }
  else for(const q of[1,-1]) place(k,'rg_wing',q*16.6,0);
  const B=(x,z,ry,dir)=>{ const cell=k==='sd'&&dir==='l'&&Math.abs(z-(c-15.4-2.2+4.4))<1; place(k,cell?'rg_bay_open':'rg_bay',x,z,ry,0,1,k); if(dir==='f') rect(k,x-1.1,x+1.1,z-.6,z+1.4); else if(dir==='b') rect(k,x-1.1,x+1.1,z+.6,z-1.4); else if(dir==='l') rect(k,x-1.4,x+.6,z-1.1,z+1.1); else rect(k,x-.6,x+1.4,z-1.1,z+1.1);
    if(cell){ place(k,'rg_cell',x-2.07,z,ry,0,1,k+'r'); rect(k,x-2.6,x-.9,z-.4,z+.4); rect(k,x-6.2,x-2.35,z-1.55,z+1.55); rect(k,x-7.2,x-5.4,z-.1,z+1.9,block); rect(k,x-5.3,x-4.,z-1.15,z+.15,block); m.cell=M[k].w(x-3.2,z+.25); m.cellOut=M[k].w(x+3,z); m.cellIn=M[k].w(x-6,z); m.cellC=M[k].w(x-4.47,z); } };
  const n=Math.round((m.X-6.6)/4.4), s=Math.round(((m.z0-m.z1)/2-6.6)/4.4);
  place(k,'rg_iwan',0,m.z0,Math.PI); place(k,'rg_iwan',0,m.z1); place(k,'rg_iwan',-m.X,c,Math.PI/2); place(k,'rg_iwan',m.X,c,-Math.PI/2);
  for(const q of[1,-1]) for(let i=0;i<n;i++){ const x=q*(8.8+i*4.4); B(x,m.z0,Math.PI,'f'); B(x,m.z1,0,'b'); }
  for(const q of[1,-1]) for(let i=0;i<s;i++){ const z=c+q*(8.8+i*4.4); B(-m.X,z,Math.PI/2,'l'); B(m.X,z,-Math.PI/2,'r'); }
  rect(k,-m.X+.4,m.X-.4,m.z0-.4,m.z1+.4);
  const shut=(x,z,ry)=>place(k,'rg_door',x,z,ry,0,1,k);
  recess(k,0,m.z0,'b',4.5,2.2,3.8,5.2,6.6);
  recess(k,0,m.z1,'f',4.5,2.2,3.8,5.2,k==='ub'?8:0); if(k!=='ub') shut(0,m.z1-5.62,0);
  recess(k,-m.X,c,'l',4.5,2.2,3.8,5.2,big?8.2:0); if(!big) shut(-m.X-5.62,c,Math.PI/2);
  recess(k,m.X,c,'r',4.5,2.2,3.8,5.2,0); shut(m.X+5.62,c,-Math.PI/2);
  for(const q of big?[]:[1,-1]) { place(k,'rg_minaret_tall',q*24.6,-2); const w=m.w(q*24.6,-2); rounds.push([...w,3.6]); if(k==='ub'){ place(k,'rg_minaret_tall',q*24.6,m.back+2); } if(k==='sd') place(k,'rg_dome_rib',q*16.6,-6.2,0,13.3); }
  if(big) for(const q of[1,-1]){ place(k,'rg_minaret_tall',q*43,-1.5,0,0,.6); rounds.push([...m.w(q*43,-1.5),2.3]); place(k,'rg_minaret_tall',q*43,m.back+1,0,0,.6); }
}
const MC=M.tk.w(-38.85,-36.8), HC=M.ub.w(0,-60.7), TOP=M.ub.w(-24.6,-2), TY=26.28;
place('tk','rg_mosque',-38.85,-36.8,Math.PI/2,0,1,'tkr'); place('tk','rg_dome_big',-38.85,-36.8,0,15.6); place('ub','rg_hall',0,-60.7,0,0,1,'ubr'); place('ub','rg_dome_rib',0,-60.7,0,13.8,1.15);
{ const [x,z]=MC; walk.push([x-6.1,z-6.1,x+6.1,z+6.1],[x-7.4,z-3.4,x+6.6,z+3.4],[x-3.4,z-7.4,x+3.4,z+7.4],[x+5.5,z-1.65,x+9.6,z+1.65]); block.push([x-7.4,z-4.2,x-3.1,z-2.4]); rounds.push([x-7.5,z,1.6]); }
{ const [x,z]=HC; walk.push([x-4.6,z-4.6,x+4.6,z+4.6],[x+4,z-1.65,x+8.2,z+1.65],[x-5,z-2.8,x+5,z+2.8]); rounds.push([x-.4,z,.95]); for(const [a,b] of[[-2.5,1.4],[2.5,1.2],[-2.4,-1.9],[2.6,-2]]) rounds.push([x+b,z-a,.95]); }
walk.push([-34.7,-39.2,34.7,30.6],[-60,-39.2,-34,-28.8],[34,-39.2,60,-28.8],[-33,30,33,46.4]);
put('rg_plaza',0,-4); put('rg_steps',0,30);
const tree=(x,z,s)=>{ put('mulberry',x,z,rnd()*6,0,s); rounds.push([x,z,.75]); };
for(const [x,z] of[[-9,-9],[9,-9],[-9,9],[9,9]]) for(const k of['ub','sd']){ const m=M[k], c=(m.z0+m.z1)/2, q=m.w(x,c+z*(k==='sd'?1.4:1)); tree(q[0],q[1],1.55); }
{ const m=M.tk, c=-36.8; for(const a of[1,-1]) for(const b of[1,-1]){ const q=m.w(a*17,c+b*13); tree(q[0],q[1],1.9); } const w=m.w(0,c); put('rg_well',...w); rounds.push([...w,2.9]); }
{ const w=M.sd.w(0,-36.8); put('rg_well',...w); rounds.push([...w,2.9]); }
for(const s of[1,-1]) for(let i=0;i<5;i++){ const z=[-28,-14.5,14.5,25][i]; if(i>3) break; put('rg_lamp',s*28,z); rounds.push([s*28,z,.6]); put('rg_bench',s*31.6,z+(i%2?3:-3)*(i<2?1:-1),-s*Math.PI/2); const b=z+(i%2?3:-3)*(i<2?1:-1); block.push([s*31.6-.8,b-1.5,s*31.6+.8,b+1.5]); }
for(const s of[1,-1]) for(let i=0;i<4;i++){ put('rg_lamp',s*(8+i*7),31.2+ 0,0,.3); }
for(const [k,x,z,r] of[['tk',-20.5,-27.5,.6],['tk',20.5,-27.5,-.6],['tk',20.5,-46,-2.4],['tk',-20.5,-46,2.4],['sd',11.6,-26,-.9],['sd',-11.6,-26,.9]]) { const w=M[k].w(x,z); place(k,'stall',x,z,r+Math.PI*(z<-40?1:0),0,1,k); rounds.push([...w,2.1]); }
for(let i=0;i<(mobile?110:210);i++){ const a=rnd()*6.283, r=112+rnd()*110, x=Math.cos(a)*r, z=-30+Math.sin(a)*r; if(z>20&&Math.abs(x)<50) continue; put(['house_a','house_b','house_c'][i%3],x,z,rnd()*6,-.1,1.6+rnd()*.7); }
for(let i=0;i<(mobile?70:150);i++){ const a=rnd()*6.283, r=100+rnd()*120, x=Math.cos(a)*r*1.15, z=-30+Math.sin(a)*r; if(z>20&&z<60&&Math.abs(x)<36) continue; put('mulberry',x,z,rnd()*6,-.1,2.4+rnd()*1.8); }
for(let i=0;i<14;i++) put('mulberry',-39+i*6,51+(i%2)*3,rnd()*6,2,2.2+rnd()*.6);
const inR=(r,x,z)=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3];
const free=(x,z)=>walk.some(r=>inR(r,x,z))&&!block.some(r=>inR(r,x,z))&&!rounds.some(c=>(x-c[0])**2+(z-c[1])**2<c[2]*c[2]);
const floor=(x,z)=>z>30?clamp((z-30)/7.6,0,1)*2.4:0;

/* ---------- light ---------- */
const R=new T.WebGLRenderer({ canvas, antialias:false, powerPreference:'high-performance', preserveDrawingBuffer:!!cfg.shot }); R.shadowMap.enabled=true; R.shadowMap.autoUpdate=false; R.shadowMap.type=T.PCFSoftShadowMap; R.toneMapping=T.NoToneMapping; R.info.autoReset=false;
let dpr=Math.min(devicePixelRatio||1,mobile?2:1.75);
const S=new T.Scene(), cam=new T.PerspectiveCamera(62,1,.09,700); cam.rotation.order='YXZ';
const sun=new T.DirectionalLight(0xffffff,3), hemi=new T.HemisphereLight(0xffffff,0x888888,1); S.add(sun,sun.target,hemi); sun.castShadow=true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:320}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.06; sun.shadow.radius=2;
const col=h=>new T.Color(h), U={ top:{value:col('#000')}, hor:{value:col('#000')}, sc:{value:col('#000')}, sd:{value:V(0,1,0)}, nt:{value:0}, tm:{value:0} };
const TIMES={ // sun direction, sun, sun power, sky light, ground light, their power, top, horizon, night
 morning:[[.72,.46,.5],'#ffd2a0',3.1,'#bcd4ff','#d9a67a',1.45,'#4f8fdc','#ffdcbc',0], noon:[[-.34,.7,.62],'#fff1d8',3.5,'#cfe4ff','#d8b68a',1.6,'#2f7fe0','#bfe2ff',0],
 sunset:[[-.78,.27,.44],'#ff9d5c',3.5,'#b9a2e8','#c9785e',1.35,'#4a55b8','#ffb27a',.12], night:[[-.4,.75,.5],'#8fa8ff',.42,'#41549c','#3a2c44',.75,'#0a1238','#33408a',1] };
const env={ d:V(), sc:col('#000'), sp:0, a:col('#000'), b:col('#000'), hp:0, top:col('#000'), hor:col('#000'), n:0 }; let want=TIMES[cfg.time||'noon'], shadowDirty=true;
function setEnv(k) { const w=want, t=V(...w[0]).normalize(), L=(c,h)=>c.lerp(col(h),k); if(env.d.distanceTo(t)>.004){ env.d.lerp(t,k).normalize(); shadowDirty=true; } L(env.sc,w[1]); env.sp=mix(env.sp,w[2],k); L(env.a,w[3]); L(env.b,w[4]); env.hp=mix(env.hp,w[5],k); L(env.top,w[6]); L(env.hor,w[7]); env.n=mix(env.n,w[8],k);
  sun.color.copy(env.sc); sun.intensity=env.sp; hemi.color.copy(env.a); hemi.groundColor.copy(env.b); hemi.intensity=env.hp; U.top.value.copy(env.top); U.hor.value.copy(env.hor); U.sc.value.copy(env.sc).multiplyScalar(env.n>.6?.15:1); U.sd.value.copy(env.d); U.nt.value=env.n; }
// rooms: centre, half size, lamp, colour
const SC=M.sd.cellC, rooms=[[[MC[0],7,MC[1]],[8.05,7.05,8.05],[MC[0],6.6,MC[1]],[2.35,1.72,.92]],[[HC[0],6.8,HC[1]],[6.3,6.9,6.3],[HC[0]-.4,5.8,HC[1]],[1.5,1.22,.86]],[[SC[0],1.9,SC[1]],[2.05,1.95,2.5],[SC[0]+.4,2.3,SC[1]-.3],[.98,.76,.5]]];
const roomU={ rc:{value:rooms.map(r=>V(...r[0]))}, rh:{value:rooms.map(r=>V(...r[1]))}, lp:{value:rooms.map(r=>V(...r[2]))}, lc:{value:rooms.map(r=>V(...r[3]))} };
const NOISE='float hh(vec2 p){p=fract(p*vec2(.3183,.3678)+.1);p*=17.;return fract(p.x*p.y*(p.x+p.y));}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}';
function fx(m,o={}) { m.customProgramCacheKey=()=>'rg'+JSON.stringify(o); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uTop:U.top,uHor:U.hor,uSC:U.sc,uSD:U.sd,uN:U.nt,tm:U.tm},roomU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;');
  let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform vec3 uHor,uSC,uSD,uTop,rc[3],rh[3],lp[3],lc[3];uniform float uN,tm;'+NOISE);
  if(o.sand) f=f.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.86+.2*vn(vW.xz*.09)+.1*vn(vW.xz*1.7);');
  if(o.up) f=f.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  if(o.vivid) f=f.replace('#include <map_fragment>','#include <map_fragment>\n{float vl=dot(diffuseColor.rgb,vec3(.25,.6,.15));diffuseColor.rgb=max(mix(vec3(vl),diffuseColor.rgb,1.34),0.)*.96;}');
  f=f.replace('#include <opaque_fragment>',`vec3 wN=inverseTransformDirection(normal,viewMatrix),wV=normalize(cameraPosition-vW);
   {vec3 rf=reflect(-wV,wN);float fr=pow(1.-clamp(dot(wN,wV),0.,1.),4.);vec3 sk=mix(uHor,uTop,smoothstep(0.,.7,rf.y));outgoingLight+=sk*smoothstep(-.15,.3,rf.y)*(${(o.gloss||0).toFixed(3)}*.16+fr*${(.05+(o.gloss||0)*.9).toFixed(3)});}
   ${o.flood?`{float up=exp(-max(vW.y,0.)/10.)*1.25+.3;vec3 c=mix(vec3(1.,.64,.3),vec3(.42,.72,1.),smoothstep(14.,24.,vW.y));float fl=(.5+.5*smoothstep(.5,-.6,wN.y))*mix(1.,.42,smoothstep(.75,.95,wN.y))*(.86+.14*vn(vW.xz*.35+vW.y*.2));outgoingLight+=diffuseColor.rgb*c*up*fl*uN*2.0;}`:''}
   for(int i=0;i<3;i++){vec3 q=abs(vW-rc[i])-rh[i];if(max(q.x,max(q.y,q.z))<0.){vec3 d=lp[i]-vW;float l=length(d);d/=l;float k=max(0.,dot(wN,d)*.62+.38)/(1.+l*l*.012);float sp=pow(max(dot(reflect(-d,wN),wV),0.),24.);float g=smoothstep(.12,.42,diffuseColor.r-diffuseColor.b);
     outgoingLight=diffuseColor.rgb*(lc[i]*k*1.05+lc[i]*.24+uHor*.06)+lc[i]*sp*(.06+g*.5*vec3(1.,.78,.4))+diffuseColor.rgb*g*lc[i]*(.16+.1*sin(vW.x*9.+vW.y*7.+cameraPosition.x*3.+cameraPosition.z*2.));}}
   #include <opaque_fragment>`);
  s.fragmentShader=f.replace('#include <fog_fragment>','{float d=length(vW-cameraPosition);vec3 fv=(vW-cameraPosition)/d;vec3 fc=mix(uHor,uTop,pow(smoothstep(0.,.62,max(fv.y,0.)*.8),.62))+uSC*pow(max(dot(fv,uSD),0.),9.)*.18*(1.-uN);gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,pow(smoothstep(60.,430.,d),1.15));}');
}; return m; }
S.fog=new T.Fog(0xffffff,60,430);
const GL={ rg_pave:.05, rg_plaza:.07, rg_brick:.03, rg_rug:0, wood:.06, rg_marble:.16, rg_stardome:0, rg_goldceil:.02, rg_gold:.03 };
const lampM=new T.MeshBasicMaterial({ color:'#fff' }), skyM=new T.MeshBasicMaterial({ color:'#fff3cf' });
const kit=ModelKit(T,{ relief:mobile?512:1024, anisotropy:mobile?8:12, material:(n,map,nm,gg)=>{ if(n==='lamp') return lampM; if(n==='sky') return skyM;
  const gl=map&&n.startsWith('rg_'), g=gl?(GL[n]??.2):n==='glaze_dome'||n.startsWith('glaze')?.24:n==='metal'?.3:n==='tilework'?.26:map?gg*.12:0, o={ gloss:g, flood:1, ...(/girih|arab|stars|frieze/.test(n)?{ vivid:1 }:{}), ...(n==='leaf'||n==='cut'?{ up:1 }:{}) };
  return fx(new T.MeshPhongMaterial({ map, vertexColors:true, side:T.DoubleSide, shininess:n==='metal'?70:gl||n==='tilework'?48:26, specular:n==='metal'?'#caa24e':new T.Color(g*.8,g*.8,g*.85), normalMap:nm, normalScale:new T.Vector2(1,1).multiplyScalar(n==='rg_gold'||n==='rg_goldceil'?1.2:.9) }),o); } });

/* ---------- build ---------- */
const names=new Set(['yarn','traveller','hat_uz','teapot','bread','melon']); for(const g in items) for(const m in items[g]) names.add(m);
await kit.load([...names],p=>cfg.onProgress&&cfg.onProgress(p*.9));
const groups={}, Q=new T.Quaternion(), M4=new T.Matrix4(), Y=V(0,1,0);
for(const g in items) { const G=groups[g]=new T.Group(); S.add(G); for(const n in items[g]) { const L=items[g][n], far=/house|mulberry/.test(n);
  // split repeated pieces by place so that whole blocks can be skipped when they are off screen
  const cells={}; L.forEach(q=>{ const k=L.length>6?Math.round(q[0]/60)+','+Math.round(q[2]/60):0; (cells[k]=cells[k]||[]).push(q); });
  for(const k in cells) for(const p of kit.parts[n]) { const l=cells[k], m=new T.InstancedMesh(p.geo,p.mat,l.length); l.forEach((q,i)=>m.setMatrixAt(i,M4.compose(V(q[0],q[1],q[2]),Q.setFromAxisAngle(Y,q[3]),V(q[4],q[4],q[4])))); m.computeBoundingSphere(); m.castShadow=!far||n==='mulberry'; m.receiveShadow=true; if(p.mat===lampM||p.mat===skyM) m.castShadow=false; G.add(m); } } }
{ const g=new T.PlaneGeometry(900,900).rotateX(-Math.PI/2), m=new T.Mesh(g,fx(new T.MeshPhongMaterial({ color:'#d3ad7c', shininess:4, specular:'#000' }),{ sand:1 })); m.position.y=-.09; m.receiveShadow=true; S.add(m);
  const pv=await kit.texture('rg_pave'), q=(x0,z0,x1,z1,y=-.02)=>{ const w=x1-x0,d=z1-z0,g=new T.PlaneGeometry(w,d,Math.ceil(w/8),Math.ceil(d/8)).rotateX(-Math.PI/2), u=g.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i,u.getX(i)*w/4,u.getY(i)*d/4); const m=new T.Mesh(g,fx(new T.MeshPhongMaterial({ map:pv, normalMap:kit.relief('rg_pave'), shininess:30, specular:'#1a1712', color:'#f3e6d2' }),{ gloss:.06, flood:1 })); m.position.set((x0+x1)/2,y,(z0+z1)/2); m.receiveShadow=true; S.add(m); };
  q(-36.4,-41,36.4,30); q(-62,-41,-36.4,-26); q(36.4,-41,62,-26); q(-36.4,-26,-34,26,-.03); }
// carpets for sale in the golden courtyard
{ const t=await kit.texture('rg_rug'), m=fx(new T.MeshPhongMaterial({ map:t, normalMap:kit.relief('rg_rug'), shininess:3, specular:'#000', side:T.DoubleSide }),{ flood:1 }), g=new T.PlaneGeometry(1.9,2.9).rotateX(-Math.PI/2); [[-14,-31],[14,-31.5],[14.4,-42.5],[-9,-24],[9,-24]].forEach(([x,z],i)=>{ const w=M.tk.w(x,z), q=new T.Mesh(g,m); q.position.set(w[0],.05,w[1]); q.rotation.y=i*.7; q.receiveShadow=true; S.add(q); }); }
// the traveller has parked his carpet by the tigers
const rider=new T.Group(); { const t=await kit.texture('rg_rug'), g=new T.PlaneGeometry(3,4.4,14,20).rotateX(-Math.PI/2), rm=new T.Mesh(g,fx(new T.MeshPhongMaterial({ map:t, normalMap:kit.relief('rg_rug'), shininess:3, specular:'#000', side:T.DoubleSide }),{ flood:1 })); rm.castShadow=true; rider.add(rm); rider.rug=g; rider.base=g.attributes.position.array.slice();
  const guy=rider.guy=kit.make('traveller'); guy.position.set(0,.06,.3); const hat=kit.make('hat_uz'); rider.add(guy); const hd=guy.bones.head; if(hd){ hat.position.set(0,.56,0); hd.add(hat); } const tp=kit.make('teapot'); tp.scale.setScalar(.45); tp.position.set(.95,.06,-1.2); rider.add(tp); const br=kit.make('bread'); br.position.set(-.8,.08,-1.3); rider.add(br); S.add(rider); rider.position.set(17,1.05,13); rider.rotation.y=.9; rider.scale.setScalar(.86); rounds.push([17,13,2.1]); }

/* ---------- sky ---------- */
const sky=new T.Mesh(new T.SphereGeometry(600,32,20),new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, uniforms:{ top:U.top, hor:U.hor, sc:U.sc, sd:U.sd, nt:U.nt, tm:U.tm }, vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:NOISE+`varying vec3 d;uniform vec3 top,hor,sc,sd;uniform float nt,tm;float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.14+vn(p*8.7)*.08;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y*.8),.62));float q=max(dot(v,sd),0.);c+=sc*(pow(q,9.)*.18+pow(q,90.)*.5)*(1.-nt)+sc*smoothstep(.9994,.9997,q)*5.*(1.-nt);
 if(v.y>.02){vec2 p=v.xz/(v.y+.16)*1.25+tm*.004;float n=fb(p);float a=smoothstep(.5,.78,n)*smoothstep(.02,.2,v.y);float lit=clamp((n-fb(p+sd.xz*.12))*3.+.62,0.,1.);c=mix(c,mix(hor*.72+top*.18,vec3(1.)*.7+sc*.45+hor*.1,lit)*mix(1.,.16,nt),a*mix(.85,.55,nt));
  if(nt>.02){vec3 g=v*150.;vec3 i=floor(g),f=fract(g)-.5;float h=hh(i.xy+i.z*7.3);float s=step(.985,h)*smoothstep(.3,.02,length(f))*(.6+.4*sin(tm*2.+h*900.));c+=vec3(.9,.95,1.)*s*nt*(1.-a);float m=dot(v,normalize(vec3(.42,.5,-.75)));c+=vec3(1.,.95,.82)*(smoothstep(.9990,.9993,m)*1.5+pow(max(m,0.),300.)*.25)*nt;}}
 gl_FragColor=vec4(c,1.);}` })); sky.frustumCulled=false; sky.renderOrder=-1; S.add(sky);

/* ---------- pigeons ---------- */
const PN=mobile?26:44, pig={ list:[], m:[] }; { const pm=fx(new T.MeshPhongMaterial({ vertexColors:true, side:T.DoubleSide, shininess:10, specular:'#222' }),{ flood:1 });
  const paint=(g,c)=>{ const n=g.attributes.position.count,a=new Float32Array(n*3),k=col(c); for(let i=0;i<n;i++) a.set([k.r,k.g,k.b],i*3); g.setAttribute('color',new T.BufferAttribute(a,3)); g.deleteAttribute('uv'); return g.index?g.toNonIndexed():g; }, join=l=>{ const g=new T.BufferGeometry(); for(const k of['position','normal','color']){ const n=l.reduce((s,q)=>s+q.attributes[k].array.length,0), a=new Float32Array(n); let o=0; for(const q of l){ a.set(q.attributes[k].array,o); o+=q.attributes[k].array.length; } g.setAttribute(k,new T.BufferAttribute(a,3)); } return g; };
  const body=join([paint(new T.SphereGeometry(.09,10,8).scale(1,.95,1.75).translate(0,.13,0),'#8d97ad'),paint(new T.SphereGeometry(.052,8,6).translate(0,.255,-.13),'#4c7d86'),paint(new T.ConeGeometry(.018,.05,5).rotateX(-Math.PI/2).translate(0,.25,-.2),'#f0a43a'),paint(new T.BoxGeometry(.1,.015,.16).translate(0,.13,.2),'#4a5066'),paint(new T.BoxGeometry(.012,.08,.012).translate(.03,.03,0),'#e0607a'),paint(new T.BoxGeometry(.012,.08,.012).translate(-.03,.03,0),'#e0607a')]);
  const wing=s=>{ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.09, s*.2,0,-.12, 0,0,.1, s*.2,0,-.12, s*.36,0,.04, 0,0,.1],3)); g.computeVertexNormals(); return paint(g,'#aeb6c8'); };
  for(const g of[body,wing(1),wing(-1)]){ const m=new T.InstancedMesh(g,pm,PN); m.frustumCulled=false; S.add(m); pig.m.push(m); }
  const flock=(cx,cz,n)=>{ for(let i=0;i<n;i++){ const a=rnd()*6.28,r=Math.sqrt(rnd())*4.5; pig.list.push({ x:cx+Math.cos(a)*r, y:0, z:cz+Math.sin(a)*r, a:rnd()*6.28, s:rnd()*9, f:0, cx, cz }); } }; flock(-6,8,Math.floor(PN*.6)); flock(12,-20,PN-Math.floor(PN*.6)); pig.spots=[[-6,8],[12,-20],[-15,-14],[8,18],[-20,20],[22,-6],[0,-26]]; }
const E1=new T.Euler(), P1=V(), S1=V(1,1,1), Q2=new T.Quaternion();
function birds(dt,t,px,pz) { pig.list.forEach((b,i)=>{ if(!b.f){ if(Math.hypot(b.x-px,b.z-pz)<4.6+b.s*.12){ b.f=.001; b.fx=b.x; b.fz=b.z; const flockTo=pig.spots.filter(q=>Math.hypot(q[0]-px,q[1]-pz)>16), q=flockTo[Math.floor((t*.2+b.cx)%flockTo.length+flockTo.length)%flockTo.length]; const a=b.s*2.4,r=Math.sqrt((b.s*1.7)%1)*4.6; b.tx=q[0]+Math.cos(a)*r; b.tz=q[1]+Math.sin(a)*r; b.sw=(i%2?1:-1)*(7+b.s); b.d=5.5+b.s*.35; }
     else { const w=Math.sin(t*.7+b.s*5); if(w>.6){ b.x-=Math.sin(b.a)*dt*.35; b.z-=Math.cos(b.a)*dt*.35; } else if(w<-.9) b.a+=dt*1.6; } }
   let flap=0, pitch=0; if(b.f){ b.f+=dt/b.d; const k=Math.min(1,b.f), e=k*k*(3-2*k), dx=b.tx-b.fx, dz=b.tz-b.fz, l=Math.hypot(dx,dz)||1, sw=Math.sin(k*Math.PI)*b.sw, x=b.fx+dx*e-dz/l*sw, z=b.fz+dz*e+dx/l*sw; if(dt) b.a=Math.atan2(-(x-b.x),-(z-b.z)); b.x=x; b.z=z; b.y=Math.sin(Math.pow(k,.7)*Math.PI)*(8+b.s*.5); flap=Math.sin(t*26+b.s*9)*.95; pitch=k<.4?.25:-.1; if(k>=1){ b.f=0; b.y=0; } }
   const peck=b.f?pitch:Math.max(0,Math.sin(t*2.2+b.s*7))*Math.max(0,Math.sin(t*.9+b.s*3))*-.75; Q.setFromEuler(E1.set(peck,b.a,0,'YXZ')); P1.set(b.x,b.y+floor(b.x,b.z),b.z); pig.m[0].setMatrixAt(i,M4.compose(P1,Q,S1));
   for(const s of[1,-1]){ Q2.setFromEuler(E1.set(peck,b.a,b.f?flap*s:-1.32*s,'YXZ')); const o=V(s*.06,.17,0).applyQuaternion(Q); pig.m[s>0?1:2].setMatrixAt(i,M4.compose(o.add(P1),Q2,b.f?S1:V(.62,1,1))); } }); pig.m.forEach(m=>m.instanceMatrix.needsUpdate=true); }

/* ---------- places and the yarn hunt ---------- */
const w=(k,x,z)=>M[k].w(x,z), at=(p,to,py=0)=>({ x:p[0], z:p[1], yaw:Math.atan2(-(to[0]-p[0]),-(to[1]-p[1])), pitch:py });
const PLACES={ square:at([0,21],[0,-40],.12), steps:at([0,42],[0,-40],.06), ub:at([-14,2],[-36,0],.32), ubin:at(w('ub',3.4,-17.4),w('ub',-3,-48),.13), hall:at([HC[0]+5.4,HC[1]+.6],[HC[0]-5,HC[1]-.3],.1), top:{ x:TOP[0]+2.2, z:TOP[1]-.9, yaw:-.95, pitch:-.2, top:1 }, sd:at([14,-1.5],[36,0],.34), sdin:at(w('sd',2.6,-17.4),w('sd',-5,-57),.13), cell:at(M.sd.cell,M.sd.cellIn,-.14), tk:at([1.5,-14],[0,-40],.24), tkin:at(w('tk',9,-20.5),w('tk',-24,-39),.14), gold:at([MC[0]+6.8,MC[1]+.8],[MC[0]-6,MC[1]-.2],.24) };
const ZONES=[['cell',SC[0],SC[1],2.6],['hall',HC[0],HC[1],7],['gold',MC[0],MC[1],8.6]];
function where(x,z) { if(st.top) return 'top'; for(const [k,a,b,r] of ZONES) if(Math.abs(x-a)<(k==='cell'?1.9:r)&&Math.abs(z-b)<r) return k; for(const k in M){ const [lx,lz]=M[k].l(x,z), m=M[k]; if(Math.abs(lx)<m.half&&lz<-9&&lz>m.back) return k+'in'; if(Math.abs(lx)<(k==='tk'?14:12)&&lz<11&&lz>-9) return k; } return z>34?'steps':'square'; }
const balls=[w('ub',-13.2,-49),[HC[0]+3.4,HC[1]+3.6],[TOP[0]-2,TOP[1]+1.2],[M.sd.cell[0]+.9,M.sd.cell[1]+.5],w('sd',-13.4,-58),w('tk',20,-55.4),[MC[0]+4.6,MC[1]-4.9]].map(([x,z],i)=>{ const m=kit.make('yarn',{ tint:[['#ffd04a','#ff5d7e','#12b5b0','#f0692a','#fff6e6','#8f5bd8','#ffd04a'][i]] }); m.scale.setScalar(.3); m.i=i; m.b=[x,i===2?TY+1:i===3?.5:1.15,z]; m.position.set(...m.b); m.traverse(o=>{ if(o.isMesh){ o.material=o.material.clone(); o.material=fx(new T.MeshPhongMaterial({ vertexColors:true, emissive:'#ffffff', emissiveIntensity:.12, shininess:10, specular:'#222' }),{}); o.castShadow=false; } }); S.add(m); return m; });
if(!free(balls[3].b[0],balls[3].b[2])) balls[3].b[0]=M.sd.cellC[0]-1; 
// fireworks when all seven are found
const FW=mobile?900:1800, fg=new T.BufferGeometry(); { const a=[],b=[]; for(let i=0;i<FW;i++){ const u=rnd()*2-1,q=rnd()*6.283,s=Math.sqrt(1-u*u); a.push(s*Math.cos(q),u,s*Math.sin(q)); b.push(Math.floor(i/(FW/12)),rnd()); } fg.setAttribute('position',new T.Float32BufferAttribute(a,3)); fg.setAttribute('b',new T.Float32BufferAttribute(b,2)); }
const fm=new T.ShaderMaterial({ transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{ t:{value:-1}, px:{value:1} }, vertexShader:'attribute vec2 b;uniform float t,px;varying vec3 c;void main(){float k=t-b.x*.55;float s=sin(b.x*7.3)*.5+.5;vec3 o=vec3((s-.5)*70.,30.+fract(b.x*.37)*18.,-30.-fract(b.x*.61)*30.);float e=1.-exp(-k*2.2);vec3 p=o+position*e*(7.+s*6.)*(.75+.25*b.y)-vec3(0.,k*k*1.6,0.);float a=step(0.,k)*smoothstep(2.6,.3,k);c=mix(vec3(1.,.72,.2),mix(vec3(1.,.25,.42),vec3(.15,.85,.9),step(.5,fract(b.x*.5+.1))),step(.34,fract(b.x*.33)))*a*2.4;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=a>0.?px*(.3+.3*b.y)/-m.z:0.;}', fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.0,d),1.);}' }); const fire=new T.Points(fg,fm); fire.frustumCulled=false; fire.visible=false; S.add(fire);

/* ---------- walking ---------- */
const st={ x:0, z:21, y:0, yaw:0, pitch:.12, vx:0, vz:0, mx:0, my:0, run:0, bob:0, top:0, auto:null, ty:null, eye:1.68 }; const key={}; let zone='';
function go(id) { const p=PLACES[id]; Object.assign(st,{ x:p.x, z:p.z, yaw:p.yaw, pitch:p.pitch, vx:0, vz:0, top:p.top?1:0, auto:null }); st.y=p.top?TY:floor(p.x,p.z); shadowDirty=true; wake(); }
const okTop=(x,z)=>{ const d=Math.hypot(x-TOP[0],z-TOP[1]); return d<2.62; };
const can=(x,z)=>st.top?okTop(x,z):free(x,z);
const TOUR=[[0,12],[18,5],[24,0,36,0,.42,2.2],w('sd',0,-3),w('sd',0,-14),[...w('sd',5,-24),...w('sd',5,-50),.16,1.6],w('sd',6,-40),M.sd.cellOut,[...M.sd.cell,...M.sd.cellIn,-.1,2.6],M.sd.cellOut,w('sd',-7,-36),w('sd',0,-26),w('sd',0,-14),w('sd',0,-2),[14,-8],[2,-18,0,-40,.3,2],w('tk',0,-3),w('tk',0,-14),[...w('tk',2,-24),...w('tk',-24,-34),.2,1.6],w('tk',-8,-34),w('tk',-20,-36.8),[MC[0]+8.5,MC[1]],[MC[0]+4,MC[1],MC[0]-7,MC[1],.2,2],[MC[0]+1,MC[1]+1,MC[0]-3,MC[1],1.25,2.4],[MC[0]+8.5,MC[1]],w('tk',-20,-36.8),w('tk',-6,-29),w('tk',0,-22),w('tk',0,-14),w('tk',0,-2),[-12,-14],[-24,0,-36,0,.42,2],w('ub',0,-3),w('ub',0,-14),[...w('ub',3,-22),...w('ub',-8,-48),.16,1.4],w('ub',0,-44),w('ub',0,-54),[HC[0]+4.6,HC[1],HC[0]-5,HC[1],.12,2.2],[HC[0]+4.4,HC[1]+.4,HC[0]-1,HC[1],1.0,2.4],w('ub',0,-54),w('ub',0,-30),w('ub',0,-14),w('ub',0,-2),[-14,8],[0,24,0,-40,.1,1]];
function tour() { let a=TOUR.map(p=>({ x:p[0], z:p[1], lx:p[2], lz:p[3], lp:p[4]||0, hold:p[5]||0 })); if(st.top||where(st.x,st.z)!=='square') go('square'); st.auto={ pts:a, i:0, h:0, tour:1 }; cfg.onTour&&cfg.onTour(true); wake(); }
const stop=()=>{ if(st.auto){ const was=st.auto.tour; st.auto=null; if(was) cfg.onTour&&cfg.onTour(false); } };
const ang=(a,b)=>{ let d=(b-a)%6.28318; return d>Math.PI?d-6.28318:d<-Math.PI?d+6.28318:d; };
let t=0, got=new Set(cfg.got||[]), fwT=-1; balls.forEach(b=>{ if(got.has(b.i)) b.visible=false; });
function step(dt) { t+=dt; U.tm.value=t; setEnv(1-Math.exp(-dt*1.6));
  let f=(key.w||key.arrowup?1:0)-(key.s||key.arrowdown?1:0)-st.my, s=(key.d?1:0)-(key.a?1:0)+st.mx, turn=(key.arrowleft||key.q?1:0)-(key.arrowright||key.e?1:0); if(f||s||turn) stop(); st.yaw+=turn*dt*1.9;
  let sp=(key.shift||st.run?10.5:5.2)*(st.top?.35:1)*Math.min(1,Math.hypot(f,s)); let tx=0,tz=0; const l=Math.hypot(f,s); if(l>.01){ f/=l; s/=l; tx=(-Math.sin(st.yaw)*f+Math.cos(st.yaw)*s)*sp; tz=(-Math.cos(st.yaw)*f-Math.sin(st.yaw)*s)*sp; }
  const A=st.auto; if(A){ const p=A.pts[A.i], dx=p.x-st.x, dz=p.z-st.z, d=Math.hypot(dx,dz), k=1-Math.exp(-dt*(A.tour?2.1:3)); if(d<(p.hold?.25:A.tour?1.1:.3)||A.h>0||A.stuck>1){ A.stuck=0; if(p.hold&&A.h<p.hold){ A.h+=dt; st.yaw+=ang(st.yaw,Math.atan2(-(p.lx-st.x),-(p.lz-st.z)))*k; st.pitch+=(p.lp-st.pitch)*k; } else { A.h=0; if(++A.i>=A.pts.length) stop(); } }
    else { const v=A.tour?5.4:5.8; tx=dx/d*Math.min(v,d*2.4+.5); tz=dz/d*Math.min(v,d*2.4+.5); if(A.tour){ const look=p.hold&&d<7; st.yaw+=ang(st.yaw,look?Math.atan2(-(p.lx-st.x),-(p.lz-st.z)):Math.atan2(-dx,-dz))*k; st.pitch+=((look?p.lp:.04)-st.pitch)*k; } } }
  const e=1-Math.exp(-dt*9); st.vx+=(tx-st.vx)*e; st.vz+=(tz-st.vz)*e; const nx=st.x+st.vx*dt, nz=st.z+st.vz*dt, ox=st.x, oz=st.z;
  if(can(nx,nz)){ st.x=nx; st.z=nz; } else if(can(nx,st.z)){ st.x=nx; st.vz=0; } else if(can(st.x,nz)){ st.z=nz; st.vx=0; } else if(!can(st.x,st.z)) nudge(); else { // slide round corners and posts
    const v=Math.hypot(st.vx,st.vz)*dt; let ok=0; if(v>1e-4) for(const a of[.5,-.5,.95,-.95,1.3,-1.3]){ const c=Math.cos(a),q=Math.sin(a),x=st.x+(st.vx*c-st.vz*q)*dt*.8,z=st.z+(st.vx*q+st.vz*c)*dt*.8; if(can(x,z)){ st.x=x; st.z=z; ok=1; break; } } if(!ok){ st.vx*=.4; st.vz*=.4; } }
  const mv=Math.hypot(st.x-ox,st.z-oz); if(A){ A.stuck=mv<dt*.4&&!A.h?(A.stuck||0)+dt:0; if(A.stuck>1&&!A.tour) stop(); }
  const fy=st.top?TY:floor(st.x,st.z); st.y+=(fy-st.y)*(1-Math.exp(-dt*12)); st.bob+=mv*1.75; const bob=cfg.still?0:Math.sin(st.bob)*.035*Math.min(1,mv/Math.max(dt,.001)/4);
  cam.position.set(st.x,st.y+st.eye+bob,st.z); cam.rotation.set(st.pitch,st.yaw,0); sky.position.copy(cam.position);
  const z=where(st.x,st.z); if(z!==zone){ zone=z; cfg.onZone&&cfg.onZone(z); }
  const foot=!st.top&&Math.hypot(st.x-TOP[0],st.z-TOP[1])<6.5; if(foot!==st.foot){ st.foot=foot; cfg.onFoot&&cfg.onFoot(foot); }
  // skip courtyards that cannot be seen from here
  const hi=st.top||st.y>2; for(const k in M){ const [lx,lz]=M[k].l(st.x,st.z), inn=lz<-6&&lz>M[k].back-2&&Math.abs(lx)<M[k].half+8, v=hi||inn||(lz>-6&&Math.abs(lx)<3.5+.5*(lz+7)); groups[k].visible=v; if(groups[k+'r']) groups[k+'r'].visible=inn&&lz<-10&&!st.top; }
  { const p=rider.rug.attributes.position, b=rider.base; for(let i=0;i<p.count;i++){ const x=b[i*3],z=b[i*3+2]; p.setY(i,Math.sin(t*2.2+z*1.5)*.05*Math.abs(z)*.6+Math.sin(t*1.7+x*2)*.03); } p.needsUpdate=true; rider.position.y=1.05+Math.sin(t*1.2)*.1; const d=Math.hypot(st.x-17,st.z-13); kit.wave(rider.guy.bones,ss(14,9,d),t); }
  birds(dt,t,st.x,st.z);
  for(const b of balls){ if(!b.visible) continue; b.rotation.set(t*.7,t*1.1+b.i,0); b.position.y=b.b[1]+Math.sin(t*2+b.i)*.1; if(b.fl!=null){ b.fl+=dt*2.2; b.scale.setScalar(.3*Math.max(0,1-b.fl)); b.position.y+=b.fl*1.2; if(b.fl>1) b.visible=false; } else if(Math.hypot(b.b[0]-st.x,b.b[2]-st.z)<1.9&&Math.abs(b.b[1]-st.y)<3){ b.fl=0; got.add(b.i); cfg.onBall&&cfg.onBall(b.i,got); } }
  if(fwT>=0){ fwT+=dt; fm.uniforms.t.value=fwT%9; fire.visible=fwT<40; if(fwT>=40) fwT=-1; }
  lampM.color.setRGB(1,.8,.45).multiplyScalar(zone==='gold'||zone==='hall'||zone==='cell'?2.1:.7+env.n*2.3); skyM.color.setRGB(1,.93,.78).multiplyScalar(1.25-env.n);
  if(!sun.c||Math.hypot(sun.c[0]-st.x,sun.c[1]-st.z)>14||shadowDirty){ sun.c=[Math.round(st.x/4)*4,Math.round(st.z/4)*4]; sun.target.position.set(sun.c[0]-Math.sin(st.yaw)*18,0,sun.c[1]-Math.cos(st.yaw)*18); sun.position.copy(sun.target.position).addScaledVector(env.d,150); R.shadowMap.needsUpdate=true; shadowDirty=false; }
  cfg.onMove&&cfg.onMove(st.x,st.z,st.yaw); }
function nudge() { for(let r=.2;r<9;r+=.3) for(let a=0;a<6.28;a+=.4) if(can(st.x+Math.cos(a)*r,st.z+Math.sin(a)*r)){ st.x+=Math.cos(a)*r; st.z+=Math.sin(a)*r; return; } }

/* ---------- picture finishing ---------- */
const HF={ type:T.HalfFloatType, minFilter:T.LinearFilter, magFilter:T.LinearFilter }, rt=new T.WebGLRenderTarget(4,4,{...HF,samples:4}), q1=new T.WebGLRenderTarget(4,4,{...HF,depthBuffer:false}), q2=q1.clone(), e1=q1.clone(), e2=q1.clone(), pc=new T.OrthographicCamera(-1,1,1,-1,0,1), pm=new T.Mesh(new T.PlaneGeometry(2,2)), pS=new T.Scene(); pm.frustumCulled=false; pS.add(pm);
const pass=(f,u)=>new T.ShaderMaterial({ uniforms:u, depthTest:false, depthWrite:false, vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader:'varying vec2 v;'+f });
const mB=pass('uniform sampler2D a;uniform vec2 px;void main(){vec3 c=(texture2D(a,v+px*vec2(-1,-1)).rgb+texture2D(a,v+px*vec2(1,-1)).rgb+texture2D(a,v+px*vec2(-1,1)).rgb+texture2D(a,v+px).rgb)*.25;c=min(c,vec3(4.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.5,l),1.);}',{a:{value:null},px:{value:new T.Vector2()}});
const mL=pass('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.227;c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316;c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{a:{value:null},d:{value:new T.Vector2()}});
const mO=pass(`uniform sampler2D a,b,b2;uniform float t,asp;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=texture2D(a,v).rgb+texture2D(b,v).rgb*.24+texture2D(b2,v).rgb*.28;c=mix(c,.72+.28*(1.-exp(-(c-.72)/.28)),step(.72,c));c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.22);vec2 q=(v-.5)*vec2(min(asp,1.2),1.);c*=1.-.16*smoothstep(.45,1.1,length(q)*1.3);c+=(h(v*917.+t)-.5)*.016;gl_FragColor=vec4(c,1.);}`,{a:{value:null},b:{value:null},b2:{value:null},t:U.tm,asp:{value:1}});
const run=(m,to)=>{ pm.material=m; R.setRenderTarget(to); R.render(pS,pc); }, bl=(a,b,n)=>{ mL.uniforms.a.value=a.texture; mL.uniforms.d.value.set(n/a.width,0); run(mL,b); mL.uniforms.a.value=b.texture; mL.uniforms.d.value.set(0,n/b.height); run(mL,a); };
let W=1,Hh=1;
function draw() { R.info.reset(); R.setRenderTarget(rt); R.clear(); R.render(S,cam); mB.uniforms.a.value=rt.texture; mB.uniforms.px.value.set(1/rt.width,1/rt.height); run(mB,q1); bl(q1,q2,1); mL.uniforms.a.value=q1.texture; mL.uniforms.d.value.set(0,0); run(mL,e1); bl(e1,e2,1); bl(e1,e2,2.2); mO.uniforms.a.value=rt.texture; mO.uniforms.b.value=q1.texture; mO.uniforms.b2.value=e1.texture; run(mO,null); }
function resize(w0,h0) { W=w0||innerWidth; Hh=h0||innerHeight; cam.aspect=W/Hh; cam.fov=cam.aspect<.8?76:cam.aspect<1.2?68:62; cam.updateProjectionMatrix(); R.setPixelRatio(dpr); R.setSize(W,Hh,false); const w=Math.max(2,Math.round(W*dpr)), h=Math.max(2,Math.round(Hh*dpr)); rt.setSize(w,h); q1.setSize(w>>2||1,h>>2||1); q2.setSize(w>>2||1,h>>2||1); e1.setSize(w>>4||1,h>>4||1); e2.setSize(w>>4||1,h>>4||1); mO.uniforms.asp.value=cam.aspect; fm.uniforms.px.value=Hh*dpr*1.6; }
let raf=0,last=0,on=true,dead=false; const pace=Pace(mobile?[{d:1.5},{d:2},{d:2.5}]:[{d:1},{d:1.25},{d:1.75},{d:2}],mobile?1:2,mobile?42:30,l=>{ dpr=l.d; resize(W,Hh); }); const wake=()=>{ if(!raf&&on&&!dead&&!cfg.shot){ last=performance.now(); raf=requestAnimationFrame(loop); } };
function loop(now) { raf=0; if(dead||!on) return; const real=now-last, dt=clamp(real/1000,0,.05); last=now; step(dt); draw(); pace.tick(real); raf=requestAnimationFrame(loop); }
canvas.addEventListener('webglcontextlost',()=>{ dead=true; cfg.onLost&&cfg.onLost(); }); addEventListener('resize',()=>{ resize(); wake(); }); document.addEventListener('visibilitychange',()=>{ on=!document.hidden; wake(); });
const ray=new T.Raycaster(), gp=new T.Plane(V(0,1,0),0), hit=V();
setEnv(1); resize(); go('square'); step(0); await new Promise(r=>setTimeout(r,0)); for(const k in groups) groups[k].visible=true; R.compile(S,cam); step(0); draw(); cfg.onProgress&&cfg.onProgress(1); wake(); cfg.shot?await kit.sharpen():setTimeout(kit.sharpen,600);
return { setDpr(d){ dpr=d; resize(W,Hh); }, go, tour, stop, layout:items, key, st, free, places:PLACES, balls, info:()=>({...R.info.render,dpr}),
  look(dx,dy){ st.yaw+=dx; st.pitch=clamp(st.pitch+dy,-1.35,1.45); if(st.auto&&st.auto.tour) stop(); }, move(x,y){ st.mx=x; st.my=y; if(x||y) stop(); },
  time(k){ want=TIMES[k]; wake(); }, fireworks(){ fwT=0; },
  walkTo(px,py){ ray.setFromCamera({ x:px/W*2-1, y:1-py/Hh*2 },cam); gp.constant=-st.y; const p=ray.ray.intersectPlane(gp,hit); if(!p||p.distanceTo(cam.position)>60) return null; stop(); st.auto={ pts:[{ x:p.x, z:p.z, hold:0 }], i:0, h:0 }; return [p.x,p.z]; },
  tick(dt,n=1){ for(let i=0;i<n;i++) step(dt); }, shot(o={}){ if(o.w){ dpr=1; resize(o.w,o.h); } if(o.time){ want=TIMES[o.time]; setEnv(1); } if(o.go) go(o.go); Object.assign(st,o.st||{}); if(o.st&&o.st.top) st.y=TY; step(o.dt??0); if(o.cam){ cam.position.set(...o.cam); cam.lookAt(...o.at); sky.position.copy(cam.position); for(const k in groups) groups[k].visible=true; } shadowDirty=true; draw(); return canvas.toDataURL('image/jpeg',o.q||.84); } };
};
