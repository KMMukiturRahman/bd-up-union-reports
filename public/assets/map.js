/* মানচিত্রে অবস্থান: জাতীয় ইনসেট (জেলা) + উপজেলার ইউনিয়ন-মানচিত্র। জিও-ডেটা মূল সাইটের geoBoundaries-ভিত্তিক। */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg';
function S(tag,a,p){const e=document.createElementNS(NS,tag);for(const k in (a||{}))e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let _bd, tip;
const bd=()=>_bd||(_bd=fetch('/geo/bd.json').then(r=>r.json()));
function tipEl(){ if(!tip){tip=document.createElement('div');tip.className='tip';document.body.appendChild(tip);} return tip; }
function hover(el,html){const t=tipEl();el.addEventListener('mousemove',e=>{t.innerHTML=html;t.style.display='block';t.style.left=Math.min(e.clientX+14,innerWidth-260)+'px';t.style.top=(e.clientY+14)+'px'});el.addEventListener('mouseleave',()=>{t.style.display='none'});}
async function render(meta,ids){
  const host=document.getElementById(ids.wrap); if(!host) return;
  if(!meta||!meta.g){ host.innerHTML='<div class="note">এই ইউনিয়নের মানচিত্র-সীমানা আমাদের জিও-ডেটায় নেই, তাই মানচিত্র দেখানো যাচ্ছে না।</div>'; return; }
  let B,G; try{ [B,G]=await Promise.all([bd(),fetch('/geo/up/'+meta.g+'.json').then(r=>{if(!r.ok)throw 0;return r.json()})]); }
  catch(e){ host.innerHTML='<div class="note">মানচিত্র লোড করা যায়নি।</div>'; return; }
  host.innerHTML='<div class="maps"><div class="mapbox bd" id="m_bd"></div><div><div class="mapbox" id="m_up"></div><div class="maplegend"><span><i style="background:var(--brand)"></i>এই ইউনিয়ন</span><span><i style="background:#BFD9C8"></i>১ম ধাপের অন্য ইউনিয়ন (ক্লিক করুন)</span><span><i style="background:#ECE9DE"></i>অন্য ধাপ / তালিকার বাইরে</span></div></div></div>';
  // জাতীয় ইনসেট
  const vb=B.vb; const s1=S('svg',{viewBox:`${vb[0]} ${vb[1]} ${vb[2]} ${vb[3]}`,role:'img','aria-label':'বাংলাদেশের মানচিত্রে জেলার অবস্থান'});
  B.ds.forEach(d=>{ if(d.ds===meta.ds) return; S('path',{d:d.d,fill:'#E4E1D3',stroke:'#fff','stroke-width':1.2,'stroke-linejoin':'round'},s1); });
  const me=B.ds.find(d=>d.ds===meta.ds); if(me){ const p=S('path',{d:me.d,fill:'var(--brand)',stroke:'#fff','stroke-width':1.2,'stroke-linejoin':'round'},s1); hover(p,`<b>${esc(me.n)} জেলা</b>`); }
  document.getElementById('m_bd').appendChild(s1);
  // উপজেলা/ইউনিয়ন
  const b=G.up.b, w=b[2]-b[0], h=b[3]-b[1], pad=Math.max(w,h)*0.05, sw=Math.max(w,h)/420;
  const s2=S('svg',{viewBox:`${b[0]-pad} ${b[1]-pad} ${w+2*pad} ${h+2*pad}`,role:'img','aria-label':'উপজেলার ইউনিয়ন-মানচিত্র'});
  s2.style.maxHeight='30rem';
  S('path',{d:G.up.d,fill:'#F7F6EE',stroke:'var(--ink-soft)','stroke-width':sw*2.2,'stroke-linejoin':'round'},s2);
  const fs=Math.max(Math.min(w,h)/17,Math.max(w,h)/48);
  const labels=[];
  G.unions.forEach(u=>{
    const sel=u.id===meta.gf; const g=S('g',{},s2);
    const p=S('path',{d:u.d,fill:sel?'var(--brand)':(u.r?'#BFD9C8':'#ECE9DE'),stroke:'#fff','stroke-width':sw*1.2,'stroke-linejoin':'round'},g);
    if(!sel&&u.r){ p.style.cursor='pointer'; p.addEventListener('click',()=>{location.href='/u.html?id='+u.r}); }
    hover(p,`<b>${esc(u.n)}</b>${sel?'এই ইউনিয়ন':(u.r?'১ম ধাপ — রিপোর্ট দেখতে ক্লিক করুন':'অন্য ধাপে বা তালিকার বাইরে')}`);
    if(u.lp) labels.push([u,sel]);
  });
  labels.forEach(([u,sel])=>{ const t=S('text',{x:u.lp[0],y:u.lp[1],'text-anchor':'middle','font-size':fs*(sel?1.15:1),'font-weight':sel?700:400,fill:sel?'#fff':'var(--ink)',stroke:sel?'var(--brand-deep)':'#ffffffcc','stroke-width':sel?fs*0.12:fs*0.22,'paint-order':'stroke','pointer-events':'none'},s2); t.textContent=u.n.replace(/^[০-৯]+\s*নং\s*/,''); });
  document.getElementById('m_up').appendChild(s2);
}
window.MAPS={render};
})();

/* ইউনিয়ন-পাতার সাধারণ রেন্ডার: u.js / report.js / sample.js ব্যবহার করে */
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IDS={title:'title',sub:'sub',kpis:'kpis',bars:'partybars',insights:'free-insights',legend:'legend1',stack:'stack',divsub:'divsub',diverge:'diverge',pinsights:'paid-insights',tbl:'tbl'};
function show(meta,D){
  const F=D||meta;
  document.title=F.un+' ইউনিয়ন — ভোটের ধরন';
  const c=document.getElementById('crumb');
  if(c) c.innerHTML=`<a href="/">হোম</a> › <a href="/?d=${encodeURIComponent(F.dist)}">${esc(F.dist)}</a> › <a href="/?d=${encodeURIComponent(F.dist)}&u=${encodeURIComponent(F.up)}">${esc(F.up)}</a> › ${esc(F.un)}`;
  const t=document.getElementById('tags');
  if(t) t.innerHTML=`<span class="tag">ইউপি ১ম ধাপ · ভোট ২১ জানুয়ারি ২০২৭</span><span class="tag">ডেটা: ২০২৬ জাতীয় নির্বাচন, কেন্দ্রভিত্তিক</span>`+(meta&&meta.mh?`<a class="tag" href="${window.UR.MAIN}${meta.mh.replace(/^\//,'')}" target="_blank" rel="noopener" style="text-decoration:none">মূল সাইটে এই ইউনিয়নের জাতীয় ফল ↗</a>`:'');
  const ms=document.getElementById('mapsub'); if(ms) ms.textContent=`${F.un} ইউনিয়ন · ${F.up} উপজেলা · ${F.dist} জেলা`;
  if(D) window.VIZ.renderAll(D,IDS); else window.VIZ.renderSummary(F,IDS);
  window.MAPS.render(meta,{wrap:'mapwrap'});
}
window.UV={show,IDS};
})();
