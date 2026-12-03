const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const build=path.resolve(__dirname,'../build');
const manifest=JSON.parse(fs.readFileSync(path.join(build,'asset-manifest.json'),'utf8'));
const assets=[...new Set(['/', '/index.html','/offline.html','/manifest.json','/icon-192.png','/icon-512.png','/icon-maskable.png',...Object.values(manifest.files).filter(file=>!file.endsWith('.map')),...fs.readdirSync(path.join(build,'sample-clothes')).map(file=>'/sample-clothes/'+file)])];
const hash=crypto.createHash('sha256');for(const asset of assets){if(asset!=='/')hash.update(fs.readFileSync(path.join(build,asset.slice(1))));}const version=hash.digest('hex').slice(0,12);
const code=`const CACHE='drip-shell-${version}';const ASSETS=${JSON.stringify(assets)};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('drip-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 if(event.request.mode==='navigate') {event.respondWith(fetch(event.request).catch(()=>caches.match('/index.html').then(response=>response||caches.match('/offline.html'))));return;}
 if(ASSETS.includes(url.pathname))event.respondWith(caches.match(url.pathname).then(response=>response||fetch(event.request)));
});`;
fs.writeFileSync(path.join(build,'sw.js'),code);console.log('Generated versioned service worker with',assets.length,'public assets.');
