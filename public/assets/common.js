/* সাধারণ: হেডার/ফুটার (মূল সাইটের মতো), API-সহায়ক, মালিকের কী-গেট */
(function(){
'use strict';
const KEY='ur_key', MAIN='https://bd-2026-election-down-to-every-union.netlify.app/';
const getKey=()=>{try{return localStorage.getItem(KEY)||''}catch(e){return ''}};
const setKey=k=>{try{localStorage.setItem(KEY,k)}catch(e){}};
const clearKey=()=>{try{localStorage.removeItem(KEY)}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let _cfg;
const config=()=>_cfg||(_cfg=fetch('/api/config',{cache:'no-store'}).then(r=>r.json()).catch(()=>({mode:'owner'})));
async function api(path,opts){
  const h=Object.assign({},(opts&&opts.headers)||{}); const k=getKey(); if(k) h['x-admin-key']=k;
  const r=await fetch(path,Object.assign({cache:'no-store'},opts||{},{headers:h}));
  const d=await r.json().catch(()=>({}));
  return {r,d};
}
function gate(msg){
  const m=document.getElementById('main'); if(!m) return;
  m.innerHTML=`<div class="gate card"><h2>মালিকের প্রবেশ</h2><p class="soft sm">এই সংস্করণ শুধু মালিকের জন্য। কী দিন।</p>
   ${msg?`<div class="msg err">${esc(msg)}</div>`:''}
   <form id="gf"><label class="field"><span>অ্যাডমিন কী</span><input id="gk" type="password" autocomplete="current-password" required></label>
   <button class="btn" type="submit">প্রবেশ</button></form></div>`;
  document.getElementById('gf').addEventListener('submit',e=>{e.preventDefault();setKey(document.getElementById('gk').value.trim());location.reload();});
}
// API-উত্তর ব্যবহারযোগ্য? না হলে গেট দেখায়; true = চালিয়ে যান
function ok(x){
  if(x.r.ok) return true;
  if(x.r.status===401) gate(getKey()?'কী ঠিক নয়।':''); 
  else if(x.r.status===429||x.r.status===503) gate(x.d.error||'এখন প্রবেশ করা যাচ্ছে না।');
  else { const m=document.getElementById('main'); if(m) m.innerHTML=`<div class="msg err" style="margin-top:2rem">${esc(x.d.error||'লোড করা যায়নি, রিফ্রেশ করুন।')}</div>`; }
  return false;
}
async function chrome(active){
  const cfg=await config(); const owner=cfg.mode==='owner';
  const items=[['/','ইউপি ১ম ধাপ','home'],['/sample.html','নমুনা রিপোর্ট','sample']];
  if(owner&&getKey()) items.push(['/admin.html','অ্যাডমিন','admin']);
  const lis=items.map(([h,l,k])=>`<li><a href="${h}" class="${k===active?'on':''}">${l}</a></li>`).join('')
    +`<li><a href="${MAIN}" target="_blank" rel="noopener">মূল সাইট ↗</a></li>`
    +(owner&&getKey()?`<li><button class="lnk" id="logout" type="button">বের হন</button></li>`:'');
  const h=document.getElementById('hdr');
  if(h) h.innerHTML=`<header class="hdr"><div class="wrap"><div class="top"><a class="brand" href="/">বাংলাদেশ নির্বাচন ২০২৬</a><span class="xs muted">${owner?'<span class="ownertag">মালিক-সংস্করণ</span>':''}ইউনিয়ন পরিষদ ২০২৭ · ১ম ধাপ</span></div>
   <nav id="nav" aria-label="প্রধান মেনু"><button class="menu-btn" type="button" id="mbtn" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>মেনু</button><ul>${lis}</ul></nav></div></header>`;
  const f=document.getElementById('ftr');
  if(f) f.innerHTML=`<footer class="ftr"><p>২০২৬ জাতীয় নির্বাচনের গেজেট-যাচাইকৃত কেন্দ্রভিত্তিক ফলাফলের ভিত্তিতে তৈরি</p><p>এটি একটি স্বতন্ত্র (independent) নাগরিক-উদ্যোগে তৈরি বিশ্লেষণধর্মী প্রকল্প — বাংলাদেশ নির্বাচন কমিশন বা অন্য কোনো সরকারি সংস্থার অফিসিয়াল ওয়েবসাইট নয়। ইউপি নির্বাচন দলীয় প্রতীকহীন; এখানকার তথ্য কোনো প্রার্থী বা দলের পক্ষে-বিপক্ষে নয় এবং ফলাফলের পূর্বাভাসও নয়।</p></footer>`;
  const nav=document.getElementById('nav'), b=document.getElementById('mbtn');
  if(b) b.addEventListener('click',()=>{const o=nav.classList.toggle('open');b.setAttribute('aria-expanded',o)});
  const lo=document.getElementById('logout'); if(lo) lo.addEventListener('click',()=>{clearKey();location.href='/'});
  return cfg;
}
window.UR={getKey,setKey,clearKey,esc,config,api,gate,ok,chrome,MAIN};
})();
