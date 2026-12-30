// Dune Buggy. Repeat the same terrain seamlessly in every direction.
const desertSize=336, desertAngle=2*Math.PI/desertSize
const wrapSand=n=>n-desertSize*Math.round(n/desertSize)
let desert,buggy
// Basin centers and approximate extents. The dunes determine the waterline.
const waterLevel=-.055
let terrainVertices
const ponds=[
 [24,54,15,16],[-28,19,18,14],[-53,-42,17,11],[38,-55,21,14],
 [137,61,22,19],[-133,75,21,20],[72,-128,23,20],[-100,-125,22,19],[-26,137,16,18]
]
// Choose a shore with a clear approach for each pond. Angles are quarter turns.
const shoreRamps=ponds.map(([x,z,rx,rz],i)=>{
 const direction=[0,1,2,0,1,3,0,3,2][i]
 const angle=direction*Math.PI/2,radius=direction%2?rx:rz
 const dx=Math.sin(angle),dz=-Math.cos(angle)
 return {a:x-dx*(radius+1),b:z-dz*(radius+1),angle,dx,dz,radius}
})
function rampClearance(a,b){
 a=wrapSand(a);b=wrapSand(b)
 let nearest=20
 for(const r of shoreRamps){
  const x=wrapSand(a-r.a+6*r.dx),z=wrapSand(b-r.b+6*r.dz)
  if(Math.abs(x)<20&&Math.abs(z)<20)nearest=Math.min(nearest,Math.sqrt(x*x+z*z))
 }
 return nearest
}
function basinDistance(a,b,dune,trail,clearance){
 a=wrapSand(a);b=wrapSand(b)
 let edge=20
 for(const [x,z,rx,rz] of ponds){
  const dx=wrapSand(a-x)/rx,dz=wrapSand(b-z)/rz
  if(Math.abs(dx)>3||Math.abs(dz)>3)continue
  edge=Math.min(edge,(Math.sqrt(dx*dx+dz*dz)-1)*Math.min(rx,rz))
 }
 if(edge>=17)return edge
 // High ridges protrude into the pond, while water reaches into the hollows.
 // Shorter wind ripples break up the banks, without flooding the roads or lips.
 const u=a*desertAngle,v=b*desertAngle
 const swale=2.8*Math.sin(17*u+9*v+Math.cos(14*v))+
  2.2*Math.cos(22*v-11*u)+.7*Math.sin(39*u+26*v)
 const shift=clamp((dune-5)*1.4+swale,-6,7)
 const influence=smoothStep((17-edge)/11)*smoothStep((edge+10)/8)
 const bank=edge+shift*influence*smoothStep((clearance-6)/5)
 return Math.max(bank,10-trail,6.6-clearance)
}
function trailDistance(a,b){
 a=wrapSand(a);b=wrapSand(b)
 return Math.min(Math.abs(a),Math.abs(b-21*Math.sin(a*desertAngle*2)),
  Math.abs(Math.hypot(a,b)-100))
}
function sandHeight(a,b,d=trailDistance(a,b)){
 if(d<=8)return 0
 const u=a*desertAngle,v=b*desertAngle
 const swell=Math.sin(8*u+2*Math.sin(3*v))*.5+.5
 const crest=Math.cos(7*v+2*Math.sin(4*u))*.5+.5
 const t=clamp((d-8)/16)
 const dune=1.1+4*swell+3*crest+3.4*swell*crest
 const clearance=rampClearance(a,b)
 const edge=basinDistance(a,b,dune,d,clearance)
 const approach=smoothStep((clearance-9)/11)
 return approach*smoothStep(edge/16)*t*t*(3-2*t)*dune-.29*smoothStep((2-edge)/7)
}
// Sample the same two triangles per cell that the water plane intersects.
function waterDepth(a,b){
 const {position,cells}=terrainVertices
 const x=(wrapSand(a)/desertSize+.5)*cells,z=(wrapSand(b)/desertSize+.5)*cells
 const i=Math.min(cells-1,Math.floor(x)),j=Math.min(cells-1,Math.floor(z))
 const dx=x-i,dz=z-j,k=j*(cells+1)+i
 const right=position.getY(k+1),down=position.getY(k+cells+1)
 const ground=dx+dz<=1
  ? position.getY(k)*(1-dx-dz)+right*dx+down*dz
  : position.getY(k+cells+2)*(dx+dz-1)+right*(1-dz)+down*(1-dx)
 return waterLevel-ground
}
function sandTile(){
 const tile=new T.Group()
 const grid=new T.PlaneGeometry(desertSize,desertSize,240,240).rotateX(-Math.PI/2)
 const pos=grid.attributes.position,colors=[]
 const sand=new T.Color(0xffad42),light=new T.Color(0xffdf78),damp=new T.Color(0xca793b)
 const road=new T.Color(0xde7439),stripe=new T.Color(0xffefad),shade=new T.Color()
 for(let i=0;i<pos.count;i++){
  const a=pos.getX(i),b=pos.getZ(i),d=trailDistance(a,b),height=sandHeight(a,b,d)
  pos.setY(i,height)
  const ripple=Math.sin(desertAngle*(b*43+a*11)+Math.sin(a*desertAngle*12)*4)
  shade.copy(sand).lerp(light,.23+.065*ripple+height*.055)
  if(height<0)shade.lerp(damp,clamp(-height*11))
  if(d<8)shade.copy(road).lerp(light,.08+.06*ripple)
   .lerp(stripe,clamp((d-5.25)/1.35)).lerp(sand,clamp((d-6.6)/1.4))
  colors.push(shade.r,shade.g,shade.b)
 }
 grid.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 grid.computeVertexNormals()
 terrainVertices={position:pos,cells:grid.parameters.widthSegments}
 addPonds(tile,grid)
 // Share the continuous surface normals, but cull unseen sections separately.
 const material=new T.MeshLambertMaterial({vertexColors:true})
 for(let x=0;x<240;x+=40)for(let z=0;z<240;z+=40){
  const chunk=new T.BufferGeometry(),indices=[]
  for(const key in grid.attributes)chunk.setAttribute(key,grid.attributes[key])
  for(let row=z;row<z+40;row++){
   const start=(row*240+x)*6
   indices.push(...grid.index.array.subarray(start,start+240))
  }
  chunk.setIndex(indices)
  chunk.boundingSphere=new T.Sphere(new T.Vector3((x-100)*1.4,6,(z-100)*1.4),41)
  tile.add(new T.Mesh(chunk,material))
 }

 // Batch the roadside posts, flowering cacti and wind-carved stones.
 const placements=[],dummy=new T.Object3D()
 function place(a,b,c,s,t,u,color,tilt=0){
  dummy.position.set(a,b,c);dummy.scale.set(s,t,u);dummy.rotation.z=tilt;dummy.updateMatrix()
  placements.push([dummy.matrix.clone(),color])
 }
 for(let i=0;i<24;i++){
  const n=i*14-168
  for(const side of [-1,1]){
   const a=side*7.8
   for(const [px,pz] of [[a,n],[n,21*Math.sin(n*desertAngle*2)+a],
     [(100+a)*Math.cos(i*Math.PI/12),(100+a)*Math.sin(i*Math.PI/12)]]){
    if(trailDistance(px,pz)<7)continue
    place(px,.72,pz,.24,1.5,.24,0xfffaf1)
    place(px,1.26,pz,.34,.61,.34,0x009db7)
   }
  }
 }
 for(let i=0;i<250;i++){
  const a=wrapSand(i*127.43),b=wrapSand(i*i*11.239+27)
  if(trailDistance(a,b)<11||waterDepth(a,b)>-.045||rampClearance(a,b)<10)continue
  const base=sandHeight(a,b),s=.54+.44*(1+Math.sin(i*27))
  if(i%3){
   place(a,base+1.3*s,b,.62*s,3.5*s,.62*s,0x058b67)
   for(const side of [-1,1]){
    const y=base+(1.5+side*.42)*s
    place(a+side*.55*s,y,b,s,.42*s,.45*s,0x00ad71)
    place(a+side*.93*s,y+.43*s,b,.44*s,1.25*s,.45*s,0x00ad71)
   }
   place(a,base+3.15*s,b,.44*s,.4*s,.44*s,0xff3166,.42)
  }else{
   place(a,base,b,3*s,2*s,2*s,0xb95030,.3)
   place(a+s,base,b+.8*s,1.6*s,1.3*s,2*s,0xe67839,-.25)
  }
 }
 const props=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),placements.length)
 placements.forEach(([matrix,color],i)=>{props.setMatrixAt(i,matrix);props.setColorAt(i,new T.Color(color))})
 props.frustumCulled=false
 tile.add(props)
 return tile
}
function buildDesert(){
 const world=new T.Group(),tile=sandTile(),patches=[]
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const patch=tile.clone()
  patch.position.set(i*desertSize,0,j*desertSize)
  world.add(patch)
  patches.push(patch)
 }
 // A separate sky layer follows the camera, including during jumps.
 const horizon=new T.Scene(),skyCamera=new T.PerspectiveCamera()
 horizon.fog=new T.Fog(0xffe2bf,40,163)
 horizon.add(new T.HemisphereLight(0xffffff,0xd8e2ff,1.85))
 const light=new T.DirectionalLight(0xfff9df,2.05)
 light.position.set(-6,9,5)
 horizon.add(light,light.target)
 const mesa=new T.CylinderGeometry(.73,1,1,7)
 for(let i=0;i<25;i++){
  const a=i*2.4,r=129+14*Math.cos(i*17),top=13+7*Math.sin(i*12.3)
  const rock=group(horizon)
  rock.position.set(Math.cos(a)*r,0,Math.sin(a)*r)
  rock.rotation.y=a
  shape(rock,mesa,0xaa4038,0,top*.34-13,0,16,top*.78+26,15)
  shape(rock,mesa,0xdf5e32,0,top*.79,0,11,top*.48,10)
  shape(rock,mesa,0xffa44c,0,top,0,10,1.6,9)
 }
 const pivot=group(world),car=group(pivot),body=group(car),tires=[]
 car.position.y=-1.15
 const rubber=0x16152d,teal=0x00cbd5,orange=0xff5a0b
 const tread=new T.CylinderGeometry(1,1,1,20).rotateZ(Math.PI/2)
 function wheelAt(side,z){
  const axle=group(car)
  axle.position.set(side*1.16,.6,z)
  const tire=group(axle)
  shape(tire,tread,rubber,0,0,0,.65,.57,.57)
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6
   box(tire,0x302e47,0,.565*Math.cos(a),.565*Math.sin(a),.7,.105,.185).rotation.x=a
  }
  shape(tire,tread,orange,.34*side,0,0,.07,.36,.36)
  shape(tire,tread,navy,.39*side,0,0,.06,.21,.21)
  tires.push({axle,tire,z})
 }
 box(body,rubber,0,.57,0,1.84,.38,3.3)
 box(body,teal,0,.96,0,1.9,.57,3.16)
 box(body,orange,0,1.23,-1.07,1.85,.14,1.12)
 box(body,navy,0,1.32,.57,1.47,.54,.28)
 // Helmet and visor beneath the tubular roll cage.
 ball(body,gold,0,1.74,-.08,.46,.48,.46)
 ball(body,navy,0,1.75,-.24,.49,.23,.42)
 box(body,white,0,1.76,.365,.12,.54,.04)
 for(const s of [-1,1]){
  wheelAt(s,-1.08);wheelAt(s,1.1)
  box(body,orange,s*.81,1.77,.74,.14,1.54,.14).rotation.x=-.37
  box(body,orange,s*.81,1.75,-.62,.14,1.59,.14).rotation.x=.36
  box(body,navy,s*.81,2.44,.04,.16,.14,1.05)
  box(body,orange,s*1.07,1.25,1.1,.74,.14,1.44)
  box(body,navy,s*.64,1.02,1.6,.55,.31,.14)
  box(body,0xff1640,s*.64,1.02,1.685,.4,.17,.05,true)
  box(body,white,s*.58,2.55,.44,.32,.16,.16,true)
 }
 box(body,teal,0,2.48,.03,1.87,.13,1.13)
 box(body,navy,0,.58,1.7,2.03,.2,.22)
 shape(body,tread,rubber,0,1.32,1.73,.36,.52,.52).rotation.y=Math.PI/2
 shape(body,tread,orange,0,1.32,1.93,.08,.32,.32).rotation.y=Math.PI/2
 shape(body,tread,navy,0,1.32,1.99,.09,.155,.155).rotation.y=Math.PI/2
 const pole=group(body)
 pole.position.set(0,1.3,1.56)
 box(pole,navy,0,1.47,0,.046,2.94,.046)
 ball(pole,gold,0,2.98,0,.08)
 const flag=new T.PlaneGeometry(1,1,12,2)
 const fabric=new T.Mesh(flag,new T.MeshBasicMaterial({color:0xff174b,side:T.DoubleSide}))
 pole.add(fabric);fabric.frustumCulled=false
 const shadow=ball(world,0x9c512c,0,0,0,1.58,.04,2,true)
 const dust=Array.from({length:34},()=>({m:shape(world,new T.IcosahedronGeometry(1),0xffde9a,0,0,0,1,1,1,true)}))
 return {world,patches,horizon,skyCamera,pivot,car,body,tires,pole,flag,shadow,dust,
  tracks:buggyTracks(world),extras:desertExtras(world),burst:landingSpray(world),water:buggyWater(world)}
}

