// Chrome ต้องมี service worker ที่ดัก fetch จึงจะให้ปุ่ม "ติดตั้งแอป" ทำงาน
// โหลดของใหม่จากเน็ตก่อนเสมอ ใช้ของที่เก็บไว้เฉพาะตอนเน็ตหลุด
const CACHE='gh-shell-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return; // ข้อมูลจองและสลิปไม่ผ่านตรงนี้
  const key=u.origin+u.pathname;
  e.respondWith(fetch(r).then(res=>{
    if(res.ok){const c=res.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(key,c)))}
    return res;
  }).catch(async()=>(await caches.match(key))||Response.error()));
});
