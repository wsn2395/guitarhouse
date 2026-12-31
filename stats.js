/* สถิติห้องพักรายเดือน (หลังบ้าน v10 ขึ้นไป ถ้ายังเป็นตัวเก่า S.stats จะไม่มี และส่วนนี้จะไม่แสดง)
   เดือนเก่ามาจากแท็บ Stats ในชีท S.stats=[{month:'YYYY-MM',room,days:[…]}] เดือนหลังจากนั้นนับจากการจองในแอป
   หน่วยนับ: 1 ห้อง 1 คืน = 1 ห้อง-คืน เรือนไทย G7 กับ G8 นับรวมเป็น 1 ตามเล่มสรุปของบ้าน จึงมี 13 หน่วย
   เรือนรับรอง (RR) เพิ่มเข้าแอป 31 ธ.ค. 2569 นับตั้งแต่ ม.ค. 2570 เป็น 14 หน่วย ตัวเลขเดือนก่อนหน้านั้นไม่เปลี่ยน */
window.GHStatsInit=({S,esc,baht,pad,today,addDays,TM,TMF,CX,roomIds,openSheet})=>{
const TH='G7-G8',UNITS=['G1','G2','G3','G4','G5','G6',TH,'G9','G10','G11','G12','G13','G14','RR'],RR_FROM='2027-01',cnt=m=>UNITS.length-(m<RR_FROM?1:0),capOf=m=>dim(m)*cnt(m);
const name=u=>u===TH?'เรือนไทย':u==='RR'?'เรือนรับรอง':u;
const dim=m=>{const [y,k]=m.split('-').map(Number);return new Date(Date.UTC(y,k,0)).getUTCDate()};
const title=m=>{const [y,k]=m.split('-').map(Number);return TMF[k-1]+' '+(y+543)};
const pct=(n,cap)=>baht(cap?Math.round(n/cap*1000)/10:0)+'%';
const sum=o=>UNITS.reduce((s,u)=>s+(o[u]?.length||0),0);
const on=()=>Array.isArray(S.stats);
/** {เดือน:{ห้อง:[วันที่มีคนพัก]}} เดือนที่มีในแท็บ Stats ใช้ของแท็บ ไม่นับการจองในแอปซ้ำ */
function all(){const old={},app={},now=today().slice(0,7);
  for(const r of S.stats)if(UNITS.includes(r.room))(old[r.month]=old[r.month]||{})[r.room]=[...new Set(r.days)].sort((a,b)=>a-b);
  const last=Object.keys(old).sort().pop()||'';
  for(const b of S.bookings){if(b.status===CX||!b.checkIn||!b.checkOut)continue;const us=roomIds(b).map(u=>u==='G7'||u==='G8'?TH:u);
    for(let d=b.checkIn;d<b.checkOut;d=addDays(d,1)){const m=d.slice(0,7);if(m<=last||m>now)continue;const o=app[m]=app[m]||{};for(const u of us)if(u!=='RR'||m>=RR_FROM)(o[u]=o[u]||new Set()).add(+d.slice(8))}}
  for(const m in app){old[m]={};for(const u in app[m])old[m][u]=[...app[m][u]].sort((a,b)=>a-b)}
  return{by:old,last}}
/** 1,2,3,7 -> 1–3, 7 */
function span(a){const L=[];for(const d of a){const x=L[L.length-1];if(x&&x[1]===d-1)x[1]=d;else L.push([d,d])}return L.map(([a,b])=>a===b?a:a+'–'+b).join(', ')}
/** กราฟแท่งแนวตั้ง L=[{l:ป้าย,v:ค่า,m:เดือนที่กดดูได้,t:คำอ่าน,soft:ยังไม่จบเดือน}] ตัวเลขอยู่บนแท่งทุกแท่ง */
function chart(L){const mx=Math.max(1,...L.map(x=>x.v)),H=150;
  return `<div style="display:flex;margin-top:12px">${L.map(x=>{const c=`<span style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:${H+22}px;border-bottom:1px solid var(--line)"><b style="font-size:12px;line-height:20px;font-variant-numeric:tabular-nums">${baht(x.v)}</b><i style="display:block;width:68%;max-width:24px;height:${x.v?Math.max(2,Math.round(x.v/mx*H)):0}px;background:var(--pri);border-radius:4px 4px 0 0${x.soft?';opacity:.45':''}"></i></span><span class="mut" style="display:block;font-size:11px;line-height:22px;white-space:nowrap">${x.l}</span>`,st='flex:1 1 0;min-width:0;padding:0;text-align:center;color:inherit;font:inherit';
    return x.m?`<button data-sm="${x.m}" title="${x.t}" aria-label="${x.t} ดูรายห้อง" style="${st};border:0;background:none;cursor:pointer">${c}</button>`:`<div title="${x.t}" style="${st}">${c}</div>`}).join('')}</div>`}
const short=u=>u===TH?'ไทย':u==='RR'?'รับ':u;
/** ยอดของเดือนเดียว ใช้ในการ์ด "การเข้าพัก" คืน null ถ้าไม่มีข้อมูล */
function month(m){const A=all(),o=A.by[m];if(!o)return null;const n=sum(o),c=capOf(m);return{n,cap:c,pct:pct(n,c),old:m<=A.last}}
function card(){if(!on())return S.statErr?`<div class="card"><h3>สถิติห้องพัก</h3><p class="mut">${esc(S.statErr)}</p><button class="btn" data-st-re style="width:100%">ลองใหม่</button></div>`:!S.statOff?'<div class="card"><h3>สถิติห้องพัก</h3><div class="empty">กำลังโหลด…</div></div>':'';
  const {by}=all(),now=today().slice(0,7),years=[...new Set(Object.keys(by).map(m=>m.slice(0,4)))].sort();if(!years.length)return'';
  const want=S.sy||S.sm.slice(0,4),y=years.includes(want)?want:years[years.length-1],ms=Object.keys(by).filter(m=>m.startsWith(y)).sort(),done=ms.filter(m=>m<now);
  const tot=done.reduce((s,m)=>s+sum(by[m]),0),cap=done.reduce((s,m)=>s+capOf(m),0),us=UNITS.filter(u=>u!=='RR'||ms.some(m=>m>=RR_FROM)),room=S.sv==='room';
  const rows=chart(room?us.map(u=>{const v=done.reduce((s,m)=>s+(by[m][u]?.length||0),0);return{l:short(u),v,t:`${name(u)} ${v} ห้อง-คืน`}})
    :ms.map(m=>{const v=sum(by[m]);return{l:TM[+m.slice(5)-1],v,m,t:`${title(m)} ${v} ห้อง-คืน`,soft:m===now}}));
  return `<div class="card"><h3>สถิติห้องพัก ปี ${+y+543}</h3>