function startBuggy(){
 desert??=buildDesert()
 scene.add(desert.world)
 scene.fog=new T.Fog(0xffe2bf,52,167)
 for(const p of desert.dust)p.m.visible=false
 hero=desert.pivot
 desert.tracks.reset()
 desert.water.reset()
 for(const item of desert.extras)item.ready=0
 desert.burst.visible=false
 buggy={a:0,b:78,height:0,speed:19,heading:0,turn:0,vy:0,pitch:0,bank:0,air:0,
  camHeight:0,spray:0,cursor:0,bounce:0,lastX:.5,idle:0,elapsed:0,flagTurn:0,
  boost:0,ramp:null,stunt:null,landing:null,wet:false,tireWetness:0,crossingSpeed:0}
}
function moveBuggy(dt){
 const v=buggy
 if(v.ramp?.shore){
  const offset=v.ramp.shore.angle-v.heading
  v.heading+=Math.atan2(Math.sin(offset),Math.cos(offset))*Math.min(1,dt*22)
 }else v.heading+=v.turn*dt*(1.48-.41*v.speed/35)*(v.crossingSpeed ? .12:v.air ? .34:1)
 // Keep a boosted jump from overshooting the bank into the next pond.
 if(v.crossingSpeed)v.speed=clamp(v.speed,v.crossingSpeed,v.crossingSpeed+6)
 const dx=Math.sin(v.heading),dz=-Math.cos(v.heading)
 v.a=wrapSand(v.a+dx*dt*v.speed)
 v.b=wrapSand(v.b+dz*dt*v.speed)
 const ground=sandHeight(v.a,v.b)
 const slope=(sandHeight(v.a+dx,v.b+dz)-sandHeight(v.a-dx,v.b-dz))/2
 const bank=(sandHeight(v.a-dz,v.b+dx)-sandHeight(v.a+dz,v.b-dx))/2
 // Carry uphill momentum over the crest. Small substeps keep landings stable.
 v.height+=(v.vy-13*dt)*dt
 v.vy-=dt*26
 checkDesertExtras(v,dt)
 if(v.ramp){
  v.height=2*v.ramp.progress
  v.vy=v.speed*.4
  if(v.ramp.progress>=1){
   const shore=v.ramp.shore
   // At 26 units/s vertically the flight lasts just over two seconds.
   // Give even the slowest drivers room to land beyond the opposite shore.
   if(shore)v.crossingSpeed=shore.radius+4
   v.ramp=null
   v.vy=26
   v.stunt=Math.random()<.5?'Backflip!':'Barrel roll!'
   v.spin=Math.random()<.5?1:-1
   beep(290,1250,.5)
  }
 }else if(v.height>ground){
  v.air+=dt
 }else{
  if(v.air>.65){
   bigLanding(v)
  }else if(v.air>.26){
   v.bounce=.23
   vibrateHit(24);beep(145,48,.15)
  }
  v.stunt=null
  v.crossingSpeed=0
  v.air=0
  v.height=ground
  v.vy=v.speed*slope
 }
 const smooth=1-Math.exp(-dt*9)
 v.pitch+=(Math.atan(v.vy/v.speed)*(v.air ? .55:1)-v.pitch)*smooth
 v.bank+=((v.air?0:Math.atan(bank))-v.bank)*smooth
 v.bounce=Math.max(0,v.bounce-dt)
 desert.water.contact(v,dt)
 v.tireWetness=v.wet?1:Math.max(0,v.tireWetness-dt/3)
 desert.tracks.record(v)
}
function waveBuggyFlag(v,dt){
 const {flag,pole}=desert
 const wind=v.speed/35
 // The mast reacts first, then the free end swings out of the turn.
 v.flagTurn+=(v.turn-v.flagTurn)*(1-Math.exp(-dt*10))
 pole.rotation.z=v.turn*.34+Math.sin(time*7)*.035
 pole.rotation.x=wind*.35-v.pitch*.12
 const turn=v.flagTurn,reach=1.25+wind*.85
 const sway=(1-Math.abs(turn))*(.57*Math.sin(time*3.7)+.24*Math.sin(time*6.2))
 const pos=flag.attributes.position
 for(let i=0;i<pos.count;i++){
  const t=i%13/12,row=Math.floor(i/13)
  const flutter=Math.sin(t*9-time*(8+wind*19))
  const angle=sway-1.37*turn+.095*flutter
  const length=t*reach
  pos.setXYZ(i,length*Math.sin(angle),
   2.57+(.5-row*.5)*.76*(1-t)-t*(1-wind)*.82+.09*t*flutter+length*.42*turn*turn,
   length*Math.cos(angle))
 }
 pos.needsUpdate=true
}
function buggyDust(dt,v){
 const {dust}=desert,drift=Math.abs(v.turn),wind=v.speed/35
 const dx=Math.sin(v.heading),dz=-Math.cos(v.heading)
 if(!v.air&&!v.ramp&&!v.wet)v.spray+=dt*(10+wind*14+drift*36+(v.bounce?55:0))*(1-.8*v.tireWetness)
 while(v.spray>=1){
  v.spray--
  const p=dust[v.cursor++%dust.length],side=v.cursor%2?1:-1
  p.m.visible=true;p.age=0
  p.a=v.a-dz*side*1.13-dx*1.6
  p.b=v.b+dx*side*1.13-dz*1.6
  p.base=sandHeight(p.a,p.b)+.19
  p.size=(.2+.36*drift+.22*wind+v.bounce)*(.6+.5*Math.random())
  p.slide=side*(.6+Math.random()*2)-v.turn*6
  p.rise=1+Math.random()*2
 }
 for(const p of dust){
  if(!p.m.visible)continue
  p.age+=dt
  const t=p.age/.49
  if(t>=1){p.m.visible=false;continue}
  p.a-=dz*dt*p.slide;p.b+=dx*dt*p.slide
  p.m.position.set(v.a+wrapSand(p.a-v.a),p.base+p.age*p.rise,v.b+wrapSand(p.b-v.b))
  p.m.scale.setScalar(p.size*(1-t*t))
 }
}
function driveBuggy(dt){
 steerByTilt(dt)
 const v=buggy,{pivot,car,tires,body,shadow}=desert
 // Let the wheel return after a mouse sweep, or when touch steering is released.
 if(!touchPlay){
  v.idle=x===v.lastX?v.idle+dt:0
  if(v.idle>.35)x+=(.5-x)*(1-Math.exp(-dt*4))
  v.lastX=x
 }
 const steer=2*x-1,grip=trailDistance(v.a,v.b)<7
 const target=Math.sign(steer)*clamp((Math.abs(steer)-.055)/.945)
 v.turn+=(target-v.turn)*(1-Math.exp(-dt*7))
 const boost=clamp((v.boost-time)*3)
 v.speed+=((10+22*(1-y)+(grip?3:0)+boost*12)-v.speed)*(1-Math.exp(-dt*3))
 v.elapsed+=dt
 while(v.elapsed>=1/120){
  moveBuggy(1/120)
  v.elapsed-=1/120
 }
 const drift=v.turn*Math.abs(v.turn),wind=v.speed/35
 pivot.position.set(v.a,v.height+1.2,v.b)
 pivot.rotation.y=-v.heading-.33*drift
 // The arc clears even the highest dune throughout this rotation.
 const rotation=v.stunt?2*Math.PI*smoothStep((v.air-.09)/.94):0
 car.rotation.set(v.pitch+(v.stunt==='Backflip!'?rotation:0),0,
  v.bank+(v.stunt==='Barrel roll!'?rotation*v.spin:0))
 car.position.set(0,-1.15,0).applyQuaternion(car.quaternion)
 body.rotation.z=v.turn*.18
 body.position.y=-.19*Math.sin(Math.PI*v.bounce/.23)+.024*Math.sin(time*32)*wind
 for(const {axle,tire,z} of tires){
  axle.rotation.y=z<0?-.51*v.turn:0
  tire.rotation.x-=dt*v.speed/.6
 }
 waveBuggyFlag(v,dt)
 const ground=sandHeight(v.a,v.b),altitude=v.height-ground
 shadow.position.set(v.a,ground+.08,v.b)
 shadow.rotation.set(Math.atan((sandHeight(v.a,v.b+1)-sandHeight(v.a,v.b-1))*.5),0,
  Math.atan((sandHeight(v.a+1,v.b)-sandHeight(v.a-1,v.b))*.5))
 shadow.scale.set(1.62,.07,1.62)
 buggyDust(dt,v)
 desert.water.draw(v)
 desert.tracks.draw(v)
 showDesertExtras(v)
 showLanding(v)
 // Look through the corner while the chassis slides across the view.
 const back=(9.1+wind*1.1+(v.stunt?1.6*Math.sin(Math.PI*clamp(v.air/1.65)):0))*Math.max(1,.73*h/w)
 const angle=v.heading-.17*v.turn
 const a=v.a-Math.sin(angle)*back,b=v.b+Math.cos(angle)*back
 v.camHeight+=(v.height-v.camHeight)*(1-Math.exp(-dt*7))
 const lift=Math.max(v.camHeight+4.95,v.height+3.9,sandHeight(a,b)+2.55)
 const shake=v.landing?clamp(1-(time-v.landing.start)*2.6):0
 camera.position.set(a,lift+.38*shake*Math.sin((time-(v.landing?.start||0))*35),b)
 camera.lookAt(v.a+Math.sin(v.heading)*4,v.height+2.05-Math.min(2,altitude*.46),v.b-Math.cos(v.heading)*4)
 camera.rotateZ(-drift*.053)
 camera.fov=53+wind*10+boost*6
 camera.far=177
 camera.updateProjectionMatrix()
 for(const patch of desert.patches){
  const dx=Math.max(0,Math.abs(a-patch.position.x)-desertSize/2)
  const dz=Math.max(0,Math.abs(b-patch.position.z)-desertSize/2)
  patch.visible=dx*dx+dz*dz<169*169
 }
 if(motor){
  motor.shaft.frequency.setTargetAtTime(23+wind*52+(v.air?11:0)+Math.sin(time*14)*.7,audio.currentTime,.06)
  motor.level.gain.setTargetAtTime(.037+.029*wind,audio.currentTime,.09)
 }
 drawDesertSky()
 // Keep the sky color, but let every terrain pixel cover the mountains.
 renderer.autoClear=false
 renderer.clearDepth()
 renderer.render(scene,camera)
 renderer.autoClear=true
 if(shake){
  const span=Math.min(w,h)
  ctx.save()
  ctx.translate(w*.5,h*.69)
  ctx.globalAlpha=shake
  for(let i=0;i<20;i++){
   const angle=i*Math.PI/10,dx=Math.cos(angle),dy=Math.sin(angle)*.7
   const r=span*(.18+.22*(1-shake)),end=r+span*(i%2?.067:.13)*shake
   line([dx*r,dy*r,dx*end,dy*end],i%2?'#ffef87':'white',span*.014)
  }
  ctx.restore()
 }
 steeringWheel(v.turn)
 const label=v.stunt||(v.landing&&time-v.landing.start<.8?'Big air!':time<v.boost?'Boost!':'')
 if(label)badge(label,w/2,h*.15,Math.min(w/14,h/12,55),'center')
 else if(time<2){
  ctx.globalAlpha=clamp(2-time)
  badge(gameHint(),w/2,h*.14,Math.min(w/26,h/17,36),'center')
  ctx.globalAlpha=1
 }
}
function drawDesertSky(){
 const {skyCamera,horizon}=desert
 skyCamera.quaternion.copy(camera.quaternion)
 skyCamera.projectionMatrix.copy(camera.projectionMatrix)
 renderer.render(horizon,skyCamera)
}

