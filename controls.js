// Parents choose sensors independently of sound. Dragging always has priority.
function preference(key,fallback){
 try{return localStorage.getItem('tiny-arcade-'+key)??fallback}catch{return fallback}
}
function remember(key,value){
 try{localStorage.setItem('tiny-arcade-'+key,value)}catch{}
}
const tiltButton=$('tilt'),buzzButton=$('buzz')
const motion=window.DeviceOrientationEvent
let tiltEnabled=!!motion&&preference('tilt','off')==='on'
let buzzEnabled=!!navigator.vibrate&&preference('buzz','on')==='on'
let level=null,tiltSample=null,tiltStarted=0,tiltListening=false
function sensorButtons(){
 for(const [button,title,available,on] of [[tiltButton,'Tilt',motion,tiltEnabled],[buzzButton,'Vibration',navigator.vibrate,buzzEnabled]]){
  button.disabled=!available
  button.textContent=title+' '+(!available?'unavailable':on?'on':'off')
  button.setAttribute('aria-pressed',String(on))
 }
}
sensorButtons()
function vibrateHit(ms){
 if(buzzEnabled&&playing&&touchPlay&&!document.hidden)navigator.vibrate(ms)
}
buzzButton.onclick=()=>{
 buzzEnabled=!buzzEnabled
 remember('buzz',buzzEnabled?'on':'off')
 navigator.vibrate(buzzEnabled?25:0)
 sensorButtons()
}
tiltButton.onclick=async()=>{
 const enable=!tiltEnabled
 if(enable&&typeof motion.requestPermission==='function'){
  try{
   if(await motion.requestPermission()!=='granted')throw Error()
  }catch{
   $('sensorInfo').textContent='Motion access unavailable. Drag to steer.'
   return
  }
 }
 tiltEnabled=enable
 remember('tilt',enable?'on':'off')
 sensorButtons()
 $('sensorInfo').textContent=enable?'Hold steady at the start of each flight or race to set the center.':'Drag to steer in Sky Flyer and Turbo Dash.'
}
function centerTilt(){
 level=tiltSample=null
 tiltStarted=performance.now()
}
function readTilt(e){
 if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return
 // Project gravity onto screen axes, including reverse landscape.
 const rad=Math.PI/180,b=e.beta*rad,g=e.gamma*rad
 const angle=(screen.orientation?.angle??window.orientation??0)*rad
 const right=Math.sin(g)*Math.cos(b),down=Math.sin(b),normal=Math.cos(b)*Math.cos(g)
 const roll=Math.asin(clamp(right*Math.cos(angle)+down*Math.sin(angle),-1,1))
 const pitch=Math.atan2(down*Math.cos(angle)-right*Math.sin(angle),normal)
 tiltSample={roll,pitch}
 if(!level)level=tiltSample
}
function trackTilt(){
 const active=playing&&touchPlay&&tiltEnabled&&(mode===1||mode===2)
 if(active===tiltListening)return
 tiltListening=active
 centerTilt()
 if(active)window.addEventListener('deviceorientation',readTilt)
 else window.removeEventListener('deviceorientation',readTilt)
}
screen.orientation?.addEventListener?.('change',centerTilt)
function steerByTilt(dt){
 if(!tiltListening||!level||drag||holdTimer)return
 const offset=a=>{
  const degrees=Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI
  return Math.sign(degrees)*clamp((Math.abs(degrees)-3)/19)*.5
 }
 const follow=1-Math.exp(-8*dt)
 x+=(.5+offset(tiltSample.roll-level.roll)-x)*follow
 y+=(.5+offset(tiltSample.pitch-level.pitch)-y)*follow
}
function tiltHint(){
 if(!tiltListening)return ''
 if(!level)return performance.now()-tiltStarted<1300?'Hold steady to center':'No tilt signal • Drag to steer'
 return mode===1?'Tilt to fly • Drag to steer':'Tilt to steer • Tip forward for speed'
}
