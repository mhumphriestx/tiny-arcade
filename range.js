// Distances are measured forward from the Balloon Pop camera.
const deckDepth=5.6,deckEdge=.846,slingDepth=3.7
const rangeRod=new T.CylinderGeometry(1,1,1,12)
const stringPath=new T.CatmullRomCurve3([
 new T.Vector3(0,-1,0),new T.Vector3(-.14,-1.42,0),
 new T.Vector3(.11,-1.92,0),new T.Vector3(0,-2.32,0)
])
const balloonString=new T.TubeGeometry(stringPath,14,.019,5,false)
const knot=new T.ConeGeometry(.12,.18,10)
const bolt=new T.Shape()
bolt.moveTo(.06,.63)
for(const [u,v] of [[-.38,-.09],[-.05,-.09],[-.13,-.64],[.38,.13],[.07,.13]])bolt.lineTo(u,v)
bolt.closePath()
const flashMark=new T.ShapeGeometry(bolt)
let rangeDeck,sling,pouch,ammo,elastic,shots=[]
const forward=new T.Vector3(0,1,0)
function span(rod,start,end){
 const delta=new T.Vector3().subVectors(end,start)
 rod.position.lerpVectors(start,end,.5)
 rod.scale.y=delta.length()
 rod.quaternion.setFromUnitVectors(forward,delta.normalize())
}
function prepareRange(){
 shots=[];blast=null;bonusBurst=null;recentPops=[];combo=null;popDelay=holdUntil=0
 nextBonus=10+Math.random()*5
 rangeDeck=group()
 sling=group()
 layoutRange()
 // A varnished Y frame with brass wraps and a leather pouch.
 const rod=(color,r)=>shape(sling,rangeRod,color,0,0,0,r,1,r)
 const joint=new T.Vector3(0,-.65,0)
 span(rod(0x8d3514,.16),joint,new T.Vector3(0,-2.4,0))
 ball(sling,0x963712,0,-.65,0,.17)
 elastic=[]
 for(const s of [-1,1]){
  const tip=new T.Vector3(s*.59,.04,0)
  const elbow=new T.Vector3(s*.48,-.34,0)
  span(rod(0xe2751c,.123),joint,elbow)
  span(rod(0xff9425,.125),elbow,tip)
  ball(sling,0xf58221,elbow.x,elbow.y,0,.125)
  ball(sling,0xffb02c,tip.x,tip.y,0,.128)
  for(let j=0;j<3;j++){
   const wrap=rod(j===1?0xffd333:0x872a15,.143)
   wrap.position.set(s*(.585-j*.019),.02-j*.066,0)
   wrap.rotation.z=-s*.28;wrap.scale.y=.065
  }
  elastic.push({rod:rod(0x341a35,.041),tip})
 }
 pouch=ball(sling,0x49223f,0,0,0,.24,.16,.12)
 ammo=ball(sling,0xff9220,0,0,0,.18)
}
function layoutRange(){
 // The far lip of the deck stays at the same screen height on rotation.
 const unit=2/camera.projectionMatrix.elements[5]
 const width=deckDepth*unit*w/h
 rangeDeck.clear()
 rangeDeck.position.set(0,-(deckEdge-.5)*unit*deckDepth,10-deckDepth)
 const plank=width/12
 box(rangeDeck,0x763521,0,-.13,1.5,width+.2,.12,3)
 for(let i=-6;i<6;i++){
  const x=(i+.5)*plank
  box(rangeDeck,[0xd87931,0xf5a544,0xe28a38][(i+6)%3],x,-.043,1.5,plank*.98,.086,3)
  for(const s of [-1,1])ball(rangeDeck,0x663438,x+plank*.32*s,.001,.21,Math.min(.026,plank*.09),.008,.026)
  box(rangeDeck,0xffbd5a,x-plank*.445,.002,1.5,plank*.025,.004,3)
 }
 box(rangeDeck,0x964927,0,-.024,0,width,.09,.14)
 for(const s of [-1,1]){
  const post=group(rangeDeck)
  post.position.set(s*width*.447,0,.15)
  post.scale.setScalar(Math.min(1,w/h))
  box(post,0xab4b21,0,.34,0,.34,.89,.34)
  box(post,0xffb44c,0,.81,0,.4,.09,.4)
  for(let j=0;j<3;j++)box(post,0xffdb82,0,.46+j*.07,0,.38,.056,.38)
  box(post,0xc46429,s*.82,.38,0,1.55,.15,.18)
 }
 const scale=slingDepth*unit*Math.min(.144,.213*w/h)
 sling.position.set(0,-.5*unit*slingDepth+scale*1.32,10-slingDepth)
 sling.scale.setScalar(scale)
}
function setDepth(o,layer){
 o.layer=layer
 o.depth=[12,16,21][layer]+Math.random()*1.2
}
function addBalloon(i,black=false){
 const color=black?0x06060c:[0xff1545,0x8031ff,0xffad00,0x00c663,0x1670ff,0xff329a][i%6]
 const m=group()
 ball(m,color,0,0,0,1,1,.4)
 ball(m,white,-.42,.53,.302,.111,.18,.044,true).rotation.z=-.59
 shape(m,balloonString,0x445387,0,0,0,1)
 shape(m,knot,color,0,-1.03,0,1)
 if(black)shape(m,flashMark,0xffdb2e,0,0,.415,1,1,1,true)
 const o={m,black,phase:i,rate:black ? .095:balloonRate(i),
  x:black ? .15+Math.random()*.7:(i%6+.54+(i>=6?.44:0))/6,
  y:black ? .96:.11+((i*7)%11)*.082}
 setDepth(o,(i+Math.floor(i/6))%3)
 objects.push(o)
 placeBalloon(o)
}
function placeBalloon(o){
 const depth=o.depth
 const unit=2*depth/(h*camera.projectionMatrix.elements[5])
 const radius=Math.min(1.16,1.03*w/h)
 const r=o.r=radius/unit
 o.a=clamp(w*o.x+Math.sin(time+o.phase)*r*.42,r,w-r)
 o.b=o.y*h
 o.m.visible=o.b-1.2*r<deckEdge*h
 o.m.position.set((o.a-w/2)*unit,(h/2-o.b)*unit,10-depth)
 o.m.scale.set(radius,radius*1.18,radius)
}