// A rolling strip for each rear tire. Keep the imprint in world coordinates
// and rebase it at the same seam as the desert, never across a jump.
function buggyTracks(world){
 const count=360,segments=[],geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*8*3),3)
 const tint=new T.BufferAttribute(new Float32Array(count*8*4),4)
 const uv=[],indices=[]
 for(let i=0;i<count*2;i++){
  const j=i*4
  indices.push(j,j+1,j+2,j+2,j+1,j+3)
  uv.push(0,0,1,0,0,1,1,1)
 }
 geo.setIndex(indices)
 geo.setAttribute('position',pos)
 geo.setAttribute('color',tint)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const canvas=document.createElement('canvas')
 canvas.width=64;canvas.height=48
 const c=canvas.getContext('2d')
 c.fillStyle='#9f431b';c.fillRect(0,0,64,48)
 c.strokeStyle='#562509';c.lineWidth=9
 c.beginPath();c.moveTo(0,12);c.lineTo(32,30);c.lineTo(64,12);c.stroke()
 c.fillStyle='#ffe49a';c.fillRect(0,0,4,48);c.fillRect(60,0,4,48)
 const strip=new T.Mesh(geo,new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),
  transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 strip.frustumCulled=false
 world.add(strip)
 let previous,cursor=0
 function record(v){
  if(v.air||v.ramp||v.stunt||v.wet){previous=null;return}
  if(previous&&Math.hypot(wrapSand(v.a-previous.a),wrapSand(v.b-previous.b))<.39)return
  const angle=v.heading+.33*v.turn*Math.abs(v.turn)
  const dx=Math.sin(angle),dz=Math.cos(angle)
  const next={a:v.a,b:v.b,edges:[],wet:v.tireWetness,stamp:time}
  const halfWidth=.33+.09*v.tireWetness
  for(const side of [-1,1])for(const edge of [side*1.16-halfWidth,side*1.16+halfWidth]){
   const a=v.a-1.11*dx+edge*dz,b=v.b+1.11*dz+edge*dx
   next.edges.push({a,b,height:sandHeight(a,b)+.065})
  }
  if(previous)segments[cursor++%count]=[previous,next]
  previous=next
 }
 function draw(v){
  let n=0
  for(const segment of segments){
   // A quad must never straddle the far seam and stretch across the map.
   if(Math.hypot(wrapSand(segment[0].a-v.a),wrapSand(segment[0].b-v.b))>140)continue
   for(let side=0;side<4;side+=2)for(const sample of segment)for(let i=side;i<side+2;i++){
    const p=sample.edges[i]
    // Tires dry over three seconds. Imprints already in the sand dry more slowly.
    const wet=sample.wet*clamp((10-time+sample.stamp)/6)
    tint.setXYZW(n,1-.81*wet,1-.64*wet,1+.32*wet,.56+.38*wet)
    pos.setXYZ(n++,v.a+wrapSand(p.a-v.a),p.height,v.b+wrapSand(p.b-v.b))
   }
  }
  geo.setDrawRange(0,n/4*6)
  pos.needsUpdate=tint.needsUpdate=true
 }
 return {record,draw,reset(){previous=null;cursor=segments.length=0}}
}

