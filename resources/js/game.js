/* TimeGuesser: a guessing game made from the photos in photos.js. Any photo with a place and a date joins in by itself.
   To keep a photo out of the game, give it "game": false. The facts are in facts.js and the leaderboard is in scores.js. */
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const src=(id,s)=>`photos/${id}-${s}.webp`,num=n=>Math.round(n).toLocaleString('en-US'),esc=SITE.esc,calm=SITE.calm,FULL=5000;
const form=$('#gset'),play=$('#play'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const name=m=>`${MON[m%12]} ${Math.floor(m/12)}`;

/* what is known about each photo: an exact spot or just a country, a full date or just a year */
const when=p=>{const[y,m,d]=(p.taken||(p.year?p.year+'':'')).split('-').map(Number);if(!y)return null;return m?{a:y*12+m-1,b:y*12+m-1,text:d?`${MON[m-1]} ${d}, ${y}`:name(y*12+m-1)}:{a:y*12,b:y*12+11,text:'in '+y}};
const deck=SITE_PHOTOS.photos.filter(p=>p.game!==false).map(p=>({p,at:SITE.spot(p),when:when(p)}));

/* scoring: up to 5,000 each. A guess within about 15 miles, or in the right month, gets full marks */
const farPts=(km,free)=>Math.round(FULL*Math.exp(-Math.max(0,km-free)/1492)),datePts=m=>Math.round(FULL*Math.exp(-m/20));
const miles=km=>{const m=km*.621371;return m<1?'less than a mile':m<1.5?'1 mile':`${num(m)} miles`};
const months=m=>m<12?`${m} month${m===1?'':'s'}`:m===12?'1 year':`${(m/12).toFixed(1).replace('.0','')} years`;

/* a fact for the photo, its place or its country: one the player has not seen yet, or else the one they saw longest ago */
const FACTS=window.SITE_FACTS||{};let seen=[];try{seen=JSON.parse(localStorage.getItem('whereFacts')||'[]')}catch{}
function fact(p){
  const id=f=>f[1].slice(0,40),f=[...new Set([p.id,p.place,p.country])].flatMap(k=>Object.hasOwn(FACTS,k)?FACTS[k]:[]).sort((a,b)=>seen.indexOf(id(a))-seen.indexOf(id(b)))[0];if(!f)return'';
  seen=[...seen.filter(k=>k!==id(f)),id(f)].slice(-400);try{localStorage.setItem('whereFacts',JSON.stringify(seen))}catch{}
  return`<div class="fact"><b>${esc(f[0]||'Did you know?')}</b><p>${esc(f[1])}</p></div>`}

/* settings, remembered on this device only */
let set={n:5,t:60,place:true,date:true};try{set={...set,...JSON.parse(localStorage.getItem('whereSettings')||'{}')}}catch{}
const showSet=()=>{form.n.value=set.n;form.t.value=set.t;form.place.checked=set.place;form.date.checked=set.date;
  const top=set.n*FULL*(set.place+set.date);$('#gtop').textContent=`Up to ${num(top)} points`};
form.onchange=e=>{set={n:+form.n.value,t:+form.t.value,place:form.place.checked,date:form.date.checked};
  /* there has to be something to guess */
  if(!set.place&&!set.date)set[e.target.name==='place'?'date':'place']=true;
  showSet();try{localStorage.setItem('whereSettings',JSON.stringify(set))}catch{}};
showSet();

/* one game */
let run=null,map=null,tick=0;const past=[];
const mix=l=>{l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
function deal(){ /* different places every round, different countries when possible, and nothing from the last games until it runs out */
  let pool=deck.filter(o=>(!set.date||o.when)&&(!set.place||o.at||WorldMap.middle(o.p.country)));const fresh=pool.filter(o=>!past.includes(o.p.id));if(new Set(fresh.map(o=>o.p.country)).size>=set.n)pool=fresh;else past.length=0;
  const l=mix(pool),out=[];for(const test of[(o,q)=>o.p.country===q.p.country,(o,q)=>o.p.place===q.p.place,(o,q)=>o===q])for(const o of l){if(out.length>=set.n)break;if(!out.some(q=>test(o,q)))out.push(o)}
  past.push(...out.map(o=>o.p.id));return out}

const LAST=(d=>d.getFullYear()*12+d.getMonth())(new Date()),FIRST=2010*12;
play.innerHTML=`<header class="gb"><span class="gr"></span><span class="gt" role="timer"></span><span class="gp0"></span><button type="button" class="ib" data-x aria-label="Leave the game"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="m4 4 12 12M16 4 4 16"/></svg></button><i class="bar"><b></b></i></header>
<div class="ga"><button type="button" class="gph" aria-label="Look closer"><img class="bk" alt="" aria-hidden="true"><img class="ph" alt=""><svg class="lp" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.500 7.500v-5h5M12.500 2.500h5v5M17.500 12.500v5h-5M7.500 17.500h-5v-5"/></svg></button><div class="gmap"></div><div class="gend" hidden></div><div class="gc"></div></div>`;
const A=$('.ga',play),pic=$('.gph',play),img=$('.ph',pic),back=$('.bk',pic),box=$('.gc',play),end=$('.gend',play),mapEl=$('.gmap',play);
const pinSvg='<svg width="36" height="46" viewBox="0 0 36 46" aria-hidden="true"><path d="M18 1.500C8.800 1.500 1.500 8.500 1.500 17.400 1.500 29.300 18 44.500 18 44.500s16.500-15.200 16.500-27.100C34.500 8.500 27.200 1.500 18 1.500z" fill="var(--pin)" stroke="#fff" stroke-width="2.500"/><circle cx="18" cy="17.200" r="5.800" fill="#fff"/></svg>';
const mk=(cls,html)=>{const e=document.createElement('div');e.className=cls;e.innerHTML=html;return e};

async function start(){
  const go=$('#gstart');go.disabled=true;
  if(set.place)try{await WorldMap.load()}catch{go.disabled=false;$('#gerr').textContent='The map could not be loaded. Please try again in a moment.';return}
  go.disabled=false;$('#gerr').textContent='';
  run={o:{...set},l:deal(),i:-1,done:[],sum:0};if(!play.open){play.showModal();document.documentElement.style.overflow='hidden'}
  A.classList.toggle('nomap',!run.o.place);
  if(run.o.place&&!map){map=new WorldMap.View(mapEl,{label:'World map. Use the arrow keys to move, plus and minus to zoom, and Enter to drop your pin in the middle.',role:'application',onpick:put});mapEl.addEventListener('pointerdown',()=>{if(run?.live)A.classList.replace('onpic','onmap')||A.classList.add('onmap')})}
  round()}

function round(){
  const n=++run.i,q=run.q=run.l[n];Object.assign(run,{pin:null,date:null,live:false});end.hidden=true;A.className='ga live'+(run.o.place?'':' nomap');pic.classList.remove('zoom');
  $('.gr',play).textContent=`Round ${n+1} of ${run.l.length}`;$('.gp0',play).textContent=`${num(run.sum)} points`;
  if(map){map.clear();map.size();map.home()}
  ask();clock(null);(run.o.place?mapEl:$('#gw',box)).focus({preventScroll:true});img.classList.remove('in');img.alt=`Mystery photo ${n+1}`;back.src=src(q.p.id,'t');
  const id=n,ready=()=>{if(run?.i!==id||run.live||run.done.length>id)return;img.classList.add('in');run.live=true;if(run.o.t)clock(run.o.t)};
  img.onload=ready;img.onerror=()=>{if(!img.src.includes('-s.'))img.src=src(q.p.id,'s');else ready()};img.src=src(q.p.id,'l');if(img.complete&&img.naturalWidth)ready()}

/* the countdown. When it runs out, whatever has been placed counts */
function clock(sec){
  clearInterval(tick);const t=$('.gt',play),b=$('.bar b',play);t.classList.remove('low');b.style.transition='none';b.style.width=sec?'100%':'0';if(!sec){t.textContent='';return}
  const stop=performance.now()+sec*1000,f=()=>{const s=Math.max(0,Math.ceil((stop-performance.now())/1000));t.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;t.classList.toggle('low',s<=10);if(s<=0)guess(true)};f();b.offsetWidth;b.style.transition=`width ${sec}s linear`;b.style.width='0';tick=setInterval(f,200)}

/* asking */
function ask(){
  const y0=2010,y1=Math.floor(LAST/12),ticks=[];for(let y=y0;y<=y1;y+=4)ticks.push(y);
  box.innerHTML=(run.o.date?`<div class="gd"><div class="gl"><label for="gw">When did I take it?</label><output for="gw">Slide to a month</output></div><div class="gs"><button type="button" data-m="-1" aria-label="One month earlier">\u2039</button><div class="tr"><input id="gw" type="range" min="${FIRST}" max="${LAST}" step="1" value="${Math.round((FIRST+LAST)/2)}" class="new" aria-valuetext="Not chosen yet"><div class="yr" aria-hidden="true">${ticks.map(y=>`<i style="left:${(y*12-FIRST)/(LAST-FIRST)*100}%">${y}</i>`).join('')}</div></div><button type="button" data-m="1" aria-label="One month later">\u203a</button></div></div>`:'')+'<button type="button" class="go" data-go disabled></button>';
  const w=$('#gw',box);if(w){const pick=()=>{run.date=+w.value;w.classList.remove('new');w.setAttribute('aria-valuetext',name(run.date));$('output',box).textContent=name(run.date);ready()};w.oninput=pick;w.onpointerdown=()=>setTimeout(pick);$$('[data-m]',box).forEach(b=>b.onclick=()=>{w.value=+w.value+ +b.dataset.m;pick()})}
  $('[data-go]',box).onclick=()=>guess(false);ready()}
function ready(){const b=$('[data-go]',box),a=run.o.place&&!run.pin,d=run.o.date&&run.date===null;b.disabled=a||d;b.textContent=a?'Drop a pin on the map':d?'Now pick the date':'Guess'}
function put(q){if(!run?.live)return;if(run.pin)map.drop(run.pin);const e=mk('gpin',`<div>${pinSvg}</div>`);run.pin=map.pin({...q,room:[-19,-46,19,2]},e);ready()}

/* the answer */
function guess(late){
  if(!run?.live)return;run.live=false;clock(null);const{q,o,pin}=run,r={q,late,pts:0,line:null};
  if(o.place){const g=pin&&{lat:pin.lat,lng:pin.lng};r.g=g;
    if(q.at){r.to=q.at;if(g){r.km=WorldMap.dist(g,q.at);r.pp=farPts(r.km,q.p.near||25)}}
    else{r.land=q.p.country;const b=g&&WorldMap.border(r.land,g);if(b){r.km=b.km;r.in=b.inside;r.pp=farPts(b.km,0)}r.to=b&&!b.inside?{lat:b.lat,lng:b.lng}:null}
    r.pp??=0;r.pts+=r.pp}
  if(o.date){r.said=run.date;if(run.date!==null){r.off=Math.max(0,q.when.a-run.date,run.date-q.when.b);r.dp=datePts(r.off)}r.dp??=0;r.pts+=r.dp}
  run.sum+=r.pts;run.done.push(r);answer(r)}
const line=(k,head,sub,pts)=>`<div class="rw"><div><b>${head}</b>${sub?`<small>${sub}</small>`:''}</div><strong data-n="${pts}">0</strong><i><u style="--w:${pts/FULL*100}%"></u></i></div>`;
function answer(r){
  /* no sliding here: the map has to know its final size to fit both pins */
  const{q}=r,o=run.o,last=run.i===run.l.length-1;A.style.transition='none';A.className='ga told'+(o.place?'':' nomap');pic.classList.remove('zoom');
  let h=`<div class="gans" role="status"><h3>${r.late?'<span>Time\u2019s up</span> ':''}${esc(q.p.place)}</h3>`;
  if(o.place)h+=!r.g?line('p','No pin this time','',0):r.land?r.in?line('p',`Right, that\u2019s ${esc(r.land)}`,'Any spot there counts',r.pp):line('p',`${miles(r.km)} from ${esc(r.land)}`,`${num(r.km)} km. Any spot there counts`,r.pp):line('p',`${miles(r.km)} away`,r.pp===FULL?'Close enough for full marks':`${num(r.km)} km`,r.pp);
  if(o.date)h+=line('d',`Taken ${q.when.text}`,r.said===null?'No date this time':r.off===0?(q.when.a===q.when.b?'You got the exact month':'You got the right year'):`You said ${name(r.said)}, ${months(r.off)} off`,r.dp);
  box.innerHTML=h+fact(q.p)+`</div><button type="button" class="go" data-next>${last?'See my score':'Next round'}</button>`;$('[data-next]',box).onclick=()=>last?finish():round();
  img.alt=`${q.p.alt}, ${q.p.place}`;
  $$('[data-n]',box).forEach(e=>count(e,+e.dataset.n));requestAnimationFrame(()=>$$('u',box).forEach(u=>u.classList.add('on')));$('.gp0',play).textContent=`${num(run.sum)} points`;
  if(o.place){map.size();show(r,true)}setTimeout(()=>A.style.transition='');
  if(!last){new Image().src=src(run.l[run.i+1].p.id,'l')}
  $('[data-next]',box).focus({preventScroll:true})}
/* draws a guess and the real spot on the map. For a photo known only by country, the whole country is the target */
function show(r,one){
  const mid=r.land&&WorldMap.middle(r.land),at=mid||r.to;if(r.land&&one)map.hi=r.land;
  if(!one&&r.g)map.pin({...r.g,room:[-9,-9,9,9]},mk('gdot',''));
  if(r.g&&r.to){const l={a:r.g,b:r.to,t:one&&!calm?0:1};map.lines.push(l);if(one&&!calm){const t0=performance.now()+350,f=t=>{l.t=clamp((t-t0)/700,0,1);map.ask();if(l.t<1&&run)requestAnimationFrame(f)};requestAnimationFrame(f)}}
  if(!r.in||!one)map.pin({...(r.in?r.g:at),room:one?[-34,-78,34,4]:[-22,-54,22,3]},mk('gtru'+(one?'':' sm'),`<div><img alt="" src="${src(r.q.p.id,'t')}"></div>`));
  if(one)map.fit([r.g,r.to,!r.in&&at,r.in&&mid].filter(Boolean),{pad:innerWidth<innerHeight?[Math.min(88,map.h*.54),86,Math.min(40,map.h*.12),54]:[Math.min(112,map.h*.5),96,Math.min(70,map.h*.16),86],max:r.land?4.4:r.g?7:4.5})}
function count(e,to,pre='+'){if(calm||!to){e.textContent=pre+num(to);return}const t0=performance.now(),f=t=>{const u=clamp((t-t0)/900,0,1);e.textContent=pre+num(to*(1-(1-u)**3));if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

/* the final score */
const WORDS=[[.9,'Were you on the trip with me?'],[.7,'You really know your way around.'],[.45,'Not bad. You have clearly traveled a bit.'],[.2,'Right planet, at least.'],[0,'Well, I hope you enjoyed the photos.']];
/* and the same when only the date was being guessed */
const DAYS=[[.9,'Did you go through my camera roll?'],[.7,'You have a great sense of time.'],[.45,'Not bad at all.'],[.2,'Right decade, at least.'],[0,'Well, I hope you enjoyed the photos.']];
function finish(){
  const o=run.o,max=run.l.length*FULL*(o.place+o.date),f=run.sum/max,board=SCORES.on;A.className='ga over'+(o.place?'':' nomap');$('.gr',play).textContent='Final score';$('.gp0',play).textContent='';
  const lost=SCORES.note?`<p class="nt">${esc(SCORES.note)}</p>`:'';
  end.hidden=false;end.scrollTop=0;end.innerHTML=`<p class="big"><strong>0</strong><span>of ${num(max)} points</span></p><p class="say2">${(o.place?WORDS:DAYS).find(w=>f>=w[0])[1]}</p>${board&&run.sum?`<form class="ini" novalidate><label for="ini">Leave your initials on the leaderboard</label><div><input id="ini" maxlength="12" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-describedby="inm"><button class="go">Save score</button></div><p id="inm" role="alert"></p></form>`:''}${board?`<div class="tabs" role="group" aria-label="What to show"><button type="button" aria-pressed="true" data-tab="rs">Your rounds</button><button type="button" aria-pressed="false" data-tab="bd">Leaderboard</button></div>`:''}<ol class="rs">${run.done.map(r=>`<li><img alt="" src="${src(r.q.p.id,'t')}"><div><b>${esc(r.q.p.place)}</b><small>${[o.place?(!r.g?'no pin':r.in?'right country':miles(r.km)+(r.land?' off':' away')):'',o.date?(r.said===null?'no date':r.off===0?'right date':months(r.off)+' off'):''].filter(Boolean).join(', ')}</small></div><strong>${num(r.pts)}</strong></li>`).join('')}</ol>${board?`<div class="bd" hidden><ol class="hs"><li class="no">Loading scores</li></ol>${lost}</div>`:''}`;
  if(board){$$('[data-tab]',end).forEach(b=>b.onclick=()=>tab(b.dataset.tab));sign(run)}
  count($('.big strong',end),run.sum,'');
  box.innerHTML='<div class="two"><button type="button" class="go" data-again>Play again</button><button type="button" class="go alt" data-x>Change settings</button></div>';$('[data-again]',box).onclick=start;
  if(o.place){map.clear();map.size();run.done.forEach(r=>show(r,false));map.fit(run.done.flatMap(r=>[r.g,r.in?null:r.land?WorldMap.middle(r.land):r.to]).filter(Boolean),{pad:innerWidth<innerHeight?[50,34,30,34]:[80,70,60,70],max:5})}
  const ini=matchMedia('(hover:hover) and (pointer:fine)').matches&&$('#ini',end);(ini||$('[data-again]',box)).focus({preventScroll:true})}

/* the leaderboard: the best five on the page, the best ten on the last screen */
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const row=(s,n,me)=>`<li${me?' class="you"':''}><i>${n}</i><b>${s.name}</b><span>${num(s.points)}</span></li>`;
function rows(l,n,me){const k=l.indexOf(me);return l.length?l.slice(0,n).map((s,i)=>row(s,i+1,s===me)).join('')+(k>=n?row(me,k+1,true):''):'<li class="no">No scores yet. Yours could be the first.</li>'}
const DOWN='<li class="no">The leaderboard can\u2019t be reached right now.</li>';
const tab=t=>{$$('[data-tab]',end).forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===t));$('.rs',end).hidden=t!=='rs';$('.bd',end).hidden=t!=='bd'};
function sign(game){
  const f=$('.ini',end),still=()=>run===game&&!end.hidden;
  SCORES.top().then(l=>{if(!still())return;$('.hs',end).innerHTML=rows(l,10);const n=1+l.filter(s=>s.points>=game.sum).length;if(f&&n<=SCORES.keep)$('label',f).innerHTML=`<b>You\u2019re in ${nth(n)} place.</b> Leave your initials.`},()=>{if(!still())return;$('.hs',end).innerHTML=DOWN;f?.remove()});
  if(!f)return;const x=$('input',f),b=$('button',f),say=t=>{$('#inm',f).textContent=t};
  try{x.value=SCORES.clean(localStorage.getItem('whereName')||'')}catch{}
  x.oninput=()=>{const v=SCORES.clean(x.value);if(v!==x.value)x.value=v;say('')};
  f.onsubmit=async e=>{e.preventDefault();const n=SCORES.clean(x.value);if(!SCORES.ok(n)){say(n.length<3?'It takes three letters.':'Please choose different initials.');x.focus();return}
    b.disabled=true;b.textContent='Saving';
    try{const{list,me}=await SCORES.add(n,game.sum);try{localStorage.setItem('whereName',n)}catch{}five();if(!still())return;
      const k=list.indexOf(me)+1,p=document.createElement('p');p.className='kept';p.setAttribute('role','status');p.innerHTML=k?`<b>${n}</b> is ${nth(k)} on the leaderboard.`:`<b>${n}</b> is on the leaderboard.`;p.tabIndex=-1;f.replaceWith(p);$('.hs',end).innerHTML=rows(list,10,me);tab('bd');p.focus({preventScroll:true});$('.you',end)?.scrollIntoView({block:'center',behavior:calm?'auto':'smooth'})}
    catch{if(!still())return;b.disabled=false;b.textContent='Save score';say('That did not save. Please try again.')}}}
const five=()=>SCORES.top().then(l=>{$('#five').innerHTML=rows(l,5)},()=>{$('#five').innerHTML=DOWN});
if(SCORES.on){$('.hi').hidden=false;$('#fivenote').textContent=SCORES.note;
new IntersectionObserver((es,ob)=>{if(es.some(e=>e.isIntersecting)){ob.disconnect();five()}},{rootMargin:'300px'}).observe($('#five'))}

/* leaving, and looking closer at the photo */
play.addEventListener('click',e=>{if(e.target.closest('[data-x]'))play.close()});
play.addEventListener('close',()=>{if(play.open)return;clock(null);run=null;document.documentElement.style.overflow='';img.removeAttribute('src');back.removeAttribute('src');$('#gstart').focus({preventScroll:true})});
const tall=()=>innerWidth<innerHeight;
pic.onclick=e=>{if(tall()&&run?.o.place){A.classList.toggle('onpic',!A.classList.contains('onpic'));A.classList.remove('onmap');return}pic.classList.toggle('zoom');aim(e)};
const aim=e=>{const r=img.getBoundingClientRect(),b=pic.getBoundingClientRect();pic.style.setProperty('--ox',clamp((e.clientX-b.left)/b.width*100,0,100)+'%');pic.style.setProperty('--oy',clamp((e.clientY-b.top)/b.height*100,0,100)+'%')};
pic.onpointermove=e=>{if(pic.classList.contains('zoom'))aim(e)};
form.onsubmit=e=>{e.preventDefault();start()};
}
