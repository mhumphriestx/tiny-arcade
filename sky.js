// Sky Flyer progression. A wave is cleared only if every active target is down.
const rocketEngine=new Audio('rocket.wav')
rocketEngine.volume=.58
const rocketRoar=new Audio('rocket.wav')
rocketRoar.preservesPitch=false
rocketRoar.playbackRate=1.32
rocketRoar.volume=.38
function boostFlight(){
 sky.boostLevel=time<sky.boostUntil?2:1
 sky.boostUntil=time+2.5
 playRaceClip(rocketEngine)
 if(sky.boostLevel===2)playRaceClip(rocketRoar)
}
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
 rocketEngine.pause();rocketRoar.pause()
 sky={stage,thrust:0,boostLevel:0,boostUntil:0,waves:0,victory:null,laser:null}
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

// Reuse faceted ridges, each with a different outline and broken snow line.
function ridgeMesh(seed){
 const positions=[],colors=[]
 const faces=9+seed%4,slope=.51+.045*(seed%4)
 const rock=[0x435786,0x71559d,0x2b7584,0x5364a3,0x755979,0x365c79][seed]
 const layers=[[],[],[],[]]
 for(let i=0;i<faces;i++){
  const a=i*2*Math.PI/faces
  const ridge=.86+.14*Math.cos(i*7.3+seed)
  const snow=1.8+seed*.23+.85*(1+Math.sin(i*4.2+seed))
  for(const [j,depth] of [0,snow,6+Math.sin(i+seed),18].entries()){
   const r=depth*slope*ridge
   layers[j].push([r*Math.cos(a)+depth*.085*Math.sin(seed*3),-depth,r*Math.sin(a)])
  }
 }
 function triangle(a,b,c,color,light){
  const shade=new T.Color(color).multiplyScalar(light)
  for(const v of [a,b,c]){positions.push(...v);colors.push(shade.r,shade.g,shade.b)}
 }
 for(let i=0;i<faces;i++)for(let j=0;j<3;j++){
  const k=(i+1)%faces,top=layers[j],base=layers[j+1]
  const light=.94+.37*Math.cos(i*2*Math.PI/faces+1.2)
  const paint=j?rock:0xf0fcff
  triangle(top[i],base[i],base[k],paint,light)
  if(j)triangle(top[i],base[k],top[k],paint,light*1.22)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return {geo,slope}
}
const ridges=Array.from({length:6},(_,i)=>ridgeMesh(i))
const ridgePaint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
function mountain(){
 const m=group()
 m.face=new T.Mesh(ridges[0].geo,ridgePaint)
 m.spur=new T.Mesh(ridges[0].geo,ridgePaint)
 m.add(m.face,m.spur)
 return m
}
function makeBoostRing(){
 const m=group()
 shape(m,hoop,0x1348ed,0,0,0,2.55,2.55,2.55,true)
 shape(m,hoop,0x30eaff,0,0,.16,2.44,2.44,1.7,true)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  ball(m,white,2.55*Math.sin(a),2.55*Math.cos(a),.09,.13)
 }
 for(const y of [-.37,.37])for(const side of [-1,1]){
  box(m,0x0561f5,side*.4,y,0,1.11,.35,.15,true).rotation.z=-side*.59
  box(m,0x88ffff,side*.4,y,.1,1,.15,.08,true).rotation.z=-side*.59
 }
 return m
}
function placePass(ring){
 if(!ring.peaks){
  ring.peaks=[mountain(),mountain(),mountain()]
  ring.blue=makeBoostRing()
 }
 ring.blue.visible=false
 ring.paired=false
 for(const [j,peak] of ring.peaks.entries()){
  const ridge=ridges[(ring.i*5+j*2+Math.floor(ring.i/6))%ridges.length]
  peak.face.geometry=ridge.geo
  peak.slope=ridge.slope
  // Side spires sit outside the flight corridor.
  const pattern=(ring.i+j*2)%4
  peak.spur.visible=j<2&&pattern!==0
  peak.spur.geometry=ridge.geo
  peak.spur.scale.set(.68,pattern===1?.78:1,.77)
  peak.spur.position.set((j?1:-1)*(1.9+pattern*.63),[0,-1.6,.82,-.6][pattern],-1.4)
 }
 const i=ring.i,climb=i%3===2
 ring.tx=i===0?0:climb?between(-1.3,1.3):(i%3===1?1:-1)*between(2.7,4.1)
 ring.ty=climb?between(2,2.95):i?between(-1.6,.75):0
 ring.struck=false
 for(let j=0;j<2;j++){
  const side=j?1:-1
  ring.peaks[j].position.set(ring.tx+side*5.7,ring.ty+between(2.4,4.7),0)
 }
 ring.peaks[2].scale.x=1
 ring.peaks[2].visible=climb
 ring.peaks[2].position.set(ring.tx,ring.ty-3.25,0)
}
function updatePass(ring){
 // Unlock the very next pass, including rings already in the approach.
 if(score>=5&&ring.z>0&&ring.m.visible&&!ring.paired){
  ring.paired=true
  ring.pairStart=time
  // Keep both approaches inside steering range and leave space between
  // the edge of each hoop and the slope of the dividing summit.
  const side=ring.i%2?1:-1
  const high=ring.i%4<2?1:-1
  const gap=between(4.75,5.15)
  ring.original={x:ring.tx,y:ring.ty}
  ring.goldX=-side*gap
  ring.goldY=-high*between(1.05,1.85)
  ring.blue.position.set(side*gap,high*between(1.05,1.85),-ring.z)
  ring.blue.visible=true
  ring.peaks[2].visible=true
 }
 if(ring.paired){
  const grow=smoothStep((time-ring.pairStart)/.45)
  const {x,y}=ring.original
  ring.tx=x+(ring.goldX-x)*grow
  ring.ty=y+(ring.goldY-y)*grow
  ring.blue.position.z=-ring.z
  ring.blue.scale.setScalar(grow)
  for(let j=0;j<2;j++){
   const side=j?1:-1
   const outer=ring.peaks[j].position
   outer.x=x*(1-grow)+side*(5.7+Math.abs(ring.goldX)*grow)
   outer.y=3.5+side*.55*Math.sin(ring.i)
  }
  const divider=ring.peaks[2]
  divider.position.set(x*(1-grow),(y-3.25)*(1-grow)+2.35*grow,-ring.z)
  divider.scale.x=.73
 }
 const p=hero.position
 for(const peak of ring.peaks){
  if(!peak.visible)continue
  peak.position.z=-ring.z
  if(!ring.m.visible||ring.struck||ring.z<-.6)continue
  const below=peak.position.y-p.y
  if(below<-.36)continue
  const radius=Math.max(0,below)*peak.slope
  if(Math.hypot(Math.max(0,Math.abs(p.x-peak.position.x)-.94)/peak.scale.x,ring.z)>radius+.18)continue
  ring.struck=true
  impact=time
  damage=Math.min(repairs,damage+1)
  crash()
 }
}