function desertExtras(world){
 const extras=[]
 const ramp=new T.Group(),pickup=new T.Group()
 function rampFace(parent,side,width,base,edge){
  const deck=group(parent)
  deck.position.set(0,.96,side*2.5)
  deck.rotation.x=side*Math.atan(.4)
  box(deck,base,0,0,0,width,.15,5.39)
  for(const s of [-1,1]){
   box(deck,edge,s*width*.47,.09,0,width*.054,.15,5.39,true)
   for(let j=-1;j<=1;j++)box(deck,white,s*width*.16,.09,j*1.52,width*.37,.06,.45,true).rotation.y=-side*s*.49
  }
 }
 // Opposed faces let the same jump work in either direction.
 for(const side of [-1,1])rampFace(ramp,side,8,0xff5716,0xffde26)
 for(let i=-4;i<=4;i++)box(ramp,0xb6351c,0,0,i,7.94,3.6-.8*Math.abs(i),1)
 // A single blue uphill face points at the far shore.
 const launch=new T.Group()
 rampFace(launch,1,9,0x0065ed,0x00faff)
 for(let i=0;i<5;i++)box(launch,0x1038a5,0,0,i+.5,8.94,3.6-.8*i,1)
 for(const shore of shoreRamps){
  const m=launch.clone()
  world.add(m)
  extras.push({m,a:shore.a,b:shore.b,jump:true,angle:shore.angle,shore,ready:0})
 }
 const bolt=new T.Shape()
 bolt.moveTo(.1,1.22)
 for(const [a,b] of [[-.83,-.15],[-.14,-.15],[-.36,-1.23],[.86,.24],[.19,.24],[.66,1.22]])bolt.lineTo(a,b)
 bolt.closePath()
 shape(pickup,new T.ExtrudeGeometry(bolt,{depth:.16,bevelSize:.045,bevelThickness:.045,bevelSegments:1}),
  0xffe729,0,0,0,1,1,1,true)
 shape(pickup,new T.TorusGeometry(1.52,.155,8,36),0x00ecff,0,0,0,1,1,1,true)
 shape(pickup,new T.TorusGeometry(1.52,.08,8,36),white,0,0,.11,1,1,1,true)
 function add(a,b,angle){
  const jump=angle!==undefined
  const m=(jump?ramp:pickup).clone()
  world.add(m)
  extras.push({m,a,b,jump,angle,base:sandHeight(a,b),ready:0})
 }
 add(0,27);add(0,-28,0);add(0,-114);add(0,135,0)
 for(const side of [-1,1]){
  const a=61*side
  add(a,21*Math.sin(a*desertAngle*2),Math.PI/2+Math.atan(42*desertAngle*Math.cos(a*desertAngle*2)))
  add(124*side,21*Math.sin(124*side*desertAngle*2))
  add(35*side,21*Math.sin(35*side*desertAngle*2))
 }
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6+Math.PI/12
  add(100*Math.cos(angle),100*Math.sin(angle),i%3===1?angle:undefined)
 }
 for(let i=0;i<26;i++){
  const a=wrapSand(i*93.67+33),b=wrapSand(i*i*19.76+46)
  if(trailDistance(a,b)>15&&rampClearance(a,b)>8)add(a,b)
 }
 return extras
}
function checkDesertExtras(v,dt){
 if(v.ramp){
  v.ramp.progress=Math.min(1,v.ramp.progress+v.speed*dt/5)
  return
 }
 for(const item of desert.extras){
  if(time<item.ready)continue
  const a=wrapSand(v.a-item.a),b=wrapSand(v.b-item.b)
  if(Math.abs(a)>8||Math.abs(b)>8)continue
  if(item.jump){
   if(v.air||v.stunt)continue
   const along=a*Math.sin(item.angle)-b*Math.cos(item.angle)
   const across=a*Math.cos(item.angle)+b*Math.sin(item.angle)
   if(Math.abs(across)>5.3||Math.abs(along)>5)continue
   if(item.shore&&(along>0||Math.cos(v.heading-item.angle)<.5))continue
   v.ramp={progress:clamp(1-Math.abs(along)/5),shore:item.shore}
   item.ready=time+2.5
   return
  }
  if(a*a+b*b>10||Math.abs(v.height-item.base)>3)continue
  item.ready=time+7
  v.boost=time+3
  boostSound(1);coinChime(1.18)
 }
}
function showDesertExtras(v){
 for(const {m,a,b,base,jump,angle,ready} of desert.extras){
  const dx=wrapSand(a-v.a),dz=wrapSand(b-v.b)
  m.visible=(jump||time>=ready)&&dx*dx+dz*dz<140*140
  if(!m.visible)continue
  m.position.set(v.a+dx,jump?0:base+1.9+.28*Math.sin(time*4+a),v.b+dz)
  m.rotation.y=jump?-angle:-v.heading
  if(!jump)m.rotation.z=Math.sin(time*4+b)*.16
 }
}

