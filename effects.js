// Short, locally generated arcade effects.
function impactSound(explosion){
 if(!audio||muted)return
 const rate=audio.sampleRate
 const buffer=audio.createBuffer(1,Math.ceil(rate*(explosion ? .8:.27)),rate)
 const samples=buffer.getChannelData(0)
 let rumble=0
 for(let i=0;i<samples.length;i++){
  const t=i/rate,noise=Math.random()*2-1
  rumble+=(noise-rumble)*(1-Math.exp(-(explosion?2200:5000)/rate))
  const low=Math.sin(2*Math.PI*(50*t+3*(1-Math.exp(-27*t))))
  samples[i]=Math.min(1,t*230)*(explosion
   ? Math.exp(-t*5)*(.56*rumble+.16*low+.065*noise*Math.exp(-t*22))
   : Math.exp(-t*15)*(.26*rumble+.18*low)+.26*noise*Math.exp(-t*84))
 }
 const source=audio.createBufferSource()
 source.buffer=buffer;source.connect(audio.destination);source.start()
}
let boostBuffer,boostSource
function stopBoostSound(){
 if(!boostSource)return
 boostSource.stop()
 boostSource=null
}
function boostSound(level=race.boostLevel){
 if(!audio||muted)return
 stopBoostSound()
 if(!boostBuffer){
  const rate=audio.sampleRate
  boostBuffer=audio.createBuffer(1,Math.ceil(rate*1.25),rate)
  const data=boostBuffer.getChannelData(0)
  let phase=0,air=0,low=0
  for(let i=0;i<data.length;i++){
   const t=i/rate,rise=1-Math.exp(-5*t)
   const noise=Math.random()*2-1
   air+=(noise-air)*(1-Math.exp(-(3500+14000*rise)/rate))
   low+=(air-low)*(1-Math.exp(-950/rate))
   phase+=Math.PI*2*(74+242*rise)/rate
   const rev=Math.sin(phase)+.52*Math.sin(phase*2)+.26*Math.sin(phase*3.01)
   const rush=(air-low)*.31*Math.exp(-2.9*t)
   const envelope=Math.min(1,t*35)*Math.max(0,1-t/1.25)
   data[i]=envelope*(rush+.104*rev*Math.exp(-1.9*t)+.045*Math.sin(phase*3.97)*rise)
  }
 }
 const source=audio.createBufferSource()
 source.buffer=boostBuffer
 if(level===2)source.playbackRate.value=1.24
 source.connect(audio.destination)
 source.onended=()=>{if(boostSource===source)boostSource=null}
 boostSource=source
 source.start()
}
function coinChime(pitch=1){
 if(!audio||muted)return
 for(const [index,hz] of [880,1320,1760].entries()){
  const start=audio.currentTime+index*.062
  const bell=audio.createOscillator(),amp=audio.createGain()
  bell.type='triangle';bell.frequency.value=hz*pitch
  amp.gain.setValueAtTime(.001,start)
  amp.gain.linearRampToValueAtTime(.09,start+.006)
  amp.gain.exponentialRampToValueAtTime(.0001,start+.32)
  bell.connect(amp).connect(audio.destination)
  bell.start(start);bell.stop(start+.33)
 }
}

