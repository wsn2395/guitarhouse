/* ใบเสร็จรับเงิน: วาดหน้า A4 ลง canvas แล้วทำเป็นรูปหรือ PDF ในเครื่องผู้ใช้
   หัวบริษัท ลายเซ็น และตราไม่อยู่ในไฟล์นี้ ได้มาจากหลังบ้านหลังเข้าสู่ระบบ (art) */
window.GHReceipt=(()=>{
const W=3308,H=4678,K=W/1076; // A4 ที่ 400 dpi (15.5 ล้านจุด iPhone รุ่นเก่ารับได้ไม่เกิน 16.7 ล้าน) พิกัดในไฟล์นี้อิงใบตัวอย่างกว้าง 1076
const FONT='"IBM Plex Sans Thai Looped","IBM Plex Sans Thai",sans-serif',NAVY='#234672',TAN='#bd9872',GRID='#c9c9c9',STAMP='#3f0a97';
const MONTH=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const DAY=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
const parts=s=>String(s).split('-').map(Number),utc=s=>{const [y,m,d]=parts(s);return Date.UTC(y,m-1,d)};
const dateTh=s=>{if(!s)return'';const [y,m,d]=parts(s);return d+' '+MONTH[m-1]+' '+(y+543)};
const nightsOf=s=>s.checkIn&&s.checkOut?Math.max(0,(utc(s.checkOut)-utc(s.checkIn))/864e5):0;
const r2=n=>Math.round(n*100)/100;
const money=n=>{const v=r2(n);return Number.isInteger(v)?v.toLocaleString('en-US')+'.-':v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})};

/** จำนวนเงินเป็นตัวอักษร เช่น 495 → สี่ร้อยเก้าสิบห้าบาทถ้วน */
function words(n){
const N=['','หนึ่ง','สอง','สาม','สี่','ห้า','หก','เจ็ด','แปด','เก้า'],P=['','สิบ','ร้อย','พัน','หมื่น','แสน'];
const read=(v,more)=>{if(v>=1e6)return read(Math.floor(v/1e6))+'ล้าน'+(v%1e6?read(v%1e6,true):'');
const s=String(v);let o='';for(let i=0;i<s.length;i++){const d=+s[i],p=s.length-1-i;if(!d)continue;
o+=p===1&&d===1?'สิบ':p===1&&d===2?'ยี่สิบ':p===0&&d===1&&(s.length>1||more)?'เอ็ด':N[d]+P[p]}return o};
const sat=Math.round(n*100),b=Math.floor(sat/100),c=sat%100;
return (b?read(b)+'บาท':c?'':'ศูนย์บาท')+(c?read(c)+'สตางค์':'ถ้วน')}

/** รายการบนใบ: จ่ายครั้งเดียวครบ = แจกแจงทุกห้อง มัดจำหรือจ่ายหลายครั้ง = บรรทัดเดียวตามยอดที่รับจริง
    names: {room:{id:{name,price}},whole:{id:{name,price}},karaoke:{name,price}} */
