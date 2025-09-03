const CACHE = 'mcb-cache-v1';
const ASSETS = [
  './','/index.html','/login.html','/style.css','/manifest.webmanifest',
  '/icons/icon-192.png','/icons/icon-512.png','/main.js','/idb.js','/firestore-sync.js','/firebase-config.js'
];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))); });
self.addEventListener('activate', e=>{ e.waitUntil(caches.keys().then(keys=>Promise.all(keys.map(k=>k!==CACHE && caches.delete(k))))); });
self.addEventListener('fetch', e=>{ e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{ try{ caches.open(CACHE).then(c=>c.put(e.request, resp.clone())); }catch(e){} return resp; }).catch(()=>caches.match('/index.html')))); });
