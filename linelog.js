/* ประวัติการยืนยันรายการจาก LINE (หลังบ้าน LineBot v7 ขึ้นไป เห็นเฉพาะผู้ดูแล ถ้ายังเป็นตัวเก่า S.inbox.hist จะไม่มี และปุ่มจะไม่แสดง)
   ใครกดและเมื่อไหร่มาจากแท็บ Inbox ในชีท ส่วนยอดเงินเทียบกับรายการเงินในแอปตอนนี้ จึงรู้ว่าสลิปที่ยืนยันแล้วยังมียอดอยู่ไหม */
window.GHLineLogInit=({S,$,esc,baht,num,today,dayN,thD,atT,TMF,DEP,REF,deals,detail,sure,errMsg,toast,openSheet,inboxCall,openTexts,slipForm,textBks,msgList})=>{
const NEW='รอตรวจ',DONE='เสร็จแล้ว',SKIP='ไม่ใช้',GONE='ผู้ส่งยกเลิกข้อความ';
const mName=m=>{const [y,k]=m.split('-').map(Number);return TMF[k-1]+' '+(y+543)};
let month='',show='all',data=null;
const button=I=>I?.hist?'<button class="btn" id="ibh" style="width:100%;margin-top:10px">ดูประวัติการยืนยัน</button>':'';
/** รายการเงินที่ลงจากสลิปนี้ หาด้วยรหัสก่อน ถ้าเป็นของเก่าที่ยังไม่เก็บรหัสให้หาด้วยลิงก์รูป */
function money(x){const same=y=>x.ref?y.id===x.ref:!!x.fileUrl&&y.slipUrl===x.fileUrl;
  for(const b of deals())for(const p of b.payments||[])if(same(p))return{deal:b.id,t:`${p.kind===REF?'คืนเงินให้':p.kind===DEP?'รับมัดจำจาก':'รับเงินจาก'} ${b.name} ${baht(num(p.amount))} บาท`};
  const e=S.entries.find(same);return e?{t:`${e.type} ${e.cat} ${baht(num(e.amount))} บาท`}:null}
/** k: wait=ยังรอ ok=ยืนยันแล้ว skip=ไม่ใช้ part=ปิดข้อความทั้งที่ยังมีการจองไม่ได้ลง lost=ยืนยันแล้วแต่ไม่พบยอดเงิน */
function look(x){const slip=x.kind==='slip',by=x.doneBy||'ไม่ทราบชื่อ',at=x.doneAt?atT(x.doneAt):'ไม่ทราบเวลา';
  if(x.status===NEW){const d=dayN(today())-dayN(x.at.slice(0,10));return{k:'wait',tag:'ยังรอตรวจ',c:'warn',who:d>0?`รอมา ${d} วันแล้ว`:'ส่งมาวันนี้',res:''}}
  if(x.status===SKIP)return x.doneBy===GONE?{k:'skip',tag:'ผู้ส่งยกเลิก',c:'',who:`ผู้ส่งยกเลิกข้อความใน LINE · ${at}`,res:''}:{k:'skip',tag:'ไม่ใช้',c:'cx',who:`${by} กดลบออก · ${at}`,res:'',p:by};
  const who=`${by} กดยืนยัน · ${at}`;if(!slip){const part=x.result.includes('ไม่ได้ลง');return{k:part?'part':'ok',tag:part?'ลงไม่ครบ':'ตรวจแล้ว',c:part?'warn':'ok',who,res:x.result,p:by}}
  const m=money(x);return m?{k:'ok',tag:'ลงเงินแล้ว',c:'ok',who,res:m.t,p:by,deal:m.deal}:{k:'lost',tag:'ไม่พบยอดเงิน',c:'cx',who,res:'ยืนยันแล้ว แต่ไม่พบรายการเงินของสลิปนี้ในแอป อาจถูกลบภายหลัง',p:by}}
const head=x=>x.text.trim().split('\n')[0].slice(0,80)||(x.doneBy===GONE?'ข้อความที่ผู้ส่งยกเลิก':x.kind==='slip'?'สลิป ไม่มีข้อความกำกับ':'ข้อความจอง');
const top=t=>`<div class="row">${t?'<button type="button" class="btn" id="lb">‹ กลับ</button>':''}<h2 class="grow">${t||'ประวัติจาก LINE'}</h2><button type="button" class="btn" data-x>ปิด</button></div>`;
async function open(m){month=m||month||today().slice(0,7);openSheet(top()+'<div class="empty" id="ll">กำลังโหลดประวัติ…</div>');const n=$('#ll');
  try{const [r]=await Promise.all([inboxCall('history',{month}),sure()]);if($('#ll')!==n)return;data=r;draw()}
  catch(e){if($('#ll')!==n)return;n.innerHTML=`${esc(errMsg(e))}<br><button class="btn" id="lr" style="margin-top:10px">ลองใหม่</button>`;$('#lr').onclick=()=>open()}}
function draw(){const A=data.items.map(x=>({x,v:look(x)})).sort((a,b)=>a.x.at<b.x.at?1:-1),n=k=>A.filter(a=>a.v.k===k).length;
  const ms=[...new Set([...data.months,today().slice(0,7),month])].sort().reverse(),who={};for(const {v} of A)if(v.p)who[v.p]=(who[v.p]||0)+1;
  const W=Object.entries(who).sort((a,b)=>b[1]-a[1]),F=[['all','ทั้งหมด',A.length],['wait','ยังรอตรวจ',n('wait')],['part','ลงไม่ครบ',n('part')],['lost','ไม่พบยอดเงิน',n('lost')],['ok','ยืนยันแล้ว',n('ok')],['skip','ไม่ใช้',n('skip')]].filter(f=>f[0]==='all'||f[2]);
  if(!F.some(f=>f[0]===show))show='all';let day='';const L=A.filter(a=>show==='all'||a.v.k===show);
  openSheet(`${top()}<label for="lm">เดือนที่ส่งใน LINE</label><select id="lm">${ms.map(m=>`<option value="${m}" ${m===month?'selected':''}>${mName(m)}</option>`).join('')}</select>
<div class="kpi" style="margin-top:12px"><div><span class="mut">ส่งเข้ามา</span><b>${A.length}</b></div><div><span class="mut">กดตรวจแล้ว</span><b>${A.filter(a=>a.v.p).length}</b></div><div><span class="mut">ยังรอตรวจ</span><b ${n('wait')?'style="color:var(--out)"':''}>${n('wait')}</b></div></div>
${W.length?`<p style="margin:0 0 12px"><span class="mut">คนกดตรวจ</span> ${W.map(([l,v])=>`<span style="white-space:nowrap">${esc(l)} <b>${v}</b></span>`).join(' · ')}</p>`:''}
${A.length?`<div class="chips">${F.map(f=>`<button type="button" class="btn ${f[0]===show?'on':''}" data-lf="${f[0]}">${f[1]} (${f[2]})</button>`).join('')}</div>`:'<div class="empty">เดือนนี้ไม่มีรายการจาก LINE</div>'}
${L.map(({x,v})=>{const d=x.at.slice(0,10),h=d===day?'':`<h3 style="margin:16px 0 4px">${thD(d)}</h3>`;day=d;
return `${h}<button type="button" class="it" data-li="${esc(x.id)}" style="align-items:flex-start${h?';border-top:0':''}"><span class="grow" style="overflow-wrap:anywhere"><b>${esc(head(x))}</b><br><span class="mut">${x.kind==='slip'?'สลิป':'ข้อความจอง'}จาก ${esc(x.by||'ไม่ทราบชื่อ')} · ${esc(x.at.slice(11,16))} น.<br>${esc(v.who)}${v.res?`<br><span style="color:var(--${v.k==='lost'?'out':'ink'})">${esc(v.res)}</span>`:''}</span></span><span class="tag ${v.c}">${v.tag}</span></button>`}).join('')}`);
  const s=$('#sh');$('#lm').onchange=e=>{show='all';open(e.target.value)};s.querySelectorAll('[data-lf]').forEach(b=>b.onclick=()=>{const y=s.scrollTop;show=b.dataset.lf;draw();s.scrollTop=y});
  s.querySelectorAll('[data-li]').forEach(b=>b.onclick=()=>{const a=A.find(a=>a.x.id===b.dataset.li);a.v.k==='wait'?check(a.x):one(a.x,a.v,s.scrollTop)})}
/** ยังไม่มีคนตรวจ: พาไปหน้าตรวจเลย */
function check(x){const I=S.inbox?.items||[],y=I.find(i=>i.id===x.id);if(!y){toast('รายการนี้เพิ่งมีคนตรวจไป');open();return}y.kind==='slip'?slipForm(y):openTexts(I.filter(i=>i.kind==='text'))}
function one(x,v,y){const slip=x.kind==='slip',was=x.prev.split('\n').filter(Boolean).map(p=>p.split('|'));
  openSheet(`${top(slip?'สลิป':'ข้อความจอง')}<p style="margin:12px 0 0"><span class="tag ${v.c}">${v.tag}</span></p>
<p style="margin:8px 0 0"><b>ส่งโดย</b> ${esc(x.by||'ไม่ทราบชื่อ')} · ${atT(x.at)}<br><b>ผล</b> ${esc(v.who)}${was.map(p=>`<br><b>ก่อนหน้านี้</b> ${esc(p[1]||'ไม่ทราบชื่อ')} เคยกดไว้ · ${p[2]?esc(atT(p[2])):'ไม่ทราบเวลา'} แล้วผู้ส่งแก้ข้อความ`).join('')}</p>
${v.res?`<div class="al ${v.c}">${esc(v.res)}</div>`:!slip&&v.k==='ok'?'<p class="mut">รายการนี้ไม่ได้เก็บไว้ว่าลงการจองครบไหม กดเทียบด้านล่างเพื่อตรวจ</p>':''}
${v.deal?'<button type="button" class="btn" id="ld" style="width:100%;margin-top:10px">เปิดการจองนี้</button>':''}
${x.doneBy===GONE?'':`<div class="card" id="lx" style="margin-top:12px;white-space:pre-wrap;overflow-wrap:anywhere;${slip?'text-align:center':''}"><span class="mut">กำลังโหลด…</span></div>${slip&&x.text?`<p><b>${x.unsure?'ข้อความที่อาจเป็นของสลิปนี้:':'ข้อความ:'}</b> ${esc(x.text)}</p>`:''}`}
${slip?'':'<button type="button" class="btn p" id="lc" style="width:100%;min-height:54px" hidden>เทียบกับการจองในแอป</button>'}`);
  $('#lb').onclick=()=>{draw();$('#sh').scrollTop=y};const d=$('#ld');if(d)d.onclick=()=>detail(v.deal);const n=$('#lx');if(!n)return;
  if(slip)inboxCall('image',{id:x.id}).then(r=>{n.innerHTML=/^image\/(jpeg|png|webp|gif)$/.test(r.mime)&&/^[A-Za-z0-9+/=]+$/.test(r.data)?`<img alt="รูปสลิป" src="data:${r.mime};base64,${r.data}" style="max-width:100%;max-height:60vh;border-radius:8px">`:'เปิดรูปนี้ไม่ได้'},()=>{n.textContent=v.k==='skip'?'เปิดรูปไม่ได้แล้ว รูปถูกย้ายไปถังขยะ Google Drive ตอนกดลบออก':'เปิดรูปนี้ไม่ได้'});
  else inboxCall('item',{id:x.id}).then(r=>{const t=r.items[0].text;n.textContent=t||'ไม่มีข้อความ';const c=$('#lc');if(!c||!window.GHParse)return;const L=textBks([{...x,text:t}]);if(!L.length)return;c.hidden=false;c.onclick=()=>msgList(L)},e=>{n.textContent=errMsg(e)})}
return{button,open}};
