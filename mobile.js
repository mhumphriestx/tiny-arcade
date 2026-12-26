let touchPlay=false,toddler=false,drag=null,holdTimer=0,wake=null
const parentPanel=$('settings'),contacts=new Map()
const gameHint=()=>touchPlay?['Tap a balloon to pop it!','Drag to fly through the rings!','Drag to steer • Up for speed'][mode]:instructions[mode]
if(navigator.maxTouchPoints)$('hint').textContent='Tap a game to play!'

async function enterLandscape(){
 try{
  await screen.orientation?.lock?.('landscape')
 }catch{} // Some browsers only allow orientation lock in fullscreen.
}
async function updateWake(){
 if(!playing||document.hidden){wake?.release();wake=null;return}
 if(wake||!navigator.wakeLock)return
 try{
  const lock=await navigator.wakeLock.request('screen')
  if(!playing||document.hidden||wake){lock.release();return}
  wake=lock
  lock.onrelease=()=>{if(wake===lock)wake=null}
 }catch{}
}
function syncControls(){
 $('parents').hidden=playing||toddler
 $('touchPause').hidden=!playing||!touchPlay||toddler
 $('corners').hidden=!toddler||parentPanel.open
 $('tools').hidden=playing||toddler
 // Pause and fullscreen share a corner. Keep the release tap off fullscreen.
 $('full').style.visibility=touchPlay&&mode>=0?'hidden':''
 $('back').hidden=toddler
 $('switchGame').hidden=!toddler||mode<0
 $('toddler').textContent=toddler?'Turn off Toddler Mode':'Start Toddler Mode'
 updateWake()
}
function pauseGame(){
 if(!playing)return
 pause()
 if(document.pointerLockElement===canvas)document.exitPointerLock()
}
$('touchPause').onclick=pauseGame
$('touchPause').onpointerdown=e=>{
 if(e.pointerType==='touch'){e.preventDefault();pauseGame()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()})
window.addEventListener('pagehide',pauseGame)
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement&&touchPlay)pauseGame()
})
function clearTouch(){
 drag=null;contacts.clear()
 clearTimeout(holdTimer);holdTimer=0
 $('corners').classList.remove('holding')
}
function openParents(){
 clearTouch();pauseGame()
 // Let parents reach Android navigation even after opting into fullscreen.
 if(navigator.maxTouchPoints&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 parentPanel.showModal()
 syncControls()
}
$('parents').onclick=openParents
$('switchGame').onclick=()=>{
 parentPanel.close()
 $('back').click()
}
$('closeSettings').onclick=()=>parentPanel.close()
parentPanel.onclose=()=>{clearTouch();syncControls()}
$('toddler').onclick=()=>{
 toddler=!toddler
 if(toddler)enterLandscape()
 parentPanel.close();syncControls()
}
document.addEventListener('keydown',e=>{
 if(toddler&&e.key==='Escape'&&!parentPanel.open&&!playing){e.preventDefault();openParents()}
})
function checkCorners(){
 const points=[...contacts.values()]
 const size=Math.min(82,innerHeight*.22,innerWidth*.23)
 const both=points.some(p=>p.x<size&&p.y<size)&&points.some(p=>p.x>w-size&&p.y<size)
 if(both&&!holdTimer){
  drag=null
  $('corners').classList.add('holding')
  holdTimer=setTimeout(openParents,3000)
 }else if(!both&&holdTimer){
  clearTimeout(holdTimer);holdTimer=0
  $('corners').classList.remove('holding')
 }
}
function contact(e){
 if(e.pointerType==='mouse'||parentPanel.open)return
 const id=e.pointerId,px=e.clientX,py=e.clientY
 if(e.type==='pointerup'||e.type==='pointercancel'){
  contacts.delete(id)
  if(drag?.id===id)drag=null
  checkCorners()
  return
 }
 if(e.type==='pointerdown'||contacts.has(id)){
  contacts.set(id,{x:px,y:py})
  if(toddler)checkCorners()
 }
 if(!playing||!touchPlay||holdTimer||e.target!==canvas)return
 if(e.type==='pointerdown'){
  e.preventDefault()
  canvas.setPointerCapture(id)
  if(mode===0){x=px/w;y=py/h;popAtAim()}
  else if(!drag)drag={id,px,py}
 }else if(drag?.id===id){
  x=clamp(x+(px-drag.px)/(w*.57))
  y=clamp(y+(py-drag.py)/(h*.68))
  drag.px=px;drag.py=py
 }
}
for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])document.addEventListener(type,contact,true)
syncControls()

// An installed app and a direct desktop file both use the same game code.
let installPrompt
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();installPrompt=e;$('install').hidden=false
})
$('install').onclick=async()=>{
 if(!installPrompt)return
 const prompt=installPrompt;installPrompt=null;$('install').hidden=true
 await prompt.prompt()
}
window.addEventListener('appinstalled',()=>{$('install').hidden=true})
async function offlineStatus(){
 const status=$('offline')
 if(location.protocol==='file:'){status.textContent='Local edition • Install from the HTTPS site';return}
 if(!('serviceWorker' in navigator)){status.textContent='Offline setup unavailable';return}
 status.textContent='Saving games for offline play…'
 try{
  const reg=await navigator.serviceWorker.register('./sw.js')
  const monitor=()=>{
   const worker=reg.installing
   if(!worker)return
   worker.addEventListener('statechange',()=>{
    if(worker.state==='installed'&&navigator.serviceWorker.controller)status.textContent='Update ready • Close and reopen to apply'
    if(worker.state==='redundant'&&!reg.active)status.textContent='Download failed • Reload while online'
   })
  }
  reg.addEventListener('updatefound',monitor);monitor()
  await navigator.serviceWorker.ready
  status.textContent=reg.waiting?'Update ready • Close and reopen to apply':'✓ Ready for offline play'
 }catch{status.textContent='Offline setup failed • Reload while online'}
}
offlineStatus()