function lines(r,names){
const s=r.snap||{},n=nightsOf(s),amt=Number(r.amount)||0,total=Number(s.total)||0,before=Number(r.paidBefore)||0;
if(s.ev)return eventLines(r,s,amt,total,before);
if((s.rooms||[]).includes('MONTH'))return rentLines(r,s,amt,total,before,names);
const U=s.mode==='whole'?[names.whole[s.whole]].filter(Boolean):[...(s.rooms||[]).map(x=>names.room[x]||{name:'ห้อง '+x,price:0}),...(s.karaoke?[names.karaoke]:[])];
// ที่นอนเสริมบ้านริมน้ำเก็บเป็นห้อง+รหัสแบบ เช่น G9MAT, G10BED ราคาอยู่ใน names.xbed ส่วนห้องอื่นเก็บชื่อห้องเปล่าและใช้ xbPrice
const XT=Object.entries(names.xbed||{}).map(([k,t])=>({...t,name:t.rc||t.name,c:(s.xbeds||[]).filter(x=>String(x).endsWith(k)).length})).filter(t=>t.c);
const xa=(s.xbeds||[]).length,xb=xa-XT.reduce((t,x)=>t+x.c,0),nOf=t=>t.once?1:n,xtSum=r2(XT.reduce((t,x)=>t+x.c*x.price*nOf(x),0)); // once = เก็บครั้งเดียว ไม่คูณคืน เช่น ค่าทำความสะอาดหมา (G14DOG)
if(total>0&&!before&&Math.abs(amt-total)<.005&&n>0){
const L=U.map(u=>({d:u.name,q:n,u:'คืน',p:u.price,a:r2(u.price*n)}));
if(xb&&Number(s.xbCharge)>xtSum)L.push({d:'เตียงเสริม'+(n>1?' '+xb+' เตียง '+n+' คืน':''),q:xb*n,u:'เตียง',p:Number(s.xbPrice)||0,a:r2(Number(s.xbCharge)-xtSum)});
for(const t of XT)L.push({d:t.name+(nOf(t)>1?' '+t.c+' '+t.u+' '+n+' คืน':''),q:t.c*nOf(t),u:t.u,p:t.price,a:r2(t.c*t.price*nOf(t))});
const sub=r2(L.reduce((t,x)=>t+x.a,0)),disc=Number(s.discount)||0;
// ราคาห้องในแอปอาจเปลี่ยนหลังจอง แจกแจงเฉพาะเมื่อบวกได้ตรงกับยอดที่บันทึกไว้
if(L.every(x=>Math.abs(x.q*x.p-x.a)<.005)&&Math.abs(sub-disc-amt)<.005)return{head:'วัน'+DAY[new Date(utc(s.checkIn)).getUTCDay()]+'ที่ '+dateTh(s.checkIn),L,sub,disc,total:amt}}
const nm=[...U.map(u=>u.name),...(xb?['เตียงเสริม '+xb+' เตียง']:[]),...XT.map(t=>t.name+' '+t.c+' '+t.u)].join(', ')||'ค่าห้องพัก';
const full=total>0&&before+amt>=total-.005;
const d=full&&!before?nm:full?nm+' ส่วนที่เหลือ':r.kind==='มัดจำ'?'มัดจำ'+nm:'ชำระบางส่วน '+nm;
const each=U.length===1&&!xa&&n>0&&Number.isInteger(Math.round(amt*100)/n);
return{head:'',L:[each?{d,q:n,u:'คืน',p:r2(amt/n),a:amt}:{d:d+(n>1?' ('+n+' คืน)':''),q:1,u:'รายการ',p:amt,a:amt}],sub:amt,disc:0,total:amt}}

/** เช่ารายเดือน: ยอดแต่ละเดือน = ยอดรวม ÷ จำนวนเดือน เศษอยู่เดือนสุดท้าย (คิดแบบเดียวกับ rentPlan ใน index.html) จ่ายตรงเดือน = บอกเดือนที่ */
const addMon=(s,k)=>{const [y,m,d]=parts(s),t=new Date(Date.UTC(y,m-1+k,1)),e=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();return t.getUTCFullYear()+'-'+String(t.getUTCMonth()+1).padStart(2,'0')+'-'+String(Math.min(d,e)).padStart(2,'0')};
const monthsOf=s=>{let n=1;while(n<36&&addMon(s.checkIn,n)<s.checkOut)n++;return n};
function rentLines(r,s,amt,total,before,names){
const n=monthsOf(s),per=Math.floor(total/n*100+1e-6)/100,nm=names.room[s.rooms[0]]?.name||'ห้องพัก',at=k=>k===n?total:r2(per*k);
const a=[...Array(n).keys()].find(k=>Math.abs(at(k)-before)<.005),z=[...Array(n+1).keys()].find(k=>Math.abs(at(k)-before-amt)<.005);
const one=(d,q)=>({head:'',L:[{d,q,u:q>1?'เดือน':'รายการ',p:r2(amt/q),a:amt}],sub:amt,disc:0,total:amt});
if(r.kind==='มัดจำ')return one('มัดจำค่าเช่า'+nm+' รายเดือน',1);
if(total>0&&a!==undefined&&z>a){const c=z-a,even=Number.isInteger(Math.round(amt*100)/c);
return one('ค่าเช่า'+nm+' เดือนที่ '+(c>1?(a+1)+'–'+z:z)+'/'+n+'\n'+dateTh(addMon(s.checkIn,a))+' ถึง '+dateTh(addMon(s.checkIn,z)),even?c:1)}
return one((total>0&&before+amt>=total-.005?'ค่าเช่า'+nm+' รายเดือน ส่วนที่เหลือ':'ชำระค่าเช่าบางส่วน '+nm+' รายเดือน'),1)}