${years.length>1?`<div class="chips" style="margin-top:10px">${years.map(k=>`<button class="btn ${k===y?'on':''}" data-sy="${k}">${+k+543}</button>`).join('')}</div>`:''}
${done.length?`<p style="margin:6px 0 0">รวม <b>${baht(tot)}</b> ห้อง-คืน ใน ${done.length} เดือนที่จบแล้ว<br>อัตราเข้าพักเฉลี่ย <b>${pct(tot,cap)}</b></p>`:''}
<div class="seg" style="margin:10px 0 4px"><button class="btn ${room?'':'on'}" data-sv="">รายเดือน</button><button class="btn ${room?'on':''}" data-sv="room">รายห้อง</button></div>
${room&&!done.length?'<div class="empty">ยังไม่มีเดือนที่จบแล้ว</div>':rows}
<p class="mut" style="margin:8px 0 0">${room?'รวมเฉพาะเดือนที่จบแล้ว ':'แตะแท่งเพื่อดูรายห้อง '+(ms.includes(now)?'แท่งสีจางคือเดือนที่ยังไม่จบ ':'')}อัตราเข้าพัก = ห้อง-คืน ÷ (จำนวนวัน × ${us.length}) เรือนไทย G7 กับ G8 นับรวมเป็น 1</p></div>`}
function detail(m){const {by,last}=all(),o=by[m];if(!o)return;const n=sum(o),us=UNITS.filter(u=>u!=='RR'||m>=RR_FROM),p=(+m.slice(0,4)-1)+m.slice(4);
  openSheet(`<div class="row"><h2 class="grow">${title(m)}</h2><button type="button" class="btn" data-x>ปิด</button></div>
<p style="margin:8px 0">รวม <b>${baht(n)}</b> ห้อง-คืน · อัตราเข้าพัก <b>${pct(n,capOf(m))}</b>${by[p]?`<br>ปีก่อนเดือนเดียวกัน <b>${baht(sum(by[p]))}</b> ห้อง-คืน`:''}</p>
${chart(us.map(u=>({l:short(u),v:o[u]?.length||0,t:`${name(u)} ${o[u]?.length||0} คืน`})))}
<h3 style="margin:16px 0 4px">วันที่มีคนพัก</h3>
${UNITS.filter(u=>o[u]?.length).map(u=>`<div class="it" style="cursor:default"><span style="flex:none;width:68px">${name(u)}</span><span class="grow mut">${span(o[u])}</span><span class="amt" style="flex:none">${o[u].length}</span></div>`).join('')||'<div class="empty">ไม่มีคนพัก</div>'}
<p class="mut">${m<=last?'ที่มา: แท็บ Stats ใน Google Sheet แก้ตัวเลขได้ที่นั่น':'ที่มา: การจองในแอป ไม่รวมที่ยกเลิก'+(m===today().slice(0,7)?' รวมคืนที่จองไว้ถึงสิ้นเดือน':'')}</p>`)}
function bind(root,render,load){const q=(s,f)=>root.querySelectorAll(s).forEach(x=>x.onclick=()=>f(x.dataset));
  q('button[data-sm]',d=>detail(d.sm));q('[data-sy]',d=>{S.sy=d.sy;render()});q('[data-sv]',d=>{S.sv=d.sv;render()});q('[data-st-re]',load)}
return{on,card,month,bind}};
