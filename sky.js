// Sky Flyer progression. A wave is cleared only if every active target is down.
const eagleCall=new Audio('eagle.wav')
eagleCall.volume=.48
function screechEagle(){
 if(!eagleCall.paused&&eagleCall.currentTime<.35)return
 playRaceClip(eagleCall)
}
const flightNames=['Cloud Run','Eagle Ridge','Summit Pass']
let sky
const waveGoal=5
function setupSky(stage){
 sky={stage,waves:0,victory:null,laser:null}
 background(1)
 duckThreshold=stage===2?Infinity:stage?1:10
 powerThreshold=stage===2?Infinity:stage?15:25
 if(stage===1){
  const bolt=group()
  ball(bolt,0xff166e,0,0,0,.17,.17,1.12,true)
  ball(bolt,0xffed7e,0,0,.13,.11,.11,1.18,true)
  ball(bolt,white,0,0,.98,.21,.21,.25,true)
  bolt.visible=false
  sky.laser={bolt,velocity:new T.Vector3()}
 }
}
function checkWave(){
 if(flock.cleared||flock.hit||!flock.count)return
 if(!flock.members.slice(0,flock.count).every(member=>member.down))return
 flock.cleared=true
 sky.waves++
 if(sky.stage===2||sky.waves<waveGoal)return
 sky.victory={start:time,next:time,burst:0,from:hero.position.clone(),view:camera.position.clone()}
 if(sky.laser)sky.laser.bolt.visible=false
 rainbowTrails.reset()
 combo=null;ringStreak=0;damage=0
 firing=false;burst=0
 for(const ring of objects)ring.m.visible=false
 for(const shot of rounds)shot.visible=false
 playRaceClip(crowd)
}
function updateVictory(dt){
 const v=sky.victory,t=time-v.start
 if(t>=6){
  crowd.pause()
  init(sky.stage+1)
  return
 }
 updateFalls(dt)
 exhaust(dt)
 // The plane follows two vertical circles, viewed from a three-quarter angle.
 const enter=smoothStep(t/.8),exit=smoothStep((t-5.2)/.8)
 const angle=4*Math.PI*clamp((t-.8)/4.4)
 const radius=2.18,forward=radius*Math.sin(angle),yaw=-1.04
 hero.position.set(-Math.sin(yaw)*forward,-radius*Math.cos(angle),-Math.cos(yaw)*forward)
 hero.position.lerp(v.from,1-enter)
 hero.rotation.set(angle,yaw*enter*(1-exit),0,'YXZ')
 prop.rotation.z+=dt*32
 camera.position.set(0,.3,10.6*Math.max(1,.82*h/w)).lerp(v.view,1-enter)
 if(t>5.4)return
 if(time<v.next)return
 v.next=time+.38
 const n=v.burst++
 const a=w*(n%2?between(.64,.86):between(.14,.36)),b=h*between(.27,.61)
 const colors=['#ff367a','#ffcc15','#28fff3','#ac55ff','#ff812b']
 for(let i=0;i<58;i++){
  const angle=i*2.4,speed=Math.min(w,h)*(i%3 ? .48:.27)
  particles.push({a,b,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-h*.18,
   life:between(.66,1.05),c:i%5?colors[n%colors.length]:'#fff',spark:true})
 }
 beep(420+n%4*115,1350,.24)
}
function skyHud(size){
 if(sky.victory){
  badge('Stage '+(sky.stage+1)+' clear!',w/2,h*.15,Math.min(w*.098,h*.13),'center')
  badge('Next up: '+flightNames[sky.stage+1],w/2,h*.88,Math.min(w*.065,h*.075),'center')
  return
 }
 if(sky.stage===2||score>=duckThreshold)flightHud(size)
 if(sky.stage&&time<3.5){
  badge('Stage '+(sky.stage+1)+'  \u2022  '+flightNames[sky.stage],w/2,h*.18,Math.min(w*.07,h*.08),'center')
 }
 if(armed){
  const label='Waves  '+sky.waves+' / '+waveGoal
  badge(label,20,h-32,size*.8)
  if(sky.stage&&time-armedAt<5)badge('Dodge the lasers!',w/2,h*.24,size,'center')
 }
}

function makeEagle(laser){
 const body=group(),wings=[]
 body.visible=false
 const coat=laser?0x8326e9:0x753816,tip=laser?0x41147c:0x3d2120
 const head=laser?0xf77aff:white
 ball(body,coat,0,0,-.12,.57,.54,.96)
 ball(body,head,0,.32,.52,.56,.53,.54)
 ball(body,head,0,-.08,.42,.49,.39,.45)
 for(const s of [-1,1]){
  const wing=group(body)
  wing.position.set(s*.42,.15,0)
  wings.push(wing)
  ball(wing,coat,s*.57,.06,0,.8,.2,.49)
  for(let i=0;i<4;i++){
   const feather=ball(wing,tip,s*(1.13-i*.11),.13-i*.06,.26-i*.23,.59,.092,.135)
   feather.rotation.y=s*(.13+i*.13)
  }
  ball(body,white,s*.21,.42,.966,.17,.195,.095)
  ball(body,navy,s*.185,.41,1.045,.088,.125,.044)
  ball(body,white,s*.18-.02,.46,1.09,.031)
  ball(body,tip,s*.23,.61,.98,.21,.047,.06).rotation.z=s*.24
  ball(body,0xffab10,s*.26,-.45,.25,.15,.105,.29)
  if(laser)ball(body,0xff165c,s*.45,.12,.71,.105,.11,.12,true)
 }
 ball(body,0xffbd0d,0,.23,1.1,.19,.135,.29)
 ball(body,0xff8b12,0,.14,1.3,.105,.145,.105)
 body.scale.setScalar(1.16)
 return {body,wings}
}
// One aimed shot per formation. It keeps its original heading so a turn
// after the launch is enough to dodge it, even with touch auto-fire.
function fireLaser(body){
 flock.fired=true
 const {bolt,velocity}=sky.laser
 bolt.visible=true
 bolt.position.copy(body.position)
 velocity.subVectors(hero.position,bolt.position).normalize().multiplyScalar(23)
 bolt.lookAt(hero.position)
 beep(1550,235,.36)
}
function updateLaser(dt){
 const {bolt,velocity}=sky.laser
 if(!bolt.visible)return
 const z=bolt.position.z
 bolt.position.addScaledVector(velocity,dt)
 if(bolt.position.z<0)return
 bolt.visible=false
 const fraction=-z/velocity.z
 const dx=bolt.position.x-velocity.x*(dt-fraction)-hero.position.x
 const dy=bolt.position.y-velocity.y*(dt-fraction)-hero.position.y
 if(Math.hypot(dx/1.05,dy/.72)<1){
  impact=time
  damage=Math.min(repairs,damage+1)
  crash()
 }
}

