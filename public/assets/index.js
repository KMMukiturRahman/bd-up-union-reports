(async function(){
'use strict';
const $=id=>document.getElementById(id), esc=UR.esc, bn=VIZ.bn, NAME=VIZ.NAME;
await UR.chrome('home');
const x=await UR.api('/api/index'); if(!UR.ok(x)) return;
const R=x.d.rows; // [id,dist,up,un,win,ws,ms,nC,voters,close]
const uniq=a=>[...new Set(a)];
// স্ট্যাট
const wins={}; R.forEach(r=>wins[r[4]]=(wins[r[4]]||0)+1);
$('stats').innerHTML=[['ইউনিয়ন',R.length],['জেলা',uniq(R.map(r=>r[1])).length],['উপজেলা',uniq(R.map(r=>r[1]+'|'+r[2])).length],['ভোটকেন্দ্র (জাতীয় নির্বাচনের)',R.reduce((a,r)=>a+r[7],0)]]
  .map(([l,v])=>`<div class="stat"><div class="l">${l}</div><div class="v tn">${bn(v)}</div></div>`).join('');
$('wins').innerHTML=Object.entries(wins).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<span class="pill"><span class="sw" style="background:var(--${k})"></span>${NAME[k]} ${bn(n)}</span>`).join('');
// ফিল্টার
const fd=$('fd'),fu=$('fu'),fw=$('fw'),fq=$('fq'),fs=$('fs');
uniq(R.map(r=>r[1])).forEach(d=>fd.add(new Option(d,d)));
Object.keys(wins).sort((a,b)=>wins[b]-wins[a]).forEach(k=>fw.add(new Option(NAME[k],k)));
function fillUp(){ const cur=fu.value; fu.length=1; if(fd.value){ uniq(R.filter(r=>r[1]===fd.value).map(r=>r[2])).forEach(u=>fu.add(new Option(u,u))); fu.disabled=false; } else fu.disabled=true; fu.value=cur&&[...fu.options].some(o=>o.value===cur)?cur:''; }
const qs=new URLSearchParams(location.search); if(qs.get('d')){fd.value=qs.get('d'); fillUp(); if(qs.get('u')) fu.value=qs.get('u');}
let limit=100;
function draw(){
  const q=fq.value.trim();
  let L=R.filter(r=>(!fd.value||r[1]===fd.value)&&(!fu.value||r[2]===fu.value)&&(!fw.value||r[4]===fw.value)&&(!q||r[3].includes(q)||r[2].includes(q)||r[1].includes(q)));
  const s=fs.value;
  if(s==='close') L=[...L].sort((a,b)=>a[6]-b[6]); else if(s==='far') L=[...L].sort((a,b)=>b[6]-a[6]); else if(s==='cc') L=[...L].sort((a,b)=>b[9]-a[9]||a[6]-b[6]); else if(s==='voters') L=[...L].sort((a,b)=>b[8]-a[8]);
  $('cnt').textContent=`${bn(L.length)}টি ইউনিয়ন`;
  $('tb').innerHTML=L.slice(0,limit).map(r=>`<tr class="lk" data-id="${esc(r[0])}"><td class="l"><a href="/u.html?id=${esc(r[0])}">${esc(r[3])}</a></td><td class="l">${esc(r[2])}</td><td class="l">${esc(r[1])}</td><td class="l"><span class="sw" style="background:var(--${r[4]})"></span>${NAME[r[4]]} <span class="muted xs">${bn(r[5],1)}%</span></td><td class="tn">${bn(r[6],1)}</td><td class="tn">${r[9]?bn(r[9]):'–'}</td><td class="tn">${bn(r[7])}</td><td class="tn">${bn(r[8])}</td></tr>`).join('')||'<tr><td class="l" colspan="8">কিছু পাওয়া যায়নি।</td></tr>';
  $('more').hidden=L.length<=limit;
}
[fd,fu,fw,fs].forEach(e=>e.addEventListener('change',()=>{ if(e===fd) fillUp(); limit=100; draw(); }));
fq.addEventListener('input',()=>{limit=100;draw()});
$('more').addEventListener('click',()=>{limit+=200;draw()});
$('tb').addEventListener('click',e=>{ const tr=e.target.closest('tr[data-id]'); if(tr&&!e.target.closest('a')) location.href='/u.html?id='+tr.dataset.id; });
draw();
})();
