/* Photos: every photo in one place, filtered by the place list or by the map. */
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const all=SITE_PHOTOS.photos,BEST=new Set(SITE_PHOTOS.spots.banner),src=(id,s)=>`photos/${id}-${s}.webp`;
const spot=p=>{const m=/([\d.]+)° ([NS]), ([\d.]+)° ([EW])/.exec(p.at||'');return m?{lat:m[1]*(m[2]==='S'?-1:1),lng:m[3]*(m[4]==='W'?-1:1)}:null};
SITE.spot=spot;
const esc=SITE.esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
/* a photo without a country yet takes the last part of its place name */
all.forEach(p=>{p.country||=(p.place||'').split(', ').pop()||'Somewhere else';p.place||=p.country});
const plural=(n,w='photo')=>`${n} ${w}${n===1?'':'s'}`,by=(l,f)=>l.reduce((o,p)=>((o[f(p)]??=[]).push(p),o),{});
const gal=$('#gal'),pick=$('#place'),map=$('#pmap'),note=$('#gnote'),more=$('#gmore');
let open=false,view='grid',world=null,now={key:'',list:null,name:''};

/* a fresh order each visit: the strongest photos first, and never two from one country in a row if it can be helped */
const mix=l=>{const o=[];l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}l.sort((a,b)=>BEST.has(b.id)-BEST.has(a.id));while(l.length){const i=l.findIndex(p=>!o.slice(-2).some(q=>q.country===p.country));o.push(l.splice(Math.max(0,i),1)[0])}return o};
const order=mix(all);

/* the list of places */
const lands=by(all,p=>p.country),names=Object.keys(lands).sort();
pick.innerHTML=`<option value="">All places (${all.length})</option>`+names.map(n=>{const t=by(lands[n],p=>p.place),k=Object.keys(t).filter(x=>x!==n).sort();
  return`<option value="c:${esc(n)}">${esc(n)} (${lands[n].length})</option>`+(k.length>1||(k.length===1&&t[k[0]].length<lands[n].length)?k.map(x=>`<option value="p:${esc(x)}">\u2003${esc(x.replace(', '+n,''))} (${t[x].length})</option>`).join(''):'')}).join('')+'<option value="map" hidden></option>';

/* rows of equal height that keep every photo's own shape */
gal.innerHTML=order.map(p=>{const r=p.w/p.h,wide=r>1.8;return`<button data-id="${p.id}" style="--r:${r.toFixed(3)}" aria-label="View photo: ${esc(p.place)}"><img alt="${esc(p.alt)}" loading="lazy" decoding="async" src="${src(p.id,'t')}" srcset="${src(p.id,'t')} ${Math.round(520*r)}w, ${src(p.id,wide?'l':'s')} ${wide?p.w:p.w>p.h?1200:900}w" sizes="${Math.round(r*330)}px"><span class="nm">${esc(p.place)}</span></button>`}).join('');
const tiles=$$('button',gal);tiles.forEach(b=>$('img',b).onerror=e=>{const i=e.target;if(i.srcset){i.removeAttribute('srcset');i.src=src(b.dataset.id,'s')}});
const shown=()=>now.list||order;
function lay(){
  const set=new Set(shown().map(p=>p.id)),few=set.size<4;gal.classList.toggle('few',few);
  tiles.forEach(b=>b.hidden=!set.has(b.dataset.id));gal.classList.remove('cut');
  /* the full set starts with a few rows, and the button opens the rest */
  let cut=false;if(!now.list&&!open){const on=tiles.filter(b=>!b.hidden),tops=[];const rows=innerWidth<700?5:3;for(const b of on){const t=b.offsetTop;if(t!==tops.at(-1))tops.push(t);b.dataset.row=tops.length}
    if(tops.length>rows){cut=true;on.forEach(b=>b.hidden=b.dataset.row>rows);gal.classList.add('cut')}}
  more.hidden=!!now.list||(!cut&&!open);more.textContent=open?'Show fewer':`Show all ${all.length} photos`;more.setAttribute('aria-expanded',open)}
more.onclick=()=>{open=!open;lay();if(!open)$('#photos').scrollIntoView({block:'start'})};
gal.onclick=e=>{const b=e.target.closest('button');if(!b)return;const l=shown().map(p=>p.id);SITE.openBox(l,l.indexOf(b.dataset.id))};
let wide=0;new ResizeObserver(()=>{if(gal.clientWidth!==wide){wide=gal.clientWidth;lay()}}).observe(gal);