function drawLaser(){
 const {bolt,velocity}=sky.laser
 const tip=bolt.position.clone().project(camera)
 const tail=bolt.position.clone().addScaledVector(velocity,-.34).project(camera)
 const a=w*(1+tip.x)/2,b=h*(1-tip.y)/2
 const r=Math.min(w,h)*(.022+.025*clamp(1+bolt.position.z/32))
 const beam=[w*(1+tail.x)/2,h*(1-tail.y)/2,a,b]
 ctx.save()
 ctx.shadowColor='#ff0256';ctx.shadowBlur=r
 line(beam,'#e90064',r*.95)
 line(beam,'#fff39e',r*.36)
 oval(ctx,a,b,r*.51,r*.51,'#fff')
 ctx.shadowBlur=0
 ctx.beginPath();ctx.arc(a,b,r*1.24,0,Math.PI*2)
 ctx.strokeStyle='#ff164c';ctx.lineWidth=r*.23;ctx.stroke()
 ctx.restore()
}
function drawRidge(c,w,h){
 c.save()
 c.scale(w,h)
 function face(color,...points){
  c.fillStyle=color;c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fill()
 }
 for(let i=0;i<=10;i++){
  const x=i*.11-.04,y=.34+.16*Math.sin(i*8)**2,d=.15,base=.83
  face('#846bc6',[x-d,base],[x,y],[x+d,base])
  face('#585ab4',[x,y],[x+d,base],[x-.025,base])
  const cap=y+(base-y)*.32
  face('#ffefe5',[x-d*.32,cap],[x,y],[x+d*.32,cap],[x+.018,cap-.032],[x,cap+.016],[x-.016,cap-.036])
 }
 c.restore()
}

function smoothStep(value){
 const n=clamp(value)
 return n*n*(3-2*n)
}
function cloudTransition(){
 const fade=sky.victory?smoothStep((time-sky.victory.start-5.24)/.76)
  :sky.stage?1-smoothStep(time/.74):0
 if(!fade)return
 ctx.save()
 ctx.fillStyle='#eefcff'
 ctx.globalAlpha=fade*.65
 ctx.fillRect(0,0,w,h)
 ctx.globalAlpha=1
 for(const side of [-1,1])for(let i=0;i<=9;i++){
  const r=h*(.18+.045*Math.cos(i*4))
  const edge=fade*(w*.53+r)-r
  oval(ctx,side<0?edge:w-edge,h*i/9,r,r,'#eefcff')
  ctx.fillRect(side<0?0:w-edge,h*(i-1)/9,Math.max(0,edge),h*2/9)
 }
 ctx.restore()
}

// Each pass travels with its ring. The tapered peaks use the same slope
// for the snow, rock faces and flight clearance calculation.
const peakShape=new T.ConeGeometry(1,1,9)
function mountain(){
 const m=group()
 shape(m,peakShape,0x435286,0,-8,0,9.6,16,9.6)
 shape(m,peakShape,0xe8fbff,0,-1.67,0,2.04,3.4,2.04)
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5
  shape(m,peakShape,i%2?0x5265a0:0x6882ad,Math.sin(a)*3.4,-10,Math.cos(a)*3.4,4.8,13,4.8)
 }
 return m
}
function placePass(ring){
 if(!ring.peaks)ring.peaks=[mountain(),mountain(),mountain()]
 const i=ring.i,climb=i%3===2
 ring.tx=i===0?0:climb?between(-1.3,1.3):(i%3===1?1:-1)*between(2.7,4.1)
 ring.ty=climb?between(2,2.95):i?between(-1.6,.75):0
 ring.struck=false
 for(let j=0;j<2;j++){
  const side=j?1:-1
  ring.peaks[j].position.set(ring.tx+side*5.5,ring.ty+between(2.6,4),0)
 }
 ring.peaks[2].visible=climb
 ring.peaks[2].position.set(ring.tx,ring.ty-3.25,0)
}
function updatePass(ring){
 const p=hero.position
 for(const peak of ring.peaks){
  if(!peak.visible)continue
  peak.position.z=-ring.z
  if(!ring.m.visible||ring.struck||ring.z<-.6)continue
  const below=peak.position.y-p.y
  if(below<-.36)continue
  const radius=Math.max(0,below)*.6
  if(Math.hypot(Math.max(0,Math.abs(p.x-peak.position.x)-.94),ring.z)>radius+.18)continue
  ring.struck=true
  impact=time
  damage=Math.min(repairs,damage+1)
  crash()
 }
}
