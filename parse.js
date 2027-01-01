/* อ่านข้อความจองที่ก็อบมาจาก LINE แล้วแยกเป็นช่องของฟอร์มจอง
   ทำงานในเครื่องผู้ใช้ทั้งหมด ไม่ส่งข้อความออกไปไหน
   หลักการ: อ่านไม่ชัดให้เว้นว่างและบอกใน warn ไม่เดาเงียบ ๆ ส่วนที่ไม่ได้ใช้ทั้งหมดเก็บไว้ใน note */
(function(root){
'use strict';
const X='\u0001';
const pad=n=>String(n).padStart(2,'0');
const iso=(y,m,d)=>y+'-'+pad(m)+'-'+pad(d);
const valid=(y,m,d)=>{const t=new Date(Date.UTC(y,m-1,d));return t.getUTCMonth()===m-1&&t.getUTCDate()===d};
const add=(s,k)=>{const [y,m,d]=s.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d+k));return iso(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate())};
const diff=(a,b)=>(Date.parse(b)-Date.parse(a))/864e5;
const TM=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const show=s=>{const [y,m,d]=s.split('-').map(Number);return d+' '+TM[m-1]+' '+(y+543)};

/* ---------- เดือน ---------- */
const END='(?:\\.|(?![ก-๙])|(?=ถึง|ออก|เข้า))';
const MONTHS=[
  'มกราคม|มกรา|ม\\.?\\s?ค'+END+'|jan(?:uary)?\\b\\.?',
  'กุมภาพันธ์|กุมภา|ก\\.?\\s?พ'+END+'|feb(?:ruary)?\\b\\.?',
  'มีนาคม|มีนา|มี\\.?\\s?ค'+END+'|mar(?:ch)?\\b\\.?',
  'เมษายน|เมษา|เม\\.?\\s?ย'+END+'|apr(?:il)?\\b\\.?',
  'พฤษภาคม|พฤษภา|พ\\.?\\s?ค'+END+'|may\\b\\.?',
  'มิถุนายน|มิถุนา|มิ\\.?\\s?ย'+END+'|june?\\b\\.?',
  'กรกฎาคม|กรกฎา|ก\\.?\\s?ค'+END+'|july?\\b\\.?',
  'สิงหาคม|สิงหา|ส\\.?\\s?ค'+END+'|aug(?:ust)?\\b\\.?',
  'กันยายน|กันยา|ก\\.?\\s?ย'+END+'|sep(?:t(?:ember)?)?\\b\\.?',
  'ตุลาคม|ตุลา|ต\\.?\\s?ค'+END+'|oct(?:ober)?\\b\\.?',
  'พฤศจิกายน|พฤศจิกา|พ\\.?\\s?ย'+END+'|nov(?:ember)?\\b\\.?',
  'ธันวาคม|ธันวา|ธ\\.?\\s?ค'+END+'|dec(?:ember)?\\b\\.?'];
const MON='(?:'+MONTHS.join('|')+')';
const monthNo=s=>MONTHS.findIndex(m=>new RegExp('^(?:'+m+')$','i').test(s.trim()))+1;
// ปีสองหลักต้องไม่ใช่ตัวเลขของอย่างอื่น เช่น "28 ธ.ค. 10 คน"
const YR="(?:[ \\t]*(?:พ\\.?ศ\\.?|ค\\.?ศ\\.?)?[ \\t]*'?(\\d{4}|\\d{2})(?![\\d:,%]|\\.\\d|[ \\t]*(?:-|/|ถึง|คน|คืน|ท่าน|ห้อง|เตียง|โมง|บาท|น\\.|"+MON+')))?';
const YN='(?:[/.\\-](\\d{4}|\\d{2}))?(?!\\d)';
const TO='[ \\t]*(?:-|~|ถึง|to|until)[ \\t]*';

