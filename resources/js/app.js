{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const rnd=l=>l[Math.floor(Math.random()*l.length)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* photos.js holds every photo and which ones appear in each spot. The photo manager writes that file. */
const PHOTOS=Object.fromEntries(SITE_PHOTOS.photos.map(p=>[p.id,p]));
const pool=k=>SITE_PHOTOS.spots[k].filter(id=>PHOTOS[id]);
const tall=id=>PHOTOS[id].h>PHOTOS[id].w;
/* never show a photo twice at once, and keep countries mixed within a band */
const land=id=>PHOTOS[id].place.split(', ').pop()||id;
const busy=()=>new Set([...strips.flatMap(s=>s.ids),...wins.map(w=>w.id)]);
const src=(id,s)=>`photos/${id}-${s}.webp`;
const meta=p=>[p.at,p.year||''].filter(Boolean).join(' · ');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const seen=new Set();
const seeing=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?seen.add(e.target):seen.delete(e.target)),{rootMargin:'0px'});

/* crossfade between two stacked images once the next has loaded. A photo's focus, such as "72% 50%", is the part to keep in view when a frame cuts off its sides */
function fade(box,id,size,done){
  const a=$('img.show',box),b=$$('img',box).find(i=>i!==a);
  const n=new Image();n.onload=()=>{b.src=n.src;b.style.objectPosition=PHOTOS[id].focus||'';b.alt=PHOTOS[id].alt+(PHOTOS[id].place?', '+PHOTOS[id].place:'');b.setAttribute('aria-hidden','false');b.classList.add('show');if(a){a.classList.remove('show');a.setAttribute('aria-hidden','true')}done?.()};n.src=src(id,size);
}

/* full-screen photos */
const wins=$$('[data-win]').map(el=>{
  /* the banner behind the game never says where its photo was taken */
  if(el.dataset.win==='ask'){el.innerHTML='<img alt=""><img alt="">';const w={el,id:null,t:0,next(){const b=busy(),l=pool('banner').filter(id=>!b.has(id)&&PHOTOS[id].w<PHOTOS[id].h*1.8);if(l.length)fade(el,w.id=rnd(l),'l',()=>$$('img',el).forEach(i=>i.alt=''))}};seeing.observe(el);return w}
  if(el.id!=='top')el.innerHTML='<img alt=""><img alt=""><figcaption role="group" aria-label="Photo location"><div class="place"></div><div class="meta"></div></figcaption>';
  const c=document.createElement('div');c.className='ctl';
  c.innerHTML='<button aria-label="Next photo"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 3 6 6-6 6"/></svg></button><button aria-label="View whole photo"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6V2h4M12 2h4v4M16 12v4h-4M6 16H2v-4"/></svg></button>';
  el.append(c);
  const w={el,id:el.id==='top'?HERO.id:null,set(id){const p=PHOTOS[w.id=id];fade(el,id,'l',()=>{$('.place',el).textContent=p.place;$('.meta',el).textContent=meta(p)})},
    next(){const b=busy(),lands=wins.map(x=>x.id&&x!==w&&land(x.id)),l=pool('banner').filter(id=>!b.has(id)),f=l.filter(id=>!lands.includes(land(id)));if(l.length)w.set(rnd(f.length?f:l))}};
  c.children[0].onclick=()=>{w.next();w.t=Date.now()+4000};
  c.children[1].onclick=()=>{const l=pool('banner');openBox(l,l.indexOf(w.id))};
  seeing.observe(el);w.t=0;return w});

