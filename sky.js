// Sky Flyer progression. A wave is cleared only if every active target is down.
let sky
const waveGoal=5
function setupSky(stage){
 sky={stage,waves:0,victory:null,laser:null}
 background(1)
 duckThreshold=stage?1:10
 powerThreshold=stage?15:25
 if(stage){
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
 if(sky.stage||sky.waves<waveGoal)return
 sky.victory={start:time,next:time,burst:0}
 combo=null;ringStreak=0;damage=0
 firing=false;burst=0
 for(const ring of objects)ring.m.visible=false
 for(const shot of rounds)shot.visible=false
 playRaceClip(crowd)
}
function updateVictory(dt){
 const v=sky.victory,t=time-v.start
 if(t>=4.5){
  crowd.pause()
  init(1)
  return
 }
 updateFalls(dt)
 exhaust(dt)
 hero.position.multiplyScalar(Math.exp(-dt*3))
 hero.rotation.set(0,0,.14*Math.sin(t*3))
 prop.rotation.z+=dt*27
 camera.position.set(hero.position.x*.79,hero.position.y*.78+1.25,7*Math.max(1,.77*h/w))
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
  badge('Stage 1 clear!',w/2,h*.26,Math.min(w*.098,h*.13),'center')
  badge('Next up: Eagle Ridge',w/2,h*.74,Math.min(w*.065,h*.075),'center')
  return
 }
 if(score>=duckThreshold)flightHud(size)
 if(sky.stage&&time<3.5){
  badge('Stage 2  \u2022  Eagle Ridge',w/2,h*.18,Math.min(w*.07,h*.08),'center')
 }
 if(armed){
  const label=sky.stage?'Eagle waves  '+sky.waves:'Waves  '+sky.waves+' / '+waveGoal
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
