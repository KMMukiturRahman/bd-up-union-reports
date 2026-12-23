(async function(){
'use strict';
const $=id=>document.getElementById(id), esc=UR.esc;
const cfg=await UR.chrome('home');
const id=new URLSearchParams(location.search).get('id')||'';
if(!/^[0-9a-f]{8}$/.test(id)){ $('main').innerHTML='<div class="msg err" style="margin-top:2rem">লিংকটি ঠিক নয়। <a href="/">হোমে ফিরুন</a></div>'; return; }
const fx=await UR.api('/api/free?id='+id); if(!UR.ok(fx)) return;
const meta=fx.d; let D=null;
if(cfg.mode==='owner'){ const dx=await UR.api('/api/full?id='+id); if(!UR.ok(dx)) return; D=dx.d.data; $('detail').hidden=false; }
UV.show(meta,D);
// অন্য ইউনিয়ন
UR.api('/api/index').then(ix=>{ if(!ix.r.ok) return; const sib=ix.d.rows.filter(r=>r[1]===meta.dist&&r[2]===meta.up);
  if(sib.length>1){ $('sibs').innerHTML=sib.map(r=>`<a class="pill ${r[0]===id?'on':''}" href="/u.html?id=${esc(r[0])}">${esc(r[3])}</a>`).join(''); $('sibsec').hidden=false; } });
if(cfg.mode!=='public') return;
// ---- ক্লায়েন্ট-মোড: পেমেন্ট
$('paywrap').innerHTML=`<div class="card"><h2>বিস্তারিত রিপোর্টে যা পাবেন</h2><ul class="ol"><li>প্রতিটি কেন্দ্রে দলগুলোর ভোটের ভাগ (চার্ট) ও পূর্ণ তালিকা</li><li>দুই প্রধান দলের ব্যবধান কেন্দ্র ধরে — কোথায় কে শক্ত, কোথায় ঘনিষ্ঠ</li><li>সবচেয়ে একতরফা, সবচেয়ে ঘনিষ্ঠ, সবচেয়ে বড় ও কম ভোট পড়া কেন্দ্র</li></ul><a class="btn alt" href="/sample.html">নমুনা রিপোর্ট দেখুন</a></div>
<div id="have"></div>
<div class="card pay"><h2>বিস্তারিত রিপোর্ট — ${VIZ.bn(cfg.price)} টাকা</h2>
<ol class="ol"><li>নিচের যেকোনো একটি নম্বরে <b>${VIZ.bn(cfg.price)}</b> টাকা <b>সেন্ড মানি</b> করুন।</li><li>পেমেন্টের পর পাওয়া <b>TrxID</b> ও আপনার মোবাইল নম্বর নিচের ফর্মে দিন।</li><li>আমরা মিলিয়ে দেখে অনুমোদন করলে একটি ব্যক্তিগত লিংকে রিপোর্ট খুলবে (সাধারণত কয়েক ঘণ্টার মধ্যে)।</li></ol>
<div class="methods">${cfg.methods.map(m=>`<div class="method"><b>${esc(m.label)}</b> <span class="sm muted">(${esc(m.kind||'সেন্ড মানি')})</span><div class="num tn">${esc(m.number)}</div><button type="button" class="btn alt s" data-copy="${esc(m.number)}">নম্বর কপি</button></div>`).join('')}</div>
<form id="form" autocomplete="off" novalidate><div class="row c3">
<label class="field"><span>আপনার মোবাইল নম্বর</span><input name="phone" inputmode="numeric" placeholder="01XXXXXXXXX" required></label>
<label class="field"><span>কোন মাধ্যমে পাঠিয়েছেন</span><select name="method">${cfg.methods.map(m=>`<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('')}</select></label>
<label class="field"><span>TrxID</span><input name="trx" placeholder="যেমন: 8N7A6D5EE1" required></label></div>
<button class="btn" id="go" type="submit">অর্ডার জমা দিন</button></form><div id="fmsg"></div>
<p class="sm muted">রিপোর্টে আপনার মোবাইল নম্বর জলছাপ হিসেবে থাকবে। লিংক অন্যকে দেবেন না। ভুল TrxID দিলে অর্ডার বাতিল হতে পারে। আপনার মোবাইল নম্বর শুধু অর্ডার যাচাই ও জলছাপের কাজে ব্যবহার হবে।</p></div>`;
let mine=[]; try{ mine=JSON.parse(localStorage.getItem('ur_orders')||'[]').filter(o=>o.u===id); }catch(e){}
if(mine.length){ const o=mine[mine.length-1]; $('have').innerHTML=`<div class="msg wait">এই ইউনিয়নের জন্য আপনার একটি অর্ডার আছে। <a href="/report.html?o=${encodeURIComponent(o.o)}">অর্ডারের অবস্থা / রিপোর্ট দেখুন</a></div>`; }
$('paywrap').addEventListener('click',e=>{ const b=e.target.closest('[data-copy]'); if(!b) return; try{ navigator.clipboard.writeText(b.dataset.copy); b.textContent='কপি হয়েছে'; setTimeout(()=>b.textContent='নম্বর কপি',1500);}catch(_){} });
$('form').addEventListener('submit',async e=>{
  e.preventDefault(); const f=e.target, go=$('go'), msg=$('fmsg'); msg.innerHTML=''; go.disabled=true;
  try{
    const r=await fetch('/api/order',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({unionId:id,phone:f.phone.value,method:f.method.value,trx:f.trx.value})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok){ msg.innerHTML='<div class="msg err">'+esc(d.error||'কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।')+'</div>'; go.disabled=false; return; }
    try{ const a=JSON.parse(localStorage.getItem('ur_orders')||'[]'); a.push({o:d.o,u:id,t:Date.now()}); localStorage.setItem('ur_orders',JSON.stringify(a)); }catch(_){}
    const link=location.origin+'/report.html?o='+encodeURIComponent(d.o);
    msg.innerHTML=`<div class="msg ok"><b>অর্ডার জমা হয়েছে।</b> যাচাই শেষ হলে এই লিংকে রিপোর্ট খুলবে — লিংকটি সংরক্ষণ করুন:<br><code class="k">${esc(link)}</code><br><a class="btn s" style="margin-top:.5rem" href="/report.html?o=${encodeURIComponent(d.o)}">অবস্থা দেখুন</a></div>`;
    f.hidden=true;
  }catch(err){ msg.innerHTML='<div class="msg err">নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন।</div>'; go.disabled=false; }
});
})();
