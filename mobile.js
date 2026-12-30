let touchPlay=false,toddler=false,drag=null,holdTimer=0,wake=null
const parentPanel=$('settings'),contacts=new Map()
const gameHint=()=>tiltHint()||(touchPlay?['Tap a balloon to launch!','Drag to fly through the rings!','Drag to steer • Up for speed','Tap a color, then drag to draw!','Drag to steer • Up for speed!','Tap or slide across the keys!'][mode]:instructions[mode])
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
 trackTilt()
 palette.hidden=!playing||mode!==3
 for(const button of palette.children)button.classList.remove('aimed')
 $('clearPaper').hidden=!playing||mode!==3
 $('clearPaper').classList.remove('aimed')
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
 if(mode===4)x=.5
 endStroke();drag=null;contacts.clear()
 clearTimeout(holdTimer);holdTimer=0
 $('corners').classList.remove('holding')
}
function openParents(){
 clearTouch();pauseGame()
 // Let parents reach Android navigation even after opting into fullscreen.
 if(navigator.maxTouchPoints&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 parentPanel.showModal()
 checkForUpdates(false)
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
 if(!toddler)return
 const points=[...contacts.values()]
 const size=Math.min(76,h*.19,w*.2)
 const left=points.find(p=>p.x<size&&p.y<size)
 const right=points.find(p=>p.x>w-size&&p.y<size)
 const both=left&&right&&Math.abs(left.down-right.down)<850
 if(both&&!holdTimer){
  endStroke();drag=null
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
  endStroke(id)
  if(mode===5)piano.release(id)
  if(drag?.id===id){drag=null;if(mode===4)x=.5}
  checkCorners()
  return
 }
 const down=e.type==='pointerdown'
 if(down){
  // A grip stays ignored even if the finger slides inwards. Active
  // strokes can still reach the edges, and the parent gesture sees all fingers.
  const side=Math.min(40,w*.045),top=Math.min(18,h*.04)
  const grip=e.pointerType==='touch'&&(px<side||px>w-side||py<top||py>h-top||
   (toddler&&py<52&&(px<52||px>w-52)))
  contacts.set(id,{down:e.timeStamp,x:px,y:py,startX:px,startY:py,grip})
 }
 const point=contacts.get(id)
 if(!point)return
 point.x=px;point.y=py
 checkCorners()
 if(!playing||!touchPlay||holdTimer||point.grip||e.target!==canvas)return
 if(down){
  e.preventDefault()
  canvas.setPointerCapture(id)
  if(mode===0){x=px/w;y=py/h;launchShot()}
  else if(mode===3)startStroke(px,py,id)
 }else if(mode===3)drawTo(px,py,id)
 if(mode===5)piano.touch(id,px,py,down)
 else if(!down&&(mode===1||mode===2||mode===4)){
  // A stationary contact never owns steering.
  if(!drag&&Math.hypot(px-point.startX,py-point.startY)>4)drag={id,px:point.startX,py:point.startY}
  if(drag?.id!==id)return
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

const offline=$('offline'),updateStatus=$('updateStatus')
const checkButton=$('checkUpdate'),applyButton=$('applyUpdate')
$('version').textContent='Tiny Arcade v'+arcadeVersion
let registration,checking=false,applying=false,latestCheck=0,readyWorker,restartNeeded=false
const restartKey='tiny-arcade-restart'
try{
 const saved=sessionStorage.getItem(restartKey)
 sessionStorage.removeItem(restartKey)
 if(saved==='toddler'){toddler=true;syncControls()}
}catch{} // Storage can be disabled in a browser.

function updateMessage(text,busy=false){
 updateStatus.textContent=text
 checkButton.disabled=busy
}
function showReady(worker){
 if(applying)return
 readyWorker=worker
 checkButton.hidden=true
 applyButton.hidden=false
 const suffix=mode<0?'Restart to apply.':'Restart ends this game.'
 updateMessage('Update ready. '+suffix)
 const channel=new MessageChannel()
 channel.port1.onmessage=e=>{
  channel.port1.close()
  if(readyWorker===worker&&!applying)updateMessage('Version '+e.data+' ready. '+suffix)
 }
 worker.postMessage('VERSION',[channel.port2])
}
function monitorInstall(){
 const worker=registration.installing
 if(!worker)return
 if(registration.active)updateMessage('Downloading update...',true)
 worker.addEventListener('statechange',()=>{
  if(worker.state==='installed'&&registration.active)showReady(worker)
  if(worker.state==='redundant'&&!applying){
   if(!registration.active)offline.textContent='Download failed. Reopen online.'
   else if(!registration.waiting)updateMessage('Download failed. Try again online.')
  }
 })
}
async function checkForUpdates(manual){
 if(!registration||applying||restartNeeded)return
 if(registration.waiting){showReady(registration.waiting);return}
 if(registration.installing||checking||!registration.active)return
 if(!navigator.onLine){updateMessage('Offline. Connect to check for updates.');return}
 if(!manual&&Date.now()-latestCheck<60000)return
 checking=true
 updateMessage('Checking for updates...',true)
 try{
  await registration.update()
  if(registration.waiting)showReady(registration.waiting)
  else if(registration.installing)updateMessage('Downloading update...',true)
  else{
   latestCheck=Date.now()
   const stamp=new Date(latestCheck).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})
   updateMessage('Up to date. Checked at '+stamp+'.')
  }
 }catch{
  updateMessage('Could not check. Try again online.')
 }finally{checking=false}
}
checkButton.onclick=()=>checkForUpdates(true)
applyButton.onclick=()=>{
 if(applying)return
 if(!restartNeeded&&!registration.waiting){updateMessage('Close and reopen to finish updating.');return}
 try{sessionStorage.setItem(restartKey,toddler?'toddler':'menu')}
 catch{
  if(toddler){updateMessage('Turn off Toddler Mode before restarting.');return}
 }
 if(restartNeeded){location.reload();return}
 applying=true
 applyButton.disabled=true
 updateMessage('Restarting...',true)
 registration.waiting.postMessage('APPLY_UPDATE')
 setTimeout(()=>{
  applying=false
  applyButton.disabled=false
  try{sessionStorage.removeItem(restartKey)}catch{}
  updateMessage('Close and reopen to finish updating.')
 },10000)
}
async function offlineStatus(){
 if(location.protocol==='file:'){offline.textContent='Local edition. Updates require the hosted app.';return}
 if(!('serviceWorker' in navigator)){offline.textContent='Offline play and updates unavailable';return}
 offline.textContent='Saving games for offline play...'
 try{
  const sw=navigator.serviceWorker
  sw.addEventListener('controllerchange',()=>{
   if(applying){location.reload();return}
   if(!readyWorker)return
   restartNeeded=true
   updateMessage('Updated in another window. Restart to load.')
   applyButton.textContent='Restart arcade'
  })
  registration=await sw.register('./sw.js',{updateViaCache:'none'})
  registration.addEventListener('updatefound',monitorInstall)
  monitorInstall()
  await sw.ready
  offline.textContent='Ready for offline play'
  checkButton.hidden=!!readyWorker
  if(registration.waiting)showReady(registration.waiting)
  else if(parentPanel.open)checkForUpdates(false)
  window.addEventListener('online',()=>{if(parentPanel.open)checkForUpdates(true)})
  window.addEventListener('offline',()=>{latestCheck=0;if(parentPanel.open)checkForUpdates(false)})
 }catch{offline.textContent='Offline setup failed. Reopen online.'}
}
offlineStatus()