/* strips of four */
const strips=$$('[data-strip]').map(el=>{
  const duo=el.classList.contains('duo'),B='<button></button>';
  el.innerHTML=duo?`${B}<div class="g col">${B}<div class="g row">${B}${B}</div></div>`:B.repeat(4);
  /* in the second band the first frame prefers upright photos and the wide one prefers landscape */
  const fit=(n,l)=>{if(!duo||n>1)return l;const f=l.filter(id=>tall(id)===(n===0));return f.length?f:l};
  const s={el,ids:[],slots:$$('button',el),put(n,id){s.ids[n]=id;const b=s.slots[n],p=PHOTOS[id];fade(b,id,'s',()=>{$('.nm',b).textContent=p.place;b.setAttribute('aria-label','View photo: '+(p.place||p.alt))})},
    /* a new photo for one frame: not on the page already, and from a different country than its neighbours */
    pick(n){const b=busy(),lands=s.ids.map((id,i)=>i!==n&&id&&land(id)),l=pool('band').filter(id=>!b.has(id)),f=l.filter(id=>!lands.includes(land(id))),c=fit(n,f.length?f:l);if(c.length)s.put(n,rnd(c))},
    fill(){s.slots.forEach((_,n)=>s.pick(n))},
    step(){const c=[0,1,2,3].filter(n=>n!==s.last&&!s.slots[n].matches(':hover,:focus-visible'));if(c.length)s.pick(s.last=rnd(c))}};
  s.slots.forEach((b,n)=>{const im='<img class="im" alt=""><img class="im" alt="">';b.innerHTML=im+'<span class="nm"></span>';b.onclick=()=>openBox([...new Set([...s.ids,...pool('band')])],n)});
  /* how far a frame opens when you point at it: enough to show the whole photo at the size it already has, if there is room */
  const open=n=>{const p=PHOTOS[s.ids[n]];if(!p)return;const a=Math.min(16/9,p.w/p.h)/* the widest photos are cut to 16:9 in these bands */,b=s.slots[n],H=el.clientHeight,lim=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),set=(e,k,x,all,rest)=>e.style.setProperty(k,(rest*x/(all-x)).toFixed(3));
    if(!duo||n===0){const k=duo?2:3,W=el.clientWidth-(duo?4:12);return set(b,'--f',lim(H*a,W/(k+1),W*.62),W,k)}
    const W=(el.clientWidth-4)*2/3,V=H-4,w0=n===1?W:(W-4)/2,h=lim(w0/a,V/2,V*.72);
    if(n===1)return set(b,'--f',h,V,1);
    set(b.parentNode,'--r',h,V,1);set(b,'--f',lim(h*a,w0,w0*1.44),W-4,1)};
  s.slots.forEach((b,n)=>['pointerenter','focus'].forEach(e=>b.addEventListener(e,()=>open(n))));
  seeing.observe(el);return s});
/* phones: swipe through a band forever in either direction. Each frame that leaves one side comes back in on the other */
const phone=matchMedia('(max-width:700px)');
strips.forEach(s=>{
  const {el,slots}=s;let at=0,aim=0,raf=0,d=null,moved=false,idle=0;
  const step=()=>slots[1].offsetLeft-slots[0].offsetLeft;
  const lay=()=>{const w=step(),all=w*slots.length,mid=(el.clientWidth-slots[0].offsetWidth)/2;slots.forEach((b,n)=>{const x=((n-at)*w+all/2)%all,q=(x<0?x+all:x)-all/2;b.style.transform=`translateX(${mid+q-(b.offsetLeft)}px)`})};
  const glide=to=>{aim=to;cancelAnimationFrame(raf);const from=at,t0=performance.now(),ms=calm?1:420;const f=t=>{const u=Math.min(1,Math.max(0,(t-t0)/ms));at=from+(to-from)*(1-(1-u)**3);lay();if(u<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
  const fit=()=>{cancelAnimationFrame(raf);if(phone.matches){at=aim=Math.round(at);lay()}else slots.forEach(b=>b.style.transform='')};
  el.addEventListener('pointerdown',e=>{moved=false;if(!phone.matches||!e.isPrimary||e.button)return;cancelAnimationFrame(raf);d={x:e.clientX,at,id:e.pointerId,home:aim,px:e.clientX,pt:e.timeStamp,v:0}});
  el.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x;
    if(!moved){if(Math.abs(dx)<7)return;moved=true;try{el.setPointerCapture(d.id)}catch{}}
    const dt=e.timeStamp-d.pt;if(dt>0){d.v=.6*(e.clientX-d.px)/dt+.4*d.v;d.px=e.clientX;d.pt=e.timeStamp}at=d.at-dx/step();lay()});
  const drop=e=>{if(!d||e.pointerId!==d.id)return;const v=e.timeStamp-d.pt>90?0:d.v,h=d.home;d=null;
    /* a flick moves on to the next frame, a slow drag settles on the nearest */
    let to=Math.round(at);if(moved&&Math.abs(v)>.25)to=v<0?Math.max(to,h+1):Math.min(to,h-1);glide(to)};
  el.addEventListener('pointerup',drop);el.addEventListener('pointercancel',drop);
  el.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
  el.addEventListener('dragstart',e=>e.preventDefault());
  el.addEventListener('wheel',e=>{if(!phone.matches||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();cancelAnimationFrame(raf);at+=e.deltaX/step();lay();clearTimeout(idle);idle=setTimeout(()=>glide(Math.round(at)),140)},{passive:false});
  slots.forEach((b,n)=>b.addEventListener('focus',()=>{if(!phone.matches||!b.matches(':focus-visible'))return;el.scrollLeft=0;const k=slots.length,g=((n-Math.round(at))%k+k)%k;glide(Math.round(at)+(g>k/2?g-k:g))}));
  new ResizeObserver(fit).observe(el)});
/* load strips just before they scroll into view */
const near=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;near.unobserve(e.target);strips.find(s=>s.el===e.target)?.fill();const w=wins.find(w=>w.el===e.target);if(w)w.next()}),{rootMargin:'900px 0px'});
strips.forEach(s=>near.observe(s.el));wins.forEach(w=>w.id||near.observe(w.el));

