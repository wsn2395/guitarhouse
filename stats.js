/* สถิติห้องพักรายเดือน (หลังบ้าน v10 ขึ้นไป ถ้ายังเป็นตัวเก่า S.stats จะไม่มี และส่วนนี้จะไม่แสดง)
   เดือนเก่ามาจากแท็บ Stats ในชีท S.stats=[{month:'YYYY-MM',room,days:[…]}] เดือนหลังจากนั้นนับจากการจองในแอป
   หน่วยนับ: 1 ห้อง 1 คืน = 1 ห้อง-คืน เรือนไทย G7 กับ G8 นับรวมเป็น 1 ตามเล่มสรุปของบ้าน จึงมี 13 หน่วย */
window.GHStatsInit=({S,esc,baht,pad,today,addDays,TM,TMF,CX,roomIds,openSheet})=>{
const TH='G7-G8',UNITS=['G1','G2','G3','G4','G5','G6',TH,'G9','G10','G11','G12','G13','G14'];
const name=u=>u===TH?'เรือนไทย':u;
const dim=m=>{const [y,k]=m.split('-').map(Number);return new Date(Date.UTC(y,k,0)).getUTCDate()};
const title=m=>{const [y,k]=m.split('-').map(Number);return TMF[k-1]+' '+(y+543)};
const pct=(n,days)=>baht(Math.round(n/(days*UNITS.length)*1000)/10)+'%';
const sum=o=>UNITS.reduce((s,u)=>s+(o[u]?.length||0),0);
const on=()=>Array.isArray(S.stats);
/** {เดือน:{ห้อง:[วันที่มีคนพัก]}} เดือนที่มีในแท็บ Stats ใช้ของแท็บ ไม่นับการจองในแอปซ้ำ */
function all(){const old={},app={},now=today().slice(0,7);
  for(const r of S.stats)if(UNITS.includes(r.room))(old[r.month]=old[r.month]||{})[r.room]=[...new Set(r.days)].sort((a,b)=>a-b);
  const last=Object.keys(old).sort().pop()||'';
  for(const b of S.bookings){if(b.status===CX||!b.checkIn||!b.checkOut)continue;const us=roomIds(b).map(u=>u==='G7'||u==='G8'?TH:u);
    for(let d=b.checkIn;d<b.checkOut;d=addDays(d,1)){const m=d.slice(0,7);if(m<=last||m>now)continue;const o=app[m]=app[m]||{};for(const u of us)(o[u]=o[u]||new Set()).add(+d.slice(8))}}
  for(const m in app){old[m]={};for(const u in app[m])old[m][u]=[...app[m][u]].sort((a,b)=>a-b)}
  return{by:old,last}}
/** 1,2,3,7 -> 1–3, 7 */
function span(a){const L=[];for(const d of a){const x=L[L.length-1];if(x&&x[1]===d-1)x[1]=d;else L.push([d,d])}return L.map(([a,b])=>a===b?a:a+'–'+b).join(', ')}
const bar=(l,v,max,extra='')=>`<span style="flex:none;width:68px">${l}</span><span class="grow"><span class="bar" style="display:block;margin:0"><i style="width:${v?Math.max(2,v/max*100):0}%;background:var(--pri)"></i></span>${extra}</span><span class="amt" style="flex:none;min-width:36px">${baht(v)}</span>`;
/** ยอดของเดือนเดียว ใช้ในการ์ด "การเข้าพัก" คืน null ถ้าไม่มีข้อมูล */
function month(m){const A=all(),o=A.by[m];if(!o)return null;const n=sum(o),d=dim(m);return{n,cap:d*UNITS.length,pct:pct(n,d),old:m<=A.last}}
function card(){if(!on())return S.statErr?`<div class="card"><h3>สถิติห้องพัก</h3><p class="mut">${esc(S.statErr)}</p><button class="btn" data-st-re style="width:100%">ลองใหม่</button></div>`:!S.statOff?'<div class="card"><h3>สถิติห้องพัก</h3><div class="empty">กำลังโหลด…</div></div>':'';
  const {by}=all(),now=today().slice(0,7),years=[...new Set(Object.keys(by).map(m=>m.slice(0,4)))].sort();if(!years.length)return'';
  const want=S.sy||S.sm.slice(0,4),y=years.includes(want)?want:years[years.length-1],ms=Object.keys(by).filter(m=>m.startsWith(y)).sort(),done=ms.filter(m=>m<now);
  const tot=done.reduce((s,m)=>s+sum(by[m]),0),days=done.reduce((s,m)=>s+dim(m),0),room=S.sv==='room';
  let rows;if(room){const v=UNITS.map(u=>[u,done.reduce((s,m)=>s+(by[m][u]?.length||0),0)]),mx=Math.max(1,...v.map(x=>x[1]));rows=v.map(([u,n])=>`<div class="it" style="cursor:default">${bar(name(u),n,mx)}</div>`).join('')}
  else{const mx=Math.max(1,...ms.map(m=>sum(by[m])));rows=ms.map(m=>`<button class="it" data-sm="${m}" aria-label="${title(m)} ${sum(by[m])} ห้อง-คืน ดูรายห้อง">${bar(TM[+m.slice(5)-1],sum(by[m]),mx,m===now?'<small class="mut">ยังไม่จบเดือน</small>':'')}<span class="mut" aria-hidden="true">›</span></button>`).join('')}
  return `<div class="card"><h3>สถิติห้องพัก ปี ${+y+543}</h3>
${years.length>1?`<div class="chips" style="margin-top:10px">${years.map(k=>`<button class="btn ${k===y?'on':''}" data-sy="${k}">${+k+543}</button>`).join('')}</div>`:''}
${done.length?`<p style="margin:6px 0 0">รวม <b>${baht(tot)}</b> ห้อง-คืน ใน ${done.length} เดือนที่จบแล้ว<br>อัตราเข้าพักเฉลี่ย <b>${pct(tot,days)}</b></p>`:''}
<div class="seg" style="margin:10px 0 4px"><button class="btn ${room?'':'on'}" data-sv="">รายเดือน</button><button class="btn ${room?'on':''}" data-sv="room">รายห้อง</button></div>
${room&&!done.length?'<div class="empty">ยังไม่มีเดือนที่จบแล้ว</div>':rows}
<p class="mut" style="margin:8px 0 0">${room?'รวมเฉพาะเดือนที่จบแล้ว ':'แตะเดือนเพื่อดูรายห้อง '}อัตราเข้าพัก = ห้อง-คืน ÷ (จำนวนวัน × 13) เรือนไทย G7 กับ G8 นับรวมเป็น 1</p></div>`}
function detail(m){const {by,last}=all(),o=by[m];if(!o)return;const n=sum(o),d=dim(m),mx=Math.max(1,...UNITS.map(u=>o[u]?.length||0)),p=(+m.slice(0,4)-1)+m.slice(4);
  openSheet(`<div class="row"><h2 class="grow">${title(m)}</h2><button type="button" class="btn" data-x>ปิด</button></div>
<p style="margin:8px 0">รวม <b>${baht(n)}</b> ห้อง-คืน · อัตราเข้าพัก <b>${pct(n,d)}</b>${by[p]?`<br>ปีก่อนเดือนเดียวกัน <b>${baht(sum(by[p]))}</b> ห้อง-คืน`:''}</p>
${UNITS.map(u=>`<div class="it" style="cursor:default">${bar(name(u),o[u]?.length||0,mx,o[u]?.length?`<small class="mut">วันที่ ${span(o[u])}</small>`:'')}</div>`).join('')}
<p class="mut">${m<=last?'ที่มา: แท็บ Stats ใน Google Sheet แก้ตัวเลขได้ที่นั่น':'ที่มา: การจองในแอป ไม่รวมที่ยกเลิก'+(m===today().slice(0,7)?' รวมคืนที่จองไว้ถึงสิ้นเดือน':'')}</p>`)}
function bind(root,render,load){const q=(s,f)=>root.querySelectorAll(s).forEach(x=>x.onclick=()=>f(x.dataset));
  q('button[data-sm]',d=>detail(d.sm));q('[data-sy]',d=>{S.sy=d.sy;render()});q('[data-sv]',d=>{S.sv=d.sv;render()});q('[data-st-re]',load)}
return{on,card,month,bind}};