/* choosing: key is '' for everything, c:country, p:place, or map for a group picked on the map */
function choose(key,list,name,ms){
  now={key,list,name};if(key!=='map')pick.value=key;else{const o=pick.lastElementChild;o.hidden=false;o.textContent=`${name} (${list.length})`;pick.value='map'}
  if(key!=='map')pick.lastElementChild.hidden=true;
  note.innerHTML=list?`<span>${esc(name)}, ${plural(list.length)}</span><button type="button" class="lk">Show all</button>`:`<span>${plural(all.length)} from ${names.length} countries</span>`;
  gal.animate?.([{opacity:0},{opacity:1}],{duration:SITE.calm?1:350,easing:'ease-out'});lay();show(ms)}
const pickKey=(key,ms)=>key.startsWith('c:')?choose(key,order.filter(p=>p.country===key.slice(2)),key.slice(2),ms):key.startsWith('p:')?choose(key,order.filter(p=>p.place===key.slice(2)),key.slice(2),ms):choose('',null,'',ms);
pick.onchange=()=>pickKey(pick.value);
note.onclick=e=>e.target.closest('button')&&pickKey('');

/* the map. Photos with the same name but their own exact spots stay apart */
const named=by(all,p=>p.place);
let places=Object.values(by(all,p=>p.place+'|'+(p.at||''))).map(l=>({n:l[0].place,l:l.sort((a,b)=>BEST.has(b.id)-BEST.has(a.id)),c:l[0].country,at:spot(l[0])}));
let pins=[],zoomed=-9;
function group(){ /* places that would overlap on screen share one marker */
  if(!world?.w)return;zoomed=world.z;const s=innerWidth<700?46:58,g=[];
  for(const p of [...places].sort((a,b)=>b.l.length-a.l.length)){const[x,y]=world.px(p.at),o=g.find(q=>Math.hypot(q.x-x,q.y-y)<s);if(o)o.m.push(p);else g.push({x,y,m:[p]})}
  const keep=new Map(pins.map(p=>[p.key,p])),next=[];
  for(const q of g){const l=q.m.flatMap(p=>p.l),key=l.map(p=>p.id).sort().join('|'),old=keep.get(key);if(old){keep.delete(key);next.push(old);continue}
    const n=l.length,b=document.createElement('button'),land=[...new Set(q.m.map(p=>p.c))],one=new Set(q.m.map(p=>p.n)).size===1&&q.m[0].n,name=one||(land.length===1?land[0]:land.length===2?land.join(' and '):`${land.length} countries`);
    b.type='button';b.className='mk';b.setAttribute('aria-label',`${name}, ${plural(n)}`);b.innerHTML=`<img alt="" src="${src((l.find(p=>BEST.has(p.id))||l[0]).id,'t')}">${n>1?`<b>${n}</b>`:''}<span>${esc(name)}</span>`;
    b.onclick=()=>{if(one&&opts['p:'+one]&&named[one].length===n)pickKey('p:'+one);else if(land.length===1&&n===lands[land[0]].length)pickKey('c:'+land[0]);
      else{const s=new Set(l.map(p=>p.id));choose('map',order.filter(p=>s.has(p.id)),name)}};
    /* the marker sits on the place with the most photos, so it always points at somewhere real */
    next.push({key,ids:l.map(p=>p.id),...world.pin({...q.m[0].at,room:innerWidth<700?[-22,-22,22,22]:[-28,-28,28,28]},b)})}
  keep.forEach(p=>world.drop(world.pins.find(q=>q.el===p.el)));pins=next;mark()}
const opts=Object.fromEntries([...pick.options].map(o=>[o.value,1]));
function mark(){const s=now.list&&new Set(now.list.map(p=>p.id));pins.forEach(p=>{const on=!s||p.ids.some(i=>s.has(i));p.el.classList.toggle('off',!on);p.el.setAttribute('aria-pressed',!!s&&on)});if(world){world.hi=now.key.startsWith('c:')?now.key.slice(2):null;world.ask()}}
function show(ms){if(view!=='map'||!world?.w)return;mark();const l=now.list?places.filter(p=>p.l.some(q=>now.list.includes(q))):places;world.fit(l.map(p=>p.at),{pad:innerWidth<700?[70,46,40,46]:[90,90,60,90],max:now.list?6.2:5,ms})}
async function openMap(){
  map.hidden=false;if(world){world.size();return show(0)}
  try{await WorldMap.load()}catch{map.innerHTML='<p>The map could not be loaded. Please try again in a moment.</p>';return}
  places.forEach(p=>p.at??=WorldMap.middle(p.c));places=places.filter(p=>p.at);
  world=new WorldMap.View(map,{wheel:false,label:'Map of where the photos were taken'});
  world.onmove=v=>{if(Math.abs(v.z-zoomed)>.12&&!v.busy){v.busy=true;requestAnimationFrame(()=>{group();v.busy=false})}};
  show(0);group();show(0)}
$$('#gview button').forEach(b=>b.onclick=()=>{view=b.dataset.v;$$('#gview button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(view==='map')openMap();else map.hidden=true});
pickKey('');
}
