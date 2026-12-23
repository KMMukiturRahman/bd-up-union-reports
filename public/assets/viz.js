/* ইউনিয়ন রিপোর্ট চার্ট — summary (free) ও detail (paid) */
(function(){
'use strict';
const BN='০১২৩৪৫৬৭৮৯';
const bn=(n,d=0)=>{ if(n===null||n===undefined||isNaN(n)) return '–'; const s=Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}); return s.replace(/[0-9]/g,x=>BN[+x]); };
const pct=(x,d=1)=>bn(x*100,d)+'%';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GROUPS=[['bnp','বিএনপি'],['ji','জামায়াত'],['ncp','এনসিপি'],['jp','জাতীয় পার্টি'],['ia','ইসলামী আন্দোলন'],['ind','স্বতন্ত্র'],['oth','অন্যান্য']];
const ORDER=GROUPS.map(g=>g[0]), NAME=Object.fromEntries(GROUPS);
const col=k=>`var(--${k})`;
const _lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4));return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]};
const _cr=(a,b)=>{const x=_lum(a),y=_lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const _tc={};
function textOn(k){ if(_tc[k]) return _tc[k]; let h=(getComputedStyle(document.documentElement).getPropertyValue('--'+k)||'#888888').trim(); if(!/^#[0-9a-f]{6}$/i.test(h)) h='#888888'; return _tc[k]=_cr(h,'#ffffff')>=_cr(h,'#16241c')?'#ffffff':'#16241c'; }
const cnRaw=c=>{const s=String(c.no).replace(/[০-৯]/g,d=>BN.indexOf(d));const n=parseInt(s,10);return isNaN(n)?String(c.no):bn(n)};
const cn=c=>esc(cnRaw(c));
const NS='http://www.w3.org/2000/svg';
function S(tag,attrs,parent){const el=document.createElementNS(NS,tag);for(const k in (attrs||{}))el.setAttribute(k,attrs[k]);if(parent)parent.appendChild(el);return el}
const $=id=>document.getElementById(id);
const COMPACT=()=>window.innerWidth<600;
let LAST=null;
try{ matchMedia('(max-width:599px)').addEventListener('change',()=>{ if(LAST) LAST(); }); }catch(e){}

let tip;
function ensureTip(){ if(!tip){ tip=document.createElement('div'); tip.className='tip'; document.body.appendChild(tip);} return tip; }
function hover(el,html){ const t=ensureTip();
  el.addEventListener('mousemove',e=>{t.innerHTML=html;t.style.display='block';t.style.left=Math.min(e.clientX+14,innerWidth-270)+'px';t.style.top=(e.clientY+14)+'px'});
  el.addEventListener('mouseleave',()=>{t.style.display='none'}); }

/* ---- model ---- */
function modelFromSummary(F){
  const votes=F.votes, tot=Object.values(votes).reduce((a,b)=>a+b,0);
  const ranked=Object.entries(votes).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const seatTot=Object.values(F.seatVotes).reduce((a,b)=>a+b,0)||1;
  return {F,votes,tot,ranked,A:ranked[0],B:ranked[1],
    uShare:k=>(votes[k]||0)/tot, sShare:k=>(F.seatVotes[k]||0)/seatTot};
}
function summaryFromDetail(D){
  const votes={}; D.centers.forEach(c=>{for(const k in c.v)votes[k]=(votes[k]||0)+c.v[k]});
  return Object.assign({},D,{votes,nC:D.centers.length});
}

/* ---- header + free ---- */
function renderHeader(F,ids){
  $(ids.title).textContent=F.un+' ইউনিয়ন — ভোটের ধরন';
  $(ids.sub).textContent=`${F.up} উপজেলা, ${F.dist} · সংসদীয় আসন: ${F.seat} · ইউপি নির্বাচন ১ম ধাপ (ভোট ২১ জানুয়ারি ২০২৭)`;
  $(ids.kpis).innerHTML=[
    [bn(F.nC),'ভোটকেন্দ্র (জাতীয় নির্বাচনের)'],[bn(F.voters),'নিবন্ধিত ভোটার'],
    [pct((F.valid+F.cancel)/F.voters),'ভোট পড়েছে (প্রদত্ত ÷ ভোটার)'],[pct(F.cancel/(F.valid+F.cancel)),'বাতিল ভোট (প্রদত্তের)']
  ].map(([v,l])=>`<div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('');
}
function renderPartyBars(M,ids){
  const {ranked,uShare,sShare,votes,F,A,B,tot}=M, cm=COMPACT();
  const w=cm?420:900,rowH=cm?44:40,left=cm?100:118,right=cm?0:210,plotW=w-left-right-(cm?6:0);
  const h=ranked.length*rowH+8;
  const svg=S('svg',{viewBox:`0 0 ${w} ${h}`,width:'100%',role:'img','aria-label':'ইউনিয়নে দলভিত্তিক ভোটের হার'});
  const max=Math.max(...ranked.map(uShare),...ranked.map(sShare))*(cm?1.65:1.08);
  ranked.forEach((k,i)=>{
    const y=i*rowH+4,g=S('g',{class:'barrow'},svg);
    const t=S('text',{x:left-10,y:y+22,'text-anchor':'end','font-size':cm?13:14},g);t.textContent=NAME[k];
    const bw=Math.max(8,uShare(k)/max*plotW);
    S('path',{d:`M${left},${y+6} h${bw-4} a4,4 0 0 1 4,4 v16 a4,4 0 0 1 -4,4 h-${bw-4} z`,fill:col(k)},g);
    const sx=left+sShare(k)/max*plotW;
    S('line',{x1:sx,x2:sx,y1:y+2,y2:y+38,stroke:'var(--text-primary)','stroke-width':2},g);
    const lab=S('text',{x:cm?Math.max(left+bw,sx)+8:left+plotW+14,y:y+23,'font-size':cm?12:14,'font-weight':600},g);
    lab.textContent=cm?`${pct(uShare(k))} (${bn(votes[k])})`:`${pct(uShare(k))} · ${bn(votes[k])} ভোট`;
    const hit=S('rect',{x:0,y:y,width:w,height:rowH-2,fill:'transparent'},g);
    hover(hit,`<b>${esc(NAME[k])}</b>ইউনিয়নে: ${bn(votes[k])} ভোট (${pct(uShare(k))})<br>পুরো আসনে: ${pct(sShare(k))}<br>পার্থক্য: ${uShare(k)>=sShare(k)?'+':'−'}${bn(Math.abs(uShare(k)-sShare(k))*100,1)} পয়েন্ট`);
  });
  const host=$(ids.bars); host.innerHTML=''; host.appendChild(svg);
  const lead=votes[A]-(votes[B]||0);
  const diff=k=>{const d=(uShare(k)-sShare(k))*100;return `${d>=0?'+':'−'}${bn(Math.abs(d),1)} পয়েন্ট`};
  $(ids.insights).innerHTML=B?
   `<li>ইউনিয়নে মোট ভোটে এগিয়ে <b>${NAME[A]}</b> (${pct(uShare(A))}); দ্বিতীয় ${NAME[B]} (${pct(uShare(B))}); ব্যবধান <b>${bn(lead)} ভোট</b> (${bn(lead/tot*100,1)} পয়েন্ট)।</li>
    <li>পুরো আসনের (${esc(F.seat)}) গড়ের তুলনায় এই ইউনিয়নে ${NAME[A]} ${diff(A)}, ${NAME[B]} ${diff(B)}।</li>`:
   `<li>ইউনিয়নে মোট ভোটে এগিয়ে <b>${NAME[A]}</b>।</li>`;
}
function renderSummary(F,ids){ const go=()=>{ const M=modelFromSummary(F); renderHeader(F,ids); renderPartyBars(M,ids); return M; }; LAST=go; return go(); }

/* ---- detail (paid) ---- */
function renderDetail(D,ids){
  const F=summaryFromDetail(D), M=modelFromSummary(F), {ranked,A,B,tot}=M;
  const C=D.centers.map(c=>{const v=c.v;const ct=Object.values(v).reduce((a,b)=>a+b,0);const ord=Object.entries(v).sort((a,b)=>b[1]-a[1]);
    return {...c,tot:ct,ord,win:ord[0][0],margin:ord[0][1]-(ord[1]?ord[1][1]:0),marginPts:(ord[0][1]-(ord[1]?ord[1][1]:0))/ct,turnout:(c.valid+c.cancel)/c.voters,
      share:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x/ct]))}});
  const U={votes:F.votes,voters:F.voters,valid:F.valid,cancel:F.cancel};
  const present=ORDER.filter(k=>U.votes[k]);
  $(ids.legend).innerHTML=present.map(k=>`<span><i style="background:${col(k)}"></i>${NAME[k]}</span>`).join('');

  // stacked per center
  (function(){
    const cm=COMPACT();
    const w=cm?420:900,rowH=cm?56:44,left=cm?72:150,right=cm?16:200,plotW=w-left-right,h=C.length*rowH+30;
    const svg=S('svg',{viewBox:`0 0 ${w} ${h}`,width:'100%',role:'img','aria-label':'কেন্দ্রভিত্তিক ভোটের ভাগ'});
    [0,.25,.5,.75,1].forEach(f=>{const x=left+f*plotW;S('line',{x1:x,x2:x,y1:0,y2:C.length*rowH,class:'axis','stroke-width':1},svg);const t=S('text',{x,y:C.length*rowH+18,'text-anchor':'middle','font-size':12,fill:'var(--text-secondary)'},svg);t.textContent=bn(f*100)+'%'});
    C.forEach((c,i)=>{
      const y=i*rowH+6,g=S('g',{class:'barrow'},svg);
      const lt=S('text',{x:left-8,y:y+17,'text-anchor':'end','font-size':cm?12:13},g);lt.textContent='কেন্দ্র '+cnRaw(c);
      let x=left; const keys=ORDER.filter(k=>c.v[k]);
      keys.forEach((k,j)=>{
        const sw=c.v[k]/c.tot*plotW; const gap=j<keys.length-1?2:0; if(sw<=0)return;
        S('rect',{x,y,width:Math.max(0.5,sw-gap),height:24,fill:col(k)},g);
        if(sw>(cm?38:46)){const t=S('text',{x:x+sw/2-gap/2,y:y+17,'text-anchor':'middle','font-size':cm?11:12,'font-weight':700},g);t.style.fill=textOn(k);t.textContent=bn(c.v[k]/c.tot*100,0)+'%'}
        x+=sw;
      });
      const rt=S('text',{x:cm?left:left+plotW+12,y:cm?y+42:y+17,'font-size':cm?11:12,fill:cm?'var(--text-secondary)':'var(--text-primary)'},g);rt.textContent=`${NAME[c.win]} +${bn(c.margin)} ভোট`;
      const hit=S('rect',{x:0,y:y-4,width:w,height:rowH-4,fill:'transparent'},g);
      hover(hit,`<b>কেন্দ্র ${cn(c)}</b>${esc(c.full||c.name).slice(0,90)}<br>ভোটার ${bn(c.voters)} · বৈধ ভোট ${bn(c.valid)}<br>`+c.ord.map(([k,v])=>`<span class="sw" style="background:${col(k)}"></span>${NAME[k]}: ${bn(v)} (${pct(v/c.tot)})`).join('<br>'));
    });
    $(ids.stack).innerHTML='';$(ids.stack).appendChild(svg);
  })();

  // diverging A vs B
  (function(){
    if(!B){ $(ids.diverge).innerHTML='<div class="sub">শুধু একটি দল ভোট পেয়েছে।</div>'; return; }
    $(ids.divsub).innerHTML=`ডানে = <b>${NAME[A]}</b> এগিয়ে, বামে = <b>${NAME[B]}</b> এগিয়ে। দৈর্ঘ্য = ওই কেন্দ্রের বৈধ ভোটে দুই দলের হারের পার্থক্য (শতাংশ পয়েন্ট)।`;
    const cm=COMPACT(); const w=cm?420:900,rowH=cm?34:36,left=cm?72:150,right=cm?10:130,plotW=w-left-right,h=C.length*rowH+30; const K=cm?0.74:1;
    const d=C.map(c=>(c.share[A]||0)-(c.share[B]||0)); const m=Math.max(0.1,Math.ceil(Math.max(...d.map(Math.abs))*10)/10); const mid=left+plotW/2;
    const svg=S('svg',{viewBox:`0 0 ${w} ${h}`,width:'100%',role:'img','aria-label':'দুই প্রধান দলের ব্যবধান'});
    [-1,-.5,0,.5,1].forEach(f=>{const x=mid+f*plotW/2*K;S('line',{x1:x,x2:x,y1:0,y2:C.length*rowH,class:'axis','stroke-width':f===0?2:1},svg);const t=S('text',{x,y:C.length*rowH+18,'text-anchor':'middle','font-size':12,fill:'var(--text-secondary)'},svg);t.textContent=bn(Math.abs(f*m*100),0)});
    C.forEach((c,i)=>{
      const y=i*rowH+6,g=S('g',{class:'barrow'},svg),v=d[i];
      const lt=S('text',{x:left-10,y:y+16,'text-anchor':'end','font-size':13},g);lt.textContent='কেন্দ্র '+cnRaw(c);
      const len=Math.abs(v)/m*plotW/2*K, k=v>=0?A:B;
      if(len>=1&&len<8){S('rect',{x:v>=0?mid:mid-len,y,width:len,height:24,fill:col(k)},g)}
      else if(len>=8){ S('path',{d:v>=0?`M${mid},${y} h${len-4} a4,4 0 0 1 4,4 v16 a4,4 0 0 1 -4,4 h-${len-4} z`:`M${mid},${y} h-${len-4} a4,4 0 0 0 -4,4 v16 a4,4 0 0 0 4,4 h${len-4} z`,fill:col(k)},g); }
      const tx=v>=0?mid+len+8:mid-len-8; const t=S('text',{x:tx,y:y+18,'text-anchor':v>=0?'start':'end','font-size':12,'font-weight':600},g);t.textContent=(v>=0?'+':'−')+bn(Math.abs(v)*100,1);
      const hit=S('rect',{x:0,y:y-3,width:w,height:rowH-2,fill:'transparent'},g);
      hover(hit,`<b>কেন্দ্র ${cn(c)}</b>${NAME[A]}: ${pct(c.share[A]||0)} (${bn(c.v[A]||0)})<br>${NAME[B]}: ${pct(c.share[B]||0)} (${bn(c.v[B]||0)})<br>ব্যবধান: ${bn(Math.abs((c.v[A]||0)-(c.v[B]||0)))} ভোট`);
    });
    $(ids.diverge).innerHTML='';$(ids.diverge).appendChild(svg);
  })();

  // insights
  (function(){
    const nm=c=>`কেন্দ্র ${cn(c)}`;
    const wins={};C.forEach(c=>wins[c.win]=(wins[c.win]||0)+1);
    const winTxt=Object.entries(wins).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`${NAME[k]} ${bn(n)}টিতে`).join(', ');
    const li=[`<b>${bn(C.length)}টি কেন্দ্রের মধ্যে</b> এগিয়ে: ${winTxt}।`];
    [A,B].filter(Boolean).forEach(k=>{
      const s=[...C].sort((a,b)=>(b.share[k]||0)-(a.share[k]||0));
      li.push(`<b>${NAME[k]}-এর সবচেয়ে শক্ত কেন্দ্র:</b> ${s.slice(0,2).map(c=>`${nm(c)} (${pct(c.share[k]||0)})`).join(', ')}; <b>সবচেয়ে দুর্বল:</b> ${nm(s[s.length-1])} (${pct(s[s.length-1].share[k]||0)})।`);
    });
    const close=C.filter(c=>c.marginPts<0.05).sort((a,b)=>a.marginPts-b.marginPts);
    li.push(close.length?`<b>ঘনিষ্ঠ কেন্দ্র</b> (ব্যবধান ৫ পয়েন্টের কম): ${close.map(c=>`${nm(c)} (${bn(c.margin)} ভোট)`).join(', ')}।`:`কোনো কেন্দ্রে ব্যবধান ৫ পয়েন্টের কম নয়।`);
    const big=[...C].sort((a,b)=>b.marginPts-a.marginPts)[0];
    li.push(`<b>সবচেয়ে একতরফা কেন্দ্র:</b> ${nm(big)} — ${NAME[big.win]} ${bn(big.margin)} ভোটে (${bn(big.marginPts*100,1)} পয়েন্ট) এগিয়ে।`);
    const big2=[...C].sort((a,b)=>b.voters-a.voters)[0], tl=[...C].sort((a,b)=>a.turnout-b.turnout)[0];
    li.push(`<b>সবচেয়ে বড় কেন্দ্র:</b> ${nm(big2)} (${bn(big2.voters)} ভোটার)। <b>সবচেয়ে কম ভোট পড়া কেন্দ্র:</b> ${nm(tl)} (${pct(tl.turnout)})।`);
    $(ids.pinsights).innerHTML=li.map(x=>`<li>${x}</li>`).join('');
  })();

  // table
  (function(){
    const third=ranked[2];
    const head=`<tr><th>কেন্দ্র</th><th>নাম</th><th>ভোটার</th><th>ভোট পড়েছে</th><th>${NAME[A]}</th>${B?`<th>${NAME[B]}</th>`:''}${third?`<th>${NAME[third]}</th>`:''}<th>এগিয়ে</th><th>ব্যবধান (ভোট)</th><th>ব্যবধান (পয়েন্ট)</th></tr>`;
    const body=C.map(c=>`<tr><td>${cn(c)}</td><td class="name" title="${esc(c.full||c.name)}">${esc(c.name.length>70?c.name.slice(0,70)+'…':c.name)}</td><td>${bn(c.voters)}</td><td>${pct(c.turnout)}</td><td>${bn(c.v[A]||0)}</td>${B?`<td>${bn(c.v[B]||0)}</td>`:''}${third?`<td>${bn(c.v[third]||0)}</td>`:''}<td><span class="sw" style="background:${col(c.win)}"></span>${NAME[c.win]}</td><td>${bn(c.margin)}</td><td>${bn(c.marginPts*100,1)} ${c.marginPts<0.05?'<span class="chip close">ঘনিষ্ঠ</span>':''}</td></tr>`).join('');
    const lead=(U.votes[A]||0)-(U.votes[B]||0);
    const totRow=`<tr><th></th><th>ইউনিয়ন মোট</th><th>${bn(U.voters)}</th><th>${pct((U.valid+U.cancel)/U.voters)}</th><th>${bn(U.votes[A]||0)}</th>${B?`<th>${bn(U.votes[B]||0)}</th>`:''}${third?`<th>${bn(U.votes[third]||0)}</th>`:''}<th>${NAME[A]}</th><th>${bn(lead)}</th><th>${bn(lead/tot*100,1)}</th></tr>`;
    $(ids.tbl).innerHTML=`<thead>${head}</thead><tbody>${body}</tbody><tfoot>${totRow}</tfoot>`;
  })();
  return M;
}

/* ---- watermark (buyer phone) ---- */
function watermark(text){
  const t=esc(text);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><text x="20" y="110" transform="rotate(-24 160 100)" font-family="sans-serif" font-size="22" font-weight="700" fill="#808080" fill-opacity="0.13">${t}</text></svg>`;
  const d=document.createElement('div'); d.className='wm';
  d.style.backgroundImage=`url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  document.body.appendChild(d);
}

function renderAll(D,ids){ const go=()=>{ const F=summaryFromDetail(D); renderHeader(F,ids); const M=modelFromSummary(F); renderPartyBars(M,ids); return renderDetail(D,ids); }; LAST=go; return go(); }
window.VIZ={bn,pct,esc,NAME,renderAll,summaryFromDetail,renderSummary,renderHeader,renderPartyBars,renderDetail,watermark,modelFromSummary};
})();