/** งานจัดเลี้ยง: จ่ายครั้งเดียวครบ = แจกแจงทุกรายการ ตรงกับงวด = บอกเลขงวด นอกนั้นบรรทัดเดียวตามยอดที่รับ */
function eventLines(r,s,amt,total,before){
const items=s.items||[],plan=s.plan||[],where='\n'+[s.title,(s.places||[]).join(', ')].filter(Boolean).join(' · ');
const nm=items.map(x=>x.name).join(', ')||'ค่าสถานที่จัดงาน',full=total>0&&before+amt>=total-.005;
if(full&&!before&&Math.abs(amt-total)<.005)return{head:[s.title,(s.places||[]).join(', ')].filter(Boolean).join(' · '),L:items.map(x=>({d:x.name,q:1,u:'รายการ',p:Number(x.amount),a:Number(x.amount)})),sub:amt,disc:0,total:amt};
let cum=0,k=-1;plan.forEach((x,i)=>{if(Math.abs(cum-before)<.005&&Math.abs(Number(x.amount)-amt)<.005)k=i;cum=r2(cum+Number(x.amount))});
const d=k>=0?nm+' งวดที่ '+(k+1)+'/'+plan.length:full&&before?nm+' ส่วนที่เหลือ':r.kind==='มัดจำ'?'มัดจำ '+nm:total>0&&!full?'ชำระบางส่วน '+nm:nm;
return{head:'',L:[{d:(d+where).trim(),q:1,u:'รายการ',p:amt,a:amt}],sub:amt,disc:0,total:amt}}

