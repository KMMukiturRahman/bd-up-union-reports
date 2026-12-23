(async function(){
'use strict';
const $=id=>document.getElementById(id);
await UR.chrome('admin');
function td(tr,txt){ const c=document.createElement('td'); c.className='l'; c.textContent=txt; tr.appendChild(c); return c; }
function fmt(t){ return new Date(t).toLocaleString('bn-BD'); }
function table(el,head,rows){ el.innerHTML=''; const th=document.createElement('tr'); head.forEach(h=>{const c=document.createElement('th');c.className='l';c.textContent=h;th.appendChild(c)}); const thead=document.createElement('thead'); thead.appendChild(th); el.appendChild(thead); const tb=document.createElement('tbody'); rows.forEach(r=>tb.appendChild(r)); el.appendChild(tb); }
async function refresh(){
  const x=await UR.api('/api/admin/orders'); if(!UR.ok(x)) return; const d=x.d;
  $('pc').textContent='('+d.pending.length+')';
  table($('pend'),['সময়','ইউনিয়ন','মোবাইল','মাধ্যম','TrxID','নোট (বাতিলে)',''],d.pending.map(o=>{
    const tr=document.createElement('tr'); td(tr,fmt(o.createdAt)); td(tr,o.un+' · '+o.up+', '+o.dist); td(tr,o.phone); td(tr,o.method==='bkash'?'বিকাশ':'নগদ'); td(tr,o.trx).style.fontFamily='monospace';
    const nc=document.createElement('td'); const ni=document.createElement('input'); ni.placeholder='কারণ'; nc.appendChild(ni); tr.appendChild(nc);
    const ac=document.createElement('td'); const ok=document.createElement('button'); ok.className='btn good s'; ok.textContent='অনুমোদন'; const no=document.createElement('button'); no.className='btn bad s'; no.textContent='বাতিল'; no.style.marginLeft='.4rem';
    const act=a=>async()=>{ ok.disabled=no.disabled=true; const r=await UR.api('/api/admin/decide',{method:'POST',body:JSON.stringify({id:o.id,action:a,note:ni.value})}); if(!r.r.ok){ alert(r.d.error||'ব্যর্থ'); ok.disabled=no.disabled=false; } else refresh(); };
    ok.onclick=act('approve'); no.onclick=act('reject'); ac.appendChild(ok); ac.appendChild(no); tr.appendChild(ac); return tr; }));
  table($('done'),['সিদ্ধান্ত','ইউনিয়ন','মোবাইল','TrxID','দেখা হয়েছে','লিংক'],d.recent.map(o=>{
    const tr=document.createElement('tr'); td(tr,(o.status==='approved'?'অনুমোদিত':'বাতিল')+' · '+fmt(o.decidedAt)); td(tr,o.un+' · '+o.up); td(tr,o.phone); td(tr,o.trx); td(tr,String(o.views||0));
    const c=document.createElement('td'); if(o.status==='approved'){ const b=document.createElement('button'); b.className='btn alt s'; b.textContent='লিংক কপি'; b.onclick=()=>{ navigator.clipboard.writeText(location.origin+'/report.html?o='+o.link); b.textContent='কপি হয়েছে'; }; c.appendChild(b); } tr.appendChild(c); return tr; }));
}
$('rf').onclick=refresh;
$('st').onclick=async()=>{ const x=await UR.api('/api/admin/selftest'); const m=$('stmsg'); m.innerHTML=''; const d=document.createElement('div'); d.className='msg '+(x.r.ok&&x.d.ok?'ok':'err'); d.textContent=x.r.ok?(x.d.ok?'সব ঠিক — ':'ব্লবস লেখা/পড়া ব্যর্থ — ')+JSON.stringify(x.d):(x.d.error||'ব্যর্থ'); m.appendChild(d); };
$('gg').onclick=async()=>{ const x=await UR.api('/api/admin/grant',{method:'POST',body:JSON.stringify({unionId:$('gid').value.trim(),phone:$('gph').value})}); const m=$('gmsg'); m.innerHTML=''; const d=document.createElement('div'); d.className='msg '+(x.r.ok?'ok':'err'); d.textContent=x.r.ok?(location.origin+'/report.html?o='+x.d.o):(x.d.error||'ব্যর্থ'); m.appendChild(d); };
refresh();
})();
