/* ใส่สลิปย้อนหลัง (หลังบ้าน Code v13 ขึ้นไป ถ้ายังเป็นตัวเก่า S.canSlip จะไม่มี และปุ่มจะไม่แสดง)
   มีรายการเงินแล้วแต่ไม่มีรูป = แนบรูปเข้ารายการเดิม ยอด วันที่ และใบเสร็จไม่เปลี่ยน
   ยังไม่เคยลงเงิน = ลงยอดใหม่พร้อมสลิป ใช้วันที่ตามสลิป */
window.GHSlipsInit=({S,$,esc,num,baht,r2,thD,today,CX,DEP,PAY,EPAY,REF,METH,CASH,paid,isEv,isMon,isAdmin,deals,dealLabel,dealFrom,dupPay,prepSlip,api,sure,openSheet,toast,errMsg,busyBtn})=>{
const PICK='accept="image/*,application/pdf"',SHOW=60;
let tab='miss',q='';
const on=()=>!!S.canSlip;
/** รายการเงินที่ควรมีสลิปแต่ยังไม่มี เงินสดไม่ต้องมี */
const miss=()=>deals().flatMap(b=>(b.payments||[]).filter(p=>!p.slipUrl&&p.method!==CASH).map(p=>({b,p}))).sort((x,y)=>String(y.p.date).localeCompare(String(x.p.date)));
const none=()=>deals().filter(b=>b.status!==CX&&!(b.payments||[]).length).sort((x,y)=>String(dealFrom(y)).localeCompare(String(dealFrom(x))));
const button=()=>{if(!on())return'';const n=miss().length,m=none().length;return n||m?`<button class="btn" id="slb" style="width:100%;min-height:54px;margin-bottom:14px">ใส่สลิปย้อนหลัง${n?` (ขาดรูป ${n})`:''}</button>`:''};
/** ปุ่มในแต่ละบรรทัดของการชำระเงิน */
const line=p=>!on()?'':!p.slipUrl?`<br><button type="button" class="btn" style="min-height:40px;margin-top:6px" data-sa="${esc(p.id)}">+ แนบสลิป</button>`:isAdmin()?` · <button type="button" data-sa="${esc(p.id)}" style="border:0;background:none;color:inherit;font:inherit;text-decoration:underline;padding:8px 2px;cursor:pointer">เปลี่ยนรูป</button>`:'';
function bind(root,b,again){root.querySelectorAll('[data-sa]').forEach(x=>x.onclick=()=>{const p=(b.payments||[]).find(y=>y.id===x.dataset.sa);if(p)choose(b,p,again)})}
/** เปิดที่เลือกรูปของเครื่อง ช่องต้องอยู่ในหน้า ไม่งั้น iPhone บางรุ่นไม่ส่งรูปกลับมา */
function choose(b,p,back){const i=document.createElement('input');i.type='file';i.accept='image/*,application/pdf';i.hidden=true;$('#sh').append(i);i.onchange=()=>{const f=i.files[0];if(f)confirm(b,p,f,back)};i.click()}
const pic=(f,h=50)=>f.type.startsWith('image/')?`<img alt="รูปที่เลือก" src="${URL.createObjectURL(f)}" style="max-width:100%;max-height:${h}vh;border-radius:8px">`:`<span style="overflow-wrap:anywhere">${esc(f.name)}</span>`;
/** ให้เทียบยอดกับรูปก่อน เพราะสลิปหลายใบในอัลบั้มหน้าตาเหมือนกัน */
function confirm(b,p,f,back){openSheet(`<div class="row"><button type="button" class="btn" id="cb">‹ กลับ</button><h2 class="grow">ตรงกับสลิปไหม</h2></div>
<div class="card" style="margin-top:12px"><b>${esc(b.name)}</b> <span class="tag">${esc(p.kind)}</span><br><b style="font-size:22px">${baht(num(p.amount))} บาท</b><br><span class="mut">${thD(p.date)} · ${esc(dealLabel(b))}</span></div>
<div class="card" style="text-align:center">${pic(f)}</div>
<button type="button" class="btn p" id="cs" style="width:100%;min-height:54px">${p.slipUrl?'ใช้รูปนี้แทนรูปเดิม':'ตรงกัน แนบรูปนี้'}</button><button type="button" class="btn" id="cr" style="width:100%;min-height:48px;margin-top:8px">เลือกรูปใหม่</button>
<p class="mut" style="margin:10px 0 0">แนบรูปอย่างเดียว ยอดเงิน วันที่ และใบเสร็จไม่เปลี่ยน</p>`);
  $('#cb').onclick=back;$('#cr').onclick=()=>choose(b,p,back);const s=$('#cs');s.onclick=()=>attach(s,p,f,back)}
async function attach(s,p,f,back){$('#sh').querySelectorAll('button').forEach(x=>{x.disabled=true});busyBtn(s,'กำลังแนบรูป…');
  try{await api('attachSlip',{id:p.id,slip:await prepSlip(f),replace:!!p.slipUrl});toast('แนบสลิปแล้ว');if(s.isConnected)back()}
  catch(e){toast(errMsg(e));$('#sh').querySelectorAll('button').forEach(x=>{x.disabled=false});busyBtn(s)}}
/** กันลงเงินซ้ำตอนเพิ่มยอดพร้อมรูป คืน true = หยุดไว้ให้คนเลือกก่อน */
function guard(btn,b,v,f,back){if(!on()||!f)return false;const rf=v.kind===REF,key=[v.amount,v.date,v.kind].join();if(btn.dataset.ok===key)return false;
  const old=(b.payments||[]).find(p=>!p.slipUrl&&(p.kind===REF)===rf&&num(p.amount)===v.amount),dup=old?'':dupPay(b,v.amount,v.date,rf);$('#sg')?.remove();if(!old&&!dup)return false;
  const n=document.createElement('div');n.id='sg';n.className='warnbox';n.style.marginTop='12px';
  n.innerHTML=old?`<b>มียอด ${baht(v.amount)} บาทลงไว้แล้ว แต่ยังไม่มีรูป</b><br>${esc(old.kind)} · ${thD(old.date)} · ${esc(old.method)}<button type="button" class="btn p" id="sg1" style="width:100%;min-height:50px;margin-top:8px">แนบรูปเข้ารายการเดิม</button><button type="button" class="btn" id="sg2" style="width:100%;min-height:48px;margin-top:8px">เป็นเงินคนละก้อน ลงเพิ่ม</button>`
    :`<b>${esc(dup)}</b><button type="button" class="btn" id="sg2" style="width:100%;min-height:48px;margin-top:8px">เป็นเงินคนละก้อน ลงเพิ่ม</button>`;
  btn.before(n);if(old)$('#sg1').onclick=()=>confirm(b,old,f,back);$('#sg2').onclick=()=>{n.remove();btn.dataset.ok=key;btn.click()};n.scrollIntoView({block:'nearest'});return true}

async function open(){openSheet('<div class="empty">กำลังดึงข้อมูลล่าสุด…</div>');const n=$('#sh').firstChild;try{await sure()}catch(e){toast(errMsg(e))}if(n.isConnected){q='';tab=miss().length?'miss':'none';draw()}}
function draw(){const y=$('#sll')?$('#sh').scrollTop:0;openSheet(`<div class="row"><h2 class="grow">ใส่สลิปย้อนหลัง</h2><button type="button" class="btn" data-x>ปิด</button></div>
<div class="seg" style="margin-top:12px">${[['miss','ลงเงินแล้ว ขาดรูป',miss().length],['none','ยังไม่เคยลงเงิน',none().length]].map(([k,l,n])=>`<button type="button" class="btn ${k===tab?'on':''}" style="min-height:50px" data-tb="${k}">${l} (${n})</button>`).join('')}</div>
<input id="slq" type="search" placeholder="ค้นหาชื่อ เบอร์ ห้อง หรือยอดเงิน" aria-label="ค้นหา" value="${esc(q)}" style="margin-top:12px"><div id="sll" class="card" style="margin-top:12px"></div>`);
  $('#sh').querySelectorAll('[data-tb]').forEach(x=>x.onclick=()=>{tab=x.dataset.tb;draw()});$('#slq').oninput=()=>{q=$('#slq').value;rows()};rows();$('#sh').scrollTop=y}
function rows(){const t=q.trim().toLowerCase(),has=(b,a)=>!t||[b.name,b.phone,dealLabel(b),...a].some(v=>String(v||'').toLowerCase().includes(t)),n=$('#sll');let A,h;
  if(tab==='miss'){A=miss().filter(({b,p})=>has(b,[num(p.amount),baht(num(p.amount))]));h=A.slice(0,SHOW).map(({b,p})=>`<div class="it" style="cursor:default"><span class="grow"><b>${esc(b.name)}</b> <span class="tag">${esc(p.kind)}</span><br><b>${baht(num(p.amount))}</b> บาท · ${thD(p.date)}<br><span class="mut">${esc(dealLabel(b))}</span></span><button type="button" class="btn p" data-sm="${esc(p.id)}">แนบรูป</button></div>`).join('')}
  // ค้นหาแล้วเจอลูกค้าที่เคยลงเงินบางส่วนด้วย เผื่อสลิปที่ขาดเป็นงวดถัดไป
  else{A=(t?deals().filter(b=>b.status!==CX):none()).filter(b=>has(b,[]));h=A.slice(0,SHOW).map(b=>`<button type="button" class="it" data-sn="${esc(b.id)}"><span class="grow"><b>${esc(b.name)}</b><br><span class="mut">${esc(dealLabel(b))} · ${thD(dealFrom(b))}</span></span><span class="mut">${paid(b)?'รับแล้ว '+baht(paid(b)):'ยังไม่ลงเงิน'}</span></button>`).join('')}
  n.innerHTML=(h||`<div class="empty">${t?'ไม่พบรายการ':tab==='miss'?'ครบแล้ว ทุกรายการมีรูปสลิป':'ทุกการจองมีรายการเงินแล้ว'}</div>`)+(A.length>SHOW?`<p class="mut">แสดง ${SHOW} จาก ${A.length} รายการ พิมพ์ค้นหาเพื่อดูที่เหลือ</p>`:'');
  n.querySelectorAll('[data-sm]').forEach(x=>x.onclick=()=>{const r=miss().find(r=>r.p.id===x.dataset.sm);if(r)choose(r.b,r.p,draw)});
  n.querySelectorAll('[data-sn]').forEach(x=>x.onclick=()=>{const b=deals().find(b=>b.id===x.dataset.sn);if(b)form(b)})}
/** ลงยอดใหม่พร้อมสลิป วันที่เว้นว่างไว้ให้ใส่ตามสลิป ไม่เดาเป็นวันนี้ */
function form(b){const t=num(b.total),p=paid(b),dd=num(b.depositDue),pay=isEv(b)?EPAY:PAY,Q=[];let kind=dd-p>0||!t&&!p?DEP:pay,f=null;
  if(dd-p>0)Q.push([isMon(b)?'มัดจำ':'มัดจำ 50%',r2(dd-p),DEP]);if(t-p>0&&t-p!==dd-p)Q.push([p?'ที่เหลือ':'จ่ายเต็ม',r2(t-p),pay]);
  openSheet(`<div class="row"><button type="button" class="btn" id="nb0">‹ กลับ</button><h2 class="grow">${esc(b.name)}</h2><button type="button" class="btn" data-x>ปิด</button></div>
<p style="margin:10px 0 0">${esc(dealLabel(b))} · ${thD(dealFrom(b))}<br><span class="mut">${t?'ยอดรวม '+baht(t):'ยังไม่ได้ใส่ยอดรวม'} · รับแล้ว ${baht(p)}</span>${b.note?`<br><span class="mut" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(b.note)}</span>`:''}</p>
<form id="nf"><label for="nfi">รูปสลิป</label><input type="file" id="nfi" ${PICK}><div id="nfp" style="text-align:center;margin-top:8px"></div>
<div class="seg" style="margin-top:12px">${[DEP,pay].map(k=>`<button type="button" class="btn ${k===kind?'on':''}" data-nk="${esc(k)}">${esc(k)}</button>`).join('')}</div>
<label for="nfa">ยอดเงินในสลิป *</label><input id="nfa" inputmode="decimal" required>${Q.length?`<div class="seg" style="margin-top:8px">${Q.map(([l,a,k])=>`<button type="button" class="btn" data-na="${a}" data-nq="${esc(k)}">${l} ${baht(a)}</button>`).join('')}</div>`:''}
<div class="g2"><div><label for="nfd">วันที่โอนในสลิป *</label><input id="nfd" type="date" max="${today()}" required></div><div><label for="nfm">ช่องทาง</label><select id="nfm">${METH.map(m=>`<option>${esc(m)}</option>`).join('')}</select></div></div>
<button class="btn p" id="nfs" style="width:100%;min-height:54px;margin-top:14px">บันทึกเงินและสลิป</button></form>`);
  const sh=$('#sh'),setK=k=>{kind=k;sh.querySelectorAll('[data-nk]').forEach(x=>x.classList.toggle('on',x.dataset.nk===k))};$('#nb0').onclick=draw;
  sh.querySelectorAll('[data-nk]').forEach(x=>x.onclick=()=>setK(x.dataset.nk));sh.querySelectorAll('[data-na]').forEach(x=>x.onclick=()=>{$('#nfa').value=x.dataset.na;setK(x.dataset.nq)});
  $('#nfi').onchange=()=>{f=$('#nfi').files[0]||null;$('#nfp').innerHTML=f?pic(f,34):''};
  $('#nf').onsubmit=async ev=>{ev.preventDefault();const s=$('#nfs'),v={kind,amount:num($('#nfa').value),date:$('#nfd').value,method:$('#nfm').value};
    if(!(v.amount>0)){toast('ใส่ยอดเงินในสลิป');return}if(!f&&v.method!==CASH){toast('เลือกรูปสลิปก่อน');return}
    const now=deals().find(x=>x.id===b.id);if(!now){toast('ไม่พบการจองนี้ อาจถูกลบไปแล้ว');draw();return}if(guard(s,now,v,f,draw))return;busyBtn(s,'กำลังบันทึก…');
    try{await api('addPayment',{bookingId:b.id,...v,slip:await prepSlip(f)});toast('บันทึกเงินและสลิปแล้ว');if(s.isConnected)draw()}catch(e){toast(errMsg(e));busyBtn(s)}}}
return{on,button,line,bind,guard,open}};