function landingSpray(world){
 const burst=group(world)
 const grain=new T.IcosahedronGeometry(1)
 for(let i=0;i<42;i++){
  const color=[0xffeaba,0xffca64,0xfff9e6,0xffad44][i%4]
  const m=shape(burst,grain,color,0,0,0,1,1,1,true)
  m.userData={angle:i*2.4,speed:5+i%9,up:3+(i*7)%8}
 }
 return burst
}
function bigLanding(v){
 v.landing={a:v.a,b:v.b,start:time,dx:Math.sin(v.heading)*v.speed,dz:-Math.cos(v.heading)*v.speed,water:waterDepth(v.a,v.b)>0}
 v.bounce=.23
 vibrateHit([38,30,22])
 if(v.landing.water||!audio||muted)return
 // A double suspension thud with a softer, longer tail of scattering sand.
 impactSound(false)
 beep(105,36,.36)
 const rate=audio.sampleRate
 const clip=audio.createBuffer(1,Math.ceil(rate*.55),rate),data=clip.getChannelData(0)
 let low=0
 for(let i=0;i<data.length;i++){
  const t=i/rate,noise=Math.random()*2-1
  low+=(noise-low)*.19
  data[i]=(.16*low+.035*noise)*Math.min(1,t*22)*Math.exp(-6*t)
  if(t>.092)data[i]+=.14*Math.sin((t-.092)*395)*Math.exp(-23*(t-.092))
 }
 const source=audio.createBufferSource()
 source.buffer=clip;source.connect(audio.destination);source.start()
}
function showLanding(v){
 const burst=desert.burst
 if(!v.landing)return
 const t=time-v.landing.start
 burst.visible=!v.landing.water&&t<.72
 if(!burst.visible)return
 for(const m of burst.children){
  const {angle,speed,up}=m.userData
  const r=1.4+speed*t*1.65,carry=t*.72*(1-t)
  const a=v.a+wrapSand(v.landing.a-v.a+Math.cos(angle)*r+carry*v.landing.dx)
  const b=v.b+wrapSand(v.landing.b-v.b+Math.sin(angle)*r+carry*v.landing.dz)
  m.position.set(a,sandHeight(a,b)+Math.max(.1,t*(up-13*t)),b)
  m.scale.setScalar((.24+.035*up)*(1-t/.72))
 }
}