function flightSpeed(dt){
 if(sky.stage!==2)return 9
 const target=clamp((sky.boostUntil-time)*4)*(sky.boostLevel===2?1.5:1)
 sky.thrust+=(target-sky.thrust)*(1-Math.exp(-dt*9))
 if(sky.thrust<.002&&!target)sky.thrust=sky.boostLevel=0
 const fov=55+sky.thrust*12
 if(camera.fov!==fov){
  camera.fov=fov
  camera.updateProjectionMatrix()
 }
 return 9+sky.thrust*5.4
}
function drawFlightBoost(){
 const power=clamp(sky.thrust),extra=clamp((sky.thrust-1)*2),span=Math.min(w,h)
 const hot=sky.boostLevel===2
 ctx.save()
 ctx.translate(w*.5,h*.48)
 for(let i=0;i<(hot?58:38);i++){
  const a=i*2.4,t=(time*(hot?2.5:1.8)+i*.618)%1
  const dx=Math.cos(a)*w,dy=Math.sin(a)*h,r=.24+.37*t*t
  ctx.globalAlpha=power*Math.sin(t*Math.PI)*.82
  line([dx*r,dy*r,dx*(r+.11*t),dy*(r+.11*t)],i%2?(hot?'#ffaf35':'#60eaff'):'white',span*.008*t)
 }
 ctx.restore()
 // Project the jet plumes from the lower wings, including the combo roll.
 for(const side of [-1,1]){
  const point=new T.Vector3(side*1.35,-.23,.06).applyMatrix4(hero.matrixWorld).project(camera)
  const a=w*(1+point.x)/2,b=h*(1-point.y)/2
  point.set(side*1.35,-.23,3.2).applyMatrix4(hero.matrixWorld).project(camera)
  const dx=w*(1+point.x)/2-a,dy=h*(1-point.y)/2-b
  ctx.save()
  ctx.translate(a,b);ctx.rotate(Math.atan2(dy,dx))
  const length=span*.215*power*(1+.65*extra)*(1+.09*Math.sin(time*40+side))
  ctx.globalAlpha=power
  ctx.shadowColor=hot?'#ff5300':'#00bdff';ctx.shadowBlur=span*.035
  for(const [scale,color] of [[1,hot?'#fd183d':'#135bff'],[.84,hot?'#ff5000':'#00faff'],[.65,hot?'#ffac16':'#ff7217'],[.5,'#ffe137'],[.33,'white']]){
   const r=span*.024*scale*(1+.55*extra),l=length*scale
   ctx.fillStyle=color;ctx.beginPath()
   ctx.moveTo(0,-r);ctx.quadraticCurveTo(l*.38,-1.45*r,l,0)
   ctx.quadraticCurveTo(l*.38,r*1.45,0,r);ctx.quadraticCurveTo(-r,0,0,-r);ctx.fill()
  }
  ctx.restore()
 }
 ctx.save()
 ctx.globalAlpha=power
 badge(hot?'Super Turbo!':'Turbo!',w/2,h*.76,span*.075,'center')
 ctx.restore()
}