// Falling copies keep their own smoke trails when a new wave arrives.
const falling=[],cloudlets=[]
function prepareFalls(){
 for(const fall of falling)fall.body.visible=false
 for(const puff of cloudlets)puff.visible=false
}
function spiralDown(enemy){
 vibrateHit(36)
 impactSound(true)
 let fall=falling.find(f=>!f.body.visible)
 if(!fall){
  fall=plane(true)
  ball(fall.body,0xff8022,0,.2,-1.14,.62,.58,.74,true)
  falling.push(fall)
 }
 scene.add(fall.body)
 fall.body.visible=true
 fall.start=enemy.body.position.clone()
 fall.body.position.copy(fall.start)
 fall.turn=fall.start.x>0?1:-1
 fall.age=fall.lastPuff=0
}
function updateFalls(dt){
 for(const f of falling){
  if(!f.body.visible)continue
  const t=f.age+=dt,angle=t*6.4
  if(t>2.25){f.body.visible=false;continue}
  const radius=1.55*(1-Math.exp(-5*t))
  f.body.position.set(f.start.x+f.turn*radius*Math.sin(angle),
   f.start.y-1.2*t-4.6*t*t,f.start.z+Math.min(5,-f.start.z*.4)*t+radius*(Math.cos(angle)-1))
  f.body.rotation.set(-Math.atan(.6+1.9*t),Math.PI-f.turn*angle,f.turn*t*8,'YXZ')
  f.prop.rotation.z+=dt*11
  if(t-f.lastPuff<.045)continue
  f.lastPuff=t
  let puff=cloudlets.find(p=>!p.visible)
  if(!puff){
   puff=new THREE.Mesh(sphere,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}))
   cloudlets.push(puff)
  }
  scene.add(puff);puff.visible=true;puff.position.copy(f.body.position)
  puff.age=0;puff.material.color.setHex(Math.random()<.5?0x374159:0x636579)
 }
 for(const p of cloudlets){
  if(!p.visible)continue
  p.age+=dt
  p.position.y+=dt*.6
  p.scale.setScalar(.17+.52*p.age)
  p.material.opacity=.85*clamp(1-p.age/.87)
  if(p.age>.87)p.visible=false
 }
}

let race
const roadLength=240,coinSpacing=22,itemLookahead=154
function trackItem(kind){
 const m=group()
 m.visible=false
 if(kind==='obstacle'){
  const cone=group(m)
  box(cone,navy,0,.11,0,1.8,.2,1.5)
  for(const [y,r1,r2,height,color] of [[.53,.48,.77,.72,0xff4500],[1.06,.32,.48,.34,white],[1.52,.06,.32,.59,0xff4500]]){
   shape(cone,new THREE.CylinderGeometry(r1,r2,height,12),color,0,y,0,1)
  }
 }else{
  const ramp=kind==='ramp'
  const top=group(m)
  top.rotation.x=ramp ? .21:0;top.position.y=ramp ? .55:.07
  const edge=ramp?0xffda30:0x28fff4
  box(top,edge,0,0,0,3.55,.12,4.6,true)
  box(top,ramp?0xee4c18:0x075ac9,0,.08,0,3.25,.08,4.38,true)
  for(let i=-1;i<=1;i++)for(const s of [-1,1]){
   box(top,i===0?white:edge,s*.64,.15,i*1.27,1.6,.06,.36,true).rotation.y=-s*.52
  }
  if(ramp)for(let i=0;i<9;i++)box(m,0xbd311c,0,.05+i*.05,2-i*.5,3.4,.1+i*.1,.51)
 }
 return {m,kind,bounds:kind==='obstacle'?null:new THREE.Box3().setFromObject(m)}
}
const obstacleSounds=['cone','ice','rock','crab','wood'].map(name=>{
 const clip=new Audio('hit-'+name+'.wav')
 clip.volume=.62
 return clip
})
const crowd=new Audio('crowd.wav'),screech=new Audio('skid.wav')
crowd.volume=.86
screech.volume=.44
function playRaceClip(clip){
 if(muted||!playing)return
 clip.currentTime=0
 clip.play().catch(()=>{})
}

