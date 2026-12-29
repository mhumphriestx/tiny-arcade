importScripts('./version.js')
// Keep the active game running until a parent explicitly requests a restart.
self.addEventListener('message',event=>{
 if(event.data==='VERSION')event.ports[0]?.postMessage(arcadeVersion)
 if(event.data==='APPLY_UPDATE')event.waitUntil(self.skipWaiting())
})
const prefix='tiny-arcade-'+self.registration.scope+'-'
const release=prefix+arcadeVersion
const assets=['index.html','version.js','mobile.css','manifest.webmanifest','icon-192.png','icon-512.png',
 'icon-maskable.png','three.min.js','fredoka.woff2','art.js','controls.js','drawing.js','game.js','piano.js','buggy.js','sky.js','range.js','effects.js','stages.js','mobile.js',
 'color-red.wav','color-orange.wav','color-yellow.wav','color-green.wav','color-blue.wav','color-purple.wav',
 'hit-cone.wav','hit-ice.wav','hit-rock.wav','hit-crab.wav','hit-wood.wav',
 'ouch.wav','whoa.wav','boom.wav','amazing.wav','quack.wav','eagle.wav','rocket.wav','crowd.wav','skid.wav','retro.wav','soaring.wav']
const urls=new Set(assets.map(file=>new URL(file,self.registration.scope).href))
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(release).then(cache=>cache.addAll(
  [...urls].map(url=>new Request(url,{cache:'reload'}))
 )))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys()){
   if(key.startsWith(prefix)&&key!==release)await caches.delete(key)
  }
  await self.clients.claim()
 })())
})
// Chromium media elements can request a byte range even on the first play.
async function partial(response,range){
 const blob=await response.blob()
 const m=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!m||(!m[1]&&!m[2]))return new Response(blob,{headers:response.headers})
 const start=m[1]?Number(m[1]):Math.max(0,blob.size-Number(m[2]))
 const end=m[1]&&m[2]?Math.min(Number(m[2]),blob.size-1):blob.size-1
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}})
 return new Response(blob.slice(start,end+1),{status:206,headers:{
  'Content-Type':blob.type||'audio/wav','Accept-Ranges':'bytes',
  'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+blob.size
 }})
}
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 url.search='';url.hash=''
 if(url.href===self.registration.scope)url.pathname+='index.html'
 if(!urls.has(url.href))return
 event.respondWith((async()=>{
  const cached=await (await caches.open(release)).match(url.href)
  if(!cached)return fetch(req)
  // Chrome checks the manifest separately when updating the installed Android app.
  if(req.destination==='manifest'){
   try{
    const fresh=await fetch(req,{cache:'no-cache'})
    if(fresh.ok)return fresh
   }catch{} // Use the installed copy offline.
  }
  const range=req.headers.get('range')
  return range?partial(cached,range):cached
 })())
})
