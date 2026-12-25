/* A small world map you can drag, zoom and pin. It is drawn from world.js, so nothing is loaded from other websites.
   Used by the photo map and by the guessing game. */
window.WorldMap=(()=>{
const here=document.currentScript.src.replace(/[^/]*$/,''),U=1000,R=Math.PI/180;
const mx=g=>(g/360+.5)*U,my=a=>(.5-Math.log(Math.tan(Math.PI/4+Math.max(-84,Math.min(84,a))*R/2))/(2*Math.PI))*U;
const ml=x=>(((x/U-.5)*360+180)%360+360)%360-180,mt=y=>(2*Math.atan(Math.exp((.5-y/U)*2*Math.PI))-Math.PI/2)/R;
const near=(x,c)=>x+Math.round((c-x)/U)*U,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TOP=my(81),BOT=my(-58);
const calm=matchMedia('(prefers-reduced-motion:reduce)');
/* kilometres between two places */
const dist=(a,b)=>{const p=Math.sin((b.lat-a.lat)*R/2)**2+Math.cos(a.lat*R)*Math.cos(b.lat*R)*Math.sin((b.lng-a.lng)*R/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(p)))};
/* the shortest path over the globe, as points */
const arc=(a,b,n=60)=>{const v=p=>[Math.cos(p.lat*R)*Math.cos(p.lng*R),Math.cos(p.lat*R)*Math.sin(p.lng*R),Math.sin(p.lat*R)],p=v(a),q=v(b),w=Math.acos(clamp(p[0]*q[0]+p[1]*q[1]+p[2]*q[2],-1,1));if(w<1e-6)return[a,b];
  return Array.from({length:n+1},(_,i)=>{const t=i/n,s=Math.sin((1-t)*w)/Math.sin(w),u=Math.sin(t*w)/Math.sin(w),c=p.map((k,j)=>k*s+q[j]*u);return{lat:Math.atan2(c[2],Math.hypot(c[0],c[1]))/R,lng:Math.atan2(c[1],c[0])/R}})};

let geo=null,wait=null;
const load=()=>wait??=new Promise((ok,no)=>{if(window.WORLD)return ok(geo=prep(WORLD));const s=document.createElement('script');s.src=here+'world.js?v=ed9a5f15';s.onload=()=>ok(geo=prep(WORLD));s.onerror=()=>{wait=null;s.remove();no(new Error('The map could not be loaded'))};document.head.append(s)});
function prep({tf:[[kx,ky],[tx,ty]],arcs,c,l,s,p}){
  const A=arcs.map(a=>{let x=0,y=0;const o=new Float64Array(a.length*2);a.forEach(([dx,dy],i)=>{x+=dx;y+=dy;o[i*2]=mx(x*kx+tx);o[i*2+1]=my(y*ky+ty)});return o});
  const used=new Set();
  const ring=ids=>{const r=[];for(const i of ids){const a=A[i<0?~i:i],n=a.length/2;for(let k=r.length?1:0;k<n;k++){const j=i<0?n-1-k:k;r.push(a[j*2],a[j*2+1])}}return r};
  /* the same outline with steps too small to see from far away left out */
  const rough=(path,r,shut)=>{let x=1e9,y=1e9,n=0;const last=r.length-2;for(let i=0;i<=last;i+=2){if(n&&i<last&&Math.abs(r[i]-x)+Math.abs(r[i+1]-y)<.28)continue;x=r[i];y=r[i+1];n++?path.lineTo(x,y):path.moveTo(x,y)}if(shut)path.closePath()};
  const shape=g=>{const rings=(g.t?g.a.flatMap(q=>q.map(ring)):g.a.map(ring)),path=new Path2D(),lite=new Path2D(),b=[1e9,1e9,-1e9,-1e9];
    for(const r of rings){for(let i=0;i<r.length;i+=2){i?path.lineTo(r[i],r[i+1]):path.moveTo(r[i],r[i+1]);if(r[i]<b[0])b[0]=r[i];if(r[i]>b[2])b[2]=r[i];if(r[i+1]<b[1])b[1]=r[i+1];if(r[i+1]>b[3])b[3]=r[i+1]}path.closePath();rough(lite,r,true)}
    return{rings,path,lite,b}};
  const line=(ids,path,skip)=>{for(const i of ids){const k=i<0?~i:i;if(skip){if(used.has(k))continue;used.add(k)}const a=A[k];let on=false;for(let j=0;j<a.length;j+=2){const cut=j&&((a[j]<.01&&a[j-2]<.01)||(a[j]>U-.01&&a[j-2]>U-.01));on&&!cut?path.lineTo(a[j],a[j+1]):path.moveTo(a[j],a[j+1]);on=true}}};
  const lands=c.map(g=>{const o=shape(g);o.n=g.n;o.x=mx(g.x);o.y=my(g.y);o.z=g.z;o.edge=new Path2D();o.edgeLite=new Path2D();const ids=g.a.flat(3).filter(i=>!used.has(i<0?~i:i));line(ids,o.edge,true);new Set(ids.map(i=>i<0?~i:i)).forEach(i=>{const a=A[i];if(!(a[0]<.01&&a.at(-2)<.01)&&!(a[0]>U-.01&&a.at(-2)>U-.01))rough(o.edgeLite,a)});return o});
  const states=new Path2D();s.forEach(a=>line(a,states));
  lands.sort((a,b)=>a.z-b.z||(b.b[2]-b.b[0])-(a.b[2]-a.b[0]));
  return{lands,by:Object.fromEntries(lands.map(o=>[o.n,o])),lakes:l.map(shape),states,towns:p.split('\n').map(t=>{const[n,a,g,z,k]=t.split('|');return{n,x:mx(+g),y:my(+a),z:+z,k:+k}})}}

const inRings=(rings,x,y)=>{let o=false;for(const r of rings)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])o=!o;return o};
/* is a point inside a country, and if not, where is the closest bit of its border */
function border(name,q){
  const o=geo?.by[name];if(!o)return null;const x=mx(q.lng),y=my(q.lat);if(inRings(o.rings,x,y))return{inside:true,km:0,lat:q.lat,lng:q.lng};
  let best=null,bd=1e18;for(const r of o.rings)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const ax=near(r[j],x),bx=ax+(r[i]-r[j]),dx=bx-ax,dy=r[i+1]-r[j+1],u=clamp(((x-ax)*dx+(y-r[j+1])*dy)/(dx*dx+dy*dy||1),0,1),px=ax+u*dx,py=r[j+1]+u*dy,d=(px-x)**2+(py-y)**2;if(d<bd){bd=d;best={lat:mt(py),lng:ml(px)}}}
  return{inside:false,km:dist(q,best),...best}}
