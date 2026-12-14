// Increment VERSION on every release. Only cache packaged resources within this app.
const VERSION='1',root=self.registration.scope,prefix='chordroom:'+root+':',cacheName=prefix+VERSION
const assets=['index.html','app.js','extra.css','library.js','manifest.webmanifest','icon-192.png','icon-512.png','maskable.png','apple-touch-icon.png','dusk.mp3','dusk.png','note.svg','tempo.js'].map(x=>new URL(x,root).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url);url.search='';url.hash=''
 const path=url.href===root?assets[0]:url.href
 if(!assets.includes(path))return
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName),hit=await cache.match(path)
  if(!hit)return fetch(req)
  const range=req.headers.get('range')
  if(!range||!path.endsWith('.mp3'))return hit
  const bytes=await hit.blob(),size=bytes.size,m=/^bytes=(\d*)-(\d*)$/i.exec(range)
  if(!m)return hit
  const a=m[1]?+m[1]:Math.max(0,size-Number(m[2])),b=m[1]&&m[2]?Math.min(size-1,+m[2]):size-1
  if(a>b)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  return new Response(bytes.slice(a,b+1),{status:206,headers:{
   'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(b-a+1),'Content-Range':'bytes '+a+'-'+b+'/'+size
  }})
 })())
})
