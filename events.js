/* การจองสถานที่จัดงาน แยกจากห้องพัก (หลังบ้าน v9 ขึ้นไป ถ้ายังเป็นตัวเก่า S.events จะไม่มี และส่วนนี้จะไม่แสดง)
   index.html เรียก GHEventsInit แล้วส่งฟังก์ชันที่ใช้ร่วมกันมาให้
   งาน = {id:'V…',name,phone,title,date,time,places:[],items:[{name,amount}],total,plan:[{due,amount}],source,status,note,payments} */
window.GHEventsInit=({S,$,esc,num,baht,pad,today,addDays,thD,CX,BK,DEP,EPAY,REF,paid,tel,bare,isAdmin,api,sure,isFresh,isOpen,setOpen,openSheet,closeSheet,toast,errMsg,busyBtn,payBlock,bindPay,bindRows})=>{
const PLACES=['ห้องประชุมฮาโมนี่','สนามหญ้าริมน้ำ','ห้องริมน้ำ'];
const TITLES=['งานแต่ง','ประชุม / สัมมนา','งานเลี้ยง','งานบวช','วันเกิด'];
const TIMES=['เช้า-บ่าย','บ่าย-เย็น','เช้า-เย็น','ทั้งวัน'];
const ITEMS=['ค่าสถานที่','ค่าห้องประชุม','ค่าเครื่องเสียง','ค่าอาหาร'];
const r2=n=>Math.round(n*100)/100,sum=a=>r2(a.reduce((s,x)=>s+num(x.amount),0));
const live=()=>(S.events||[]).filter(e=>e.status!==CX);
const past=e=>e.date<today();
const label=e=>[e.title,(e.places||[]).join(', ')].filter(Boolean).join(' · ');
const state=e=>e.status===CX?[CX,'cx']:past(e)?['จัดงานแล้ว','']:[BK,'warn'];

/** วันเดียวกันของเดือนถัดไป k เดือน ถ้าเดือนนั้นไม่มีวันนั้นใช้วันสุดท้ายของเดือน */
function addMonths(s,k){const [y,m,d]=s.split('-').map(Number),a=new Date(Date.UTC(y,m-1+k,1)),yy=a.getUTCFullYear(),mm=a.getUTCMonth();
  return yy+'-'+pad(mm+1)+'-'+pad(Math.min(d,new Date(Date.UTC(yy,mm+1,0)).getUTCDate()))}
/** แบ่งเท่ากันเป็นบาทเต็ม เศษไปงวดสุดท้าย เดือนละงวด ถ้าไม่ทันวันจัดงานให้กระจายเท่า ๆ กันถึงวันจัดงาน */
function split(total,n,first,date){const each=Math.floor(total/n),gap=date&&date>first?Math.round((Date.parse(date)-Date.parse(first))/864e5):0,tight=gap&&addMonths(first,n-1)>date;
  return Array.from({length:n},(_,i)=>({due:tight?addDays(first,Math.floor(gap*i/(n-1))):addMonths(first,i),amount:i===n-1?r2(total-each*(n-1)):each}))}
/** เงินที่รับแล้วตัดจากงวดแรกไปเรื่อย ๆ ลูกค้าจ่ายเกินหรือขาดก็ยังรู้ว่าเหลืองวดไหน */
function plan(e){let got=paid(e);return(e.plan||[]).map((x,i)=>{const a=num(x.amount),g=Math.max(0,Math.min(a,got));got=r2(got-g);const left=r2(a-g);return{i,due:x.due,amount:a,left,late:left>0&&x.due<today()}})}
const next=e=>plan(e).find(x=>x.left>0);
/** งวดที่เลยกำหนดหรือจะถึงใน 7 วัน */
const dues=()=>live().map(e=>({e,x:plan(e).filter(x=>x.left>0&&x.due<=addDays(today(),7))})).filter(o=>o.x.length).sort((a,b)=>a.x[0].due<b.x[0].due?-1:1);
const upcoming=n=>live().filter(e=>e.date>=today()&&e.date<=addDays(today(),n)).sort((a,b)=>a.date<b.date?-1:1);
const onDay=d=>live().filter(e=>e.date===d);

function money(e){const t=num(e.total),p=paid(e);if(e.status===CX)return p?'รับไว้ '+baht(p):'';if(!t)return p?'รับแล้ว '+baht(p):'ยังไม่ใส่ยอด';if(p>=t)return'ชำระครบ';
  const x=next(e);return(x?`งวด ${x.i+1}/${e.plan.length} ${x.late?'<b style="color:var(--out)">เลยกำหนด</b>':thD(x.due)}<br>`:'')+'ค้าง '+baht(t-p)}
function row(e){const [st,c]=state(e);
  return `<button class="it" data-v="${esc(e.id)}"><span class="rm">${esc(thD(e.date).split(' ').slice(0,2).join(' '))}<br><small>${thD(e.date).split(' ')[2]}</small></span><span class="grow"><b>${esc(e.name)}</b><br><span class="mut">${esc(label(e)||'ไม่ระบุสถานที่')}${e.time?'<br>'+esc(e.time):''}</span></span><span style="text-align:right"><span class="tag ${c}">${st}</span><br><span class="mut">${money(e)}</span></span></button>`}
const list=(a,t)=>a.length?a.map(row).join(''):`<div class="empty">${t}</div>`;

/* ---------- ส่วนที่แทรกในหน้าอื่น ---------- */
function alertLines(){const L=[],d=dues(),late=d.filter(o=>o.x[0].late),soon=d.filter(o=>!o.x[0].late),t=onDay(today()),t1=onDay(addDays(today(),1));
  const r=(e,sub)=>({k:'v',id:e.id,name:e.name,sub});
  if(t.length)L.push(['ok','งานจัดเลี้ยงวันนี้',t.map(e=>r(e,label(e)||'ไม่ระบุสถานที่'))]);
  if(t1.length)L.push(['','งานจัดเลี้ยงพรุ่งนี้',t1.map(e=>r(e,label(e)||'ไม่ระบุสถานที่'))]);
  if(late.length)L.push(['cx','งวดค่าจัดงานเลยกำหนด',late.map(o=>r(o.e,'ค้าง '+baht(sum(o.x.filter(x=>x.late).map(x=>({amount:x.left}))))))]);
  if(soon.length)L.push(['warn','งวดค่าจัดงาน ครบกำหนดใน 7 วัน',soon.map(o=>r(o.e,baht(o.x[0].left)+' · ครบกำหนด '+thD(o.x[0].due)))]);
  return L}
function homeCard(){const a=upcoming(30);return a.length?`<div class="card"><h3>งานจัดเลี้ยงใน 30 วัน (${a.length})</h3>${list(a,'')}</div>`:''}
const dayCard=d=>{const a=onDay(d);return a.length?`<div class="card"><h3>งานจัดเลี้ยง (${a.length})</h3>${list(a,'')}</div>`:''};
function dueCard(){const a=live().filter(e=>num(e.total)>paid(e)).sort((x,y)=>x.date<y.date?-1:1);return `<div class="card"><h3>งานจัดเลี้ยงที่ค้างชำระ (${a.length})</h3>${list(a,'ไม่มียอดค้าง')}</div>`}

/* ---------- หน้ารายการ ---------- */
const F=()=>[['up','จะถึง'],['past','ผ่านแล้ว'],[CX,CX]];
function view(){return `<input id="vq" type="search" placeholder="ค้นหาชื่อ เบอร์โทร หรือสถานที่" value="${esc(S.vq||'')}" aria-label="ค้นหา">
<div class="chips" style="margin:10px 0">${F().map(([k,l])=>`<button class="btn ${(S.vf||'up')===k?'on':''}" data-vf="${k}">${l}</button>`).join('')}</div><div class="card" id="vl"></div>`}
function fill(){const el=$('#vl');if(!el)return;const q=(S.vq||'').trim().toLowerCase(),f=S.vf||'up';
  const a=S.events.filter(e=>q?[e.name,e.phone,label(e)].some(x=>String(x||'').toLowerCase().includes(q)):f===CX?e.status===CX:e.status!==CX&&past(e)===(f==='past')).sort((x,y)=>(x.date<y.date?-1:1)*(f==='up'?1:-1));
  el.innerHTML=list(a,q?'ไม่พบงาน':f==='up'?'ยังไม่มีงานที่จะถึง':'ไม่มีรายการ');bindRows(el)}
function bind(m){const q=m.querySelector('#vq');if(!q)return;q.oninput=()=>{S.vq=q.value;fill()};fill();
  m.querySelectorAll('[data-vf]').forEach(x=>x.onclick=()=>{S.vf=x.dataset.vf;m.querySelectorAll('[data-vf]').forEach(y=>y.classList.toggle('on',y===x));fill()})}

/* ---------- ฟอร์ม ---------- */
function form(e,done,msg){const n=!e||!e.id;e=e||{};
  const st={places:[...(e.places||[])],items:(e.items||[]).map(x=>({...x})),plan:(e.plan||[]).map(x=>({...x})),on:(e.plan||[]).length>0,edited:(e.plan||[]).length>0,first:today()};
  if(!st.items.length)st.items.push({name:'ค่าสถานที่',amount:''});
  const known=[...new Set([...PLACES,...(S.events||[]).flatMap(x=>x.places||[]),...st.places])];
  openSheet(`<form id="vf"><div class="row"><h2 class="grow">${n?'จองสถานที่จัดงาน':'แก้ไขงาน'}</h2><button type="button" class="btn" data-x>ปิด</button></div>
${msg?`<details class="card" style="margin-top:12px"><summary style="min-height:32px;cursor:pointer">ดูข้อความต้นฉบับ</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere;margin:4px 0 0">${esc(msg)}</p></details>`:''}
<label for="v-name">ชื่อลูกค้า *</label><input name="name" id="v-name" required maxlength="120" autocomplete="off" value="${esc(e.name)}">
<div class="g2"><div><label for="v-phone">เบอร์โทร</label><input name="phone" id="v-phone" type="tel" inputmode="tel" value="${esc(e.phone)}"></div><div><label for="v-title">ประเภทงาน</label><input name="title" id="v-title" list="v-tl" maxlength="80" autocomplete="off" value="${esc(e.title)}" placeholder="เช่น งานแต่ง"></div>
<div><label for="v-date">วันจัดงาน *</label><input name="date" id="v-date" type="date" required value="${esc(e.date)}"></div><div><label for="v-time">ช่วงเวลา</label><input name="time" id="v-time" list="v-tm" maxlength="60" autocomplete="off" value="${esc(e.time)}" placeholder="เช่น เช้า-บ่าย"></div></div>
<datalist id="v-tl">${TITLES.map(x=>`<option>${x}</option>`).join('')}</datalist><datalist id="v-tm">${TIMES.map(x=>`<option>${x}</option>`).join('')}</datalist><datalist id="v-il">${ITEMS.map(x=>`<option>${x}</option>`).join('')}</datalist>
<h3 style="margin-top:16px">สถานที่ <span class="mut">(เลือกได้หลายที่)</span></h3><div id="v-pl" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"></div>
<div class="row" style="margin-top:8px"><input id="v-np" class="grow" maxlength="80" placeholder="ที่อื่น พิมพ์ชื่อ" aria-label="ชื่อสถานที่อื่น" autocomplete="off"><button type="button" class="btn" id="v-ap">เพิ่ม</button></div><div id="v-cl"></div>
<h3 style="margin-top:18px">ยอดเงิน</h3><div id="v-it"></div><button type="button" class="btn" id="v-ai" style="width:100%;margin-top:8px">+ เพิ่มรายการ เช่น ค่าเครื่องเสียง</button>
<div class="row" style="margin-top:12px"><b class="grow">รวม</b><b class="amt" id="v-sum" style="font-size:20px"></b></div>
<h3 style="margin-top:18px">การจ่าย</h3><div class="seg" style="margin-top:8px"><button type="button" class="btn" data-on="0">ไม่แบ่งงวด</button><button type="button" class="btn" data-on="1">แบ่งจ่ายเป็นงวด</button></div><div id="v-pn"></div>
<label for="v-note">หมายเหตุ</label><textarea name="note" id="v-note" maxlength="1500">${esc(e.note)}</textarea>
<button class="btn p" id="v-sv" style="width:100%;min-height:54px;margin-top:16px">บันทึก</button></form>`);
  const f=$('#vf'),total=()=>sum(st.items);
  const drawPl=()=>{$('#v-pl').innerHTML=known.map((p,i)=>`<button type="button" class="btn ${st.places.includes(p)?'p':''}" data-p="${i}" aria-pressed="${st.places.includes(p)}">${esc(p)}</button>`).join('');
    $('#v-pl').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const p=known[+b.dataset.p];st.places=st.places.includes(p)?st.places.filter(x=>x!==p):[...st.places,p];drawPl()});
    const hit=f.date.value?live().filter(x=>x.id!==e.id&&x.date===f.date.value):[];
    $('#v-cl').innerHTML=hit.map(x=>{const c=(x.places||[]).filter(p=>st.places.includes(p));return `<div class="warnbox">วันนี้มีงานของ ${esc(x.name)} อยู่แล้ว${x.time?' ('+esc(x.time)+')':''}${c.length?' ใช้ที่เดียวกัน: '+esc(c.join(', ')):''}</div>`}).join('')};
  const addP=()=>{const v=$('#v-np').value.trim();if(!v)return;if(!known.includes(v))known.push(v);if(!st.places.includes(v))st.places.push(v);$('#v-np').value='';drawPl()};
  const auto=k=>{st.plan=split(total(),k||st.plan.length||2,st.first,f.date.value);st.edited=false};
  const drawSum=()=>{$('#v-sum').textContent=baht(total())+' บาท'};
  const check=()=>{const el=$('#v-ck');if(!el)return;const d=r2(total()-sum(st.plan));el.innerHTML=!total()?'<div class="warnbox">ใส่ยอดเงินด้านบนก่อน</div>':Math.abs(d)<.005?`<div class="al ok">รวมทุกงวด ${baht(sum(st.plan))} บาท ตรงกับยอดงาน</div>`:`<div class="warnbox">รวมทุกงวด ${baht(sum(st.plan))} ${d>0?'ขาดอีก':'เกินมา'} ${baht(Math.abs(d))}<button type="button" class="btn" id="v-fx" style="width:100%;margin-top:8px">ปรับงวดสุดท้ายให้พอดี</button></div>`;
    const x=$('#v-fx');if(x)x.onclick=()=>{const l=st.plan[st.plan.length-1],v=r2(num(l.amount)+d);if(v>0){l.amount=v;drawPn()}else toast('งวดสุดท้ายไม่พอให้ปรับ แก้ยอดงวดอื่นก่อน')}};
  const drawIt=()=>{$('#v-it').innerHTML=st.items.map((x,i)=>`<div class="row" style="margin-top:8px"><input class="grow" list="v-il" data-in="${i}" maxlength="100" value="${esc(x.name)}" aria-label="รายการที่ ${i+1}" autocomplete="off"><input data-ia="${i}" inputmode="decimal" style="width:116px;flex:none;text-align:right" value="${esc(x.amount)}" placeholder="ยอดเงิน" aria-label="ยอดเงินรายการที่ ${i+1}">${st.items.length>1?`<button type="button" class="btn d" style="flex:none;padding:8px 10px" data-ix="${i}" aria-label="ลบรายการที่ ${i+1}">✕</button>`:''}</div>`).join('');
    const w=$('#v-it');w.querySelectorAll('[data-in]').forEach(x=>x.oninput=()=>{st.items[+x.dataset.in].name=x.value});
    w.querySelectorAll('[data-ia]').forEach(x=>x.oninput=()=>{st.items[+x.dataset.ia].amount=x.value;changed()});
    w.querySelectorAll('[data-ix]').forEach(x=>x.onclick=()=>{st.items.splice(+x.dataset.ix,1);drawIt();changed()})};
  // ยอดรวมหรือวันจัดงานเปลี่ยน: แบ่งงวดใหม่ให้เอง ถ้ายังไม่ได้แก้งวดด้วยมือ
  const changed=()=>{drawSum();if(st.on&&!st.edited){auto();drawPn()}else check()};
  const drawPn=()=>{f.querySelectorAll('[data-on]').forEach(b=>b.classList.toggle('on',(b.dataset.on==='1')===st.on));
    if(!st.on){$('#v-pn').innerHTML='<p class="mut" style="margin:8px 0 0">รับเงินกี่ครั้งก็ได้ แอปคิดยอดค้างให้</p>';return}
    $('#v-pn').innerHTML=`<p class="mut" style="margin:12px 0 6px">จำนวนงวด</p><div class="seg">${[...new Set([2,3,4,6,st.plan.length])].sort((a,b)=>a-b).map(k=>`<button type="button" class="btn ${st.plan.length===k?'on':''}" data-n="${k}">${k}</button>`).join('')}</div>
<label for="v-fd">งวดแรกครบกำหนด</label><input type="date" id="v-fd" value="${esc(st.plan[0]?.due||st.first)}">
<p class="mut" style="margin:12px 0 0">แบ่งเท่ากันเดือนละงวด ถ้าใกล้วันงานจะถี่ขึ้น แก้วันและยอดแต่ละงวดได้</p>
${st.plan.map((x,i)=>`<div class="row" style="margin-top:8px"><b style="width:22px;flex:none">${i+1}</b><input class="grow" type="date" data-pd="${i}" value="${esc(x.due)}" aria-label="งวดที่ ${i+1} ครบกำหนด"><input data-pa="${i}" inputmode="decimal" style="width:116px;flex:none;text-align:right" value="${esc(x.amount)}" aria-label="ยอดงวดที่ ${i+1}">${st.plan.length>1?`<button type="button" class="btn d" style="flex:none;padding:8px 10px" data-px="${i}" aria-label="ลบงวดที่ ${i+1}">✕</button>`:''}</div>`).join('')}
<button type="button" class="btn" id="v-pa" style="width:100%;margin-top:8px">+ เพิ่มงวด</button><div id="v-ck"></div>`;
    const w=$('#v-pn');w.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{auto(+b.dataset.n);drawPn()});
    $('#v-fd').onchange=ev=>{if(!ev.target.value)return;st.first=ev.target.value;if(st.edited)st.plan[0].due=st.first;else auto();drawPn()};
    w.querySelectorAll('[data-pd]').forEach(x=>x.onchange=()=>{st.plan[+x.dataset.pd].due=x.value;st.edited=true;if(x.dataset.pd==='0'&&x.value)$('#v-fd').value=x.value});
    w.querySelectorAll('[data-pa]').forEach(x=>x.oninput=()=>{st.plan[+x.dataset.pa].amount=x.value;st.edited=true;check()});
    w.querySelectorAll('[data-px]').forEach(x=>x.onclick=()=>{st.plan.splice(+x.dataset.px,1);st.edited=true;drawPn()});
    $('#v-pa').onclick=()=>{const l=st.plan[st.plan.length-1];st.plan.push({due:addMonths(l?.due||st.first,1),amount:Math.max(0,r2(total()-sum(st.plan)))||''});st.edited=true;drawPn()};check()};
  $('#v-ap').onclick=addP;$('#v-np').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();addP()}};
  $('#v-ai').onclick=()=>{st.items.push({name:'',amount:''});drawIt();$('#v-it').querySelector(`[data-in="${st.items.length-1}"]`).focus()};
  f.querySelectorAll('[data-on]').forEach(b=>b.onclick=()=>{st.on=b.dataset.on==='1';if(st.on&&!st.plan.length)auto(2);drawPn()});
  f.date.onchange=()=>{drawPl();changed()};drawPl();drawIt();drawSum();drawPn();
  f.onsubmit=async ev=>{ev.preventDefault();addP();const d=Object.fromEntries(new FormData(f)),items=st.items.filter(x=>num(x.amount)>0).map(x=>({name:x.name.trim()||'ค่าสถานที่',amount:r2(num(x.amount))}));
    const lost=st.items.find(x=>x.name.trim()&&String(x.amount).trim()&&!(num(x.amount)>0));if(lost){toast('ยอดเงินของ '+lost.name+' ไม่ถูกต้อง');return}
    let pl=[];if(st.on&&total()>0){pl=st.plan.map(x=>({due:x.due,amount:r2(num(x.amount))}));
      if(pl.some(x=>!x.due||!(x.amount>0))){toast('ใส่วันและยอดให้ครบทุกงวด');return}
      if(Math.abs(sum(pl)-total())>=.005){toast('ยอดรวมทุกงวดไม่เท่ากับยอดงาน');$('#v-ck').scrollIntoView({block:'center'});return}
      pl.sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:0)}
    else if(st.on){toast('ใส่ยอดเงินก่อนแบ่งงวด');return}
    const b=$('#v-sv'),had=new Set((S.events||[]).map(x=>x.id));busyBtn(b,'กำลังบันทึก…');
    try{await api('saveEvent',{id:e.id||'',e:{name:d.name.trim(),phone:d.phone.trim(),title:d.title.trim(),date:d.date,time:d.time.trim(),places:st.places,items,plan:pl,source:e.source||'',note:d.note.trim()}});
      toast(n?'บันทึกงานแล้ว':'แก้ไขแล้ว');if(done){done();return}const id=e.id||(S.events.filter(x=>!had.has(x.id)&&x.name===d.name.trim()&&x.date===d.date).pop()||{}).id;id?detail(id):closeSheet()}catch(er){toast(errMsg(er));busyBtn(b)}}}

/* ---------- รายละเอียด ---------- */
function detail(id){const e=(S.events||[]).find(x=>x.id===id);if(!e){closeSheet();return}
  const t=num(e.total),p=paid(e),L=plan(e),nx=L.find(x=>x.left>0),[st,c]=state(e),cx=e.status===CX;
  openSheet(`<div class="row"><h2 class="grow">${esc(e.name)}</h2><button class="btn" data-x>ปิด</button></div>
<p style="margin:10px 0"><span class="tag ${c}">${st}</span> ${thD(e.date)}${e.time?' · '+esc(e.time):''}<br><b>${esc(label(e)||'ไม่ระบุสถานที่')}</b></p>
<div class="kpi"><div><span class="mut">ยอดงาน</span><b>${t?baht(t):'–'}</b></div><div><span class="mut">รับแล้ว</span><b style="color:var(--in)">${baht(p)}</b></div><div><span class="mut">คงค้าง</span><b>${t?baht(Math.max(0,t-p)):'–'}</b></div></div>
${t?`<div class="bar" style="margin:-4px 0 12px"><i style="width:${Math.max(0,Math.min(100,p/t*100))}%;background:var(--in)"></i></div>`:cx?'':'<div class="warnbox" style="margin-bottom:12px">ยังไม่ได้ใส่ยอดงาน กด แก้ไข เพื่อใส่ยอดและแบ่งงวด</div>'}
${p>t&&t?`<div class="warnbox">รับเงินเกินยอดงาน ${baht(p-t)} บาท</div>`:''}
${cx&&p>0?`<div class="warnbox">งานนี้ยกเลิกแล้ว แต่ยังมีเงินที่รับไว้ ${baht(p)} บาท ถ้าคืนลูกค้าให้บันทึกที่ "${REF}"</div>`:''}
${L.length?`<h3>งวดชำระ</h3>${L.map(x=>`<div class="it" style="cursor:default"><span class="rm">${x.i+1}/${L.length}</span><span class="grow"><b>${baht(x.amount)}</b><br><span class="mut">ครบกำหนด ${thD(x.due)}</span></span>${!x.left?'<span class="tag ok">จ่ายแล้ว</span>':cx?'':`<span style="text-align:right"><span class="tag ${x.late?'cx':x===nx?'warn':''}">${x.late?'เลยกำหนด':x===nx?'งวดถัดไป':'รอ'}</span>${x.left<x.amount?`<br><span class="mut">เหลือ ${baht(x.left)}</span>`:''}</span>`}</div>`).join('')}`:''}
<table style="margin-top:12px"><tbody>${(e.items||[]).map(x=>`<tr><th>${esc(x.name)}</th><td class="n">${baht(num(x.amount))}</td></tr>`).join('')}${[['เบอร์โทร',e.phone],['ช่องทางจอง',e.source],['หมายเหตุ',e.note],['ผู้บันทึก',e.createdBy]].filter(r=>r[1]).map(r=>`<tr><th>${r[0]}</th><td style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(r[1])}</td></tr>`).join('')}</tbody></table>
<div class="row" style="margin:14px 0"><button class="btn grow" id="ve">แก้ไข</button>${cx?`<button class="btn grow" data-st="${BK}">เปิดงานนี้อีกครั้ง</button>`:`<button class="btn d grow" data-st="${CX}">ยกเลิกงาน</button>`}</div>
${payBlock(e,[DEP,EPAY,REF],cx?REF:p>0||nx||t>0?EPAY:DEP,cx?p||'':nx?nx.left:t>p?r2(t-p):'',cx||t<=p||nx&&nx.left>=r2(t-p)?[]:nx?[[`งวด ${nx.i+1}/${L.length}`,nx.left,EPAY],[p>0?'จ่ายที่เหลือทั้งหมด':'จ่ายเต็ม',r2(t-p),EPAY]]:p>0?[]:[['จ่ายเต็ม',t,EPAY]])}
${isAdmin()?'<button class="btn d" id="vd" style="width:100%;margin-top:6px">ลบงานนี้</button>':''}`);
  setOpen(id);bindPay(e,()=>detail(id));const sh=$('#sh');
  $('#ve').onclick=async()=>{const b=$('#ve');if(!isFresh()){busyBtn(b,'กำลังดึงข้อมูลล่าสุด…');try{await sure()}catch(er){toast(errMsg(er));busyBtn(b);return}if(!isOpen(id))return}const x=S.events.find(y=>y.id===id);x?form(x):closeSheet()};
  sh.querySelectorAll('[data-st]').forEach(x=>x.onclick=async()=>{if(x.dataset.st===CX&&x.dataset.ok!=='1'){x.dataset.ok='1';x.textContent='แตะอีกครั้งเพื่อยืนยัน';return}busyBtn(x,'กำลังบันทึก…');try{await api('setStatus',{id,status:x.dataset.st});toast('อัปเดตสถานะแล้ว');detail(id)}catch(er){toast(errMsg(er));busyBtn(x)}});
  const vd=$('#vd');if(vd)vd.onclick=async()=>{if(vd.dataset.ok!=='1'){vd.dataset.ok='1';vd.textContent=p?'มีเงินที่รับไว้ จะถูกลบด้วย แตะอีกครั้งเพื่อยืนยัน':'แตะอีกครั้งเพื่อยืนยันการลบ';return}busyBtn(vd,'กำลังลบ…');try{await api('delEvent',{id});toast('ลบแล้ว');closeSheet()}catch(er){toast(errMsg(er));busyBtn(vd)}}}

/* ---------- ข้อความจาก LINE ที่เป็นงานจัดเลี้ยง ---------- */
const inMsg=m=>/สถานที่จัดงาน|ห้องประชุม|จัดเลี้ยง|สนามหญ้า/.test(m.src||'');
const same=m=>(S.events||[]).find(e=>e.status!==CX&&e.date===m.b.checkIn&&(tel(e.phone)&&tel(e.phone)===tel(m.b.phone)||bare(e.name)===bare(m.b.name)));
function fromMsg(m,done){const s=m.src||'';form({name:m.b.name,phone:m.b.phone,date:m.b.checkIn,title:/งานแต่ง|มงคลสมรส/.test(s)?'งานแต่ง':'',time:(s.match(/(?:เช้า|บ่าย)\s*-\s*(?:บ่าย|เย็น)/)||[''])[0].replace(/\s/g,''),places:PLACES.filter(p=>s.includes(p)),source:'LINE',note:m.b.note||''},done,s)}
return{label,row,list,plan,next,split,addMonths,alertLines,homeCard,dayCard,dueCard,onDay,view,bind,form,detail,inMsg,same,fromMsg}};