const ROOM_IDS=[...Array.from({length:14},(_,i)=>'G'+(i+1)),'RR'];
const ALIAS=[['RR',/(?:บ้าน[ \t]*)?เรือนรับรอง/],['G1',/(?:ห้อง[ \t]*(?:สี)?|สี)(?:ฟ้า|น้ำเงิน)/],['G2',/(?:ห้อง[ \t]*(?:สี)?|สี)เขียว/],['G3',/(?:ห้อง[ \t]*(?:สี)?|สี)น้ำตาล/],['G4',/(?:ห้อง[ \t]*(?:สี)?|สี)เหลือง|แฟมิลี่|แฟมิลี|family(?:[ \t]*room)?/i],['G5',/(?:ห้อง[ \t]*(?:สี)?|สี)เทา/],['G6',/(?:ห้อง[ \t]*(?:สี)?|สี)ชมพู/],['G12',/กระท่อม/],['G13',/(?:บ้าน|หลัง|ห้อง)?[ \t]*(?:ชั้น[ \t]*2[ \t]*)?วิว(?:แม่|ริม)น้ำ(?:[ \t]*ชั้น[ \t]*2)?/],['G14',/(?:บ้าน)?[ \t]*จามจุรี/]];
const HOUSE=[['gh','บ้านกีตาร์',/(?:บ้าน)?[ \t]*(?:กีตาร์|กีต้าร์|กีตาร)|guitar[ \t]*house/i],['th','เรือนไทย',/(?:บ้าน)?[ \t]*เรือนไทย|บ้านไทย/],['rv','บ้านริมน้ำ',/(?:บ้าน)?[ \t]*ริมน้ำ/]];
const FILLER=/วันที่|วันเข้าพัก|วันเข้า|วันออก|วันนี้|วันพัก|วัน(?:จันทร์|อังคาร|พุธ|พฤหัส(?:บดี)?|ศุกร์|เสาร์|อาทิตย์)|เข้าพัก|เช็[คก][ \t]*อิน|เช็[คก][ \t]*เอา(?:ท์|ต์)?|check[\s-]*(?:in|out)|เข้า|ออก|ถึง|พัก|ชื่อ(?:ผู้จอง|ลูกค้า|ผู้เข้าพัก)?|ลูกค้า|ผู้จอง|ผู้เข้าพัก|เบอร์(?:โทร(?:ศัพท์)?|ติดต่อ)?|โทร(?:ศัพท์)?\.?|tel\.?|phone|ติดต่อ|จำนวน|ห้องพัก|ห้อง|บ้าน|ขอบคุณ(?:มาก)?|สวัสดี|จอง(?:ห้อง)?|booking|room|name|รายละเอียด|แจ้ง|ใหม่|รวม(?:ทั้งหมด)?|ทั้งหมด|ยอด|ราคา|บาท|คืน|และ|กับ|ครับ|ค่ะ|คะ|จ้า|นะ|ค่า|เหมา|ทั้งหลัง|เลข(?:ที่)?(?:บัตร(?:ประชาชน)?)?|บัตรประชาชน|พาสปอร์ต|passport|ช่องทาง|จาก|ทาง|โอนแล้ว|\u0001|[\s:;,.\-/()=+*•|#~!"'“”]|\d{1,2}[.)]\s/gi;

function normalize(t){return String(t||'').replace(/[๐-๙]/g,c=>c.charCodeAt(0)-0x0e50).replace(/[\u200b-\u200f\u2060\ufeff\u0001]/g,'').replace(/[\u00a0\u2000-\u200a\u3000]/g,' ').replace(/[\u2010-\u2015\u2212]/g,'-').replace(/\r\n?/g,'\n').replace(/\u0e4d\u0e32/g,'\u0e33')}
/** ตัดเวลาและชื่อคนส่งที่ LINE ใส่มาตอนก็อบหลายข้อความ แต่ละข้อความคั่นด้วยบรรทัดว่าง */
function stripLine(t){return t.split('\n').map(l=>{
  if(/^[ \t]*\d{4}[./]\d{1,2}[./]\d{1,2}[ \t]*(?:\(?(?:วัน)?[ก-๙a-z.]+\)?)?[ \t]*$/i.test(l))return'';
  const m=l.match(/^[ \t]*\[[^\]\n]*\d{1,2}[:.]\d{2}[^\]\n]*\][ \t]*[^:\n]{1,40}:\s?(.*)$/)||l.match(/^[ \t]*\d{1,2}:\d{2}\t[^\t\n]{1,40}\t(.*)$/);
  return m?'\n'+m[1]:l}).join('\n')}