/* rotation: only what is on screen, never while the tab is hidden */
setInterval(()=>{if(calm||document.hidden||box.open)return;strips.forEach(s=>seen.has(s.el)&&s.step())},3200);
setInterval(()=>{if(calm||document.hidden||box.open)return;wins.forEach(w=>{if(seen.has(w.el)&&Date.now()>w.t)w.next()})},7000);

/* whole-photo viewer */
const box=$('#box');let bl=[],bi=0;
function showBox(){const p=PHOTOS[bl[bi]];const i=$('img',box);i.src=src(p.id,'l');i.alt=p.alt+(p.place?', '+p.place:'');$('strong',box).textContent=p.place||p.alt;$('span',box).textContent=meta(p)}
function openBox(l,i){bl=l;bi=i;showBox();box.showModal()}
const go=d=>{if(!d)return box.close();bi=(bi+d+bl.length)%bl.length;showBox()};
$$('button',box).forEach(b=>b.onclick=()=>go(+b.dataset.d));
window.SITE={openBox,calm};
box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});

/* back to top: follows along once the opening photo is well behind, and steps over the photo buttons */
{const up=$('#up'),ctl=wins.map(w=>$('.ctl',w.el)).filter(Boolean),form=$('#gset');let due=0;
  const place=()=>{due=0;const H=innerHeight;const f=form.getBoundingClientRect(),busyForm=f.right>innerWidth-80&&f.top<H-20&&f.bottom>H-70;up.classList.toggle('on',scrollY>H*1.4&&!busyForm);
    const hit=ctl.map(c=>c.getBoundingClientRect()).find(r=>r.top<H-10&&r.bottom>H-78);up.style.setProperty('--lift',hit?Math.max(0,H-10-hit.top)+'px':'0px')};
  const ask=()=>{due||=requestAnimationFrame(place)};
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);place();
  up.onclick=()=>scrollTo({top:0})}

