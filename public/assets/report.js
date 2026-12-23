(async function(){
'use strict';
const $=id=>document.getElementById(id), esc=UR.esc;
await UR.chrome('home');
const o=new URLSearchParams(location.search).get('o')||'', st=$('status');
if(!/^[A-Za-z0-9]{6,20}\.[A-Za-z0-9_-]{20,60}$/.test(o)){ st.innerHTML='<div class="msg err">রিপোর্টের লিংক ঠিক নয়। অর্ডার জমা দেওয়ার সময় পাওয়া পুরো লিংকটি ব্যবহার করুন।</div>'; return; }
let shown=false;
async function load(){
  let r,d; try{ r=await fetch('/api/report?o='+encodeURIComponent(o),{cache:'no-store'}); d=await r.json(); }catch(e){ st.innerHTML='<div class="msg err">নেটওয়ার্ক সমস্যা। একটু পরে আবার চেষ্টা করুন।</div>'; return; }
  if(r.status===404){ st.innerHTML='<div class="msg err">এই লিংকে কোনো অর্ডার পাওয়া যায়নি।</div>'; return; }
  if(d.status==='pending'){ st.innerHTML='<div class="msg wait"><b>পেমেন্ট যাচাই চলছে।</b> অনুমোদন হলে এই পাতা নিজে থেকেই রিপোর্ট দেখাবে (পাতা খোলা রাখতে পারেন, অথবা লিংকটি সংরক্ষণ করে পরে আসুন)।</div>'; setTimeout(load,20000); return; }
  if(d.status==='rejected'){ st.innerHTML='<div class="msg err"><b>অর্ডারটি অনুমোদন হয়নি।</b> '+esc(d.note||'TrxID মেলেনি।')+'</div>'; return; }
  if(d.status==='approved'&&d.data&&!shown){
    shown=true; st.innerHTML=''; $('rep').hidden=false;
    UV.show(d.meta,d.data); VIZ.watermark(d.phone);
    const t=$('tags'); t.insertAdjacentHTML('beforeend',`<span class="tag warn">ক্রেতা: ${esc(d.phone)}</span>`);
    $('print').onclick=()=>window.print();
  }
}
load();
})();