// Lay water at a single elevation across the low triangles. The sand hides
// the dry part of each triangle, so even small spurs cut into the surface.
function addPonds(tile,grid){
 const pos=grid.attributes.position,tri=grid.index.array
 const points=[],depths=[],uv=[],indices=[],vertices=new Map()
 function vertex(i){
  if(!vertices.has(i)){
   const a=pos.getX(i),b=pos.getZ(i),depth=waterLevel-pos.getY(i)
   vertices.set(i,points.length/3)
   points.push(a,waterLevel,b)
   depths.push(depth)
   uv.push(a/36,b/36)
  }
  return vertices.get(i)
 }
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i],b=tri[i+1],c=tri[i+2]
  if(Math.min(pos.getY(a),pos.getY(b),pos.getY(c))<waterLevel)
   indices.push(vertex(a),vertex(b),vertex(c))
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('depthBelowWater',new T.Float32BufferAttribute(depths,1))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices)
 const surface=document.createElement('canvas')
 surface.width=surface.height=512
 const c=surface.getContext('2d')
 c.fillStyle='#b4d9ef';c.fillRect(0,0,512,512)
 c.lineCap='round'
 for(let i=0;i<125;i++){
  const a=i*137%512,b=i*i*23%511,s=4+i%14
  c.strokeStyle=i%3?'#ffffff':'#008ed040'
  c.lineWidth=2+i%3
  c.beginPath()
  c.moveTo(a-s,b)
  c.quadraticCurveTo(a,b+4,a+s,b-1)
  c.stroke()
 }
 const map=new T.CanvasTexture(surface)
 map.wrapS=map.wrapT=T.RepeatWrapping
 // Shade after interpolation so the pale shallows trace the actual waterline
 // instead of outlining the triangles of the desert mesh.
 const material=new T.MeshBasicMaterial({map})
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float depthBelowWater; varying float depthAtPixel;\n'+
   shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndepthAtPixel=depthBelowWater;')
  shader.fragmentShader='varying float depthAtPixel;\n'+
   shader.fragmentShader.replace('#include <map_fragment>',`
    float glint=texture2D(map,vMapUv).r;
    vec3 shallows=mix(vec3(.82,1.,1.),vec3(.02,.91,.87),smoothstep(0.,.086,depthAtPixel));
    vec3 water=mix(shallows,vec3(.002,.34,.79),smoothstep(.07,.24,depthAtPixel));
    diffuseColor.rgb=water+vec3((glint-.706)*.55);
   `)
 }
 tile.add(new T.Mesh(geometry,material))
}