/* ---------- วาด ---------- */
let fontP=null;
function fonts(){return fontP=fontP||(async()=>{
if(!document.querySelector('#rcf'))await new Promise(ok=>{const l=document.createElement('link');l.id='rcf';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai+Looped:wght@400;700&display=swap';l.onload=l.onerror=ok;setTimeout(ok,6000);document.head.append(l)});
const t='กขคที่ Aa1';await Promise.race([Promise.all([400,700].map(w=>document.fonts.load(w+' 16px "IBM Plex Sans Thai Looped"',t))).catch(()=>{}),new Promise(ok=>setTimeout(ok,6000))]);
if(!document.fonts.check('16px "IBM Plex Sans Thai Looped"',t)){fontP=null;document.querySelector('#rcf')?.remove()}})()}
/** ความกว้างข้อความ วัดจากหน้าเว็บแทน canvas เพราะ iOS 26.5 ขึ้นไปวัดภาษาไทยใน canvas ผิด (bugs.webkit.org 316186) */
let ruler=null;
function wide(font,t){t=String(t);if(!t)return 0;if(!ruler||!ruler.isConnected){ruler=document.createElement('span');ruler.setAttribute('aria-hidden','true');ruler.style.cssText='position:absolute;left:0;top:-9999px;white-space:pre;visibility:hidden;letter-spacing:normal;word-spacing:normal';document.body.append(ruler)}
ruler.style.font=font;ruler.textContent=t;return ruler.getBoundingClientRect().width}
/** เส้นที่มีแต่จุดกับเส้นตรง (M L Z) แปลงลง PDF ได้ตรง ๆ จึงคมทุกระดับการซูม */
const isPoly=a=>/^[MLZ\d .-]+$/.test(a.d);
/** vec = ไม่วาดโลโก้ ตรา ลายเซ็นลงรูป เพราะ pdf() จะวางเป็นเส้นให้เอง (ใช้กับหน้าที่ออกเป็น PDF อย่างเดียว) */
function page(vec){const c=document.createElement('canvas'),cv=c;c.marks=[];c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.scale(K,K);
const T=(t,x,y,o={})=>{g.font=(o.i?'italic ':'')+(o.b?700:400)+' '+(o.s||16)+'px '+FONT;g.fillStyle=o.c||'#111';g.textAlign='left';g.textBaseline='alphabetic';let s=o.s||16;
if(o.w)while(wide(g.font,t)>o.w&&s>8){s-=.5;g.font=(o.i?'italic ':'')+(o.b?700:400)+' '+s+'px '+FONT}
// จัดกลางหรือชิดขวาเอง แล้ววาดชิดซ้ายเสมอ
g.fillText(t,o.a==='center'?x-wide(g.font,t)/2:o.a==='right'?x-wide(g.font,t):x,y)};
const line=(x1,y1,x2,y2,c='#c9c9c9',w=2.5)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
const box=(x,y,w,h)=>{g.strokeStyle=NAVY;g.lineWidth=1.5;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,14):g.rect(x,y,w,h);g.stroke()};
const dots=(x,y,nx,ny,dx,dy,r)=>{g.fillStyle=TAN;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){g.beginPath();g.arc(x+i*dx,y+j*dy,r,0,7);g.fill()}};
const shape=(a,x,y,w,c)=>{if(!a)return;const v=isPoly(a);if(v)cv.marks.push({a,x,y,w,c});if(v&&vec)return;g.save();g.translate(x,y);g.scale(w/a.w,w/a.w);g.fillStyle=c;g.fill(new Path2D(a.d),'evenodd');g.restore()};
return{c,g,T,line,box,dots,shape}}
/** ขึ้นบรรทัดใหม่ระหว่างคำ ไม่ให้วงเล็บหรือจุลภาคหลุดไปขึ้นต้นบรรทัด คำเดียวที่ยาวเกินช่องจึงตัดกลางคำ */
function pieces(t){const out=[];
for(const x of t.match(/[\u0E00-\u0E7F]+|\s+|[^\u0E00-\u0E7F\s]+/g)||[])for(const k of /[\u0E00-\u0E7F]/.test(x)&&window.Intl&&Intl.Segmenter?[...new Intl.Segmenter('th',{granularity:'word'}).segment(x)].map(y=>y.segment):[x]){
const last=out.length-1;if(last>=0&&(/^[,.)\]%:;!?…/–-]/.test(k)||/[([/–-]$/.test(out[last]))&&/\S/.test(k)&&/\S$/.test(out[last]))out[last]+=k;else out.push(k)}
return out}
function wrap(g,t,w,size){g.font='400 '+size+'px '+FONT;const out=[],over=x=>wide(g.font,x.trimEnd())>w;
for(const para of String(t).split('\n')){let cur='';
for(const k of pieces(para)){if(!over(cur+k)){cur+=k;continue}
if(cur.trim())out.push(cur.trim());cur=k.trimStart();
if(over(cur)){const ch=cur.match(/[\s\S][\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]*/gu)||[];cur='';for(const c of ch){if(cur&&over(cur+c)){out.push(cur);cur=c}else cur+=c}}}
out.push(cur.trim())}return out}
/** ลดขนาดตัวอักษรทีละนิดจนทุกบรรทัดลงในความสูงที่มี: lay(ขนาด) คืนรายการบรรทัด */
function fit(lay,size,high,gap){for(let z=size;;z-=.5){const L=lay(z);if(L.length*z*gap<=high||z<=7)return{z,L}}}
function header(p,art,title){p.shape(art.logo,55,70,195,'#000');(art.head||[]).forEach((t,i)=>p.T(t,270,146+i*18.7,{s:14}));p.T(title,802,164,{s:32,b:1,c:NAVY,a:'center',w:300});p.dots(993,83,3,7,17,19.7,5)}
function tick(p){p.dots(35,1418,12,3,23.6,23.7,7)}