function parseOne(src,o){
  const today=o.today,staff=o.staff||[],warn=[],b={};
  let t=src;const used=(i,n)=>{t=t.slice(0,i)+src.slice(i,i+n).replace(/[^\n]/g,X)+t.slice(i+n)};
  const take=(re,fn)=>{const g=new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g');for(const m of [...t.matchAll(g)]){if(!m[0]||fn(m)===false)continue;used(m.index,m[0].length)}};
  const W=s=>{if(!warn.includes(s))warn.push(s)};

  /* เลขบัตร / พาสปอร์ต */
  take(/(?<!\d)\d(?:[ -]?\d){12}(?![\d])/,m=>{if(b.idno)return false;b.idType='บัตรประชาชน';b.idno=m[0].replace(/\D/g,'')});
  take(/(?:พาสปอร์ต|passport)[ \t]*(?:no\.?|number|เลขที่|เลข)?[ \t]*[:：]?[ \t]*([A-Z]{1,2}\d{6,8}|\d{8,9})(?![A-Z\d])/i,m=>{if(b.idno)return false;b.idType='พาสปอร์ต';b.idno=m[1].toUpperCase()});

  /* เบอร์โทร */
  const phones=[];
  take(/(?<![\d,])(?:(?:\+?66[ -]?|0)[689](?:[ -]?\d){8}|(?:\+66[ -]?|0)[2-7](?:[ -]?\d){7})(?!\d)/,m=>{const p=m[0].replace(/\D/g,'').replace(/^66/,'0');if(!phones.includes(p))phones.push(p)});
  if(phones.length){b.phone=phones[0];if(phones.length>1)W('มีเบอร์โทรมากกว่า 1 เบอร์ ใช้เบอร์แรก อีกเบอร์คือ '+phones.slice(1).join(', '))}
  else{const m=t.match(/(?<![\d,])0[689](?:[ -]?\d){5,11}(?!\d)/);if(m)W('เบอร์ "'+m[0]+'" มีตัวเลขไม่ครบหรือเกิน ใส่เบอร์เอง')}

  /* วันที่ */
  const D=[],cy=+today.slice(0,4);
  const year=y=>{if(!y)return 0;y=+y;const c=y>=2400?y-543:y>=1900?y:y>=60?y+1957:y+2000;return Math.abs(c-cy)<=3?c:-1};
  const role=i=>{const p=src.slice(Math.max(0,src.lastIndexOf('\n',i-1)+1,i-32),i);let r='',at=-1;for(const [k,re] of [['in',/เข้า|เช็[คก][ \t]*อิน|check[\s-]*in|c\/?i\b/gi],['out',/ออก|เช็[คก][ \t]*เอา|check[\s-]*out|c\/?o\b/gi],['pay',/มัดจำ|โอน|ชำระ|จ่าย/g],['to',/ถึง|-[ \t]*$/g]])for(const m of p.matchAll(re))if(m.index>at){at=m.index;r=k}return r==='to'?'':r};
  const push=(i,d,m,y,x)=>{d=+d;m=+m;y=year(y);if(y===-1||m<1||m>12||!valid(y||2024,m,d))return false;D.push({i,d,m,y,...x})};
  const bad=m=>{W('วันที่ "'+m[0].trim()+'" อ่านไม่ได้ ใส่วันเอง')};
  take(/(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/,m=>push(m.index,m[3],m[2],m[1]));
  take(new RegExp('(?<![\\dGg/])(\\d{1,2})'+TO+'(\\d{1,2})[ \\t]*('+MON+')'+YR,'i'),m=>{const mo=monthNo(m[3]);
    if(push(m.index,m[1],mo,m[4],{pair:1})===false){bad(m);return}if(push(m.index+1,m[2],mo,m[4],{pair:2})===false){D.pop();bad(m)}});
  take(new RegExp('(?<![\\dGg/])(\\d{1,2})[ \\t]*-[ \\t]*(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?(?![\\d/])'),m=>{
    if(push(m.index,m[1],m[3],m[4],{pair:1})===false){bad(m);return}if(push(m.index+1,m[2],m[3],m[4],{pair:2})===false){D.pop();bad(m)}});
  take(new RegExp('(?<![\\dGg])(\\d{1,2})[ \\t]*('+MON+')'+YR,'i'),m=>{if(push(m.index,m[1],monthNo(m[2]),m[3])===false)bad(m)});
  take(/(?<![\dGg/.,-])(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?![\d/])/,m=>{if(push(m.index,m[1],m[3],m[4])===false)bad(m)});
  take(/(?<![\dGg/.,])(\d{1,2})\/(\d{1,2})(?![\d/])/,m=>{if(/(?:ห้อง|บ้านเลขที่|เลขที่)[ \t]*$/.test(t.slice(0,m.index)))return false;return push(m.index,m[1],m[2],'')});
  D.sort((p,q)=>p.i-q.i);D.forEach(x=>x.r=x.pair===2?'out':x.pair===1?'in':role(x.i));
  const S=D.filter(x=>x.r!=='pay'),pays=D.filter(x=>x.r==='pay');
  let I=S.find(x=>x.r==='in')||S.find(x=>!x.r),O=S.find(x=>x.r==='out'&&x!==I)||(I&&S.find(x=>x!==I&&!x.r&&x.i>I.i));
  if(S.filter(x=>x!==I&&x!==O&&!(I&&x.d===I.d&&x.m===I.m)&&!(O&&x.d===O.d&&x.m===O.m)).length)W('ข้อความมีหลายวันที่ ตรวจวันเข้าและวันออก');
  const order=(m,d)=>m*100+d;
  // "เข้า 28 ธ.ค. ออก 30" หรือ "28 ธ.ค. - 30": วันออกไม่มีเดือน
  if(I&&!O)take(/((?:ออก|เช็[คก][ \t]*เอา(?:ท์|ต์)?|check[\s-]*out)[ \t]*(?:วันที่)?[ \t]*[:]?[ \t]*|\u0001[ \t]*(?:-|ถึง)[ \t]*)(\d{1,2})(?![\d:.,/%]|[ \t]*(?:คน|คืน|ท่าน|ห้อง|โมง|บาท|น\.))/i,m=>{
    if(O)return false;const d=+m[2];let mo=I.m,y=I.y;if(d<=I.d){mo=mo%12+1;if(mo===1&&y)y++}
    if(!valid(y||2024,mo,d))return false;O={d,m:mo,y};W('วันออกไม่ได้บอกเดือน ใช้ '+d+' '+TM[mo-1])});
  let guessedYear=false;
  if(I){let y=I.y;if(!y&&O&&O.y)y=order(I.m,I.d)>=order(O.m,O.d)?O.y-1:O.y;
    if(!y){guessedYear=true;y=cy;if(!valid(y,I.m,I.d)||diff(today,iso(y,I.m,I.d))<-60)y++;}
    if(valid(y,I.m,I.d))b.checkIn=iso(y,I.m,I.d);else W('วันเข้า '+I.d+' '+TM[I.m-1]+' ไม่มีในปีนั้น')}
  if(O){let y=O.y;if(!y&&I&&b.checkIn){y=+b.checkIn.slice(0,4);if(order(O.m,O.d)<=order(I.m,I.d)&&O.m!==I.m)y++}
    if(!y){y=cy;if(diff(today,iso(y,O.m,O.d))<-60)y++}if(valid(y,O.m,O.d))b.checkOut=iso(y,O.m,O.d)}
  if(guessedYear&&b.checkIn&&b.checkIn.slice(0,4)!==today.slice(0,4))W('ข้อความไม่ได้บอกปี ใช้ปี '+(+b.checkIn.slice(0,4)+543));
  if(!I)take(/วันนี้|คืนนี้|พรุ่งนี้|มะรืน(?:นี้)?/,m=>{if(b.checkIn)return false;b.checkIn=add(today,/พรุ่ง/.test(m[0])?1:/มะรืน/.test(m[0])?2:0);W('คำว่า "'+m[0]+'" นับจากวันนี้ ได้วันเข้า '+show(b.checkIn)+' ถ้าเป็นข้อความเก่าให้แก้วัน')});
  let nights=0;take(/(?<!\d)(\d{1,2})[ \t]*(?:คืน|nights?\b)/i,m=>{if(nights&&nights!==+m[1]){W('จำนวนคืนในข้อความไม่ตรงกัน');return false}nights=+m[1]});
  if(b.checkIn&&!b.checkOut&&nights)b.checkOut=add(b.checkIn,nights);
  else if(b.checkIn&&b.checkOut&&nights&&diff(b.checkIn,b.checkOut)!==nights)W('ข้อความบอก '+nights+' คืน แต่วันที่อ่านได้ '+diff(b.checkIn,b.checkOut)+' คืน ตรวจวันออก');
  if(b.checkIn&&b.checkOut&&b.checkOut<=b.checkIn){W('วันออก '+show(b.checkOut)+' ไม่ได้อยู่หลังวันเข้า ใส่วันออกเอง');delete b.checkOut}
  if(!b.checkIn){const m=t.match(/เข้า[ \t]*(?:พัก)?[ \t]*(?:วันที่)?[ \t]*\d{1,2}(?![\d:.])/);if(m)W('"'+m[0]+'" ไม่ได้บอกเดือน')}
  if(b.checkIn&&b.checkIn<today)W('วันเข้า '+show(b.checkIn)+' ผ่านมาแล้ว');

  /* เงิน */
  const AM='(\\d{1,3}(?:,\\d{3})+|\\d{3,6})(?:\\.\\d{1,2})?(?![\\d%])',amt=s=>+s.replace(/,/g,'');
  const lineOf=i=>src.slice(src.lastIndexOf('\n',i-1)+1,(src.indexOf('\n',i)+1||src.length+1)-1);
  let depSeen=false;
  take(new RegExp('(?:(?:โอน|จ่าย|รับ|ชำระ)(?:เงิน)?(?:ค่า)?[ \\t]*)?มัดจำ[^\\d\\n\\u0001]{0,25}'+AM+'(?:[ \\t]*(?:บาท|฿))?(?:[ \\t]*(?:เรียบร้อย)?[ \\t]*แล้ว)?'),m=>{
    if(depSeen)return false;depSeen=true;const l=lineOf(m.index),got=/แล้ว|เรียบร้อย|โอนมา/.test(l)&&!/ยังไม่|ยังไม|รอ(?:โอน|มัดจำ|ชำระ)|จะ(?:โอน|มัดจำ|จ่าย)|ต้อง|ภายใน/.test(l);
    if(got){b._dep=amt(m[1]);b._cash=/เงินสด/.test(src);const p=pays.find(x=>x.y||x.m);if(p){let y=p.y||cy;if(!p.y&&iso(y,p.m,p.d)>today)y--;if(valid(y,p.m,p.d))b._depDate=iso(y,p.m,p.d)}W('รับมัดจำ '+m[1]+' บาท'+(b._depDate?' วันที่ '+show(b._depDate):' ใส่วันที่รับเป็นวันนี้')+' ตรวจยอดกับสลิป')}
    else{W('ข้อความพูดถึงมัดจำ '+m[1]+' บาท แต่ไม่ชัดว่าได้รับเงินแล้ว จึงยังไม่ลงให้');return false}});
  if(!depSeen){if(/มัดจำ/.test(src)){if(!/ยังไม่[^\n]{0,8}มัดจำ|มัดจำ[^\n]{0,8}ยังไม่/.test(src))W('ข้อความพูดถึงมัดจำแต่ไม่มียอดที่อ่านได้ ถ้าได้รับแล้วให้ใส่เอง')}else if(/โอน[^\n]{0,12}แล้ว|จ่าย[^\n]{0,8}แล้ว|ชำระ[^\n]{0,8}แล้ว/.test(src))W('ข้อความบอกว่าโอนหรือจ่ายแล้ว แต่ไม่ได้บอกว่าเป็นมัดจำ ใส่ยอดเอง')}
  take(new RegExp('(?:ยอดรวม|ราคารวม|รวมเป็นเงิน|รวมทั้งหมด|รวมทั้งสิ้น|ทั้งหมด|รวม|ยอด)[ \\t]*(?:เป็น)?(?:เงิน)?[ \\t]*[:=]?[ \\t]*'+AM+'(?![ \\t]*(?:คน|ท่าน|ห้อง|คืน))(?:[ \\t]*(?:บาท|฿))?'),m=>{if(b._total)return false;b._total=amt(m[1])});
  take(/(?:ส่วน)?ลด(?:ราคา)?(?:ให้)?[ \t]*(\d{1,2})[ \t]*(?:%|เปอร์เซ็น(?:ต์)?)/,m=>{b.discPct=+m[1]});
  if(!b.discPct&&/ส่วนลด|ลดให้|ลดราคา/.test(src))W('ข้อความพูดถึงส่วนลด ใส่ส่วนลดเอง');

  /* ห้อง */
  const rooms=[],addR=r=>{if(ROOM_IDS.includes(r)){if(!rooms.includes(r))rooms.push(r)}else W('ไม่มีห้อง '+r+' ในระบบ')};
  take(/(?<![A-Za-z])(?:[Gg]|จี)[ \t]*\.?-?[ \t]*(\d{1,2})(?!\d)((?:[ \t]*(?:,|\/|\+|&|และ|กับ|-|ถึง)[ \t]*(?:(?:[Gg]|จี)[ \t]*\.?[ \t]*)?\d{1,2}(?![\d:.,]\d|\d|[ \t]*(?:คน|คืน|ท่าน|ห้อง|เตียง|บาท|โมง|\/|%)))*)/,m=>{
    let last=+m[1];addR('G'+last);for(const x of m[2].matchAll(/(,|\/|\+|&|และ|กับ|-|ถึง)[ \t]*(?:(?:[Gg]|จี)[ \t]*\.?[ \t]*)?(\d{1,2})/g)){const n=+x[2];if((x[1]==='-'||x[1]==='ถึง')&&n>last&&n<=14)for(let k=last+1;k<=n;k++)addR('G'+k);else addR('G'+n);last=n}});
  const buy=/เหมา|ทั้งหลัง|ยกหลัง/.test(src);const whole=[],named=[];
  for(const [id,nm,re] of HOUSE)take(re,m=>{(buy?whole:named).includes(nm)||(buy?whole:named).push(buy?id:nm);return buy?undefined:false});
  for(const [id,re] of ALIAS)take(re,()=>addR(id));
  const kr=/คาราโอเกะ|karaoke/i.test(src)&&!/ไม่(?:เอา|ใช้|รวม)[^\n]{0,6}คาราโอเกะ/.test(src);take(/ห้อง[ \t]*คาราโอเกะ|คาราโอเกะ|karaoke/i,()=>kr);
  if(whole.length===1&&!rooms.length){b.mode='whole';b.whole=whole[0];if(kr&&whole[0]!=='rv')W('เหมาหลังนี้ไม่รวมคาราโอเกะ ถ้าจองด้วยให้เปิดอีกการจอง')}
  else if(whole.length){b.mode='rooms';b.rooms=rooms;b.karaoke=kr;W('ฟอร์มเลือกเหมาได้ทีละหลัง และเลือกพร้อมห้องเดี่ยวไม่ได้ ให้แยกเป็นหลายการจอง')}
  else{b.mode='rooms';b.rooms=rooms;b.karaoke=kr;
    if(buy&&rooms.some(r=>r!=='G13'))W('ข้อความมีคำว่าเหมา ถ้าเหมาทั้งหลังให้กด "เหมาทั้งหลัง"');else if(buy&&!rooms.length)W('ข้อความบอกว่าเหมา แต่ไม่ชัดว่าหลังไหน เลือกเอง');
    if(named.length&&!rooms.length)W('ข้อความบอก "'+named.join(', ')+'" แต่ไม่บอกว่าห้องไหน เลือกเอง')}
  const amb=t.match(/ห้อง[ \t]*(?:ที่|เบอร์|หมายเลข)?[ \t]*(\d{1,2})(?!\d|[ \t]*(?:คน|คืน|ท่าน))/);if(amb&&!rooms.length&&b.mode==='rooms')W('"'+amb[0].trim()+'" ไม่ชัดว่าเป็นเลขห้องหรือจำนวนห้อง เลือกห้องเอง');
  take(/(?<!\d)(\d{1,2})[ \t]*(?:ห้อง(?![ \t]*\d)|rooms?\b)/i,m=>{const n=+m[1];if(b.mode==='rooms'&&n!==rooms.length)W('ข้อความบอก '+n+' ห้อง แต่อ่านชื่อห้องได้ '+rooms.length+' ห้อง')});
  if(/เตียงเสริม|เสริมเตียง|ที่นอนเสริม|ปูพื้น|extra[ \t]*bed/i.test(src))W('ข้อความพูดถึงที่นอนเสริม เลือกห้องและจำนวนเอง (บ้านริมน้ำแอปใส่ราคาให้ ห้องอื่นใส่ราคาเอง)');
  if(/หมา(?!ย)|สุนัข/.test(src))W('ข้อความพูดถึงหมา ใส่จำนวนที่ช่อง "พาหมาเข้าพัก" (เข้าได้เฉพาะเรือนไทยและบ้านจามจุรี)');

  /* จำนวนคน */
  let ad=0,ch=0;take(/ผู้ใหญ่[ \t]*(\d{1,2})[ \t]*(?:คน|ท่าน)?/,m=>{ad+=+m[1]});take(/เด็ก(?:เล็ก|โต)?[ \t]*(\d{1,2})(?![ \t]*(?:ขวบ|ปี))[ \t]*(?:คน)?/,m=>{ch+=+m[1];return false});
  if(ad)b.pax=String(ad+ch);
  const ps=[];take(/(?<!\d)(\d{1,3})[ \t]*(?:คน|ท่าน|pax\b|persons?\b|people\b)/i,m=>{ps.push(+m[1])});
  if(!b.pax&&ps.length){b.pax=String(ps[0]);if(new Set(ps).size>1)W('จำนวนคนในข้อความมีหลายค่า ('+ps.join(', ')+') ตรวจจำนวนคน')}
  if(ad&&ch)W('นับผู้เข้าพักรวมเด็ก '+ch+' คน เป็น '+b.pax+' คน');

  /* ช่องทาง */
  for(const [re,s] of [[/booking\.com|บุ๊คกิ้ง/i,'Booking.com'],[/agoda|อโกด้า/i,'Agoda'],[/facebook|เฟ[ซส]บุ๊?[คก]|เพจ|(?<![a-z])fb(?![a-z])/i,'Facebook'],[/walk[\s-]*in|วอล์?คอิน/i,'Walk-in'],[/(?:ทาง|จาก)[ \t]*(?:ไลน์|line)/i,'LINE'],[/(?:ทาง|จาก)[ \t]*โทร(?:ศัพท์)?|โทร(?:มา|เข้ามา)จอง/,'โทรศัพท์']])if(!b.source)take(re,()=>{b.source=s});

  /* ชื่อ */
  const cut=s=>{s=s.split(X)[0].split(/\s{2,}|[\t,/()|]|\d/)[0].replace(/[ \t]*(?:เบอร์|โทร|tel|จอง|เข้าพัก|เข้า|ห้อง|พัก|โอน|มัดจำ|จำนวน|ขอ(?=จอง)|ค่ะ|ครับ).*$/i,(x,i)=>i>=2?'':x);return s.replace(/^[\s:.\-]+|[\s:.\-]+$/g,'').slice(0,80)};
  const isStaff=s=>staff.includes(s.replace(/^(?:คุณ|พี่|น้อง)[ \t]*/,''));
  let m=t.match(/(?:^|[\s\u0001,])(?:ชื่อ[ \t]*-[ \t]*(?:นาม)?สกุล|ชื่อ(?:ผู้จอง|ลูกค้า|ผู้เข้าพัก|ผู้พัก|แขก)?|ผู้จอง|ผู้เข้าพัก|ลูกค้า(?:ชื่อ)?|guest(?:[ \t]*name)?|name)[ \t]*[:=]?[ \t]*([^\n]+)/im);
  const setN=(raw,at)=>{const n=cut(raw);if(n.length<2||/^(?:ใหม่|เก่า|เดิม|จะ|ขอ|มา|โอน)/.test(n))return false;b.name=n;const i=t.indexOf(n,at);if(i>=0)used(i,n.length);return true};
  if(m)setN(m[1],m.index);
  if(!b.name){for(const k of [...t.matchAll(/(?:^|[\s\u0001,:])((?:คุณ|นางสาว|นาง|นาย|น\.ส\.|ด\.ร\.|ดร\.|mr\.?|mrs\.?|ms\.?|k\.)[ \t]*[^\s\u0001\d,][^\n]*)/gim)]){const w=cut(k[1]).split(/\s+/).slice(0,/^(?:คุณ|นาย|นาง|นางสาว|น\.ส\.|mr\.?|mrs\.?|ms\.?|k\.)$/i.test(cut(k[1]).split(/\s+/)[0])?3:2).join(' ');if(isStaff(w)||/^คุณ[ \t]*(?:ลูกค้า|พี่)?$/.test(w))continue;if(setN(w,k.index))break}}

  /* ส่วนที่เหลือ: ชื่อที่ไม่มีคำนำ และหมายเหตุ */
  const L=src.split('\n');let pos=0;const rest=[];
  L.forEach(l=>{const mk=t.slice(pos,pos+l.length);pos+=l.length+1;const r=mk.replace(FILLER,' ').replace(/\s+/g,' ').trim();if(r.replace(/[^\p{L}\p{N}]/gu,'').length>1)rest.push({l:L.length>1?l.trim():mk.replace(/\u0001+/g,' ').replace(/[ \t]+/g,' ').replace(/^[ ,:;\-]+|[ ,:;\-]+$/g,''),r})});
  if(!b.name){const c=rest.find(x=>/^[\p{L}\p{M} .]{2,30}$/u.test(x.r)&&x.r.split(' ').length<=2&&!isStaff(x.r)&&!/ยกเลิก|เตียง|อาหาร|ขอ|รบกวน|เลื่อน|แก้|สวัสดี|ค้าง|เหลือ|ชำระ|โอน|มัดจำ|เสริม|ด้วย|หน่อย|ลูกค้า|เด็ก|ปลายทาง/.test(x.r));
    if(c&&rest.indexOf(c)<2){b.name=c.r;W('ใช้ "'+c.r+'" เป็นชื่อ เพราะข้อความไม่ได้เขียนคำว่าชื่อ ตรวจอีกครั้ง');if(c.l.replace(FILLER,'')===c.r.replace(/ /g,''))rest.splice(rest.indexOf(c),1)}}
  if(/ยกเลิก|แคนเซิล|cancel/i.test(src))W('ข้อความพูดถึงการยกเลิก ถ้าเป็นการจองเดิม ให้ไปกดยกเลิกที่การจองนั้น');
  if(/เลื่อน(?:วัน|เป็น|ไป)|เปลี่ยน(?:วัน|ห้อง)/.test(src))W('ข้อความพูดถึงการเลื่อนหรือเปลี่ยน ถ้าเป็นการจองเดิม ให้แก้ที่การจองนั้น');
  b.note=rest.map(x=>x.l).join('\n');
  const miss=[];if(!b.name)miss.push('name');if(!b.phone)miss.push('phone');if(!b.checkIn)miss.push('checkIn');if(!b.checkOut)miss.push('checkOut');if(!(b.mode==='whole'||b.rooms.length||b.karaoke))miss.push('rooms');if(!b.pax)miss.push('pax');
  return{b,warn,miss,src:src.trim()}}

/* ---------- ปฏิทินจองทั้งเดือน: หัววันที่ แล้วตามด้วยรายการที่ขึ้นต้นด้วย 📍 และห้องที่ขึ้นต้นด้วย * ---------- */
const WD=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัส','ศุกร์','เสาร์'];
const HEAD=new RegExp('^[^\\p{L}\\p{N}]*(?:วัน)?[ \\t]*(?:(จันทร์|อังคาร|พุธ|พฤหัส(?:บดี)?|ศุกร์|เสาร์|อาทิตย์)[ \\t]*(?:ที่)?|ที่)[ \\t]*(\\d{1,2})[ \\t]*('+MON+')[ \\t]*(\\d{4}|\\d{2})?[^\\p{L}\\p{N}]*$','iu');
const SETS=[['gh',['G1','G2','G3','G4','G5','G6']],['th',['G7','G8']],['rv',['G9','G10','G11','G12','KR']]];
const byRoom=(a,b)=>(+a.slice(1)||99)-(+b.slice(1)||99);
/** ชื่อห้องในหนึ่งบรรทัด เช่น "ห้องสีเทา", "บ้านริมน้ำ ห้อง G9", "บ้านเรือนไทย" (ทั้งหลัง) */
function roomLine(l){const g=[...l.matchAll(/(?<![A-Za-z])G[ \t]*(\d{1,2})(?!\d)/gi)].map(m=>'G'+(+m[1]));if(g.length)return g;
  if(/ห้องประชุม|สนาม/.test(l))return[];if(/คาราโอเกะ|karaoke/i.test(l))return['KR'];
  const out=ALIAS.filter(([,re])=>re.test(l)).map(x=>x[0]);if(out.length)return out;
  const h=HOUSE.find(([,,re])=>re.test(l));return h?SETS.find(x=>x[0]===h[0])[1].slice():[]}
function parseEntry(raw,day,o){
  const warn=[],b={},note=[],units=[],xb=[];
  const lines=raw.split('\n').map(l=>l.trim()).filter(Boolean),head=[];
  for(const l of lines){
    if(/^[*•]/.test(l)){const u=roomLine(l);if(!u.length){note.push(l.replace(/^[*•][ \t]*/,''));if(/^[*•][ \t]*(?:ห้อง|บ้าน)(?!ประชุม)/.test(l))warn.push('ไม่รู้จัก "'+l.slice(1).trim()+'" เลือกห้องเอง');continue}
      for(const x of u)if(x==='KR'||ROOM_IDS.includes(x)){if(!units.includes(x))units.push(x)}else warn.push('ไม่มีห้อง '+x+' ในระบบ');
      if(/เตียงเสริม|เสริมเตียง|ที่นอนเสริม|ปูพื้น/.test(l)){const one=u.length===1?u[0]:'',k=/ปูพื้น/.test(l)?'MAT':/เตียง/.test(l)?'BED':'';
        if(/^G(9|10|11)$/.test(one)){if(k)xb.push(one+k);warn.push(k?'มีที่นอนเสริม ตรวจแบบและจำนวนของ '+one:'มีที่นอนเสริม '+one+' เลือกปูพื้นหรือเตียงเสริมเอง')}
        else if(one==='G12')warn.push('G12 เสริมที่นอนไม่ได้ ตรวจกับลูกค้า');
        else if(u.includes('G9'))warn.push('มีที่นอนเสริม เลือกห้องและจำนวนเอง');
        else{xb.push(...u);warn.push('มีเตียงเสริม ใส่ราคาเตียงเสริมเอง')}}
      const p=l.match(/\(([^)]+)\)/);if(p)note.push(l.replace(/^[*•][ \t]*/,''));continue}
    if(units.length||note.length||/^[^\p{L}\p{N}(]/u.test(l)&&head.length)note.push(l.replace(/^[^\p{L}\p{N}(]+|[^\p{L}\p{M}\p{N})]+$/gu,''));else head.push(l)}
  let h=head.join(' ');
  const PAY=/(?:จ่าย|ชำระ|โอน)(?:เงิน)?ครบ(?:แล้ว)?|มัดจำ[ \t]*(?:เรียบร้อย)?แล้ว/,pm=h.match(PAY),ph=h.match(/(?<!\d)0[ -]?[2-9](?:[ -]?\d){7,8}(?!\d)/);
  if(ph)b.phone=ph[0].replace(/\D/g,'');
  const at=Math.min(ph?ph.index:1e9,pm?pm.index:1e9),who=h.slice(0,at).replace(/\s+/g,' ').trim();
  let tail=at<1e9?h.slice(at):'';if(ph)tail=tail.replace(ph[0],' ');
  if(pm){b._paid=/ครบ/.test(pm[0])?'full':'dep';b._payText=pm[0]}
  let nights=0;tail=tail.replace(PAY,' ').replace(/(\d{1,2})[ \t]*คืน/,(_,n)=>{nights=+n;return' '});
  tail=tail.replace(new RegExp('(\\d{1,2})[ \\t]*('+MON+')'+YR,'i'),(x,d,mo,y)=>{const m=monthNo(mo),c=+o.today.slice(0,4);let Y=y?(+y>=2400?+y-543:+y<100?+y+1957:+y):c;if(!y&&iso(Y,m,+d)>o.today)Y--;if(!pm||!valid(Y,m,+d))return x;b._depDate=iso(Y,m,+d);b._payText+=' ('+show(b._depDate)+')';return' '});
  tail=tail.replace(/\([ \t]*\)/g,' ').replace(/\s+/g,' ').trim();if(/[\p{L}\p{N}]/u.test(tail))note.unshift(tail);
  let w=who;const sm=w.match(/^(?:(line|ไลน์)(?![a-z])|(f\.|fb\.?|facebook))[ \t]*[:.]?[ \t]*/i);if(sm){b.source=sm[1]?'LINE':'Facebook';w=w.slice(sm[0].length)}
  let i=w.lastIndexOf('คุณ');if(i<0)i=w.search(/(?:วท\.|ว่าที่)?[ \t]*ร\.[ตทอ]\.|บริษัท|บจก|หจก|พรรค|โรงเรียน|มหาวิทยาลัย|นางสาว|นาย|นาง|น\.ส\./);
  if(i<0)i=0;b.name=w.slice(i).replace(/^คุณ[ \t]+/,'คุณ').trim().slice(0,120);const disp=w.slice(0,i).replace(/^[^\p{L}\p{N}]+|[ \t]+$/gu,'');
  if(disp)note.unshift('ชื่อใน '+(b.source||'แชต')+': '+disp);
  if(b._payText)note.unshift(b._payText);
  if(day){b.checkIn=day.iso;b.checkOut=add(day.iso,1);if(day.warn)warn.push(day.warn)}
  if(/หมา(?!ย)|สุนัข/.test(raw))warn.push('ข้อความพูดถึงหมา ใส่จำนวนที่ช่อง "พาหมาเข้าพัก" (เข้าได้เฉพาะเรือนไทยและบ้านจามจุรี)');
  b._units=units.sort(byRoom);b.xbeds=xb;
  return{b,warn,note:note.filter(Boolean),nights,cancelled:/ยกเลิก|แคนเซิล/.test(raw),src:(day?day.src+'\n':'')+'📍'+raw.trim()}}
function parseCalendar(t,o){
  const L=[];let day=null,cur=null;const cy=+o.today.slice(0,4);
  const end=()=>{if(cur!==null&&/[\p{L}\p{N}]/u.test(cur))L.push(parseEntry(cur,day,o));cur=null};
  for(const l of t.split('\n')){const m=l.match(HEAD);
    if(m){end();const mo=monthNo(m[3]),d=+m[2];let y=m[4]?(+m[4]>=2400?+m[4]-543:+m[4]<60?+m[4]+2000:+m[4]<100?+m[4]+1957:+m[4]):cy;
      if(!m[4]&&valid(y,mo,d)&&diff(o.today,iso(y,mo,d))<-60)y++;
      if(!valid(y,mo,d)){day=null;continue}day={iso:iso(y,mo,d),src:l.trim()};
      const wd=WD[new Date(day.iso).getUTCDay()];if(m[1]&&!m[1].startsWith(wd))day.warn='ข้อความเขียนวัน'+m[1]+' แต่ '+show(day.iso)+' เป็นวัน'+wd+' ตรวจวันที่';continue}
    const p=l.split('📍');if(p.length>1){if(cur!==null)cur+='\n'+p[0];for(const x of p.slice(1)){end();cur=x}}else if(cur!==null)cur+='\n'+l}
  end();
  // คนเดียวกัน ห้องชุดเดียวกัน คืนติดกัน = การจองเดียว
  const who=x=>(x.b.phone||x.b.name)+(x.cancelled?'#':''),out=[];
  for(const x of L){const pv=x.b.checkIn&&out.find(q=>who(q)===who(x)&&q.b.checkOut===x.b.checkIn&&q.b._units.join()===x.b._units.join());
    if(pv){pv.b.checkOut=x.b.checkOut;pv.src+='\n\n'+x.src;for(const k of ['note','warn'])for(const n of x[k])if(!pv[k].includes(n))pv[k].push(n);pv.nights=pv.nights||x.nights}else out.push(x)}
  for(const x of out)if(x.nights&&x.b.checkIn&&!x.done){
    const g=[x];for(let k;(k=out.find(q=>who(q)===who(x)&&q!==x&&!g.includes(q)&&q.b.checkIn===g[g.length-1].b.checkOut));)g.push(k);
    const n=diff(x.b.checkIn,g[g.length-1].b.checkOut);g.forEach(q=>q.done=1);if(n===x.nights)continue;
    if(n<x.nights&&g.length===1){x.b.checkOut=add(x.b.checkIn,x.nights);x.warn.push('ข้อความบอก '+x.nights+' คืน แต่ลงในปฏิทินไว้ '+n+' คืน ใช้วันออก '+show(x.b.checkOut)+' ตามจำนวนคืน')}
    else x.warn.push('ข้อความบอก '+x.nights+' คืน แต่ลงในปฏิทินไว้ '+n+' คืน ตรวจวันออก')}
  const items=out.map(({b,warn,note,cancelled,src})=>{const u=b._units,s=SETS.find(x=>x[1].length===u.length&&x[1].every(y=>u.includes(y)));delete b._units;
    if(s){b.mode='whole';b.whole=s[0];b.rooms=[];b.karaoke=false}else{b.mode='rooms';b.rooms=u.filter(x=>x!=='KR');b.karaoke=u.includes('KR')}
    b.note=note.join('\n');const miss=[];if(!b.name)miss.push('name');if(!b.phone)miss.push('phone');if(!b.checkIn)miss.push('checkIn','checkOut');if(!u.length)miss.push('rooms');
    return{b,warn,miss,cancelled,src,cal:true}});
  return items}

/** @returns [{b,warn,miss,src}] หนึ่งรายการต่อหนึ่งการจอง */
function parseBookings(text,o){
  const t=stripLine(normalize(text)).trim();if(!t)return[];
  if(t.includes('📍'))return parseCalendar(t,o);
  const one=s=>parseOne(s,o),full=r=>r.b.checkIn&&(r.b.mode==='whole'||r.b.rooms.length||r.b.phone)&&!/^[ \t]*(?:ออก|เช็[คก][ \t]*เอา|check[\s-]*out)/i.test(r.src);
  const blocks=t.split(/\n[ \t]*\n+/).filter(s=>s.trim());
  if(blocks.length>1){const R=blocks.map(one);if(R.filter(full).length>1){
    // ก้อนที่ไม่ใช่การจองเต็ม ๆ (คำทักทาย คำต่อท้าย) ต่อไว้กับก้อนก่อนหน้า ไม่ทิ้ง
    const G=[];blocks.forEach((s,i)=>{if(full(R[i])||!G.length)G.push(s);else G[G.length-1]+='\n'+s});
    if(G.length>1&&!full(one(G[0]))){G[1]=G[0]+'\n'+G[1];G.shift()}return G.map(one)}}
  const lines=t.split('\n').filter(s=>s.trim());
  if(lines.length>1){const R=lines.map(one);if(R.every(full))return R;if(lines.length>2&&!R[0].b.checkIn&&!R[0].b.phone&&R.slice(1).every(full))return R.slice(1)}
  return[one(t)]}
const api={parseBookings};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GHParse=api;
})(typeof self!=='undefined'?self:this);