const middle=name=>{const o=geo?.by[name];return o&&{lat:mt(o.y),lng:ml(o.x)}};
const countryAt=q=>{const x=mx(q.lng),y=my(q.lat);return geo?.lands.find(o=>x>=o.b[0]&&x<=o.b[2]&&y>=o.b[1]&&y<=o.b[3]&&inRings(o.rings,x,y))?.n||''};

class View{
  constructor(el,{wheel=true,label='Map',onpick,onmove,role='group',max=9}={}){
    Object.assign(this,{el,wheel,onpick,onmove,max,x:U/2,y:my(25),z:1,min:0,pins:[],lines:[],hi:null,goal:null});
    el.classList.add('wm');el.tabIndex=0;el.setAttribute('role',role);el.setAttribute('aria-label',label);
    el.innerHTML='<canvas aria-hidden="true"></canvas><i class="cross" aria-hidden="true"></i><div class="pins"></div><div class="zm"><button type="button" aria-label="Zoom in"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M8 2v12M2 8h12"/></svg></button><button type="button" aria-label="Zoom out"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M2 8h12"/></svg></button></div><p class="hint" aria-hidden="true"></p>';
    this.cv=el.querySelector('canvas');this.g=this.cv.getContext('2d');this.top=el.querySelector('.pins');this.tw=new Map();
    const[zi,zo]=el.querySelectorAll('.zm button');zi.onclick=()=>this.step(1);zo.onclick=()=>this.step(-1);
    new ResizeObserver(()=>this.size()).observe(el);
    new MutationObserver(()=>{this.col=null;this.ask()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-mode']});
    document.fonts?.ready.then(()=>{this.tw.clear();this.ask()});
    this.wire();this.size();
  }
  /* size and drawing */
  size(){
    const w=this.el.clientWidth,h=this.el.clientHeight;if(!w||!h)return;const d=Math.min(devicePixelRatio||1,2);
    if(w===this.w&&h===this.h&&d===this.d)return;const first=!this.w;this.w=w;this.h=h;this.d=d;this.cv.width=Math.round(w*d);this.cv.height=Math.round(h*d);
    /* zoomed all the way out, the whole world fits across the frame */
    this.min=Math.log2(w/256);if(first)this.z=this.min;
    this.draw()}
  get k(){return 256*2**this.z/U}
  ask(){this.raf||=requestAnimationFrame(()=>{this.raf=0;this.draw()})}
  set(x,y,z){this.z=clamp(z,this.min,this.max);const k=this.k,m=this.h/2/k;this.x=((x%U)+U)%U;this.y=TOP+m>BOT-m?(TOP+BOT)/2:clamp(y,TOP+m,BOT-m);this.ask()}
  home(ms=0){this.go(U*.53,my(28),this.min,ms)}
  at(px,py){const k=this.k;return{lat:mt(this.y+(py-this.h/2)/k),lng:ml(this.x+(px-this.w/2)/k)}}
  px(q){const k=this.k;return[(near(mx(q.lng),this.x)-this.x)*k+this.w/2,(my(q.lat)-this.y)*k+this.h/2]}
  zoomAt(px,py,dz){const k0=this.k,z=clamp(this.z+dz,this.min,this.max),wx=this.x+(px-this.w/2)/k0,wy=this.y+(py-this.h/2)/k0,k1=256*2**z/U;this.set(wx-(px-this.w/2)/k1,wy-(py-this.h/2)/k1,z)}
  colors(){if(this.col)return this.col;const s=getComputedStyle(this.el),v=n=>s.getPropertyValue('--'+n).trim();return this.col={sea:v('sea'),land:v('land'),edge:v('edge'),lbl:v('lbl'),hi:v('hi'),ln:v('ln')}}
  draw(){
    const{g,w,h,d}=this;if(!w||!geo)return;const k=this.k,c=this.colors(),px=1/k;
    g.setTransform(1,0,0,1,0,0);g.fillStyle=c.sea;g.fillRect(0,0,this.cv.width,this.cv.height);g.lineJoin='round';
    const L=this.x-w/2/k,Rr=this.x+w/2/k,T=this.y-h/2/k,B=this.y+h/2/k;
    for(let n=Math.floor(L/U);n<=Math.floor(Rr/U);n++){
      g.setTransform(d*k,0,0,d*k,d*(w/2-(this.x-n*U)*k),d*(h/2-this.y*k));
      const a=L-n*U,b=Rr-n*U,on=o=>o.b[2]>=a&&o.b[0]<=b&&o.b[3]>=T&&o.b[1]<=B,see=geo.lands.filter(on),far=this.z<3.2,P=far?'lite':'path',E=far?'edgeLite':'edge';
      g.fillStyle=c.land;for(const o of see)g.fill(o[P],'evenodd');
      if(this.hi)for(const o of see)if(this.hi===o.n){g.fillStyle=c.hi;g.fill(o[P],'evenodd')}
      g.strokeStyle=c.edge;
      if(this.z>3){g.globalAlpha=Math.min(1,this.z-3)*.45;g.lineWidth=.7*px;g.stroke(geo.states);g.globalAlpha=1}
      g.fillStyle=c.sea;for(const o of geo.lakes)if(on(o)&&(o.b[2]-o.b[0])*k>3)g.fill(o[P],'evenodd');
      g.lineWidth=.85*px;for(const o of see)g.stroke(o[E])}
    g.setTransform(d,0,0,d,0,0);this.words(g,c,k);
    for(const l of this.lines)this.trace(g,l,c,k);
    for(const p of this.pins){const[x,y]=this.px(p);p.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}
    this.onmove?.(this)}
  /* names, most important first, skipping any that would overlap */
  words(g,c,k){
    const{w,h,z}=this,used=this.pins.filter(p=>p.room).map(p=>{const[x,y]=this.px(p);const o=p.room;return[x+o[0],y+o[1],x+o[2],y+o[3]]}),free=(a,b,e,f)=>{for(const r of used)if(a<r[2]&&e>r[0]&&b<r[3]&&f>r[1])return false;return true};
    const wide=(t,f)=>{const key=f+t;let n=this.tw.get(key);if(n===undefined){g.font=f;this.tw.set(key,n=g.measureText(t).width)}return n};
    const fam='"DM Sans",Arial,sans-serif';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle=c.land;g.fillStyle=c.lbl;
    const spot=o=>{const x=(near(o.x,this.x)-this.x)*k+w/2,y=(o.y-this.y)*k+h/2;return x>-120&&x<w+120&&y>-20&&y<h+20?[x,y]:null};
    const big=z>4?15:z>2.6?14:12.5;
    for(const o of geo.lands){if(o.z>z+(o.z>3.9?-.6:.9))continue;const q=spot(o);if(!q)continue;const f=`650 ${big}px ${fam}`,n=wide(o.n,f),box=[q[0]-n/2-5,q[1]-big*.7,q[0]+n/2+5,q[1]+big*.7];if(!free(...box))continue;used.push(box);
      g.font=f;g.textAlign='center';g.lineWidth=3.5;g.globalAlpha=.85;g.strokeText(o.n,q[0],q[1]);g.globalAlpha=1;g.fillText(o.n,q[0],q[1])}
    if(z<3)return;const f=`500 12px ${fam}`;
    for(const o of geo.towns){if(o.z>z+.35)break;const q=spot(o);if(!q)continue;const n=wide(o.n,f);let side=1,box=[q[0]-4,q[1]-8,q[0]+n+11,q[1]+8];
      if(!free(...box)){side=-1;box=[q[0]-n-11,q[1]-8,q[0]+4,q[1]+8];if(!free(...box))continue}used.push(box);
      g.globalAlpha=.9;g.beginPath();g.arc(q[0],q[1],o.k?2.8:2.1,0,7);g.fill();g.font=f;g.textAlign=side>0?'left':'right';g.lineWidth=3;g.strokeText(o.n,q[0]+side*7,q[1]);g.fillText(o.n,q[0]+side*7,q[1]);g.globalAlpha=1}}
  trace(g,l,c,k){
    l.p??=arc(l.a,l.b);let x0=near(mx(l.p[0].lng),this.x);const n=Math.max(1,Math.round((l.p.length-1)*(l.t??1)));g.beginPath();
    for(let i=0;i<=n;i++){const x=near(mx(l.p[i].lng),x0);x0=x;const X=(x-this.x)*k+this.w/2,Y=(my(l.p[i].lat)-this.y)*k+this.h/2;i?g.lineTo(X,Y):g.moveTo(X,Y)}
    g.lineCap='round';g.setLineDash([]);g.strokeStyle='rgb(255 255 255/.9)';g.lineWidth=5.5;g.stroke();g.setLineDash([1,8]);g.strokeStyle=c.ln;g.lineWidth=3.600;g.stroke();g.setLineDash([])}
  /* pins are ordinary elements that sit on top of the drawing */
  pin(q,el){const p={...q,el};el.classList.add('wp');this.top.append(el);this.pins.push(p);this.ask();return p}
  drop(p){p?.el.remove();this.pins=this.pins.filter(q=>q!==p);this.ask()}
  clear(){this.pins.forEach(p=>p.el.remove());this.pins=[];this.lines=[];this.hi=null;this.ask()}
  /* moving the view */
  stop(){cancelAnimationFrame(this.fly);this.fly=0;this.goal=null}
  go(x,y,z,ms){
    this.stop();if(!this.w)return;z=clamp(z,this.min,this.max);if(calm.matches||ms===0)return this.set(x,y,z);
    /* one smooth swoop that zooms out and back in over long distances (van Wijk and Nuij) */
    const w0=this.w/this.k,w1=this.w/(256*2**z/U),ax=this.x,ay=this.y;x=near(x,ax);const dx=x-ax,dy=y-ay,d1=Math.hypot(dx,dy),r=1.35;let S,at;
    if(d1<1e-6){S=Math.log(w1/w0)/r;at=t=>[ax,ay,w0*Math.exp(r*t*S)]}
    else{const r2=r*r,f=(w,s)=>{const b=(w1*w1-w0*w0+s*r2*r2*d1*d1)/(2*w*r2*d1);return Math.log(Math.sqrt(b*b+1)-b)},r0=f(w0,1),r1=f(w1,-1);S=(r1-r0)/r;at=t=>{const s=t*S,u=w0/(r2*d1)*(Math.cosh(r0)*Math.tanh(r*s+r0)-Math.sinh(r0));return[ax+u*dx,ay+u*dy,w0*Math.cosh(r0)/Math.cosh(r*s+r0)]}}
    ms??=clamp(Math.abs(S)*420,350,1500);const t0=performance.now();
    const f=t=>{const u=clamp((t-t0)/ms,0,1),e=u<.5?4*u**3:1-(-2*u+2)**3/2,[X,Y,wv]=at(e);this.set(X,Y,Math.log2(this.w/wv*U/256));if(u<1)this.fly=requestAnimationFrame(f);else{this.fly=0;this.set(x,y,z)}};this.fly=requestAnimationFrame(f)}
  fit(qs,{pad=60,max=6,ms}={}){
    if(!qs.length||!this.w)return;const xs=qs.map(q=>((mx(q.lng)%U)+U)%U).sort((a,b)=>a-b);let gap=xs[0]+U-xs.at(-1),s=0;for(let i=1;i<xs.length;i++)if(xs[i]-xs[i-1]>gap){gap=xs[i]-xs[i-1];s=i}
    const x0=xs[s],x1=x0+U-gap,ys=qs.map(q=>my(q.lat)),y0=Math.min(...ys),y1=Math.max(...ys),p=typeof pad==='number'?[pad,pad,pad,pad]:pad,tight=Math.min(1,this.h*.62/(p[0]+p[2]),this.w*.62/(p[1]+p[3])),P=p.map(v=>v*tight);
    const k=Math.min((this.w-P[1]-P[3])/Math.max(1e-6,x1-x0),(this.h-P[0]-P[2])/Math.max(1e-6,y1-y0)),z=clamp(Math.log2(Math.max(1e-3,k)*U/256),this.min,max),kk=256*2**z/U;
    this.go((x0+x1)/2+(P[1]-P[3])/2/kk,(y0+y1)/2+(P[2]-P[0])/2/kk,z,ms)}
  step(d){this.ease(this.w/2,this.h/2,d)}
  ease(px,py,dz){cancelAnimationFrame(this.fly);this.fly=0;const z=clamp((this.goal?this.goal.z:this.z)+dz,this.min,this.max),run=!this.goal;this.goal={z,px,py};if(calm.matches){this.zoomAt(px,py,z-this.z);this.goal=null;return}if(run){const f=()=>{const o=this.goal;if(!o)return;const e=o.z-this.z;if(Math.abs(e)<.004){this.zoomAt(o.px,o.py,e);this.goal=null}else{this.zoomAt(o.px,o.py,e*.24);requestAnimationFrame(f)}};requestAnimationFrame(f)}}
  tell(t){const p=this.el.querySelector('.hint');p.textContent=t;p.classList.add('on');clearTimeout(this.ht);this.ht=setTimeout(()=>p.classList.remove('on'),1300)}
  /* mouse, touch and keyboard */
  wire(){
    const{el}=this,on=new Map();let start=null,moved=false,many=false,vx=0,vy=0,lt=0;
    const rel=e=>{const r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    el.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('.zm'))return;this.stop();on.set(e.pointerId,rel(e));if(on.size===1){moved=many=false;start=rel(e);vx=vy=0;lt=e.timeStamp}else{many=moved=true;for(const id of on.keys())try{el.setPointerCapture(id)}catch{}}});
    el.addEventListener('pointermove',e=>{const a=on.get(e.pointerId);if(!a)return;const n=rel(e),k=this.k;
      if(on.size===1){if(!moved){if(Math.hypot(n[0]-start[0],n[1]-start[1])<6)return;moved=true;try{el.setPointerCapture(e.pointerId)}catch{}el.classList.add('drag')}
        const dx=n[0]-a[0],dy=n[1]-a[1],dt=Math.max(1,e.timeStamp-lt);lt=e.timeStamp;vx=.7*dx/dt+.3*vx;vy=.7*dy/dt+.3*vy;this.set(this.x-dx/k,this.y-dy/k,this.z)}
      else if(on.size===2){const o=[...on].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(a[0]-o[0],a[1]-o[1])||1,d1=Math.hypot(n[0]-o[0],n[1]-o[1])||1,dx=(n[0]-a[0])/2,dy=(n[1]-a[1])/2;
        this.set(this.x-dx/k,this.y-dy/k,this.z);this.zoomAt((n[0]+o[0])/2,(n[1]+o[1])/2,Math.log2(d1/d0))}
      on.set(e.pointerId,n)});
    const up=e=>{if(!on.delete(e.pointerId)||on.size)return;el.classList.remove('drag');
      if(e.type==='pointerup'&&!moved){if(!e.target.closest('button'))this.onpick?.(this.at(...rel(e)))}
      else if(moved&&!many&&e.timeStamp-lt<60&&Math.hypot(vx,vy)>.15&&!calm.matches){let t=performance.now();const f=n=>{const dt=Math.min(40,n-t);t=n;const s=.995**dt;vx*=s**.9;vy*=s**.9;this.set(this.x-vx*dt/this.k,this.y-vy*dt/this.k,this.z);this.fly=Math.hypot(vx,vy)>.02?requestAnimationFrame(f):0};this.fly=requestAnimationFrame(f)}};
    el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
    el.addEventListener('click',e=>{if(moved&&e.detail){e.stopPropagation();e.preventDefault();moved=false}},true);
    el.addEventListener('dblclick',e=>{if(!e.target.closest('button'))this.ease(...rel(e),1)});
    el.addEventListener('wheel',e=>{if(!this.wheel&&!e.ctrlKey&&!e.metaKey){if(Math.abs(e.deltaY)>4)this.tell(`Hold ${/Mac|iP/.test(navigator.platform)?'\u2318':'Ctrl'} and scroll to zoom`);return}e.preventDefault();this.ease(...rel(e),clamp(-e.deltaY*(e.deltaMode===1?.05:e.ctrlKey&&Math.abs(e.deltaY)<40?.012:.0032),-.8,.8))},{passive:false});
    el.addEventListener('keydown',e=>{if(e.target!==el||e.ctrlKey||e.metaKey||e.altKey)return;const k=this.k,s=70/k,m={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[e.key];
      if(m){this.stop();this.set(this.x+m[0],this.y+m[1],this.z)}else if(e.key==='+'||e.key==='=')this.step(.7);else if(e.key==='-'||e.key==='_')this.step(-.7);else if((e.key==='Enter'||e.key===' ')&&this.onpick)this.onpick(this.at(this.w/2,this.h/2));else return;e.preventDefault()});
  }
}
return{load,View,dist,arc,border,middle,countryAt}})();