function launchShot(){
 const aimY=Math.min(y,deckEdge)
 // Prefer the nearest balloon under the aim, then allow a small margin.
 let target=null,best=Infinity
 for(const o of objects){
  if(y>=deckEdge||!o.m.visible||o.reserved||!o.r)continue
  const miss=Math.hypot(o.a-x*w,(o.b-y*h)/1.18)/o.r
  if(miss>1.36)continue
  const rank=miss<=1 ? o.depth:30+miss
  if(rank<best){target=o;best=rank}
 }
 if(target)target.reserved=true
 const depth=target?.depth??19
 const duration=.32+(depth-12)*.014
 const pellet=group()
 ball(pellet,0xff8012,0,0,0,1)
 ball(pellet,white,-.26,.29,.9,.27,.22,.1,true)
 const trail=[]
 for(let i=0;i<8;i++)trail.push(ball(scene,i<3?0xffd32b:0xff8c26,0,0,0,1,1,1,true))
 shots.push({pellet,trail,target,depth,duration,start:time,u:x,v:aimY})
 kick=.18
 beep(760,235,.115)
}
function flyShots(){
 for(let i=shots.length-1;i>=0;i--){
  const shot=shots[i]
  const {target,depth,trail,pellet,duration}=shot
  const age=time-shot.start
  if(age>=duration){
   scene.remove(pellet,...trail)
   shots.splice(i,1)
   if(target?.bonus)clearBalloons(target)
   else if(target){
    if(target.black)explodeBalloon(target)
    else celebrate(target.a,target.b)
    resetBalloon(target)
   }
   continue
  }
  // Lead the balloon by the remaining travel time. Hold the shot's aim
  // independent of the cursor, including while firing at other targets.
  const remaining=duration-age
  const u=target?clamp(target.x*w+Math.sin(time+remaining+target.phase)*target.r*.42,target.r,w-target.r)/w:shot.u
  const v=target?target.y-target.rate*remaining:shot.v
  const unit=2*depth/camera.projectionMatrix.elements[5]
  const to=new T.Vector3((u-.5)*unit*w/h,(.5-v)*unit,10-depth)
  const from=sling.position.clone()
  from.y-=sling.scale.x*.29
  const radius=sling.scale.x*.195
  function position(m,t,size){
   m.visible=t>=0
   if(!m.visible)return
   m.position.lerpVectors(from,to,t)
   m.position.y+=.5*30*duration*duration*t*(1-t)
   m.scale.setScalar(radius*size)
  }
  position(pellet,age/duration,1)
  trail.forEach((spot,j)=>position(spot,(age-.008*(j+1))/duration,.72-j*.078))
 }
}
// Count scoring impacts, not pellets launched or points in a super-balloon clear.
let recentPops=[],combo=null,popDelay=0,holdUntil=0
// Freeze the scoring window during refills while the shimmer keeps moving.
function popClock(){
 return time-popDelay+Math.max(0,holdUntil-time)
}
function recordPop(){
 const now=popClock()
 recentPops=recentPops.filter(t=>now-t<=3)
 recentPops.push(now)
 const count=recentPops.length
 if(count<3)return
 // Simultaneous touches share one chirp and one smooth fade-in.
 if(!combo)combo={start:time,sound:-1,glow:0,rewarded:false}
 if(count>=5&&!combo.rewarded){
  combo.rewarded=true
  spawnBonus(true)
 }
 combo.count=count
 combo.last=now
 if(time-combo.sound>=.14){
  const pitch=650+Math.min(count-3,6)*85
  beep(pitch,pitch*2.25,.34)
  combo.sound=time
 }
}