/** r = แถวใบเสร็จ, o.sign = ใส่ลายเซ็นและตรา, o.vec = ใบนี้ออกเป็น PDF อย่างเดียว */
function draw(r,names,art,o={}){
const p=page(o.vec),{g,T,line}=p,D=lines(r,names),s=r.snap||{},n=nightsOf(s);header(p,art,'ใบเสร็จรับเงิน');
p.box(69,238,484,142);p.box(578,240,395,140);
const cu=fit(z=>['ชื่อลูกค้า : '+(r.name||''),'ที่อยู่ : '+(r.address||''),'เลขประจำตัวผู้เสียภาษี : '+(r.taxId||''),'เบอร์โทร : '+(r.phone||'')].flatMap(t=>wrap(g,t,460,z)),16.5,118,1.28);
const gap=Math.min(23.2,118/cu.L.length);cu.L.forEach((t,i)=>T(t,82,270+i*gap,{s:cu.z}));
T('เลขที่ : '+r.no,590,271,{s:16,b:1});T('วันที่ : '+dateTh(r.date),590,309,{s:15.5});T(s.ev?'วันที่จัดงาน : '+dateTh(s.date):(s.rooms||[]).includes('MONTH')?'วันเริ่มเช่า : '+dateTh(s.checkIn)+' ('+monthsOf(s)+' เดือน)':'วันที่เข้าพัก : '+dateTh(s.checkIn)+(n>1?' ('+n+' คืน)':''),590,347,{s:15.5,w:370});
// ตาราง
const X=[70,165,586,683,773,877,991],top=428,hh=56,bot=1049,rows=[];
const tb=fit(z=>[...wrap(g,D.head||'',405,z).map(t=>[null,t]),...D.L.flatMap((l,i)=>wrap(g,l.d,405,z).map((x,j)=>j?[null,x]:[i+1,x,l]))],16,bot-top-hh,1.5);rows.push(...tb.L);
const cnt=Math.max(16,rows.length),rh=(bot-top-hh)/cnt,fs=tb.z;
g.fillStyle=NAVY;g.fillRect(70,top,921,hh);
[['ลำดับที่','Item'],['รายการ','Description'],['จำนวน','Quantity'],['หน่วย','Unit'],['ราคา/หน่วย','Unit Price'],['จำนวนเงิน','Amount']].forEach(([a,b],i)=>{const x=(X[i]+X[i+1])/2;T(a,x,top+22,{s:15.5,b:1,c:'#fff',a:'center'});T(b,x,top+44,{s:15.5,i:1,c:'#fff',a:'center'})});
rows.forEach(([i,t,l],k)=>{const y=top+hh+rh*(k+.5)+fs*.36,M=c=>(X[c]+X[c+1])/2;if(i)T(String(i),M(0),y,{s:fs,a:'center'});T(t,170,y,{s:fs});
if(l){T(l.q.toLocaleString('en-US'),M(2),y,{s:fs,a:'center'});T(l.u,M(3),y,{s:fs,a:'center'});T(money(l.p),M(4),y,{s:fs,a:'center',w:98});T(money(l.a),M(5),y,{s:fs,a:'center',w:106})}});
for(let k=0;k<=cnt;k++)line(70,top+hh+rh*k,991,top+hh+rh*k);
for(let k=1;k<=3;k++)line(70,bot+57.3*k,991,bot+57.3*k);
X.forEach((x,i)=>line(x,top+hh,x,i===3||i===4?bot:bot+172,'#dcdcdc'));
[['รวม','total',money(D.sub)],['ส่วนลด','Discount',D.disc?money(D.disc):'-'],['รวมเป็นเงิน','Subtotal',money(D.total)]].forEach(([a,b,v],i)=>{const y=bot+57.3*i;T(a,591,y+24,{s:15.5,b:1});T(b,591,y+46,{s:15.5,i:1});T(v,934,y+35,{s:16.5,a:'center',b:i===2,w:106})});
T('จำนวนเงิน',117,bot+139,{s:15.5,b:1,a:'center'});T('Amount',117,bot+161,{s:15.5,i:1,a:'center'});T(words(D.total),375,bot+150,{s:16.5,b:1,a:'center',w:405});
// ผู้รับเงิน
if(o.sign)p.shape(art.logo,601,1325,212,STAMP);
p.box(822,1322,181,119);if(o.sign)p.shape(art.sign,825,1335,175,'#111');
g.setLineDash([4,2]);line(839,1373.5,986,1373.5,'#111',1.4);g.setLineDash([]);(art.signer||[]).forEach((t,i)=>T(t,912,[1394,1411,1433][i]||1433,{s:12.5,a:'center'}));
tick(p);
if(r.status==='ยกเลิก'){g.save();g.translate(538,760);g.rotate(-.5);g.globalAlpha=.25;T('ยกเลิก',0,60,{s:190,b:1,c:'#c00',a:'center'});g.restore()}
return p.c}

