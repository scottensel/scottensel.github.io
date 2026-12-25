/* TimeGuesser's leaderboard.
   GitHub Pages cannot save anything, so scores that everyone can see are kept in a free Google database called Firestore.
   Put that project's ID between the quotes below. While it is empty, the leaderboard stays hidden. */
window.SCORES=(()=>{
const PROJECT='';

const KEEP=100;
/* initials that would be rude on a leaderboard, scrambled so they are not sitting here in plain sight */
const RUDE=new Set(atob('QVNTIENVTSBDTlQgQ1VOIENPQyBDT0sgRElDIERJSyBESVggRkFHIEZBUCBGQ0sgRktVIEZVQyBGVUsgRlVYIEZVUSBKQVAgSklaIEtLSyBLWVMgTkFaIE5HQSBOR1IgTklHIFBJUyBQT08gUFVTIFNFWCBTSFQgU0xUIFNVQyBTVUsgVElUIFRXVCBWQUcgV09QIFdURiBYWFggSE9F').split(' '));
const clean=s=>s.normalize('NFD').toUpperCase().replace(/[^A-Z]/g,'').slice(0,3),ok=n=>/^[A-Z]{3}$/.test(n)&&!RUDE.has(n);
/* highest first. Equal scores keep their order, so whoever got there first stays ahead */
const sort=l=>l.filter(s=>ok(s.name)&&s.points>0).sort((a,b)=>b.points-a.points);

/* scores on this device */
let kept=[];
const read=()=>{try{const l=JSON.parse(localStorage.getItem('whereScores')||'[]');return Array.isArray(l)?l:kept}catch{return kept}};
const here={async top(){return[...(window.SITE_DEMO||[]).map(([name,points])=>({name,points})),...read()]},
  async add(s){kept=[...read(),s];try{localStorage.setItem('whereScores',JSON.stringify(sort(kept).slice(0,KEEP)))}catch{}}};

/* scores everyone can see */
const call=async(path,body)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);
  try{const r=await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:c.signal});
    if(!r.ok)throw new Error('The leaderboard answered '+r.status);return await r.json()}finally{clearTimeout(t)}};
const there={async top(){const r=await call(':runQuery',{structuredQuery:{from:[{collectionId:'scores'}],orderBy:[{field:{fieldPath:'points'},direction:'DESCENDING'}],limit:KEEP}});
    return r.filter(x=>x.document).map(({document:{fields:f}})=>({name:f.name?.stringValue||'',points:+f.points?.integerValue||0}))},
  /* the number in front gets smaller over time, so that of two equal scores the older one comes first */
  async add(s){await call(`/scores?documentId=${(9e12-Date.now()).toString(36)}${Math.random().toString(36).slice(2,8)}`,{fields:{name:{stringValue:s.name},points:{integerValue:String(s.points)}}})}};

const store=PROJECT?there:here;let list=null,at=0;
/* asked at most once a minute */
async function top(){if(!list||Date.now()-at>6e4){list=sort(await store.top());at=Date.now()}return list}
async function add(name,points){const l=await top(),me={name,points};await store.add(me);list=sort([...l,me]);at=Date.now();return{list,me}}
return{on:!!(PROJECT||window.SITE_DEMO),shared:!!PROJECT,note:PROJECT?'':window.SITE_DEMO?'These are sample scores, only for this preview. Yours are real.':'Scores on this device',keep:KEEP,clean,ok,top,add};
})();