// Keep short tracks in road coordinates so they stay on the asphalt as it curves.
const rubber=new THREE.MeshBasicMaterial({color:0x170e25,transparent:true,opacity:.74,depthWrite:false})
const tread=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const marks=Array.from({length:48},()=>new THREE.Mesh(tread,rubber))
function updateSkid(dx){
 const s=race.skid
 for(const mark of marks){
  if(!mark.visible)continue
  mark.position.z=distance-mark.at
  if(mark.position.z>8)mark.visible=false
  else mark.position.x=mark.lateral-curve(distance)
 }
 // Steering error drives the car's sideways velocity. Use separate thresholds
 // to keep small corrections and holding a steady lane quiet.
 const grounded=!race.finish&&time>=race.slow&&time-race.jump>=1.05&&hero.position.y===0
 const sharp=grounded&&Math.abs(dx)>(s.active ? .54:1.45)
 if(!sharp){
  s.active=false
  s.last=null
  if(!grounded)screech.pause()
  return
 }
 if(!s.active&&time>=s.ready){
  playRaceClip(screech)
  s.ready=time+.85
 }
 s.active=true
 if(s.last&&distance-s.last.distance<.15)return
 const yaw=hero.rotation.y,cos=Math.cos(yaw),sin=Math.sin(yaw)
 const tires=[]
 for(const side of [-1,1]){
  const lateral=curve(distance)+hero.position.x+side*1.1*cos+1.38*sin
  const at=distance-1.38*cos+side*1.1*sin
  const prev=s.last?.tires[tires.length]
  tires.push({lateral,at})
  if(prev){
   const mark=marks[s.cursor++%marks.length]
   const across=lateral-prev.lateral,forward=at-prev.at
   mark.at=(prev.at+at)*.5
   mark.lateral=(prev.lateral+lateral)*.5
   mark.position.set(mark.lateral-curve(distance),.064,distance-mark.at)
   mark.rotation.y=-Math.atan2(across,forward)
   mark.scale.set(.33,1,Math.hypot(across,forward)+.05)
   mark.visible=true
  }
  if(time>=s.nextPuff)s.puffs.push({lateral,at,side,start:time})
 }
 if(time>=s.nextPuff)s.nextPuff=time+.032
 s.last={distance,tires}
}
function tireSmoke(){
 const s=race.skid
 if(!s.puffs.length)return
 s.puffs=s.puffs.filter(p=>time-p.start<.42)
 ctx.save()
 const point=new THREE.Vector3()
 for(const p of s.puffs){
  const age=time-p.start
  const z=distance-p.at
  if(z>camera.position.z-1)continue
  point.set(p.lateral-curve(distance)+p.side*(.18+age*1.6),.16+age*2.2,z).project(camera)
  const a=(1+point.x)*w/2,b=(1-point.y)*h/2,r=h*(.015+age*.19)
  ctx.globalAlpha=.55*(1-age/.42)
  oval(ctx,a,b,r,r*.78,'#ced5f5')
  oval(ctx,a+p.side*r*.42,b-r*.41,r*.74,r*.72,'#fff')
 }
 ctx.restore()
}