function drawCombo(dt){
 if(!combo)return
 const age=time-combo.start,since=mode===0?popClock()-combo.last:0
 if(since>=1.8){combo=null;return}
 const opacity=clamp(age/.18)*clamp((1.8-since)/.85)
 // Ease between levels and cap the glow so the targets stay clear.
 const target=clamp((combo.count-3)/5)**.7
 combo.glow+=(target-combo.glow)*(1-Math.exp(-12*dt))
 const power=combo.glow
 const span=Math.min(w,h),depth=span*(.16+.16*power)
 ctx.save()
 // Four translucent bands leave the center and the reticle clear.
 for(let i=0;i<4;i++){
  const length=i%2?h:w
  ctx.save()
  ctx.translate(i===1||i===2?w:0,i>=2?h:0)
  ctx.rotate(i*Math.PI/2)
  const glow=ctx.createLinearGradient(0,0,0,depth)
  for(let j=0;j<=6;j++){
   const hue=(age*95+i*90+j*44)%360
   glow.addColorStop(j/6,'hsla('+hue+',100%,'+(76-10*power)+'%,'+((.55+.35*power)*(1-j/6)**(1.7-.5*power))+')')
  }
  ctx.globalAlpha=opacity
  ctx.fillStyle=glow
  ctx.fillRect(0,0,length,depth)
  for(let j=0;j<12;j++){
   const phase=i*12+j
   const shine=.5+.5*Math.sin(phase*5+age*5)
   const r=span*(.005+.014*shine)*(1+.45*power)
   const a=length*(j+.5+.2*Math.sin(age*2+phase))/12
   const b=depth*(.15+.33*((phase*.618)%1))
   ctx.globalAlpha=opacity*shine*.9*(j%2?power:1)
   oval(ctx,a,b,r*.22,r,'white')
   oval(ctx,a,b,r,r*.22,'white')
  }
  ctx.restore()
 }
 ctx.globalAlpha=opacity
 const size=Math.min(w*.062,h*.072,46)
 const label=[' pop combo!',' ring combo!',' coin combo!'][mode]
 const top=w<540?(mode===1&&score>=duckThreshold?135:76):Math.max(36,size*1.5)
 badge(combo.count+label,w/2,top,size,'center')
 ctx.restore()
}

function balloons(dt){
 kick=Math.max(0,kick-dt)
 const snap=kick/.18
 const pull=-.38+.56*snap*Math.sin((1-snap)*Math.PI*2)
 pouch.position.set(0,pull,.035)
 ammo.position.set(0,pull,.135)
 ammo.visible=kick<.045
 for(const band of elastic)span(band.rod,band.tip,pouch.position)
 if(time>=nextBonus)spawnBonus()
 for(let i=objects.length-1;i>=0;i--){
  const o=objects[i]
  o.y-=dt*o.rate
  if(o.y<-.16&&!o.reserved){
   if(o.bonus){retireBonus(o);continue}
   resetBalloon(o)
  }
  placeBalloon(o)
  if(o.bonus)shineBonus(o)
 }
 flyShots()
}

