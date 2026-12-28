// Dune Buggy. Repeat the same terrain seamlessly in every direction.
const desertSize=336, desertAngle=2*Math.PI/desertSize
const wrapSand=n=>n-desertSize*Math.round(n/desertSize)
let desert,buggy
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
 return t*t*(3-2*t)*(1.1+4*swell+3*crest+3.4*swell*crest)
}
function sandTile(){
 const tile=new T.Group()
 const grid=new T.PlaneGeometry(desertSize,desertSize,240,240).rotateX(-Math.PI/2)
 const pos=grid.attributes.position,colors=[]
 const sand=new T.Color(0xffad42),light=new T.Color(0xffdf78)
 const road=new T.Color(0xde7439),stripe=new T.Color(0xffefad),shade=new T.Color()
 for(let i=0;i<pos.count;i++){
  const a=pos.getX(i),b=pos.getZ(i),d=trailDistance(a,b),height=sandHeight(a,b,d)
  pos.setY(i,height)
  const ripple=Math.sin(desertAngle*(b*43+a*11)+Math.sin(a*desertAngle*12)*4)
  shade.copy(sand).lerp(light,.23+.065*ripple+height*.055)
  if(d<8)shade.copy(road).lerp(light,.08+.06*ripple)
   .lerp(stripe,clamp((d-5.25)/1.35)).lerp(sand,clamp((d-6.6)/1.4))
  colors.push(shade.r,shade.g,shade.b)
 }
 grid.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 grid.computeVertexNormals()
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
  if(trailDistance(a,b)<11)continue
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
 const car=group(world),body=group(car),tires=[]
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
 return {world,patches,horizon,skyCamera,car,body,tires,pole,flag,shadow,dust}
}

function startBuggy(){
 desert??=buildDesert()
 scene.add(desert.world)
 scene.fog=new T.Fog(0xffe2bf,52,167)
 for(const p of desert.dust)p.m.visible=false
 hero=desert.car
 buggy={a:0,b:78,height:0,speed:19,heading:0,turn:0,vy:0,pitch:0,bank:0,air:0,
  camHeight:0,spray:0,cursor:0,bounce:0,lastX:.5,idle:0,elapsed:0,flagTurn:0}
}
function moveBuggy(dt){
 const v=buggy
 v.heading+=v.turn*dt*(1.48-.41*v.speed/35)*(v.air ? .34:1)
 const dx=Math.sin(v.heading),dz=-Math.cos(v.heading)
 v.a=wrapSand(v.a+dx*dt*v.speed)
 v.b=wrapSand(v.b+dz*dt*v.speed)
 const ground=sandHeight(v.a,v.b)
 const slope=(sandHeight(v.a+dx,v.b+dz)-sandHeight(v.a-dx,v.b-dz))/2
 const bank=(sandHeight(v.a-dz,v.b+dx)-sandHeight(v.a+dz,v.b-dx))/2
 // Carry uphill momentum over the crest. Small substeps keep landings stable.
 v.height+=(v.vy-13*dt)*dt
 v.vy-=dt*26
 if(v.height>ground){
  v.air+=dt
 }else{
  if(v.air>.26){
   v.bounce=.23
   vibrateHit(24);beep(145,48,.15)
  }
  v.air=0
  v.height=ground
  v.vy=v.speed*slope
 }
 const smooth=1-Math.exp(-dt*9)
 v.pitch+=(Math.atan(v.vy/v.speed)*(v.air ? .55:1)-v.pitch)*smooth
 v.bank+=((v.air?0:Math.atan(bank))-v.bank)*smooth
 v.bounce=Math.max(0,v.bounce-dt)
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
 if(!v.air)v.spray+=dt*(10+wind*14+drift*36+(v.bounce?55:0))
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
 const v=buggy,{car,tires,body,shadow}=desert
 // Let the wheel return after a mouse sweep, or when touch steering is released.
 if(!touchPlay){
  v.idle=x===v.lastX?v.idle+dt:0
  if(v.idle>.35)x+=(.5-x)*(1-Math.exp(-dt*4))
  v.lastX=x
 }
 const steer=2*x-1,grip=trailDistance(v.a,v.b)<7
 const target=Math.sign(steer)*clamp((Math.abs(steer)-.055)/.945)
 v.turn+=(target-v.turn)*(1-Math.exp(-dt*7))
 v.speed+=((10+22*(1-y)+(grip?3:0))-v.speed)*(1-Math.exp(-dt*2))
 v.elapsed+=dt
 while(v.elapsed>=1/120){
  moveBuggy(1/120)
  v.elapsed-=1/120
 }
 const drift=v.turn*Math.abs(v.turn),wind=v.speed/35
 car.position.set(v.a,v.height+.05,v.b)
 car.rotation.set(v.pitch,-v.heading-.33*drift,v.bank,'YXZ')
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
 // Look through the corner while the chassis slides across the view.
 const back=(9.1+wind*1.1)*Math.max(1,.73*h/w)
 const angle=v.heading-.17*v.turn
 const a=v.a-Math.sin(angle)*back,b=v.b+Math.cos(angle)*back
 v.camHeight+=(v.height-v.camHeight)*(1-Math.exp(-dt*7))
 const lift=Math.max(v.camHeight+4.95,v.height+3.9,sandHeight(a,b)+2.55)
 camera.position.set(a,lift,b)
 camera.lookAt(v.a+Math.sin(v.heading)*4,v.height+2.05-Math.min(2,altitude*.46),v.b-Math.cos(v.heading)*4)
 camera.rotateZ(-drift*.053)
 camera.fov=53+wind*10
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
 steeringWheel(v.turn)
 if(time<4){
  ctx.globalAlpha=clamp(4-time)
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
