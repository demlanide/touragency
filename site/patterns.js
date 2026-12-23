// Woven patterns: every motif is drawn on a 40×40 grid and turned into knots.
// The same knots feed the 3D carpet, the map, the cards and the loom.
{
const N = 40;
const C = {
  kz: { base:'#0d8fb3', pal:['#0d8fb3','#ffd04a','#fff6e6','#0a4a63','#e8503a'] },
  kg: { base:'#c9182b', pal:['#c9182b','#fff6e6','#1d1a2b','#ffb02e','#6f0d1c'] },
  uz: { base:'#f6b021', pal:['#f6b021','#1d3fb0','#fff6e6','#c81f6d','#0f9e98'] },
  tj: { base:'#0c6a4c', pal:['#0c6a4c','#ff5d7e','#fff6e6','#ffc02e','#07382c'] },
  tm: { base:'#7a1024', pal:['#7a1024','#fff0df','#1a1c46','#f0692a','#4b0715'] },
};
const poly = (g, c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x,y],i)=> i ? g.lineTo(x,y) : g.moveTo(x,y)); g.closePath(); g.fill(); };
const dia = (g, c, x, y, r, ry=r) => poly(g, c, [[x,y-ry],[x+r,y],[x,y+ry],[x-r,y]]);
const four = (g, f) => { for (const sx of [1,-1]) for (const sy of [1,-1]) { g.save(); g.translate(20,20); g.scale(sx,sy); f(g); g.restore(); } };
const curl = (g, c, w, x, y, r, a0, a1, ccw) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x,y,r,a0,a1,ccw); g.stroke(); };
const draw = {
  // koshkar muyiz, ram's horns
  kz(g,p){ dia(g,p[3],0,0,9);dia(g,p[3],40,0,9);dia(g,p[3],0,40,9);dia(g,p[3],40,40,9);
    dia(g,p[4],0,0,5);dia(g,p[4],40,0,5);dia(g,p[4],0,40,5);dia(g,p[4],40,40,5);
    four(g,g=>{ g.fillStyle=p[1]; g.fillRect(0,0,2,17); g.fillRect(0,0,17,2);
      curl(g,p[1],3,7,11,5,Math.PI,Math.PI*2.55); curl(g,p[1],3,11,7,5,-Math.PI/2,-Math.PI*2.05,true); });
    dia(g,p[2],20,20,6);dia(g,p[4],20,20,3); },
  // shyrdak: bold felt applique, ground and figure trade places
  kg(g,p){ g.fillStyle=p[1]; g.beginPath(); g.moveTo(20,0);g.lineTo(40,20);g.lineTo(20,40);g.lineTo(0,20);g.fill();
    four(g,g=>{ g.fillStyle=p[0]; g.beginPath(); g.arc(8,4,4.4,0,7); g.fill(); g.beginPath(); g.arc(4,9,3.6,0,7); g.fill(); g.fillStyle=p[1]; g.beginPath(); g.arc(8,4,1.7,0,7); g.fill();
      g.fillStyle=p[2]; g.beginPath(); g.arc(20,20,7,0,7); g.fill(); g.fillStyle=p[3]; g.beginPath(); g.arc(20,20,3.4,0,7); g.fill();
      g.fillStyle=p[1]; g.beginPath(); g.arc(17,12,2,0,7); g.fill(); });
    dia(g,p[2],20,20,5);dia(g,p[3],20,20,2.4); },
  // ikat: diamonds with drifting edges
  uz(g,p){ const j=[0,2,-1,1,-2,1,0,-1,2,0]; const ik=(c,r)=>{ g.fillStyle=c; for(let y=0;y<40;y++){ const w=(1-Math.abs(y-19.5)/20)*r*1.05 + j[(y*7)%10]*.8; if(w>0) g.fillRect(20-w,y,w*2,1);} };
    ik(p[1],19);ik(p[2],14);ik(p[3],10.5);ik(p[0],6);ik(p[1],3);
    for (const x of [0,40]) for(let y=0;y<40;y++){ const d=Math.min(y,40-y), w=(1-d/11)*6+j[(y*3)%10]*.5; if(d<11&&w>0){ g.fillStyle=d<5?p[2]:p[4]; g.fillRect(x-w,y,w*2,1);} } },
  // chakan: embroidered flowers
  tj(g,p){ const fl=(x,y,r,a,b)=>{ g.fillStyle=a; for(let i=0;i<8;i++){ const t=i*Math.PI/4; g.beginPath(); g.arc(x+Math.cos(t)*r*.66,y+Math.sin(t)*r*.66,r*.36,0,7); g.fill(); } g.fillStyle=b; g.beginPath(); g.arc(x,y,r*.5,0,7); g.fill(); g.fillStyle=p[4]; g.beginPath(); g.arc(x,y,r*.2,0,7); g.fill(); };
    for(const [x,y] of [[20,0],[20,40],[0,20],[40,20]]){ dia(g,p[3],x,y,4.5); dia(g,p[2],x,y,2); }
    fl(20,20,14,p[1],p[2]); for(const [x,y] of [[0,0],[40,0],[0,40],[40,40]]) fl(x,y,8.5,p[2],p[3]); },
  // gul: a quartered octagon
  tm(g,p){ const oct=(c,rx,ry,k)=>poly(g,c,[[20-rx+k,20-ry],[20+rx-k,20-ry],[20+rx,20-ry+k],[20+rx,20+ry-k],[20+rx-k,20+ry],[20-rx+k,20+ry],[20-rx,20+ry-k],[20-rx,20-ry+k]]);
    oct(p[1],18,14,7);oct(p[2],16.5,12.5,6.5);
    g.save(); g.beginPath(); g.rect(20,0,20,20); g.rect(0,20,20,20); g.clip(); oct(p[3],16.5,12.5,6.5); g.restore();
    oct(p[1],8,6,3);oct(p[0],6.5,4.5,2.5);dia(g,p[1],20,20,3,3);
    four(g,g=>{ g.fillStyle=p[1]; g.fillRect(10,4,3,2); g.fillRect(11,3,1,4); g.fillRect(3,8.5,4,2); });
    for(const [x,y] of [[0,0],[40,0],[0,40],[40,40]]){ dia(g,p[3],x,y,5,4); dia(g,p[1],x,y,2.4,2); } },
};
const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
const tiles = {};
for (const k in C) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d', { willReadFrequently:true }), pal = C[k].pal.map(hex);
  g.fillStyle = C[k].pal[0]; g.fillRect(0,0,N,N); draw[k](g, C[k].pal);
  const im = g.getImageData(0,0,N,N), d = im.data, m = [];
  for (let i=0;i<N*N;i++) { let b=0, bd=1e9; pal.forEach((c,j)=>{ const e=(c[0]-d[i*4])**2+(c[1]-d[i*4+1])**2+(c[2]-d[i*4+2])**2; if(e<bd){bd=e;b=j;} }); m.push(b); }
  tiles[k] = m;
}
const knot = (g, x, y, s, c, r, i) => { const v = ((i*7919)%13)/13; g.fillStyle = c; g.fillRect(x,y,s+.4,s+.4); if (s>2) { g.fillStyle = `rgba(0,0,0,${.05+v*.09})`; g.fillRect(x,y+s*.72,s,s*.28); g.fillStyle = `rgba(255,255,255,${v*.13})`; g.fillRect(x,y,s*.8,s*.3); } };
const colour = (k, c, r) => C[k].pal[tiles[k][((r%N+N)%N)*N + ((c%N+N)%N)]];

