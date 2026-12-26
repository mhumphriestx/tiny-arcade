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
 shots=[];blast=null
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
   if(target){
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
function balloons(dt){
 kick=Math.max(0,kick-dt)
 const snap=kick/.18
 const pull=-.38+.56*snap*Math.sin((1-snap)*Math.PI*2)
 pouch.position.set(0,pull,.035)
 ammo.position.set(0,pull,.135)
 ammo.visible=kick<.045
 for(const band of elastic)span(band.rod,band.tip,pouch.position)
 for(const o of objects){
  o.y-=dt*o.rate
  if(o.y<-.16&&!o.reserved)resetBalloon(o)
  placeBalloon(o)
 }
 flyShots()
}
