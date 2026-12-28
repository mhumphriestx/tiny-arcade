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
 $('sensorInfo').textContent=enable?'Hold steady at the start of each flight or drive to set the center.':'Drag to steer in Sky Flyer, Turbo Dash and Dune Buggy.'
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
 const active=playing&&touchPlay&&tiltEnabled&&(mode===1||mode===2||mode===4)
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
 const pitch=offset(tiltSample.pitch-level.pitch)
 y+=(.5+(mode===1?-pitch:pitch)-y)*follow
}
function tiltHint(){
 if(!tiltListening)return ''
 if(!level)return performance.now()-tiltStarted<1300?'Hold steady to center':'No tilt signal • Drag to steer'
 return mode===1?'Tilt back to climb • Drag to steer':'Tilt to steer • Tip forward for speed'
}

// Bottom-edge instruments use the same normalized axes as touch, mouse and tilt.
function steeringWheel(turn){
 const scale=Math.min(h/460,w/580)
 ctx.save()
 ctx.translate(w/2,h+86*scale)
 ctx.scale(scale,scale)
 ctx.rotate(turn*.86)
 function rim(radius,width,color,from=-Math.PI,to=Math.PI){
  ctx.strokeStyle=color;ctx.lineWidth=width
  ctx.beginPath();ctx.arc(0,0,radius,from-Math.PI/2,to-Math.PI/2);ctx.stroke()
 }
 ctx.lineCap='butt'
 rim(128,32,'#10132c')
 rim(128,26,'#343b5a')
 rim(125,17,'#21233d')
 rim(138,2.5,'#7983a6')
 rim(117,2,'#0b1027')
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1)
  rim(128,25,'#d64616',.66,1.68)
  rim(132,15,'#ff811a',.66,1.68)
  rim(138,3,'#ffce48',.66,1.68)
  for(const offset of [.6,1.71])rim(128,25,'#f8fbff',offset,offset+.035)
  for(let i=0;i<7;i++)rim(121,1.8,'#8998b0',i*.076+.07,i*.076+.11)
  for(let i=0;i<6;i++)rim(128,20,'#a73721',i*.12+.83,i*.12+.846)
  ctx.restore()
 }
 rim(128,27,'#ffd422',-.085,.085)
 rim(137,3,'#fff5b1',-.085,.085)
 ctx.restore()
}
function flightStick(roll,pitch){
 const scale=Math.min(h/460,w/420)
 const pressed=armed&&time<nextShot-.04
 ctx.save()
 ctx.translate(w/2,h)
 ctx.scale(scale,scale)
 ctx.translate(roll*54,-40-pitch*13)
 ctx.rotate(roll*.32)
 function panel(shape,color){
  ctx.fillStyle=color;ctx.fill(new Path2D(shape))
 }
 // Rounded rubber grip with a brass collar, thumb rest and trigger.
 line([0,0,-roll*28,96],'#151934',33)
 line([0,0,-roll*28,96],'#404c6c',25)
 panel('M-20 33 L-28 5 Q-31 -21 -12 -24 L12 -24 Q26 -23 28 -9 L31 6 L20 33Z','#12182f')
 panel('M-16 29 L-24 3 Q-26 -18 -11 -20 L10 -20 Q23 -18 23 -7 L26 5 L16 29Z','#55678b')
 panel('M-14 25 L-21 3 Q-23 -13 -9 -15 L11 -15 Q20 -14 21 -4 L22 5 L13 25Z','#272e4e')
 line([-16,26,15,26],'#e48417',8)
 line([-16,24,15,24],'#ffcf47',5)
 oval(ctx,-6,0,14,14,'#111830')
 oval(ctx,-6,0,11,11,pressed?'#ffcb18':'#ae203d')
 oval(ctx,-6,pressed?0:-3,10,9,pressed?'#fffbaf':'#ff3452')
 oval(ctx,-9,-7,4,2,'#ffbbb0',-.42)
 for(let i=0;i<3;i++)line([11,6-i*6,16,6-i*6],armed?'#43ffbb':'#91a8c7',3)
 ctx.restore()
}