function buggyWater(world){
 const count=120,drops=[],dummy=new T.Object3D()
 const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial(),count)
 spray.frustumCulled=false
 for(let i=0;i<count;i++)spray.setColorAt(i,new T.Color([0xffffff,0x75f2ff,0x1fc7ff][i%3]))
 world.add(spray)
 const ring=new T.RingGeometry(.88,1,40).rotateX(-Math.PI/2)
 const wakes=Array.from({length:10},()=>{
  const m=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xf1ffff,transparent:true,depthWrite:false}))
  world.add(m)
  return {m}
 })
 let cursor=0,wake=0,next=0,splatter=0,sound
 function reset(){
  cursor=wake=next=splatter=spray.count=drops.length=0
  for(const p of wakes)p.m.visible=false
 }
 function splashSound(){
  if(!audio||muted)return
  if(!sound){
   const rate=audio.sampleRate
   sound=audio.createBuffer(1,Math.ceil(rate*.56),rate)
   const samples=sound.getChannelData(0)
   let low=0
   for(let i=0;i<samples.length;i++){
    const t=i/rate,noise=Math.random()*2-1
    low+=(noise-low)*(.035+.36*Math.exp(-t*7))
    const hiss=.31*low+.04*noise
    samples[i]=Math.min(1,t*38)*Math.exp(-t*8)*hiss*(1+.3*Math.sin(93*t))
   }
  }
  const src=audio.createBufferSource()
  src.buffer=sound;src.connect(audio.destination);src.start()
 }
 function contact(v,dt){
  const depth=waterDepth(v.a,v.b)
  const inside=!v.air&&!v.stunt&&!v.ramp&&depth>0
  const entered=inside&&!v.wet
  v.wet=inside
  if(!inside){splatter=0;return}
  const landed=entered&&v.landing?.water&&time-v.landing.start<.08
  if(entered){
   splashSound()
   splatter=landed?68:34
   next=0
  }
  const dx=Math.sin(v.heading),dz=-Math.cos(v.heading)
  if(time>=next&&depth>.08){
   const p=wakes[wake++%wakes.length]
   p.a=v.a;p.b=v.b;p.start=time;p.m.visible=true;p.radius=Math.min(4.7,depth*21)
   next=time+2.6/v.speed
  }
  splatter+=dt*(62+v.speed*2.6)
  while(splatter>=1){
   splatter--
   const side=cursor%2?1:-1
   const lateral=side*(3+Math.random()*6)
   const forward=v.speed*(.36+.48*Math.random())
   const up=(3+Math.random()*5)*(entered?1.36:1)*(landed?1.4:1)
   const p=drops[cursor%count]??={}
   cursor++
   p.start=time
   p.a=v.a+side*dz*1.14+dx*.85
   p.b=v.b-side*dx*1.14+dz*.85
   p.va=dx*forward+dz*lateral;p.vb=dz*forward-dx*lateral
   p.up=up;p.size=.075+.185*Math.random()
  }
 }
 function draw(v){
  let n=0
  for(const p of drops){
   const t=time-p.start,y=.24+t*(p.up-15*t)
   if(y<waterLevel)continue
   const size=p.size*(1-.65*t)
   dummy.position.set(v.a+wrapSand(p.a+p.va*t-v.a),y,v.b+wrapSand(p.b+p.vb*t-v.b))
   dummy.scale.set(size,size*(1+Math.abs(p.up-30*t)*.12),size)
   dummy.updateMatrix()
   spray.setMatrixAt(n++,dummy.matrix)
  }
  spray.count=n;spray.instanceMatrix.needsUpdate=true
  for(const p of wakes){
   if(!p.m.visible)continue
   const t=(time-p.start)/.62
   if(t>=1){p.m.visible=false;continue}
   p.m.position.set(v.a+wrapSand(p.a-v.a),waterLevel+.01,v.b+wrapSand(p.b-v.b))
   p.m.scale.setScalar(1.1+(p.radius-1.1)*t)
   p.m.material.opacity=.78*(1-t)
  }
 }
 return {contact,draw,reset,spray}
}