/** หน้าปกรวมบิล: rows [{no,date,name,desc,method,amount,void}], notes ข้อความใต้ตาราง ข้อความยาวขึ้นบรรทัดใหม่ในช่อง คืน canvas ทีละหน้า ต้องใช้ให้เสร็จก่อนขอหน้าถัดไป (หน้าละราว 62 MB) */
function* cover(title,rows,sums,notes,art){
const X=[70,170,262,464,735,893,991],A=['left','left','left','left','left','right'],TOP=317,BOT=1440,LH=19,S=13.5,P=[];
let p=page(1);const g=p.g,R=rows.map(r=>{const c=[r.no,r.date,r.name,r.desc,r.void?'ยกเลิก':r.method,r.void?'-':money(r.amount)].map((t,j)=>wrap(g,t||'',X[j+1]-X[j]-12,S));return{r,c,h:Math.max(...c.map(x=>x.length))*LH+8}});
const N=notes.flatMap(t=>wrap(g,t,921,13)),foot=34+28+22*(sums.length-1)+20*N.length;
let y=TOP,pg=[];for(const x of R){if(pg.length&&y+x.h>BOT){P.push(pg);pg=[];y=TOP}pg.push(x);y+=x.h}
P.push(pg);if(pg.length&&y+foot>BOT)P.push([]);
for(const[k,L]of P.entries()){if(k)p=page(1);const{T,line}=p;header(p,art,'สรุปใบเสร็จรับเงิน');T(title,70,262,{s:21,b:1,c:NAVY});T('หน้า '+(k+1)+'/'+P.length,991,262,{s:14,a:'right'});let y=TOP;
if(L.length||!k){p.g.fillStyle=NAVY;p.g.fillRect(70,285,921,32);['เลขที่','วันที่','ลูกค้า','รายการ','ช่องทาง','จำนวนเงิน'].forEach((t,i)=>T(t,A[i]==='right'?985:X[i]+6,307,{s:14,b:1,c:'#fff',a:A[i]}))}
for(const{r,c,h}of L){c.forEach((v,j)=>v.forEach((t,i)=>T(t,A[j]==='right'?985:X[j]+6,y+19+i*LH,{s:S,c:r.void?'#999':'#111',a:A[j]})));y+=h;line(70,y,991,y,GRID,1)}
if(k===P.length-1){y+=34;sums.forEach(([a,b],i)=>{T(a,860,y,{s:i?14:17,b:!i,a:'right'});T(b,985,y,{s:i?14:17,b:!i,a:'right'});y+=i?22:28});N.forEach(t=>{T(t,70,y,{s:13,c:'#555'});y+=20})}
yield p.c}}