/* navigation, dark mode, earlier roles */
const nav=$('#nav'),links=$('#links'),bg=$('#burger');
const top=new IntersectionObserver(([e])=>{nav.dataset.past=e.isIntersecting?'':'1';paint()},{rootMargin:'-80px 0px 0px'});
const paint=()=>nav.classList.toggle('on',!!nav.dataset.past||links.classList.contains('open'));
top.observe($('#top'));
const menu=o=>{links.classList.toggle('open',o);bg.setAttribute('aria-expanded',o);paint()};
bg.onclick=()=>menu(!links.classList.contains('open'));links.onclick=()=>menu(false);
const mode=$('#mode');
function setMode(d){root.dataset.mode=d?'dark':'light';mode.setAttribute('aria-checked',d);try{localStorage.setItem('theme',d?'dark':'light')}catch{}}
mode.onclick=()=>{setMode(root.dataset.mode!=='dark');$('.trip img').src=seal('umd')};
try{if(localStorage.getItem('theme')==='dark')setMode(true)}catch{}

/* earlier roles: the button is the last stop on the line and moves down as the list opens */
$('#olderb').onclick=e=>{const b=e.currentTarget,o=b.getAttribute('aria-expanded')!=='true',y=b.getBoundingClientRect().top;
  b.setAttribute('aria-expanded',o);$('#older').classList.toggle('open',o);
  $('b',b).textContent=o?'Show less':'Four earlier roles, 2015 to 2020';$('span',b).style.display=o?'none':'';
  if(!o){const t=performance.now(),hold=()=>{scrollBy({top:b.getBoundingClientRect().top-y,behavior:'instant'});if(performance.now()-t<850)requestAnimationFrame(hold)};hold()}};

/* education */
const EDU=[
 {k:'umd',y:'2013 to 2017',n:'University of Maryland',t:'College Park',d:'B.S., Bioengineering'},
 {k:'mich',y:'2017 to 2019',n:'University of Michigan',t:'Ann Arbor',d:'M.S., Electrical &amp; Computer Engineering: Signal and Image Processing and Machine Learning<br>M.S., Biomedical Engineering: Bioelectrics and Neural Engineering'},
 {k:'pitt',y:'2020 to 2025',n:'University of Pittsburgh',t:'Pittsburgh',d:'PhD, Biomedical Engineering: Neural Engineering<br>Advisor: Dr. Elvira Pirondini'}];
const seal=k=>k==='umd'?(root.dataset.mode==='dark'?'resources/img/umd-dark-700.webp':'resources/img/umd.svg'):k==='mich'?'resources/img/umich-seal.svg':'resources/img/Pitt-700.webp';
const edub=$('#edub');
{
    const m=EDU_MAP,p=EDU.map(e=>m.c[e.k]),hot={Maryland:0,Michigan:1,Pennsylvania:2},col=['#e21833','#ffcb05','#003594'];let eduT=0;
    const arc=(a,b,u)=>`M${a}Q${(a[0]+b[0])/2+(b[1]-a[1])*u} ${(a[1]+b[1])/2-(b[0]-a[0])*u} ${b}`,d1=arc(p[0],p[1],-.22),d2=arc(p[1],p[2],-.28);
    edub.innerHTML=`<div class="trip"><svg viewBox="${m.v.join(' ')}" role="group" aria-label="Map from College Park, Maryland to Ann Arbor, Michigan to Pittsburgh, Pennsylvania"><defs><clipPath id="mc"><rect x="${m.v[0]}" y="${m.v[1]}" width="${m.v[2]}" height="${m.v[3]}"/></clipPath></defs><g clip-path="url(#mc)">${Object.entries(m.s).map(([n,d])=>`<path class="st" data-s="${hot[n]??''}" d="${d}"/>`).join('')}</g><path class="rt" d="${d1}"/><path class="rt" d="${d2}"/><circle class="car" r="10"/>${EDU.map((e,n)=>`<g class="pin" data-n="${n}"><circle cx="${p[n][0]}" cy="${p[n][1]}" r="14.5" fill="${n===1?'#00274c':col[n]}"/><text x="${p[n][0]+(n?25:-22)}" y="${p[n][1]+(n?8:38)}" text-anchor="${n?'start':'end'}">${e.t}</text></g>`).join('')}</svg><ol>${EDU.map((e,n)=>`<li><button data-n="${n}"><img src="${seal(e.k)}" alt=""><span><span class="mono">${e.y}</span><strong>${e.n}</strong><span class="d"><span>${e.d}</span></span></span></button></li>`).join('')}</ol></div>`;
    const rts=$$('.rt',edub),car=$('.car',edub);let at=0,raf=0;
    const show=n=>{at=n;$$('li',edub).forEach((b,i)=>{b.classList.toggle('on',i===n);b.firstChild.setAttribute('aria-expanded',i===n)});$$('.st',edub).forEach(s=>{const i=s.dataset.s;s.style.fill=i!==''&&+i===n?col[n]:''})};
    const drive=n=>{cancelAnimationFrame(raf);if(calm||n===at){show(n);const q=p[n];car.setAttribute('transform',`translate(${q})`);return}
      const legs=n>at?rts.slice(at,n):rts.slice(n,at).reverse(),back=n<at,t0=performance.now(),dur=1100*legs.length;
      const f=t=>{const u=Math.max(0,Math.min(1,(t-t0)/dur))*legs.length,i=Math.min(legs.length-1,Math.floor(u)),s=u-i,L=legs[i].getTotalLength(),e=s*s*(3-2*s),c=legs[i].getPointAtLength(L*(back?1-e:e));car.setAttribute('transform',`translate(${c.x},${c.y})`);if(t-t0<dur)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f);show(n)};
    drive(0);$$('[data-n]',edub).forEach(b=>{const go=()=>{clearInterval(eduT);if(at!==+b.dataset.n)drive(+b.dataset.n)};b.onclick=go;b.onpointerenter=e=>e.pointerType==='mouse'&&go()});
    if(!calm)eduT=setInterval(()=>seen.has(edub)&&drive((at+1)%3),4200);
}
seeing.observe(edub);

