/* หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ แบบ ภ.ง.ด.3) รายเดือน (หลังบ้าน v11 ขึ้นไป ถ้ายังเป็นตัวเก่า S.whtMonths จะไม่มี และปุ่มจะไม่แสดง)
   ชื่อ เลขบัตร ที่อยู่ และยอดเงินอยู่ในแท็บ Wht ของชีทเท่านั้น โหลดเมื่อผู้ดูแลเปิดหน้านี้ และไม่เก็บลงเครื่อง
   แนบใบแนบ ภ.ง.ด.3 (PDF จากระบบยื่นแบบของสรรพากร) แล้วอ่านในเครื่องด้วย vendor/pdfjs ไฟล์ไม่ถูกส่งหรือเก็บที่ไหน
   ถ้าเลขบัตร ภาษีรายคน และยอดรวมในไฟล์ตรงกันหมด จะบันทึกและทำ PDF ให้เลย หรือกรอกเองโดยตั้งต้นจากเดือนล่าสุดก็ได้
   wht-form.png = แบบเปล่าของกรมสรรพากร (approve_wh3_081156.pdf) */
window.GHWhtInit=({S,$,esc,num,baht,pad,today,addDays,TMF,isAdmin,load,save,openSheet,toast,errMsg,busyBtn,LINE_PDF,sharePdf,keepFile,samNote,bindChrome,onSaved})=>{
const COND={1:'หัก ณ ที่จ่าย',2:'บริษัทออกภาษีให้ตลอดไป',3:'บริษัทออกภาษีให้ครั้งเดียว'};
const on=()=>!!(isAdmin()&&S.whtMonths&&window.GHReceipt);
const mName=m=>{const [y,k]=m.split('-').map(Number);return TMF[k-1]+' '+(y+543)};
const last=m=>{const [y,k]=m.split('-').map(Number);return m+'-'+pad(new Date(Date.UTC(y,k,0)).getUTCDate())};
const move=(m,k)=>k<0?addDays(m+'-01',-1).slice(0,7):addDays(last(m),1).slice(0,7);
/** เดือนที่ถึงเวลาทำ: วันสุดท้ายของเดือน = เดือนนี้ วันอื่น = เดือนที่แล้ว */
const due=()=>{const m=today().slice(0,7);return today()===last(m)?m:move(m,-1)};
const taxOf=r=>Math.round(Math.round(num(r.amount)*100)*num(r.rate)/100)/100;
const idOk=s=>/^\d{13}$/.test(s)&&(11-[...s].slice(0,12).reduce((t,c,i)=>t+c*(13-i),0)%11)%10===+s[12];
let all=null,D=null,hand=false;
const reset=()=>{all=D=null;hand=false};
/** ใบของเดือน m: ที่บันทึกแล้ว หรือร่างจากเดือนล่าสุดก่อนหน้า (เลขที่ไม่เดาให้) */
function draft(m){const R=all.filter(r=>r.month===m);if(R.length)return{m,saved:true,from:'',seen:R[0].updatedAt,by:R[0].by,date:R[0].date,book:R[0].book,no:R[0].startNo,rows:R.map(r=>({...r}))};
  const p=[...new Set(all.map(r=>r.month))].filter(x=>x<m).sort().pop()||'';return{m,saved:false,from:p,seen:'',date:last(m),book:'',no:'',rows:all.filter(r=>r.month===p).map(r=>({...r}))}}
async function open(m){m=m||due();openSheet(top()+'<div class="empty" id="wl">กำลังโหลด…</div>');const n=$('#wl');
  try{const r=await load();if($('#wl')!==n)return;all=r;if(!D||D.m!==m||D.saved)D=draft(m);draw()}
  catch(e){if($('#wl')!==n)return;n.innerHTML=`${esc(errMsg(e))}<br><button type="button" class="btn" style="margin-top:10px">ลองใหม่</button>`;n.querySelector('button').onclick=()=>open(m)}}
const top=t=>`<div class="row">${t?'<button type="button" class="btn" id="wb">‹ กลับ</button>':''}<h2 class="grow">${t||'ใบหักภาษี ณ ที่จ่าย'}</h2><button type="button" class="btn" data-x>ปิด</button></div>`;
const paidRows=()=>D.rows.filter(r=>num(r.amount)>0);
function draw(){const P=paidRows();
openSheet(`${top()}
<div class="row" style="margin:12px 0"><button type="button" class="btn" id="wp" aria-label="เดือนก่อน">‹</button><b class="grow" style="text-align:center">${mName(D.m)}</b><button type="button" class="btn" id="wn" aria-label="เดือนถัดไป" ${D.m>=today().slice(0,7)?'disabled':''}>›</button></div>
<input type="file" id="wfile" accept="application/pdf,.pdf" hidden>
${D.saved?`<div id="wout"><div class="big"><button type="button" class="btn p" id="ws" disabled>กำลังสร้าง…</button><button type="button" class="btn" id="wd" disabled>บันทึก PDF</button></div>${samNote()}<p class="mut" style="margin:0 0 12px">${P.length} คน คนละ 1 หน้า ปริ้นคนละ 2 ชุดให้ผู้รับเงิน และอีก 1 ชุดเก็บเป็นสำเนา แล้วเซ็น<br>ยืนยันโดย ${esc(D.by)}</p></div>`
:hand||D.note?`<div class="warnbox" style="margin:0 0 12px">${D.note?esc(D.note):D.from?`กรอกให้แล้วตามเดือน${mName(D.from)} ตรวจยอดแล้วกดยืนยัน<br>ใครไม่ได้รับเงินเดือนนี้ ใส่ 0`:D.rows.length?'แก้แล้ว ยังไม่ได้ยืนยัน':'ยังไม่มีรายชื่อ กดเพิ่มคนก่อน'}</div>`
:`<div class="card" style="text-align:center"><p style="margin:0 0 12px">แนบไฟล์ PDF <b>ใบแนบ ภ.ง.ด.3</b> ของเดือนนี้<br>แอปจะกรอกใบหักภาษีของทุกคนให้</p><button type="button" class="btn p" data-wf style="width:100%;min-height:58px;font-size:18px">แนบใบแนบ ภ.ง.ด.3</button><button type="button" class="btn" id="whand" style="width:100%;margin-top:10px">ไม่มีไฟล์ กรอกเอง</button></div>`}
<div id="wed" ${D.saved||hand||D.note?'':'hidden'}><div class="card">${D.rows.map((r,i)=>`<div class="it" style="cursor:default${i?'':';border-top:0'}"><button type="button" data-wr="${i}" class="grow" style="border:0;background:none;color:inherit;font:inherit;text-align:left;padding:0;min-height:44px;cursor:pointer;overflow-wrap:anywhere" aria-label="แก้ข้อมูล ${esc(r.name)}"><b>${esc(r.name)}</b> <span style="color:var(--pri)">แก้</span><br><span class="mut" data-wt="${i}"></span></button><input data-wa="${i}" inputmode="decimal" aria-label="ยอดที่จ่าย ${esc(r.name)}" value="${baht(num(r.amount))}" style="width:104px;flex:none;text-align:right"></div>`).join('')}
<p id="wsum" style="margin:12px 0 0;font-weight:600"></p>
<button type="button" class="btn" id="wadd" style="width:100%;margin-top:10px">+ เพิ่มคน</button></div>
<div class="card"><label for="wdt" style="margin-top:0">วันที่จ่ายเงิน</label><input type="date" id="wdt" value="${esc(D.date)}">
<div class="big" style="margin:0"><div><label for="wbk">เล่มที่</label><input id="wbk" inputmode="numeric" maxlength="10" value="${esc(D.book)}"></div><div><label for="wno">เลขที่ใบแรก</label><input id="wno" inputmode="numeric" maxlength="6" value="${esc(D.no)}"></div></div>
<p class="mut" style="margin:6px 0 0">เลขที่เรียงต่อให้ทีละคน ถ้าเว้นไว้จะเขียนเองหลังปริ้นก็ได้</p></div>
<button type="button" class="btn p" id="wok" style="width:100%;min-height:54px" ${D.saved?'hidden':''}>ยืนยันยอดและสร้าง PDF</button>
<button type="button" class="btn" data-wf style="width:100%;margin-top:10px">${D.saved?'แนบใบแนบ ภ.ง.ด.3 ใหม่':'แนบใบแนบ ภ.ง.ด.3'}</button></div>`);
const sum=()=>{const P=paidRows();D.rows.forEach((r,i)=>{$(`[data-wt="${i}"]`).textContent=num(r.amount)>0?`ภาษี ${baht(taxOf(r))} บาท (${baht(num(r.rate))}%)${r.cond===1?'':' · บริษัทออกให้'}`:'ไม่ออกใบเดือนนี้'});$('#wsum').textContent=`${P.length} คน จ่าย ${baht(P.reduce((s,r)=>s+num(r.amount),0))} บาท ภาษี ${baht(Math.round(P.reduce((s,r)=>s+taxOf(r),0)*100)/100)} บาท`};
const dirty=()=>{D.saved=false;D.from='';hand=true;$('#wok').hidden=false;const o=$('#wout');if(o)o.innerHTML='<div class="warnbox" style="margin:0 0 12px">แก้แล้ว ยังไม่ได้ยืนยัน</div>'};sum();
const s=$('#sh'),go=k=>{if(!D.saved&&!D.from&&D.rows.length&&!s.dataset.wgo){s.dataset.wgo='1';toast('ยังไม่ได้ยืนยัน แตะอีกครั้งเพื่อทิ้งที่แก้');setTimeout(()=>delete s.dataset.wgo,3500);return}delete s.dataset.wgo;D=draft(move(D.m,k));hand=false;draw()};
const wi=$('#wfile');s.querySelectorAll('[data-wf]').forEach(x=>x.onclick=()=>wi.click());wi.onchange=()=>{const f=wi.files[0];if(f)attach(f)};
const wh=$('#whand');if(wh)wh.onclick=()=>{hand=true;draw()};
$('#wp').onclick=()=>go(-1);$('#wn').onclick=()=>go(1);
s.querySelectorAll('[data-wa]').forEach(x=>{x.onfocus=()=>x.select();x.oninput=()=>{D.rows[x.dataset.wa].amount=num(x.value);dirty();sum()}});
s.querySelectorAll('[data-wr]').forEach(x=>x.onclick=()=>person(+x.dataset.wr));$('#wadd').onclick=()=>person(-1);
for(const [q,k] of [['#wdt','date'],['#wbk','book'],['#wno','no']])$(q).oninput=e=>{D[k]=e.target.value.trim();dirty()};
$('#wok').onclick=async()=>{const P=paidRows(),b=$('#wok'),bad=P.find(r=>!idOk(r.taxId)||!r.name||!r.address);
if(!P.length){toast('ยังไม่มีคนที่มียอดเงิน');return}if(bad){toast('ข้อมูลของ '+bad.name+' ยังไม่ครบ');return}
if(!/^\d{4}-\d{2}-\d{2}$/.test(D.date)||D.date.slice(0,7)!==D.m){toast('วันที่จ่ายต้องอยู่ในเดือน'+mName(D.m));return}if(D.no&&!/^\d+$/.test(D.no)){toast('เลขที่ใบแรกต้องเป็นตัวเลข');return}
busyBtn(b,'กำลังบันทึก…');try{await commit();if(b.isConnected)draw()}catch(e){toast(errMsg(e));busyBtn(b)}};
if(D.saved)make()}
async function commit(){const m=D.m;all=await save({month:m,date:D.date,book:D.book,startNo:D.no,seen:D.seen,rows:D.rows});S.whtMonths=[...new Set([...S.whtMonths,m])];hand=false;D=draft(m);onSaved()}
/** แนบไฟล์: ตรงทุกจุดและเดือนนั้นยังไม่มีข้อมูล = บันทึกเลย ถ้ามีอยู่แล้วและต่างกัน = ให้กดยืนยันก่อนแทนที่ */
async function attach(f){openSheet(top()+'<div class="empty" id="wl">กำลังอ่านไฟล์…</div>');const n=$('#wl'),here=()=>$('#wl')===n;
try{const r=await readPnd3(f);if(!here())return;const old=draft(r.m),key=(d,x)=>d+JSON.stringify(x.map(r=>[r.name,r.taxId,r.address,num(r.amount),num(r.rate),r.cond]));
if(old.saved&&key(old.date,old.rows)===key(r.date,r.rows)){D=old;hand=false;draw();toast('ไฟล์นี้ตรงกับที่บันทึกไว้แล้ว');return}
D={m:r.m,saved:false,from:'',note:old.saved?'เดือนนี้เคยบันทึกไว้แล้ว และไม่เหมือนไฟล์ที่แนบ กดยืนยันเพื่อใช้ข้อมูลจากไฟล์แทน':'',seen:old.seen,date:r.date,book:old.book,no:old.no,rows:r.rows};
if(!old.saved){n.textContent='กำลังกรอก…';try{await commit()}catch(e){D.note='อ่านไฟล์ได้แล้ว แต่ยังบันทึกไม่ได้ กดยืนยันอีกครั้ง';toast(errMsg(e));if(here())draw();return}toast('กรอกครบ '+r.rows.length+' คนแล้ว')}
if(here())draw()}catch(e){if(!here())return;n.innerHTML=`<p style="margin:0">${esc(errMsg(e))}</p><button type="button" class="btn" style="margin-top:12px">กลับ</button>`;n.querySelector('button').onclick=draw}}
let libP=null;const lib=()=>libP=libP||import(new URL('vendor/pdfjs/pdf.min.mjs',document.baseURI).href).then(L=>{L.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',document.baseURI).href;return L}).catch(()=>{libP=null;throw new Error('เปิดตัวอ่าน PDF ไม่ได้ ตรวจเน็ตแล้วลองใหม่ หรือกรอกเอง')});
/** อ่านใบแนบ ภ.ง.ด.3 ตามตำแหน่งบนหน้า (กว้าง 842pt แนวนอน) ไม่เดา: จุดไหนไม่ตรงให้หยุดและบอกว่าจุดไหน */
async function readPnd3(file){const L=await lib();let doc;
try{doc=await L.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,verbosity:0}).promise}catch(e){throw new Error(e?.name==='PasswordException'?'ไฟล์นี้ใส่รหัสไว้ เปิดไม่ได้':'เปิดไฟล์นี้ไม่ได้ ต้องเป็นไฟล์ PDF')}
const bad=t=>new Error(t+' ให้ตรวจไฟล์ หรือกดกลับแล้วกรอกเอง'),rows=[],dates=new Set();let pay=0,tax=0,chars=0;
const cash=(a,b)=>Number(a.replace(/,/g,'')+'.'+b),cents=x=>Math.round(x*100);
try{for(let k=1;k<=doc.numPages;k++){const p=await doc.getPage(k),v=p.getViewport({scale:1}),q=842/v.width,I=(await p.getTextContent()).items.filter(i=>i.str?.trim()).map(i=>{const [x,y]=v.convertToViewportPoint(i.transform[4],i.transform[5]);return{x:x*q,y:y*q,t:i.str.trim()}});chars+=I.length;
if(!I.length||!I.some(i=>/ใบแนบ/.test(i.t))||!I.some(i=>/ภ\.ง\.ด\.3$/.test(i.t)))continue;
const near=(y,d,a,b)=>I.filter(i=>Math.abs(i.y-y)<=d&&i.x>=a&&i.x<b).sort((m,n)=>m.x-n.x),digits=a=>a.filter(i=>/^\d$/.test(i.t)).map(i=>i.t).join('');
const head=I.find(i=>/^เลขประจำตัวผู้เสียภาษี/.test(i.t)&&i.y<60);if(!head||digits(near(head.y,6,340,600))!==all.co.taxId)throw bad('เลขผู้เสียภาษีของบริษัทในไฟล์ไม่ตรงกับกีต้าร์ เฮาส์');
const foot=I.find(i=>/^รวมยอดเงินได้/.test(i.t));if(!foot)throw bad('ไม่พบยอดรวมในไฟล์');
const amt=(y,d)=>{const g=(a,b,c)=>{const z=near(y,d,a,c),w=z.filter(i=>i.x<b&&/^[\d,]+$/.test(i.t)),f=z.filter(i=>i.x>=b&&/^\d\d$/.test(i.t));return w.length===1&&f.length===1?cash(w[0].t,f[0].t):null};return[g(590,675,705),g(705,790,808)]};
const DT=I.filter(i=>/^\d\d\/\d\d\/\d{4}$/.test(i.t)&&i.x>370&&i.x<450).sort((a,b)=>a.y-b.y);
for(const d of DT){const id=digits(near(d.y,5,48,240)),no=digits(near(d.y,5,20,45))||near(d.y,5,20,45).map(i=>i.t).join(''),at='ลำดับที่ '+(no||rows.length+1);
if(!id)throw bad(at+' มีเงินได้มากกว่า 1 รายการต่อคน ระบบยังอ่านแบบนี้ไม่ได้');if(!idOk(id))throw bad('อ่านเลขบัตร '+at+' ไม่ได้');
const [a,t]=amt(d.y,5),rate=Number(near(d.y,5,550,590)[0]?.t),cond=Number(near(d.y,5,808,830)[0]?.t);if(a===null||t===null||!(rate>0)||!COND[cond])throw bad('อ่านยอดเงิน '+at+' ไม่ได้');
const nm=near(d.y+16.5,5,50,370),i1=nm.filter(i=>i.x<185&&i.t!=='ชื่อ').map(i=>i.t).join(' '),i2=nm.filter(i=>i.x>=185&&i.t!=='ชื่อสกุล').map(i=>i.t).join(' '),ad=near(d.y+34,5,50,400).filter(i=>i.t!=='ที่อยู่').map(i=>i.t).join(' ');
if(!i1||!i2||!ad)throw bad('อ่านชื่อหรือที่อยู่ '+at+' ไม่ได้');
const r={name:(i1.replace(/^น\.\s*ส\.\s*/,'นางสาว')+' '+i2).replace(/\s+/g,' '),taxId:id,address:addr(ad),amount:a,rate,cond};
if(cents(taxOf(r))!==cents(t))throw bad('ภาษี '+at+' ไม่เท่ากับยอดเงิน × '+rate+'%');
if(rows.some(x=>x.taxId===id))throw bad(at+' เป็นคนเดียวกับลำดับก่อนหน้า ระบบยังอ่านแบบนี้ไม่ได้');
const [dd,mm,yy]=d.t.split('/');dates.add(`${+yy-543}-${mm}-${dd}`);rows.push(r)}
const [fa,ft]=amt(foot.y,7);if(fa===null||ft===null)throw bad('อ่านยอดรวมในไฟล์ไม่ได้');pay+=fa;tax+=ft}}finally{doc.destroy?.()}
if(!rows.length)throw new Error(chars?'ไฟล์นี้ไม่ใช่ใบแนบ ภ.ง.ด.3 หรือไม่มีรายชื่อในไฟล์':'ไฟล์นี้เป็นรูปสแกน อ่านไม่ได้ ใช้ไฟล์ PDF ที่ดาวน์โหลดจากเว็บสรรพากร');
if(dates.size>1)throw bad('วันที่จ่ายในไฟล์มีหลายวัน ระบบยังอ่านแบบนี้ไม่ได้');
if(cents(rows.reduce((s,r)=>s+r.amount,0))!==cents(pay)||cents(rows.reduce((s,r)=>s+taxOf(r),0))!==cents(tax))throw bad('ยอดรายคนรวมกันไม่เท่ากับยอดรวมในไฟล์');
const date=[...dates][0];if(date.slice(0,7)>today().slice(0,7))throw bad('วันที่จ่ายในไฟล์เป็นเดือนที่ยังไม่ถึง');return{m:date.slice(0,7),date,rows}}
/** ไฟล์เขียนตำบล อำเภอ จังหวัดไว้เปล่า ๆ เติมคำนำหน้าตามแบบใบเดิม ถ้ารูปแบบไม่ตรงคงไว้ตามไฟล์ */
function addr(a){a=a.replace(/^เลขที่\s*/,'').replace(/\s+/g,' ').trim();const w=a.split(' ');if(w.length<5||!/^\d{5}$/.test(w[w.length-1])||/ตำบล|ต\.|แขวง/.test(a))return a;const z=w.pop(),pv=w.pop(),am=w.pop(),tb=w.pop();return[...w,...(/^กรุงเทพ/.test(pv)?['แขวง'+tb,'เขต'+am,pv]:['ตำบล'+tb,'อำเภอ'+am,'จังหวัด'+pv]),z].join(' ')}
function person(i){const r=D.rows[i]||{name:'',taxId:'',address:'',amount:0,rate:3,cond:1};
openSheet(`${top(i<0?'เพิ่มคน':'ข้อมูลผู้รับเงิน')}<form id="wf">
<label for="wf1">ชื่อ-นามสกุล พร้อมคำนำหน้า</label><input id="wf1" name="name" maxlength="120" required value="${esc(r.name)}" placeholder="นาย / นาง / นางสาว">
<label for="wf2">เลขบัตรประชาชน 13 หลัก</label><input id="wf2" name="taxId" inputmode="numeric" maxlength="20" required value="${esc(r.taxId)}">
<label for="wf3">ที่อยู่ตามบัตร</label><textarea id="wf3" name="address" maxlength="250" rows="3" required>${esc(r.address)}</textarea>
<label for="wf4">ยอดที่จ่ายเดือนนี้ (บาท)</label><input id="wf4" name="amount" inputmode="decimal" value="${esc(num(r.amount)||'')}">
<label for="wf5">หักภาษีร้อยละ</label><input id="wf5" name="rate" inputmode="decimal" required value="${esc(num(r.rate))}">
<label for="wf6">ใครจ่ายภาษี</label><select id="wf6" name="cond">${Object.entries(COND).map(([k,t])=>`<option value="${k}" ${+k===r.cond?'selected':''}>${t}</option>`).join('')}</select>
<button class="btn p" style="width:100%;min-height:54px;margin-top:14px">ตกลง</button>${i<0?'':'<button type="button" class="btn d" id="wx" style="width:100%;margin-top:8px">เอาคนนี้ออกจากรายชื่อ</button>'}</form>`);
$('#wb').onclick=draw;const put=()=>{D.saved=false;D.from='';D.note='';hand=true;draw()};
$('#wf').onsubmit=ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target)),id=d.taxId.replace(/\D/g,''),rate=num(d.rate);
if(!idOk(id)){toast('เลขบัตรไม่ถูกต้อง ตรวจอีกครั้ง');return}if(D.rows.some((x,k)=>k!==i&&x.taxId===id)){toast('มีคนที่ใช้เลขบัตรนี้อยู่แล้ว');return}if(!(rate>0&&rate<=35)){toast('ตรวจอัตราภาษีอีกครั้ง');return}
const n={name:d.name.trim(),taxId:id,address:d.address.trim().replace(/\s+/g,' '),amount:num(d.amount),rate,cond:+d.cond};if(i<0)D.rows.push(n);else D.rows[i]=n;put()};
const x=$('#wx');if(x)x.onclick=()=>{if(x.dataset.ok!=='1'){x.dataset.ok='1';x.textContent='แตะอีกครั้งเพื่อเอาออก';return}D.rows.splice(i,1);put()}}

