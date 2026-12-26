// Chrome ต้องมี service worker ที่ดัก fetch จึงจะให้ปุ่ม "ติดตั้งแอป" ทำงาน
// ใช้ของใหม่จากเน็ตก่อน แต่ถ้าเน็ตช้าเกิน WAIT จะเปิดหน้าที่เก็บไว้ทันที แล้วเก็บของใหม่ไว้ใช้รอบหน้า
const CACHE='gh-shell-1',WAIT=800;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return; // ข้อมูลจองและสลิปไม่ผ่านตรงนี้
  const key=u.origin+u.pathname;
  const net=fetch(r).then(async res=>{
    if(res.ok){const c=res.clone();await caches.open(CACHE).then(x=>x.put(key,c)).catch(()=>{})}
    return res;
  });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const old=await caches.match(key);
    if(!old)return net;
    return Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(ok,WAIT,old))]);
  })());
});