// Rug: country bands + border + fringe. rows = how many rows are woven so far
function rug(cv, bands, o={}) {
  const cols = o.cols||64, s = cv.width/cols, total = Math.floor(cv.height/s), fr = o.fringe??3, g = cv.getContext('2d');
  const inner = total - fr*2, sum = bands.reduce((a,b)=>a+b.n,0)||1, upto = o.rows??inner; let at = 0;
  const map = []; bands.forEach(b => { const h = b.n/sum*inner; for (let i=0;i<Math.round(at+h)-Math.round(at);i++) map.push([b.k,i]); at += h; });
  g.clearRect(0,0,cv.width,cv.height);
  const from = o.from||0;
  for (let r=from;r<Math.min(inner,upto);r++) { const [k,ri] = map[r]||map[map.length-1]; const p = C[k].pal;
    for (let c=0;c<cols;c++) { const e = Math.min(c,cols-1-c), er = Math.min(r,inner-1-r), m = Math.min(e,er); let col;
      if (m<1) col = p[3]; else if (m<4) { const t=(c+r)%4; col = m===2&&t<2 ? p[2]===C.kg.pal[2]?p[1]:p[2] : p[4]; } else if (m<5) col = p[1];
      else col = colour(k, c-Math.floor(cols/2)+20, ri+(o.shift||0));
      knot(g, c*s, (r+fr)*s, s, col, r, r*cols+c); } }
  g.strokeStyle = '#fff0df'; g.lineWidth = Math.max(1,s*.55); g.lineCap='round';
  if (fr) for (let c=0;c<cols;c+=1.5) { const x=(c+.6)*s, w=((c*13)%5-2)*s*.14; for (const [y0,y1] of [[fr*s,s*.4],[(fr+inner)*s,(total-.4)*s]]) { if (y1>y0&&upto<inner) continue; g.beginPath(); g.moveTo(x,y0); g.quadraticCurveTo(x+w,(y0+y1)/2,x-w,y1); g.stroke(); } }
  return inner;
}
function tile(k, s=4) { const cv=document.createElement('canvas'); cv.width=cv.height=N*s; const g=cv.getContext('2d'); for(let r=0;r<N;r++)for(let c=0;c<N;c++) knot(g,c*s,r*s,s,colour(k,c,r),r,r*N+c); return cv; }
window.WEAVE = { C, N, tiles, rug, tile, colour };
}