// Timed and combo balloons share the cycling paint.
const bonusPaint=new T.MeshPhongMaterial({shininess:65,specular:0xffffff})
const bonusRing=new T.TorusGeometry(1,.035,6,48)
const shineShape=new T.Shape()
for(let i=0;i<8;i++){
 const angle=i*Math.PI/4,r=i%2 ? .32:1
 shineShape[i?'lineTo':'moveTo'](r*Math.cos(angle),r*Math.sin(angle))
}
shineShape.closePath()
const shineGeo=new T.ShapeGeometry(shineShape)
let nextBonus,bonusBurst
function spawnBonus(reward=false){
 const m=group()
 m.add(new T.Mesh(sphere,bonusPaint))
 m.children[0].scale.set(1,1,.4)
 shape(m,balloonString,0x6257a9,0,0,0,1)
 shape(m,knot,0xffc422,0,-1.03,0,1)
 shape(m,bonusRing,white,0,0,0,1.03,1.03,1,true)
 shape(m,shineGeo,0xff9900,0,0,.415,.73,.73,1,true)
 shape(m,shineGeo,0xfffdba,0,0,.425,.6,.6,1,true)
 const sparkles=[]
 for(let i=0;i<8;i++)sparkles.push(shape(m,shineGeo,i%2?white:0xffd400,0,0,0,1,1,1,true))
 const o={m,sparkles,bonus:true,phase:12,depth:10.7,x:.19+Math.random()*.62,y:.96,rate:.088}
 if(reward){
  // Make the prize immediately hittable, away from an existing super balloon.
  const other=objects.find(b=>b.bonus)
  if(other)o.x=other.x<.5 ? .76:.24
  o.y=.66
  placeBalloon(o)
  shineBonus(o)
 }
 objects.push(o)
 nextBonus=Infinity
}
function shineBonus(o){
 // Brighten and dim smoothly within the balloon, never flash the screen.
 const hue=(time*.52)%1,light=.5+.5*Math.sin(time*10)
 bonusPaint.color.setHSL(hue,1,.45)
 bonusPaint.emissive.setHSL(hue,1,.055+light*.18)
 const size=1+light*.07
 o.m.scale.multiplyScalar(size)
 o.r*=size
 o.sparkles.forEach((spark,i)=>{
  const angle=i*Math.PI/4+time*.87
  const twinkle=.5+.5*Math.cos(i*2.3+time*7)
  const orbit=1.19+twinkle*.16
  spark.position.set(orbit*Math.cos(angle),orbit*Math.sin(angle),0)
  spark.scale.setScalar(.065+twinkle*.14)
 })
}
function retireBonus(o){
 scene.remove(o.m)
 objects.splice(objects.indexOf(o),1)
 if(!objects.some(b=>b.bonus))nextBonus=time+16+Math.random()*8
}
function clearBalloons(bonus){
 // Take the snapshot before awarding points, since crossing 15 can add a balloon.
 const visible=objects.filter(o=>o!==bonus&&o.m.visible&&o.b+o.r*1.18>0&&o.b-o.r*1.18<h*deckEdge)
 const points=visible.length+1
 bonusBurst={start:time,a:bonus.a,b:bonus.b,points}
 retireBonus(bonus)
 for(const o of visible){
  // A projectile already flying toward a cleared balloon must not hit its replacement.
  for(const shot of shots)if(shot.target===o)shot.target=null
  for(let j=0;j<24;j++){
   const angle=j*Math.PI/12,speed=(3+Math.random()*6)*o.r
   particles.push({a:o.a,b:o.b,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-.28*h,
    life:.7+Math.random()*.45,spin:Math.random()*16-8,size:clamp(o.r*.23,5,14),
    star:j%5===0,c:['#ff3a62','#ffd22e','#16ffd5','#a968ff','#fff','#1d7bff'][j%6]})
  }
  if(o.bonus){retireBonus(o);continue}
  resetBalloon(o)
  // Stagger the next wave so empty lanes fill quickly.
  o.y=deckEdge+o.m.scale.y*camera.projectionMatrix.elements[5]/(2*o.depth)+o.rate*(.2+Math.random()*1.5)
 }
 // Overlapping clears renew the hold without counting the same time twice.
 popDelay+=time+2.5-Math.max(time,holdUntil)
 holdUntil=time+2.5
 celebrate(bonus.a,bonus.b,undefined,points)
 beep(360,1650,.52)
}
function drawBonusBurst(){
 const {a,b,start,points}=bonusBurst,t=(time-start)/1.2
 if(t>=1){bonusBurst=null;return}
 ctx.save()
 const span=Math.min(w,h)
 for(const [i,color] of ['#ff487a','#ffda35','#38ffec'].entries()){
  const age=t-i*.05
  if(age<=0||age>.48)continue
  ctx.globalAlpha=clamp(1-age*2.1)
  ctx.lineWidth=span*.018
  ctx.strokeStyle=color
  ctx.beginPath();ctx.arc(a,b,span*age*2.5,0,Math.PI*2);ctx.stroke()
 }
 ctx.globalAlpha=clamp((1-t)*4)
 const size=Math.min(w*.085,h*.11,76)
 badge('+'+points,clamp(a,size*1.3,w-size*1.3),clamp(b-t*h*.15,size*1.4,h*.7),size,'center')
 ctx.restore()
}