/* publications */
const esc=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let area='',all=false;
const AREAS=['Spinal cord stimulation','Stroke','Spinal muscular atrophy','fMRI','BCI','Medical imaging and surgery'];
$('#areas').innerHTML=['',...AREAS].map(a=>`<button data-a="${a}" aria-pressed="${!a}">${a||'All'}<span>${a?PAPERS.filter(p=>p.areas.includes(a)).length:PAPERS.length}</span></button>`).join('');
$('#areas').onclick=e=>{const b=e.target.closest('button');if(!b)return;area=b.dataset.a;$$('#areas button').forEach(x=>x.setAttribute('aria-pressed',x===b));list()};
$('#q').oninput=()=>list();
$('#allp').onclick=()=>{all=!all;list()};
function list(){
  const q=$('#q').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hit=PAPERS.filter(p=>(!area||p.areas.includes(area))&&q.every(w=>[p.year,p.title,p.journal,p.role,p.by,'sma'.repeat(p.areas.includes('Spinal muscular atrophy')),...p.areas].join(' ').toLowerCase().includes(w)));
  const cut=!q.length&&!area&&!all,show=cut?hit.slice(0,6):hit;
  $('#papers').innerHTML=show.map(p=>`<li><div class="mono">${p.year}</div><div><h3>${esc(p.title)}</h3><div class="jr"><b>${esc(p.journal)}</b>${p.role==='Co-author'?'':`<span class="rl">${p.role}</span>`}</div><div class="act"><a href="${p.url}">Read the paper</a><button class="lk" data-c="${PAPERS.indexOf(p)}">Cite</button></div></div></li>`).join('')||'<li><div></div><p>No papers match. Try another word or choose All.</p></li>';
  $('#pc').textContent=`${show.length} of ${PAPERS.length} publications`;
  const b=$('#allp');b.style.display=q.length||area?'none':'';b.setAttribute('aria-expanded',all);$('span',b).textContent=all?'Show fewer':'Show all 12';
}
const copyText=async(t,b,ok)=>{const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent=ok}catch{b.textContent='Copy blocked here'}setTimeout(()=>b.textContent=o,1800)};
$('#papers').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=PAPERS[b.dataset.c];copyText(`${p.by.replace(' (including Ensel S)','')} ${p.title}. ${p.journal}. ${p.year}. ${p.url}`,b,'Copied')};
list();

}
