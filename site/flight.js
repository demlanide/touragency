// Ties scrolling to the flight, the clock and the yarn balls
{
const $ = s => document.querySelector(s), sky = $('#sky'), hud = $('#hud'), lands = [...document.querySelectorAll('.land')], hero = $('.hero');
const mobile = matchMedia('(max-width:820px),(pointer:coarse)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const how=$('#how'), hint = mobile ? 'Scroll to fly. Slide a finger sideways to steer and catch yarn.' : 'Scroll to fly. Move the mouse to steer and catch yarn.'; how.textContent = 'Unrolling the carpet…'; how.style.setProperty('--l',0); how.style.setProperty('--lo',1);
let world = null;
const END = 4.47, CLOCK = [[-.35,340],[0,370],[1,540],[2,720],[3,1110],[4,1290],[END,1430]];
const pos = () => { const y = scrollY + innerHeight*.5; const h = hero.offsetHeight; if (y < h) return -.35 + Math.max(0,(y-innerHeight*.5)/(h*.5))*.35*.999;
  for (let i=0;i<5;i++) { const t = lands[i].offsetTop, H = lands[i].offsetHeight; if (y < t+H || i===4) return i + (i===4 ? Math.min(1,Math.max(0,(y-t)/H/.74))*(END-4) : Math.min(1,Math.max(0,(y-t)/H))); } };
const NAME=['Kazakhstan','Kyrgyzstan','Uzbekistan','Tajikistan','Turkmenistan'];
const lag = () => { const e=$('#lag'), k=Math.min(4,Math.max(0,Math.floor(pos()+.15))), show=!!world&&!world.here[k]&&scrollY<$('#book').offsetTop-innerHeight*.75; e.hidden=!show; if(show) e.textContent='Loading '+NAME[k]+'…'; };
const upd = () => { const u = pos(); lag(); $('#pins').classList.toggle('up',scrollY<innerHeight*.3); window.__u = u; world && world.set(u); const past = scrollY > $('#book').offsetTop - innerHeight*.75; hud.classList.toggle('off', past); $('nav').classList.toggle('solid', scrollY > $('#book').offsetTop - 60); 
  let i=0; while (i<CLOCK.length-2 && CLOCK[i+1][0]<u) i++; const [a,b]=CLOCK[i],[c,d]=CLOCK[i+1], m=Math.round((b+(d-b)*Math.min(1,Math.max(0,(u-a)/(c-a))))/5)*5; $('#clock').textContent = `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;
  hud.querySelectorAll('[data-fly]').forEach((b,k)=>{ b.setAttribute('aria-current', Math.floor(Math.max(0,u))===k&&u>=0); b.style.setProperty('--p', Math.min(1,Math.max(0,(u-k)/(k===4?END-4:1)))); }); };
addEventListener('scroll', upd, {passive:true}); addEventListener('resize', upd);
const boot = async () => { try {
  const pins = [[.235,31,11,'Lake Kaindy',45,230],[.62,-40,20,'Baikonur',70,260],[.86,-16,31,'Charyn Canyon',30,190],[1.35,-36,9,'Summer yurts',40,190],[1.6,-20,3,'Song-Kul',30,190],[1.87,-34,16,'Tash Rabat',45,230],[2.29,-50,42,'Kalyan minaret, Bukhara',50,250],[2.6,0,26,'The Registan',55,230],[2.88,-19,11,'Moynaq',40,220],[3.27,30,8,'Ancient Panjakent',45,220],[3.6,15,7,'Pamir Highway',20,150],[3.83,-19,9,'A Pamiri house',35,170],[4.215,-55,15,'Kyz Kala, Merv',45,230],[4.63,33,7,'Carpet weavers',45,190],[4.7,0,3,'Darvaza',30,190]].map(([u,off,y,t,min,max]) => { if(mobile&&Math.abs(off)>20&&t!=='Baikonur') off*=.76; const el=document.createElement('div'); el.className='pin'; el.innerHTML='<span></span>'; el.firstChild.textContent=t; $('#pins').append(el); return {u,off,y,min,max,el}; });
  world = await startWorld(sky, { shot:window.__shot, lean, at:pos, onZone:()=>lag(), onProgress:p=>how.style.setProperty('--l',p), mobile, still, pins, onYarn:i=>Book.yarn(i), onLost(){ sky.classList.remove('on'); } });
  world.got(Book.state.yarn); upd(); sky.classList.add('on'); how.textContent=hint; how.style.setProperty('--lo',0);
  addEventListener('pointermove', e => { if (e.pointerType==='mouse') world.steer(e.clientX/innerWidth*2-1); }, {passive:true});
  let x0=null, base=0, cur=0; addEventListener('touchstart', e=>{ x0=e.touches[0].clientX; base=cur; }, {passive:true}); addEventListener('touchmove', e=>{ if(x0===null) return; cur=Math.min(1,Math.max(-1,base+(e.touches[0].clientX-x0)/innerWidth*3.2)); world.steer(cur); }, {passive:true});
  addEventListener('keydown', e=>{ if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||document.querySelector('dialog[open]')) return; if(e.key==='ArrowLeft') world.steer(cur=Math.max(-1,cur-.4)); if(e.key==='ArrowRight') world.steer(cur=Math.min(1,cur+.4)); });
  new IntersectionObserver(([e])=>{ world.active(e.isIntersecting&&!window.__held); $('#pins').hidden=!e.isIntersecting; }).observe($('#fly'));
  window.__world = world; let gold=0; try{ gold=localStorage.getItem('fs-gold')==='1'&&localStorage.getItem('fs-rug-on')!=='1' }catch{} window.myRug&&myRug(); if(gold&&window.Passport) Passport.gold();
} catch (e) { console.warn('3D unavailable', e); $('#how').textContent='Scroll down to see all five countries.'; } };
upd();
// a phone that saves data, or a very thin line, gets the picture first and the 3D only on request
const net=navigator.connection||{}, lean=net.saveData||/2g/.test(net.effectiveType||'')?2:net.effectiveType==='3g'?1:0;
if (lean>1 && window.THREE && window.startWorld) { const b=document.createElement('button'); b.className='btn alt'; b.textContent='Load the 3D flight'; $('.hero .do').prepend(b); how.textContent='Your connection looks slow, so the 3D is waiting for you to ask.'; how.style.setProperty('--lo',0); b.onclick=()=>{ b.remove(); how.textContent='Unrolling the carpet…'; how.style.setProperty('--lo',1); boot(); }; }
else if (window.THREE && window.startWorld) requestAnimationFrame(()=>setTimeout(boot,30));
else { how.textContent='Scroll down to see all five countries.'; how.style.setProperty('--lo',0); }
}