/* ---------- วาด ---------- */
let formP=null;const form=()=>formP=formP||new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{formP=null;no(new Error('โหลดแบบฟอร์มไม่ได้ ลองใหม่อีกครั้ง'))};i.src='wht-form.png'});
/** พิกัดเป็นจุด (pt) ของหน้า A4 595×842 y นับจากบน ตัวอักษรวาดชิดซ้ายเสมอเพราะ iOS วางไทยแบบกลาง/ขวาผิด (ดู receipt.js) */
function page(img,r,i,co){const W=1654,H=2339,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),Z=W/595;g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(img,0,0,W,H);g.scale(Z,Z);g.fillStyle='#000';g.textBaseline='alphabetic';g.textAlign='left';
const wide=GHReceipt.wide,T=(t,x,y,o={})=>{t=String(t??'');let z=o.s||10;const F=()=>z+'px '+GHReceipt.FONT,px=()=>wide((z*10)+'px '+GHReceipt.FONT,t)/10;while(o.w&&px()>o.w&&z>5)z-=.25;g.font=F();const w=o.a?px():0;g.fillText(t,o.a==='r'?x-w:o.a==='c'?x-w/2:x,y)};
const ID=(t,y)=>{let k=0;for(let q=0;q<17;q++)if(![1,6,12,15].includes(q))T(t[k++],375+183/17*(q+.5),y,{a:'c'})};
const CK=(x,y)=>{g.strokeStyle='#000';g.lineWidth=1.5;g.beginPath();g.moveTo(x-3.5,y);g.lineTo(x-.8,y+3);g.lineTo(x+4,y-4);g.stroke()};
const AM=y=>{for(const [v,x] of [[num(r.amount),474.3],[taxOf(r),547.3]]){const [a,b]=v.toFixed(2).split('.');T((+a).toLocaleString('en-US'),x-3,y,{a:'r',w:58});T(b,x+1.5,y,{s:9})}};
if(D.book)T(D.book,539,56,{a:'c',w:38});if(D.no)T(+D.no+i,539,72,{a:'c',w:38});
ID(co.taxId,95.3);T(co.name,57,109.5,{w:255});T(co.address,63,133.3,{w:485});
ID(r.taxId,163.5);T(r.name,57,181.5,{w:255});T(r.address,63,209.5,{w:485});
T(i+1,108,238.5,{a:'c'});CK(477.5,233.5);
const [y,m,d]=D.date.split('-');T(`${d}/${m}/${String(+y+543).slice(-2)}`,365,623,{a:'c'});AM(623);AM(658.5);
T(GHReceipt.words(taxOf(r)),190,678.5,{s:11,w:360});CK({1:88,2:182.5,3:288}[r.cond],716.5);
return c}
async function make(){const ws=$('#ws'),wd=$('#wd'),m=D.m;bindChrome('w:'+m);
try{const P=paidRows(),co=all.co,[img]=await Promise.all([form(),GHReceipt.fonts()]),J=[];
for(const r of P){if(!ws.isConnected)return;J.push(await GHReceipt.jpg(page(img,r,J.length,co),.92))}
const f=new File([await GHReceipt.pdf(J)],`withholding-tax-${m}.pdf`,{type:'application/pdf'});if(!ws.isConnected)return;
ws.textContent=LINE_PDF;ws.disabled=wd.disabled=false;ws.onclick=()=>sharePdf(ws,f,`ใบหักภาษี-${mName(m).replace(' ','-')}.pdf`,f.name,`ใบหักภาษี ณ ที่จ่าย ${mName(m)} Guitar House @Banhip`,'w:'+m);wd.onclick=()=>keepFile(f)
}catch(e){if(ws.isConnected){ws.textContent='ลองใหม่';ws.disabled=false;ws.onclick=draw;toast(errMsg(e))}}}
const button=()=>on()?'<button class="btn p" data-wht style="width:100%;min-height:54px;margin-bottom:12px">ใบหักภาษี ณ ที่จ่าย</button>':'';
/** เตือนหน้าแรกจนกว่าผู้ดูแลคนใดคนหนึ่งจะยืนยันของเดือนนั้น */
const card=()=>{if(!on())return'';const m=due();if(S.whtMonths.includes(m))return'';return `<div class="card"><h3>ใบหักภาษี ณ ที่จ่าย</h3><p class="mut" style="margin:4px 0 10px">เดือน${mName(m)} แนบใบแนบ ภ.ง.ด.3 แล้วได้ PDF พร้อมปริ้น</p><button class="btn p" data-wht="${m}" style="width:100%;min-height:54px">แนบไฟล์และทำ PDF</button></div>`};
const bind=root=>root.querySelectorAll('[data-wht]').forEach(x=>x.onclick=()=>open(x.dataset.wht||(S.sm<today().slice(0,7)?S.sm:due())));
return{on,open,button,card,bind,reset}};
