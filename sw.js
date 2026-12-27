const C='ad-darain-v58';
const F=['./','index.php','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','app.js?v=58','data.js?v=58','style.css?v=58','quran.php','update.json','fonts/ScheherazadeNew-Regular.woff2','fonts/ScheherazadeNew-Bold.woff2','fonts/Amiri-Regular.woff2','fonts/Amiri-Bold.woff2','audio/wudu-de.mp3','audio/wudu-ar.mp3','audio/salah-de.mp3','audio/salah-ar.mp3','audio/wudu-1-de.mp3','audio/wudu-1-ar.mp3','audio/wudu-2-de.mp3','audio/wudu-2-ar.mp3','audio/wudu-3-de.mp3','audio/wudu-3-ar.mp3','audio/wudu-4-de.mp3','audio/wudu-4-ar.mp3','audio/wudu-5-de.mp3','audio/wudu-5-ar.mp3','audio/wudu-6-de.mp3','audio/wudu-6-ar.mp3','audio/wudu-7-de.mp3','audio/wudu-7-ar.mp3','audio/wudu-8-de.mp3','audio/wudu-8-ar.mp3','audio/wudu-9-de.mp3','audio/wudu-9-ar.mp3','audio/wudu-10-de.mp3','audio/wudu-10-ar.mp3','audio/wudu-11-de.mp3','audio/wudu-11-ar.mp3','audio/salah-1-de.mp3','audio/salah-1-ar.mp3','audio/salah-2-de.mp3','audio/salah-2-ar.mp3','audio/salah-3-de.mp3','audio/salah-3-ar.mp3','audio/salah-4-de.mp3','audio/salah-4-ar.mp3','audio/salah-5-de.mp3','audio/salah-5-ar.mp3','audio/salah-6-de.mp3','audio/salah-6-ar.mp3','audio/salah-7-de.mp3','audio/salah-7-ar.mp3','audio/salah-8-de.mp3','audio/salah-8-ar.mp3','audio/salah-9-de.mp3','audio/salah-9-ar.mp3','audio/salah-10-de.mp3','audio/salah-10-ar.mp3','audio/salah-11-de.mp3','audio/salah-11-ar.mp3','audio/salah-12-de.mp3','audio/salah-12-ar.mp3','audio/salah-13-de.mp3','audio/salah-13-ar.mp3','audio/salah-14-de.mp3','audio/salah-14-ar.mp3','audio/salah-15-de.mp3','audio/salah-15-ar.mp3','audio/salah-16-de.mp3','audio/salah-16-ar.mp3','audio/salah-17-de.mp3','audio/salah-17-ar.mp3','audio/salah-18-de.mp3','audio/salah-18-ar.mp3','audio/salah-19-de.mp3','audio/salah-19-ar.mp3','audio/salah-20-de.mp3','audio/salah-20-ar.mp3','audio/adhan.mp3','audio/adhan_adam.mp3','audio/adhan_makkah.mp3','audio/adhan_madinah.mp3','audio/prayer_beep.wav'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!=='ad-darain-audio-v1'&&k!=='ad-darain-recitations-v1').map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(new URL(e.request.url).origin!==self.location.origin)return;
  // HTML/JS/CSS/JSON must never come from the heuristic HTTP cache: a stale
  // app.js would keep reporting the old PWA_VERSION and the update banner
  // would reappear after every reload. Force revalidation for those.
  const fresh=/\.(?:html|php|js|css|json)(?:\?|$)/.test(e.request.url)||e.request.mode==='navigate';
  let req=e.request;
  if(fresh){try{req=new Request(e.request,{cache:'no-cache'})}catch(err){}}
  e.respondWith(fetch(req).then(r=>{
    if(r.ok&&r.status===200){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x)).catch(()=>{})}
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});

self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('push',e=>{
  let d={title:'Ad-Darain الدارين',body:'Gebetszeit · وقت الصلاة · Prayer time',url:'./index.php?adhan=TEST',prayer:'TEST'};
  try{if(e.data)d=Object.assign(d,e.data.json())}catch(err){if(e.data)d.body=e.data.text()}
  e.waitUntil(self.registration.showNotification(d.title,{
    body:d.body,icon:'icon-192.png',badge:'icon-192.png',
    tag:'ad-darain-'+(d.prayer||'prayer'),renotify:true,
    data:{url:d.url||'./index.php',prayer:d.prayer||''}
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./index.php',self.registration.scope).href;
  const prayer=(e.notification.data&&e.notification.data.prayer)||'';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const c of list){
      if(c.url.startsWith(self.registration.scope)){
        c.postMessage({type:'adhan',prayer:prayer});
        return c.focus();
      }
    }
    return clients.openWindow(url);
  }));
});
self.addEventListener('pushsubscriptionchange',e=>{
  e.waitUntil((async()=>{
    try{
      const r=await fetch('push.php?action=vapid',{cache:'no-store'});
      const v=await r.json();
      if(!v.ok)return;
      const pad='='.repeat((4-v.publicKey.length%4)%4);
      const raw=atob((v.publicKey+pad).replace(/-/g,'+').replace(/_/g,'/'));
      const key=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)key[i]=raw.charCodeAt(i);
      const sub=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      // Einstellungen kennt nur die App; sie synchronisiert beim nächsten Öffnen.
      // Hier nur das neue Abonnement vormerken, App trägt Einstellungen nach.
      const clientsList=await clients.matchAll({type:'window'});
      clientsList.forEach(c=>c.postMessage({type:'push-resubscribed'}));
    }catch(err){}
  })());
});
