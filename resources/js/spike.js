/* "Fire a synapse or two": the link's underline runs on across the opening photo as one smooth action potential,
   floating above the photo and casting a soft shadow on it. Hover fires a steady train, a click fires a bigger one and then moves down to About me. */
{
const hero=document.getElementById('top'),link=document.getElementById('fire'),about=document.getElementById('about');
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const cv=document.createElement('canvas'),G=cv.getContext('2d');cv.setAttribute('aria-hidden','true');hero.querySelector('.id').after(cv);
/* rest, one rounded peak, one shallow dip, rest: two soft bells, so there are no corners anywhere */
const bell=(u,c,a,b)=>Math.exp(-(((u-c)/(u<c?a:b))**2));
const volt=u=>bell(u,.4,.075,.085)-.27*bell(u,.6,.085,.13);
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
let shots=[],raf=0,then=0,hover=false,back=null,W,H,D,l0,x0,y0,span,tall,speed,tip=0;

/* the underline and the travelling line are one stroke, so there is never a join or a gap between them */
function size(){
  const h=hero.getBoundingClientRect(),l=link.getBoundingClientRect(),far=tip>x0?(tip-x0)/D:0;
  D=Math.min(devicePixelRatio||1,2,2800/h.width);W=Math.round(h.width*D);H=Math.round(h.height*D);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  l0=(l.left-h.left)*D;x0=(l.right-h.left)*D;y0=(l.bottom-h.top-2.5)*D;tip=x0+far*D;
  span=Math.min(Math.max(280,h.width*.42),680)*D;tall=Math.min(h.height*.36,span/D*.5)*D;
  speed=Math.max(.45*D,(W-x0+span*.85)/1800);
  if(!raf)paint();
}
/* p is how far a spike has come out of the link. A new one starts only when the last has cleared the way */
function fire(big){
  if(calm.matches)return;
  const s=shots[shots.length-1];
  if(s&&s.p<span*.92){if(big)s.big=true}else shots.push({p:0,big,amp:big?1.18:1});
  back=null;if(!raf){then=performance.now();raf=requestAnimationFrame(draw)}
}
function draw(now){
  const dt=Math.min(50,Math.max(0,now-then));then=now;
  for(const s of shots){s.p+=speed*dt;if(s.big)s.amp+=(1.18-s.amp)*Math.min(1,dt/120);tip=Math.max(tip,Math.min(W+20*D,x0+s.p))}
  shots=shots.filter(s=>x0+s.p-span*.86<W);
  if(hover){const s=shots[shots.length-1];if(!s||s.p>=span*.92)shots.push({p:s?s.p-span*.92:0,amp:1})}
  /* nothing left to carry: the line draws back into the underline */
  if(!shots.length){back??={t:now,from:tip};tip=back.from+(x0-back.from)*ease((now-back.t)/750)}
  paint();
  if(shots.length||tip>x0+.5)raf=requestAnimationFrame(draw);else{raf=0;tip=x0;back=null;paint()}
}
function paint(){
  G.clearRect(0,0,W,H);G.beginPath();const c=2.5*D;G.moveTo(l0+c,y0);G.lineTo(x0-c,y0);
  for(let x=x0;x<=tip;x+=1.5*D){const g=ease((x-x0)/(70*D));let y=y0;for(const s of shots)y-=s.amp*tall*g*volt((x-x0-s.p)/span+1);G.lineTo(x,y)}
  G.lineCap=G.lineJoin='round';G.strokeStyle='#fff';G.lineWidth=5*D;
  /* a soft wide shadow, then a tighter one, so the line looks lifted off the photo */
  for(const [b,x,y,a] of[[24,15,24,.75],[7,10,16,.8]]){G.shadowColor=`rgb(0 0 0/${a})`;G.shadowBlur=b*D;G.shadowOffsetX=x*D;G.shadowOffsetY=y*D;G.stroke()}
  G.shadowColor='transparent';
}
link.style.borderColor='transparent';size();
{const r=new ResizeObserver(size);r.observe(hero);r.observe(link)}document.fonts?.ready.then(size);

/* hover: one spike after another for as long as the pointer stays */
link.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;fire()}});
link.addEventListener('pointerleave',()=>hover=false);
link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))fire()});
/* click: the spike sets off first and the page follows it down */
link.addEventListener('click',e=>{
  if(calm.matches||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();hover=false;fire(true);
  let stop=false;const halt=()=>stop=true;for(const k of['wheel','touchstart','keydown'])addEventListener(k,halt,{once:true,passive:true});
  setTimeout(()=>{if(stop)return;const a=scrollY,b=about.getBoundingClientRect().top+a-72,t0=performance.now();
    const go=t=>{if(stop)return;const u=Math.min(1,Math.max(0,(t-t0)/1100)),q=u<.5?4*u**3:1-(-2*u+2)**3/2;scrollTo({top:a+(b-a)*q,behavior:'instant'});if(u<1)requestAnimationFrame(go);else{about.tabIndex=-1;about.focus({preventScroll:true})}};
    requestAnimationFrame(go)},900);
});
}