/* ---------- ไฟล์ ---------- */
/** ทำ JPEG แล้วคืนหน่วยความจำของ canvas ทันที กันมือถือเต็มตอนรวมหลายใบ canvas ที่ส่งเข้ามาใช้ต่อไม่ได้ */
const jpg=(c,q)=>new Promise((ok,no)=>{const px=[c.width,c.height],marks=c.marks||[];c.toBlob(b=>{c.width=c.height=0;b?ok(Object.assign(b,{px,marks})):no(new Error('สร้างรูปไม่สำเร็จ'))},'image/jpeg',q||.92)});
/** PDF A4 จากรูปที่ได้จาก jpg() หน้าละรูป โลโก้ ตรา และลายเซ็นวางทับเป็นเส้น ไม่ใช่รูป เก็บครั้งเดียวใช้ทุกหน้า */
async function pdf(blobs){const enc=new TextEncoder(),out=[],off=[];let len=0;const put=x=>{const b=typeof x==='string'?enc.encode(x):x;out.push(b);len+=b.length};const obj=(i,x)=>{off[i]=len;put(i+' 0 obj\n'+x+'\nendobj\n')};
const n=blobs.length,A=[...new Set(blobs.flatMap(b=>b.marks.map(m=>m.a)))],F0=3+n*3,res=A.length?'/XObject<</I @ 0 R'+A.map((_,i)=>`/F${i} ${F0+i} 0 R`).join('')+'>>':'/XObject<</I @ 0 R>>',k=595.28/1076,f=v=>+v.toFixed(4);
put('%PDF-1.4\n');
obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${n}/Kids[${blobs.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`);
for(let i=0;i<n;i++){const a=3+i*3,b=blobs[i],d=new Uint8Array(await b.arrayBuffer());
const cs='q 595.28 0 0 841.89 0 0 cm /I Do Q'+b.marks.map(m=>{const z=k*m.w/m.a.w,rgb=(m.c.length===4?m.c.replace(/\w/g,'$&$&'):m.c).match(/\w\w/g).map(h=>f(parseInt(h,16)/255)).join(' ');return`\nq ${rgb} rg ${f(z)} 0 0 ${f(-z)} ${f(k*m.x)} ${f(841.89-k*m.y)} cm /F${A.indexOf(m.a)} Do Q`}).join('');
obj(a,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<<${res.replace('@',a+1)}>>/Contents ${a+2} 0 R>>`);
off[a+1]=len;put(`${a+1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${b.px[0]}/Height ${b.px[1]}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>\nstream\n`);put(d);put('\nendstream\nendobj\n');
obj(a+2,`<</Length ${cs.length}>>\nstream\n${cs}\nendstream`)}
A.forEach((a,i)=>{const t=a.d.replace(/([ML])([^MLZ]+)/g,(_,c,p)=>p.trim()+(c==='M'?' m\n':' l\n')).replace(/Z/g,'h\n')+'f*';obj(F0+i,`<</Type/XObject/Subtype/Form/BBox[0 0 ${a.w} ${a.h}]/Length ${t.length}>>\nstream\n${t}\nendstream`)});
const x=len,tot=F0+A.length;put(`xref\n0 ${tot}\n0000000000 65535 f \n`+Array.from({length:tot-1},(_,i)=>String(off[i+1]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${tot}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
return new Blob(out,{type:'application/pdf'})}
return{FONT,wide,words,lines,fonts,draw,cover,jpg,pdf,money,dateTh}})();