const items=[]
function prepareRace(){
 crowd.pause();screech.pause()
 for(const mark of marks)mark.visible=false
 scene.add(slipstream.mesh,...marks)
 slipstream.mesh.visible=false
 if(!items.length)for(const kind of ['boost','ramp','obstacle']){
  // Enough slots even when a level change schedules consecutive items of one kind.
  for(let i=0;i<5;i++)items.push(trackItem(kind))
 }
 for(const item of items){item.m.visible=false;scene.add(item.m)}
 race={coinStreak:0,skid:{active:false,ready:0,nextPuff:0,cursor:0,puffs:[],last:null},
  skill:0,next:0,serial:0,boost:0,boostLevel:0,boostView:0,slow:0,jump:-10,jumpRoll:0,notice:'',until:0,
  shadow:ball(scene,0x170f33,0,.055,0,1.59,.016,2.22,true)}
}
function raceLevel(){
 return Math.min(3,Math.floor(race.skill/2))
}
function performanceChange(delta){
 race.skill=clamp(race.skill+delta,0,7)
}
function collectCoin(){
 performanceChange(1)
 const count=++race.coinStreak
 coinChime(1+clamp(count-2,0,6)*.06)
 if(score===stageGoal){startFinish();return}
 if(count>=3){
  if(!combo)combo={start:time,glow:0}
  combo.count=count
  if(count%5===0)triggerBoost()
 }
}
function triggerBoost(){
 race.boostLevel=Math.min(2,race.boostLevel+1)
 race.slow=0;race.boost=time+2.6
 race.notice=race.boostLevel===2?'Super boost!':'Boost!'
 race.until=time+1.05
 boostSound()
}
function roadSpeed(){
 if(race.finish)return race.finish.speed
 return (18+(1-2*y)*4)*(time<race.slow ? .63:time<race.boost?(race.boostLevel===2?1.92:1.52):1)
}
function spawnItem(kind,slot,lane){
 const item=items.find(o=>o.kind===kind&&!o.m.visible)
 if(!item)return
 item.at=(slot+.5)*coinSpacing
 item.lane=lane
 item.onRamp=false
 item.m.scale.setScalar(1);item.m.visible=true;item.used=false
}
function placeItem(level){
 // Use gaps between coin lines. Schedule further apart at lower levels.
 const slot=Math.ceil((distance+itemLookahead)/coinSpacing-.5)
 const kind=level===1?'boost':level===2?['ramp','boost'][race.serial%2]:['obstacle','boost','ramp'][race.serial%3]
 spawnItem(kind,slot,kind==='obstacle'?[-3,0,3][Math.floor(Math.random()*3)]:coinLane(slot))
 // Schedule just after the preceding slot, keeping frame rounding from skipping a gap.
 race.next=(slot+.5+3-level)*coinSpacing-itemLookahead+.01
 race.serial++
}
// Project the exhaust along the car's local axis, including its pitch on ramps.
const tailpipe=new THREE.CylinderGeometry(1,1,1,6).rotateX(Math.PI/2)
function addTailpipes(body){
 for(const side of [-1,1]){
  shape(body,tailpipe,0xc4d4ff,side*.64,.32,2.015,.18,.16,.18)
  shape(body,tailpipe,0x191537,side*.64,.32,2.11,.144,.128,.015,true)
 }
}
function boostExhaust(){
 const remaining=race.boost-time
 if(remaining<=0)return
 const hot=race.boostLevel===2
 const strength=clamp(remaining*6)
 const point=new THREE.Vector3()
 for(const side of [-1,1]){
  const phase=time*36+side*1.8
  point.set(side*.64,.32,2.12).applyMatrix4(race.body.matrixWorld).project(camera)
  const a=(point.x+1)*w/2,b=(1-point.y)*h/2
  point.set(side*.64,.32,3.82).applyMatrix4(race.body.matrixWorld).project(camera)
  const dx=(point.x+1)*w/2-a,dy=(1-point.y)*h/2-b
  const length=clamp(Math.hypot(dx,dy),h*.10,h*.175)*strength*(hot?1.38:1)
  const radius=h*(hot ? .033:.026)
  ctx.save()
  ctx.translate(a,b)
  ctx.rotate(Math.atan2(dy,dx))
  ctx.globalAlpha=strength
  ctx.shadowColor=hot?'#ff4114':'#12ecff';ctx.shadowBlur=radius*1.6
  const flames=hot?[[1,'#ff1525'],[.83,'#ff6900'],[.61,'#ffce22'],[.37,'#ffffdf']]
   :[[1,'#285aff'],[.79,'#00eeff'],[.53,'#ffffdf']]
  for(const [scale,color] of flames){
   const r=radius*scale,l=length*scale*(1+.1*Math.sin(phase+scale*4))
   ctx.fillStyle=color
   ctx.beginPath()
   ctx.moveTo(0,-r)
   ctx.quadraticCurveTo(l*.38,-r*1.48,l,.22*r*Math.sin(phase))
   ctx.quadraticCurveTo(l*.38,r*1.5,0,r)
   ctx.quadraticCurveTo(-r,0,0,-r)
   ctx.fill()
  }
  ctx.shadowBlur=radius*.45
  for(let i=0;i<12;i++){
   const t=(time*3.4+i*.618)%1
   const offset=Math.sin(i*37+side)*radius*(.7+2*t)
   ctx.globalAlpha=(1-t)*strength
   line([t*length*1.5,offset,t*length*1.5+radius*.55,offset*1.16],i%3?(hot?'#ff8324':'#82ffff'):'#ffef9b',radius*.18)
  }
  ctx.restore()
 }
}
// One reusable mesh for all the luminous dashes. Bend each ribbon along
// the road and depth-test it against the car, coins and scenery.
function makeSlipstream(){
 const geometry=new THREE.BufferGeometry()
 const count=40,segments=5
 const position=new THREE.BufferAttribute(new Float32Array(count*(segments+1)*6),3)
 position.setUsage(THREE.DynamicDrawUsage)
 const colors=[],indices=[]
 for(let i=0;i<count;i++){
  for(let j=0;j<=segments;j++){
   const k=(i*(segments+1)+j)*2,fade=(1-j/segments)**1.5
   for(let edge=0;edge<2;edge++)colors.push(.36*fade,.94*fade,fade)
   if(j<segments)indices.push(k,k+1,k+2,k+1,k+3,k+2)
  }
 }
 geometry.setAttribute('position',position)
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
 const mesh=new THREE.Mesh(geometry,material)
 mesh.frustumCulled=false
 function update(road,strength){
  mesh.visible=strength>0
  if(!mesh.visible)return
  const hot=race.boostLevel===2
  material.color.setRGB(hot?3:1,hot ? .54:1,hot ? .083:1)
  material.opacity=Math.min(1,strength*.88)
  let vertex=0
  for(let i=0;i<count;i++){
   const side=i%2?1:-1
   const head=(i*13.717-distance%42+42)%42-7
   const lane=side*(i%4<2?5.52:1.7+3.42*((i*.618)%1))
   const length=(3.4+3.1*((i*.414)%1))*(hot?1.55:1)
   const width=(i%4<2 ? .12:.067)*clamp((31-head)/16)
   for(let j=0;j<=segments;j++){
    const z=head+length*j/segments
    const center=road(z)+lane
    const r=width*(1-.91*j/segments)
    position.setXYZ(vertex++,center-r,.082,-z)
    position.setXYZ(vertex++,center+r,.082,-z)
   }
  }
  position.needsUpdate=true
 }
 return {mesh,update}
}
const slipstream=makeSlipstream()
function boostCamera(dt,road){
 // A fast push into boost and a gentler recovery without camera shake.
 const target=clamp((race.boost-time)*4)*(race.boostLevel===2?1.27:1)
 const rate=target>race.boostView?12:6
 let amount=race.boostView+(target-race.boostView)*(1-Math.exp(-rate*dt))
 if(!target&&amount<.002)amount=0
 if(target&&Math.abs(amount-target)<.002)amount=target
 if(amount!==race.boostView){
  camera.fov=55+amount*10
  camera.updateProjectionMatrix()
  // Keep the painted skyline aligned with the road as the view widens.
  $('bg').style.transform=amount?'scaleY('+(1+amount*.28)+')':''
  race.boostView=amount
 }
 camera.position.y+=hero.position.y*.63-amount*.65
 camera.position.z-=amount*.38
 camera.rotation.x+=amount*.074
 slipstream.update(road,amount)
}
// Compare ground footprints in world space, including steering and road bends.
const carBox=new THREE.Box3(),tileBox=new THREE.Box3()
function touchesTile(item){
 hero.updateMatrix()
 item.m.updateMatrix()
 carBox.copy(race.carBounds).applyMatrix4(hero.matrix)
 tileBox.copy(item.bounds).applyMatrix4(item.m.matrix)
 return carBox.min.x<=tileBox.max.x&&carBox.max.x>=tileBox.min.x&&
        carBox.min.z<=tileBox.max.z&&carBox.max.z>=tileBox.min.z
}
function drive(dt,speed,road){
 // Allow a short coast between pads for slower drivers.
 if(time>race.boost+1.2)race.boostLevel=0
 const level=raceLevel()
 if(!race.finish&&level&&distance>=race.next)placeItem(level)
 const air=time-race.jump
 const jumping=air<1.05
 // Leave the ground before turning and level out just before touchdown.
 const progress=clamp((air-.06)/.91)
 race.rollPivot.rotation.z=jumping?race.jumpRoll*Math.PI*(1-Math.cos(Math.PI*progress)):0
 hero.position.y=jumping?Math.max(0,.96+8*air-8.5*air*air):0
 hero.rotation.x=jumping ? .22-.45*air:0
 hero.rotation.z=time<race.slow ? .06*Math.sin(time*33):0
 for(const item of items){
  if(!item.m.visible)continue
  let z=item.at-distance
  if(item.kind==='obstacle')z=moveObstacle(item,z)
  if(z< -6){item.m.visible=false;continue}
  item.m.position.set(road(z)+item.lane,0,-z)
  if(race.finish){
   const scale=clamp(1-(time-race.finish.start)*1.5)
   item.m.scale.setScalar(scale)
   if(!scale)item.m.visible=false
   continue
  }
  item.m.rotation.y=-Math.atan((road(z+1)-road(z-1))/2)
  if(item.used||jumping)continue
  if(item.kind==='obstacle'){
   if(Math.abs(hero.position.x-item.lane)>1.75||z>1.6||z< -3.5)continue
  }else{
   if(!item.onRamp&&!touchesTile(item))continue
   if(item.kind==='ramp'){
    // Remember even a corner clipping the entry until the car reaches the lip.
    item.onRamp=true
    if(z<=2.35){hero.position.y=(2.35-z)*.21;hero.rotation.x=.2}
    if(z> -2)continue
   }
  }
  item.used=true
  race.until=time+1.05
  if(item.kind==='boost'){
   triggerBoost()
  }else if(item.kind==='ramp'){
   race.jump=time
   race.jumpRoll=race.coinStreak>=3?(hero.position.x>0?-1:1):0
   race.notice=race.jumpRoll?'Barrel roll!':'Wheee!'
   beep(450,1480,.46)
  }else{
   burstObstacle(item)
   item.m.visible=false;race.boost=race.boostLevel=0;race.slow=time+1.15;race.notice='Bump!'
   stopBoostSound();performanceChange(-2.5);playRaceClip(obstacleSounds[race.stage]);vibrateHit([50,30,40])
  }
 }
 race.shadow.position.x=hero.position.x;race.shadow.rotation.y=hero.rotation.y
 boostCamera(dt,road)
 if(motor){
  motor.shaft.frequency.setTargetAtTime(21+speed*1.7+(jumping?12:0)+Math.sin(time*8)*.8,audio.currentTime,.09)
  motor.level.gain.setTargetAtTime(time<race.boost ? .073:.052,audio.currentTime,.08)
 }
}
const debrisColors=[
 ['#ff491a','#ffffff','#292650'], ['#69faff','#ffffff','#398aff'],
 ['#ffb552','#a03c21','#e8712d'], ['#ff4c23','#6dfaff','#ffffff'],
 ['#f5aa57','#7e3e23','#ffdf89']
]
function burstObstacle(item){
 const {x,z}=item.m.position
 const pieces=[]
 const colors=debrisColors[race.stage]
 for(let i=0;i<24;i++){
  const angle=i*2.4,speed=4+Math.random()*6
  pieces.push({vx:Math.cos(angle)*speed,vy:2+Math.random()*7,vz:Math.sin(angle)*3-2,
   spin:(Math.random()-.5)*23,size:.065+Math.random()*.105,color:colors[i%3]})
 }
 race.burst={start:time,at:distance-z,lateral:curve(distance)+x,pieces}
}
function drawImpact(){
 const hit=race.burst
 if(!hit)return
 const t=time-hit.start
 if(t>.72){race.burst=null;return}
 const x=hit.lateral-curve(distance),z=distance-hit.at
 const point=new THREE.Vector3()
 ctx.save()
 // A small comic burst at the point of contact, behind the HUD.
 if(t<.28){
  point.set(x,1.28,z).project(camera)
  ctx.save()
  ctx.translate((1+point.x)*w/2,(1-point.y)*h/2)
  const r=Math.min(w,h)*(.09+.105*(1-Math.exp(-14*t)))
  ctx.globalAlpha=clamp((.28-t)/.17)
  for(const [scale,color] of [[1,'#ff6614'],[.81,'#ffe422'],[.54,'#fffde4']]){
   ctx.beginPath()
   for(let i=0;i<24;i++){
    const a=i*Math.PI/12,d=r*scale*(i%2 ? .41:.88+.12*Math.cos(i*3.7))
    ctx.lineTo(d*Math.cos(a),d*Math.sin(a))
   }
   ctx.closePath();ctx.fillStyle=color;ctx.fill()
  }
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,d=r*(.9+2*t)
   const dx=Math.cos(a),dy=Math.sin(a)
   line([dx*d,dy*d,dx*(d+r*.25),dy*(d+r*.25)],i%2?'#ffb528':'#fff7ab',r*.045)
  }
  ctx.restore()
 }
 // Project each chip from its position in the road's moving coordinate system.
 for(const p of hit.pieces){
  const depth=z+p.vz*t
  if(depth>camera.position.z-1.5)continue
  const height=1.05+p.vy*t-16*t*t
  if(height<0)continue
  point.set(x+p.vx*t,height,depth).project(camera)
  const r=p.size*h*camera.projectionMatrix.elements[5]/(2*(camera.position.z-depth))
  ctx.save()
  ctx.translate((1+point.x)*w/2,(1-point.y)*h/2)
  ctx.globalAlpha=clamp((.72-t)*3)*clamp((camera.position.z-depth-1.5)/1.5)
  ctx.rotate(p.spin*t)
  const sliver=race.stage===4||race.stage===1
  ctx.scale(sliver?r*1.55:r,sliver?r*.58:r)
  if(race.stage===3){
   oval(ctx,0,0,1,.9,p.color)
   oval(ctx,-.28,-.35,.28,.21,'white')
   ctx.restore()
   continue
  }
  ctx.beginPath();ctx.moveTo(-1,0);ctx.lineTo(.4,-.8);ctx.lineTo(1,.55);ctx.lineTo(-.3,.8);ctx.closePath()
  ctx.lineWidth=.18;ctx.strokeStyle='#512843';ctx.stroke()
  ctx.fillStyle=p.color;ctx.fill()
  ctx.fillStyle='#ffffff88'
  ctx.beginPath();ctx.moveTo(-1,0);ctx.lineTo(.4,-.8);ctx.lineTo(.15,0);ctx.fill()
  ctx.restore()
 }
 ctx.restore()
}
// Short ember trails sweep out from the vanishing point, leaving the lane clear.
function superRush(remaining){
 const span=Math.min(w,h)
 ctx.save()
 for(let i=0;i<36;i++){
  const t=(i*.618+time*1.75)%1
  const angle=(i*2.39)%1*1.45-.52
  const dx=Math.cos(angle)*w*(i%2 ? .6:-.6),dy=Math.sin(angle)*h
  const r=.29+.85*t*t
  const a=w*.5+r*dx,b=h*.44+r*dy
  ctx.globalAlpha=clamp(remaining*4)*Math.sin(t*Math.PI)*.85
  line([a,b,a-dx*t*.18,b-dy*t*.18],i%3?'#ffae29':'#ffffbf',span*.008*t)
  oval(ctx,a,b,span*.007*t,span*.007*t,'#fff8bc')
 }
 ctx.restore()
}
function raceHud(size,speed){
 drawImpact()
 drawStageHud(size)
 if(race.finish)return
 tireSmoke()
 if(race.boostLevel===2&&time<race.boost)superRush(race.boost-time)
 boostExhaust()
 badge(Math.round(speed*3.6)+' km/h',w-24,h-36,size,'right')
 for(let i=0;i<3;i++){
  const left=24+i*size*1.2
  line([left,44+size,left+size*.78,44+size],'#183678',size*.43)
  line([left,44+size,left+size*.78,44+size],raceLevel()>i?'#36ffec':'#9385bf',size*.24)
 }
 if(time<race.until)badge(race.notice,w/2,combo?Math.max(h*.26,w<540?115:76):h*.26,size*1.4,'center')
}
