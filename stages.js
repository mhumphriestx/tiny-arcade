const stageGoal=50
const stages=[
 {name:'City',jacket:['#ff2663','#b01153'],ground:0x7e399e,road:[0x402e70,0x382761],edge:0xff3467,fog:0xff9797,
  lanes:[0,-3,0,3,3,0,-3],bends:z=>7*Math.sin(z*.029)+4*Math.sin(z*.046)},
 {name:'Mountain',jacket:['#399aff','#2348ac'],ground:0x75ce77,road:[0x465579,0x404e70],edge:0x1387fa,fog:0xbef5ff,
  lanes:[0,3,0,-3,-3,0,3],bends:z=>6*Math.sin(z*.04)-3*Math.sin(z*.063)},
 {name:'Desert',jacket:['#ff841c','#c34017'],ground:0xffb54d,road:[0x674055,0x5b394f],edge:0xff4b28,fog:0xffdc95,
  lanes:[0,0,-3,0,3,3,0,-3],bends:z=>9*Math.sin(z*.021)+3*Math.sin(z*.052)},
 {name:'Coast',jacket:['#00d6ce','#0074a9'],ground:0x0bcbd6,road:[0x466793,0x405e88],edge:0xff4d81,fog:0x97f4ff,
  lanes:[0,3,3,0,-3,-3,0],bends:z=>-8*Math.sin(z*.032)-2*Math.sin(z*.057)},
 {name:'Forest',jacket:['#54c63b','#13744c'],ground:0x96d84c,road:[0x664159,0x59374f],edge:0xffba18,fog:0xd8fbb2,
  lanes:[0,-3,-3,0,3,0,0,3],bends:z=>5*Math.sin(z*.056)+6*Math.sin(z*.024)}
]
function coinLane(index){
 const lanes=race.theme.lanes
 return lanes[index%lanes.length]
}
function setupStage(stage){
 race.stage=stage
 race.theme=stages[stage]
 // A visible opening pad bridges the first five-coin boost to the regular pads.
 spawnItem('boost',6,(coinLane(5)+coinLane(6))/2)
 for(const item of items){
  if(item.kind!=='obstacle')continue
  // Keep the city cone, replacing the other model only on a stage change.
  const [cone,old]=item.m.children
  cone.visible=stage===0
  if(old)item.m.remove(old)
  item.model=cone
  item.crab=null
  if(stage){
   const model=group(item.m)
   item.model=model
   stageObstacle(model,stage)
   if(stage===3)item.crab=model
  }
 }
 scene.fog.color.setHex(race.theme.fog)
 background(2)
}
const pine=new THREE.ConeGeometry(1,1,9)
function roadside(parent,side,index){
 const m=group(parent),stage=race.stage
 m.position.x=side*(8+index%3*.45)
 if(stage===4){
  const leaf=[0x29ac56,0x8aca30,0xffa526,0x5ccc48][(index+side+1)%4]
  for(const [offset,y,z] of [[0,5.1,0],[5,6,-5],[12,7,2]]){
   const tree=group(m)
   tree.position.set(side*offset,0,z)
   box(tree,0x743446,0,y*.46,0,.9,y,.86)
   ball(tree,leaf,0,y-.5,0,2.35,1.82,2.15)
   ball(tree,leaf,-.66,y+.34,0,2.12,2.24,2.25)
   ball(tree,leaf,1.13,y+.1,0,1.64,1.72,1.78)
  }
  ball(m,0x239442,0,.42,1,1.46,.86,1.08)
  for(let j=0;j<3;j++)ball(m,j===1?white:gold,side*(j-1)*.6,.73+j*.16,1.86,.19)
 }else if(stage===1){
  m.scale.setScalar(.85+.12*(index%4))
  box(m,0x71384b,0,1.3,0,.6,2.8,.6)
  for(let j=0;j<3;j++)shape(m,pine,[0x137064,0x159667,0x41bf70][j],0,2.5+j*1.45,0,2-j*.35,3.6,2-j*.35)
  shape(m,pine,white,0,6.3,0,.69,1.92,.69)
 }else if(stage===2){
  m.scale.setScalar(.72+.16*(index%4))
  const green=0x079665
  box(m,green,0,2.1,0,.77,4.4,.77)
  ball(m,green,0,4.3,0,.39)
  for(const s of [-1,1]){
   const y=1.45+(s===side ? .76:0)
   box(m,green,s*.68,y,0,1.35,.55,.58)
   box(m,green,s*1.15,y+.55,0,.56,1.6,.58)
   ball(m,green,s*1.15,y+1.35,0,.28)
  }
  ball(m,0xff2374,0,4.72,0,.32,.24,.32)
  ball(m,0xce562f,-1,.22,.1,.84,.56,.68)
 }else if(stage===3&&side===1){
  // Red and white channel markers on the water side.
  box(m,white,0,.64,0,.32,1.5,.32)
  box(m,red,0,1.12,0,.34,.32,.34)
  ball(m,gold,0,1.55,0,.21)
  for(let j=0;j<4;j++)box(m,0x93ffff,3+j*3,.01,-j*2,1+j*.5,.021,.18,true)
 }else{
  box(m,stage?0x9c5938:0x371855,0,3.25,0,.39,6.5,.45)
  for(let j=0;j<7;j++){
   const leaf=group(m);leaf.rotation.y=j*6.28/7
   ball(leaf,j%2?0x19dcb5:0x048797,1.4,6,0,2,.24,.57).rotation.z=-.26
  }
 }
}
function stageSky(c,w,h,stage){
 if(!stage)return sunset(c,w,h)
 const mountain=stage===1,desert=stage===2
 const sky=c.createLinearGradient(0,0,0,h*.33)
 sky.addColorStop(0,stage===4?'#18bddd':mountain?'#386aec':desert?'#f65155':'#0083ee')
 sky.addColorStop(1,stage===4?'#fff8a2':mountain?'#d7ffff':desert?'#ffe689':'#a7fcff')
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 const r=Math.min(w*.09,h*.084)
 oval(c,w*.68,h*.15,r,r,'#fff8b0')
 c.save();c.scale(w,h)
 function poly(color,points){
  c.fillStyle=color;c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fill()
 }
 for(const [x,y] of [[.18,.12],[.4,.19],[.8,.09],[.95,.17]]){
  for(const [dx,dy,s] of [[-.038,0,.021],[.029,-.003,.027],[0,-.014,.035],[0,.003,.028]])
   oval(c,x+dx,y+dy,s,s*.72,desert?'#ffbd89':'#ffffff')
 }
 if(stage===4){
  for(let i=0;i<10;i++)oval(c,i*.12,.36,.15,.149+.048*Math.cos(3*i),'#67c594')
  for(let i=0;i<60;i++){
   const x=i/58,y=.197+.05*Math.sin(i*.41)+.025*Math.sin(i*5)
   poly('#228b72',[[x-.04,.36],[x,y],[x+.04,.36]])
  }
  for(let i=0;i<32;i++)oval(c,i/30,.345,.049,.054+.019*Math.sin(i*4),'#51ad44')
 }else if(mountain){
  for(const [x,y,d] of [[.06,.15,.19],[.33,.08,.23],[.6,.16,.21],[.85,.045,.24],[.13,.065,.27],[.72,.125,.22],[.97,.165,.2]]){
   const base=.36,l=x-d,b=x+d
   poly('#6388cd',[[l,base],[x,y],[b,base]])
   poly('#395aa1',[[x,y],[x-.018,y+.107],[x+.024,y+.144],[x,base],[b,base]])
   poly('#faffff',[[x,y],[x+d*.43,y+(base-y)*.43],[x+.029,y+.073],[x+.006,y+.105],[x-.017,y+.063],[x-d*.41,y+(base-y)*.41]])
  }
  for(let i=0;i<8;i++)oval(c,i*.15,.37,.16,.09+.04*Math.sin(i*2),'#298888')
 }else if(desert){
  for(const [x,y,d] of [[.12,.09,.13],[.32,.17,.07],[.58,.22,.09],[.86,.1,.12],[.98,.15,.08]]){
   poly('#df6035',[[x-d*1.6,.35],[x-d*.78,y+.11],[x-d*.65,y],[x+d*.48,y],[x+d*.58,y+.037],[x+d*.72,y+.134],[x+d*1.65,.35]])
   poly('#a63845',[[x,y],[x+d*.48,y],[x+d*.58,y+.037],[x+d*.72,y+.134],[x+d*1.65,.35],[x+d*.31,.35],[x-.009,y+.102]])
   poly('#ff9350',[[x-d*.65,y],[x+d*.48,y],[x+d*.54,y+.018],[x-d*.67,y+.018]])
  }
  for(let i=0;i<7;i++)oval(c,i*.175,.38,.21,.096+.04*Math.cos(i*3),'#f48932')
 }else{
  c.fillStyle='#109cdb';c.fillRect(0,.274,1,.13)
  for(const x of [.08,.29,.89]){
   oval(c,x,.29,.105,.055,'#17a781')
   oval(c,x+.043,.292,.084,.035,'#62cc65')
  }
  for(const x of [.2,.61,.77]){
   poly('#fffdf1',[[x,.192],[x,.274],[x-.036,.274]])
   poly('#ff4162',[[x+.004,.207],[x+.029,.274],[x+.004,.274]])
   poly('#233e80',[[x-.044,.28],[x+.037,.28],[x+.023,.294],[x-.031,.294]])
  }
 }
 c.restore()
}

// A shared 3D sign lets depth testing and the road fog handle the approach.
let finishGate
function buildGate(){
 const sign=document.createElement('canvas')
 sign.width=1024;sign.height=180
 const c=sign.getContext('2d')
 c.fillStyle='#241750';c.fillRect(0,0,1024,180)
 c.fillStyle='#ff2660';c.fillRect(10,10,1004,160)
 for(const left of [10,758])for(let i=0;i<8;i++)for(let j=0;j<5;j++){
  c.fillStyle=(i+j)%2?'#201843':'white'
  c.fillRect(left+i*32,10+j*32,32,32)
 }
 c.font='126px Fun, sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.lineWidth=15;c.lineJoin='round';c.strokeStyle='#241750';c.fillStyle='white'
 c.strokeText('FINISH',512,93,428);c.fillText('FINISH',512,93,428)
 const texture=new T.CanvasTexture(sign)
 texture.colorSpace=T.SRGBColorSpace
 const gate=new T.Group()
 const banner=new T.Mesh(new T.PlaneGeometry(12.7,2.24),new T.MeshBasicMaterial({map:texture}))
 banner.position.set(0,6.05,.22);gate.add(banner)
 for(let i=0;i<20;i++)for(let j=0;j<3;j++)
  box(gate,(i+j)%2?white:navy,(i-9.5)*.6,.055,(j-1)*.6,.605,.03,.605,true)
 for(const side of [-1,1]){
  box(gate,navy,side*6.2,3.7,0,.33,7.4,.35)
  box(gate,gold,side*6.2,2.45,.19,.19,4.9,.05,true)
  ball(gate,gold,side*6.2,7.4,0,.32)
 }
 return gate
}
function startFinish(){
 combo=null
 stopBoostSound()
 screech.pause()
 race.slow=race.until=0
 race.boostLevel=1
 race.boost=time+5
 boostSound()
 finishGate??=buildGate()
 const gate=finishGate
 // Start beyond the fog with a valid position even on the pickup frame.
 const ahead=roadLength-12
 gate.position.set(curve(distance+ahead)-curve(distance),0,-ahead)
 scene.add(gate)
 race.finish={gate,at:distance+ahead,start:time,speed:18,nextBurst:0,burst:0}
}
function updateFinish(){
 const f=race.finish,t=time-f.start
 x=y=.5
 // Victory sprint. Keep the gate on the horizon and slow just before crossing.
 const remaining=f.at-distance
 const target=f.crossed?18*clamp(1-(time-f.crossed)/1.35):18+42*clamp(remaining/58)
 f.speed=18+(target-18)*clamp(t/.58)
 if(f.crossed&&time-f.crossed>4.2){
  init((race.stage+1)%stages.length)
 }
}
function moveFinish(road){
 const f=race.finish,z=f.at-distance
 f.gate.position.set(road(z),0,-z)
 if(z>0&&time>=f.nextBurst){
  f.nextBurst=time+.47
  const side=f.burst++%2?1:-1
  const a=w*(.5+side*(.21+Math.random()*.15)),b=h*(.18+Math.random()*.18)
  const color=['#fff444','#ff4ab0','#36ffef','#ff9030'][f.burst%4]
  for(let i=0;i<32;i++){
   const angle=i*Math.PI/16,speed=Math.min(w,h)*(i%2 ? .26:.47)
   particles.push({a,b,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-h*.18,
    life:.82,c:i%5?color:'white',spark:true})
  }
 }
 if(z<=0&&!f.crossed){
  f.crossed=time
  playRaceClip(crowd)
  race.boost=race.boostLevel=0
  coinChime()
  for(let i=0;i<115;i++)particles.push({
   a:w*(i%2),b:h*.72,vx:(i%2?-1:1)*w*(.1+Math.random()*.55),
   vy:-Math.sqrt(h)*(12+Math.random()*23),life:2.3,
   c:['#ffd636','#ff4988','#42ffdf','#ffffff','#9e6aff'][i%5]
  })
 }
}
function waveFlag(x,y,scale,side){
 ctx.save();ctx.translate(x,y);ctx.scale(scale*side,scale)
 const wave=i=>Math.sin(i*.85-time*7)*i*.055
 for(let i=0;i<8;i++)for(let j=0;j<5;j++){
  const a=wave(i)+j,b=wave(i+1)+j
  ctx.fillStyle=(i+j)%2?'#201843':'#fff'
  ctx.beginPath();ctx.moveTo(i,a);ctx.lineTo(i+1.04,b)
  ctx.lineTo(i+1.04,b+1.05);ctx.lineTo(i,a+1.05);ctx.closePath();ctx.fill()
 }
 ctx.restore()
}
function drawStageHud(size){
 const f=race.finish
 if(f?.crossed){
  trophyScene(time-f.crossed)
  return
 }
 if(f){
  boostExhaust()
  const progress=clamp(1-(f.at-distance)/(roadLength-12))
  const width=Math.min(w*.42,h*.87),left=w/2-width/2,top=h*.18
  badge('Final boost!',w/2,top*.55,Math.min(w*.065,h*.087),'center')
  line([left,top,left+width,top],'#18245c',14)
  line([left,top,left+width*progress,top],'#ffdf26',8)
  oval(ctx,left+width*progress,top,7,7,'#fff')
  waveFlag(left+width,top-11,3.6,1)
 }else badge('Coins  '+score+' / '+stageGoal,24,37,size)
 badge((race.stage+1)+'  •  '+race.theme.name,24,h-34,size*.85)
 if(!f&&race.stage&&time<2.6){
  ctx.globalAlpha=clamp(2.6-time)
  badge(race.theme.name,w/2,h*.18,Math.min(w*.085,h*.11),'center')
  ctx.globalAlpha=1
 }
}
function trophyScene(t){
 const scale=Math.min(h/440,w/500)
 ctx.save()
 ctx.translate(w/2,h/2);ctx.scale(scale,scale)
 ctx.globalAlpha=clamp(t*4)
 ctx.save();ctx.rotate(t*.24)
 for(let i=0;i<20;i++){
  ctx.rotate(Math.PI/10)
  ctx.fillStyle='#ffeb8b1c';ctx.beginPath();ctx.moveTo(0,0)
  ctx.lineTo(340,-18);ctx.lineTo(340,18);ctx.fill()
 }
 ctx.restore()
 for(const s of [-1,1]){
  ctx.save();ctx.scale(s,1);ctx.translate(135,1);ctx.rotate(.38+.14*Math.sin(t*6))
  line([0,-104,0,88],'#3c265d',10)
  line([0,-104,0,88],'#ffc545',5)
  waveFlag(0,-99,13,1)
  oval(ctx,0,-106,7,7,'#fff099')
  ctx.restore()
 }
 badge(race.theme.name+' complete!',0,-176,42,'center')
 ctx.save()
 ctx.translate(0,180*(1-clamp(t*2.7))**2+4*Math.sin(t*5))
 presenter(t)
 ctx.restore()
 badge('Next  •  '+stages[(race.stage+1)%stages.length].name,0,176,29,'center')
 ctx.restore()
}
// The presenter lifts the cup with one hand and leans into the pose.
function presenter(t){
 const ink='#271538',skin='#ffbf91',shade='#de7459'
 const [suit,panel]=race.theme.jacket
 const dot=(x,y,r,color,ry=r)=>oval(ctx,x,y,r,ry,color)
 const fill=(d,color)=>{ctx.fillStyle=color;ctx.fill(new Path2D(d))}
 ctx.save();ctx.translate(-51,0)
 const lift=43*(1-clamp((t-.26)*1.55))**2+3*Math.sin(t*5)-14
 // Waves behind the shoulders and a streak of reflected sunset.
 fill('M-40 -90 Q-59 -52 -72 -42 C-121 -9 -59 12 -100 43 Q-55 47 -35 11 L37 31 Q86 23 61 -27 Q49 -50 45 -94Z',ink)
 fill('M-42 -84 C-56 -20 -93 -56 -81 22 Q-90 -7 -45 -25 L-30 -68Z','#883341')
 fill('M38 -84 Q40 -47 58 -29 Q75 -7 55 13 Q66 -10 45 -21Z','#9f3e49')
 // Fitted team jacket, piping and checker belt.
 fill('M-33 85 L-79 62 L-58 -6 Q-55 -21 -26 -22 L17 -27 Q61 -21 62 1 L33 76 L52 132 L-55 132Z',ink)
 fill('M-39 -16 L-19 -27 L10 -26 L44 -17 Q69 23 34 52 L28 82 L45 132 H-49 L-30 76 L-47 18Z',suit)
 fill('M-35 16 L-24 40 L-12 51 L-12 85 L-30 87Z',panel)
 fill('M-24 -24 L-12 -30 L15 -30 L27 -20 L9 24Z',ink)
 fill('M-15 -57 H14 L17 -20 L8 9 L-15 -18Z',skin)
 fill('M-15 -54 L14 -48 L15 -40 L-5 -22 L-15 -30Z',shade)
 fill('M-26 -28 L-5 3 L-16 0 L7 28 L-34 -15Z','white')
 fill('M25 -28 L15 2 L26 -4 L10 26 L38 -15Z','white')
 line([9,25,1,87],'#fff2cb',3)
 line([-33,86,32,86],ink,16)
 ctx.fillStyle='white'
 for(let i=-4;i<=4;i++)ctx.fillRect(i*7-4,79+Math.abs(i%2)*7,7,7)
 fill('M-46 -18 Q-61 -20 -70 0 L-94 52 Q-98 62 -85 73 L-39 101 L-25 76 L-61 51 L-36 15Z',panel)
 fill('M-47 -14 Q-61 -11 -63 3 L-88 53 L-70 50 L-41 5Z',suit)
 line([-62,5,-48,12],'white',6)
 line([-56,83,-44,68],ink,12)
 fill('M-46 85 L-34 72 Q-22 73 -10 80 Q-6 85 -16 84 L-23 83 L-10 98 Q-10 105 -20 101 L-35 95Z',skin)
 line([47,-3,67,61,112,lift+38],ink,33)
 line([46,-4,68,59,111,lift+37],suit,24)
 line([43,16,63,10],'white',6)
 line([91,lift+36,100,lift+55],ink,13)
 // Tilted head with a swept fringe, hoop earrings and a blinking smile.
 ctx.save();ctx.translate(-1,-82);ctx.rotate(.105+.034*Math.sin(t*3))
 dot(-2,-7,47,ink,51)
 for(const side of [-1,1]){
  dot(side*34,8,7,shade,11)
  ctx.strokeStyle='#ffd555';ctx.lineWidth=3;ctx.beginPath()
  ctx.ellipse(side*36,24,6,10,0,0,Math.PI*2);ctx.stroke()
 }
 fill('M-35 -21 Q-28 -50 9 -42 Q45 -39 34 13 Q28 35 9 44 Q4 47 -4 43 Q-31 32 -34 8Z',skin)
 fill('M-39 6 Q-48 -37 -21 -49 Q2 -62 18 -46 Q49 -44 38 6 Q18 -3 14 -28 Q3 -9 -39 6Z',ink)
 fill('M-43 17 Q-55 -37 -15 -50 Q5 -56 14 -43 Q-1 -17 -33 -10 Q-41 -2 -43 17','#853044')
 fill('M-41 -10 Q-35 -43 7 -47 Q-25 -38 -41 -10 M20 -41 Q40 -34 40 -9Z','#eb7154')
 for(const side of [-1,1]){
  ctx.save();ctx.translate(3+16*side,6);ctx.scale(side,1)
  fill('M-10 -8 Q-5 -17 11 -11 Q14 -9 13 -8 Q1 -12 -10 -6Z',ink)
  dot(4,11,8,'#ff9278',3)
  if(Math.abs(t-2.36)>.085){
   fill('M-10 0 Q-2 -8 10 -2 Q4 9 -10 0','white')
   dot(0,0,4.7,'#692839',5.2);dot(0,0,3,ink,4)
   dot(-1,-2,1.5,'white')
  }
  fill('M-10 1 Q-3 -7 8 -5 L15 -7 L10 -3 L15 -4 L10 0 Q0 -5 -10 1',ink)
  ctx.restore()
 }
 fill('M4 7 L9 15 L2 15',shade)
 fill('M-10 22 Q3 26 18 19 Q5 41 -10 22','#ce1744')
 fill('M-8 23 Q3 25 16 21 Q4 30 -8 23','white')
 ctx.restore()
 ctx.translate(116,lift);ctx.scale(.89,.89)
 for(const side of [-1,1]){
  ctx.beginPath();ctx.ellipse(side*39,-23,21,26,side*.4,0,Math.PI*2)
  ctx.lineWidth=9;ctx.strokeStyle='#ffb30b';ctx.stroke()
 }
 const metal=ctx.createLinearGradient(-46,0,46,0)
 ;['#ff8a00','#fff694','#ffcd08','#ff9400','#ffe859'].forEach((c,i)=>metal.addColorStop(i/4,c))
 fill('M-44 -55 H44 Q44 8 9 18 L9 40 L30 50 V58 H-30 V50 L-9 40 V18 Q-44 8 -44 -55',metal)
 line([-45,-56,45,-56],'#fff18d',10)
 line([-45,-50,45,-50],'#ff9900',4)
 fill('M0 -43 L6 -30 L21 -29 L10 -18 L13 -4 L0 -11 L-13 -4 L-10 -18 L-21 -29 L-6 -30Z','#fffde5')
 ctx.fillStyle='#31285a';ctx.fillRect(-36,58,72,23)
 ctx.fillStyle='#ffe783';ctx.fillRect(-22,63,44,12)
 fill('M-19 35 Q-15 22 -2 22 L10 25 Q13 30 6 31 L-4 31 L9 34 L8 46 L-14 46Z',shade)
 for(let i=0;i<3;i++)line([-6,33+i*5,8-i*2,33+i*5],skin,4.6)
 line([-16,40,-11,30,-1,27],skin,8)
 for(let i=0;i<4;i++){
  ctx.save();ctx.translate(i%2?54:-52,-69+i*31)
  const r=1+.45*Math.sin(t*8+i*2);ctx.scale(r,r)
  fill('M0 -11 Q1 -1 9 0 Q1 1 0 11 Q-1 1 -9 0 Q-1 -1 0 -11','white')
  ctx.restore()
 }
 ctx.restore()
}

const stone=new THREE.DodecahedronGeometry(1)
const ice=new THREE.OctahedronGeometry(1)
const timber=new THREE.CylinderGeometry(1,1,1,12).rotateZ(Math.PI/2)
// Return the actual distance to the moving obstacle, used by both rendering
// and collision checks. Its scheduled slot stays fixed on the track.
function moveObstacle(item,z){
 const m=item.model
 const phase=item.at*.071
 switch(race.stage){
  case 0:
   m.rotation.z=.11*Math.sin(time*4+phase)
   m.position.y=.85*Math.abs(m.rotation.z)
   break
  case 1:
   m.shards.forEach((shard,i)=>{shard.position.y=.77+.22*Math.sin(time*3+phase+i*2)})
   break
  case 2:
   item.lane=4.25*Math.sin(time*1.15+phase)
   m.rock.rotation.z=-item.lane/1.02
   m.rock.position.y=1+.055*Math.sin(m.rock.rotation.z*5)
   break
  case 3:
   scuttle(item)
   break
  case 4:{
   // Advance through the last part of the approach without reaching the
   // preceding coin line. Match the spin to the distance rolled.
   const rolled=7*clamp((48-z)/48)
   m.log.rotation.x=rolled/.61
   return z-rolled
  }
 }
 return z
}
function scuttle(item){
 // The same lateral position drives the crab model and the collision check.
 const phase=time*1.35+item.at*.071
 item.lane=4.15*Math.sin(phase)
 const stride=Math.cos(phase)*Math.sin(time*18+item.at)
 item.crab.legs.forEach((leg,i)=>{
  leg.position.y=.29+.085*Math.max(0,i%2?stride:-stride)
  leg.rotation.z=-Math.sign(leg.position.x)*.5+stride*.18
 })
}
function stageObstacle(m,stage){
 ball(m,0x251c43,0,.06,0,1.16,.026,.69,true)
 if(stage===1){
  m.shards=[]
  for(const s of [-1,1,0]){
   const shard=shape(m,ice,s?0x24ccff:0x8ffaff,s*.53,.77,0,.53,s?1.1:1.61,.57)
   shard.rotation.z=-s*.34
   shard.rotation.y=.48
   m.shards.push(shard)
  }
  ball(m,white,0,.15,.18,1.08,.25,.55)
 }else if(stage===2){
  const rock=m.rock=group(m)
  shape(rock,stone,0xc65128,0,0,0,1.07,1.09,1.02).rotation.z=.39
  shape(rock,stone,0xff9e4a,.56,-.26,.39,.55,.52,.57)
  shape(rock,stone,0xffba58,-.64,.26,.49,.42,.32,.41)
 }else if(stage===3){
  m.legs=[]
  ball(m,0xff3417,0,.64,0,.81,.57,.59)
  ball(m,0xffab53,0,.47,.32,.57,.32,.31)
  for(const s of [-1,1]){
   for(let i=0;i<3;i++)m.legs.push(ball(m,0xfa391f,.75*s,.29,.42-i*.39,.49,.105,.13))
   ball(m,0xff3919,s*.89,.92,0,.42,.13,.15).rotation.z=s*.94
   ball(m,0xff3819,s*1.13,1.31,0,.32,.26,.26)
   for(const j of [-1,1])ball(m,0xff5a22,s*1.13+j*.18,1.49,0,.13,.24,.2).rotation.z=-j*.38
   ball(m,white,s*.31,1.15,.27,.24,.29,.22)
   ball(m,navy,s*.31,1.17,.466,.115,.16,.07,true)
   ball(m,white,s*.31-.04,1.22,.53,.042)
  }
 }else if(stage===4){
  const log=m.log=group(m)
  log.position.y=.62
  shape(log,timber,0x8c4228,0,0,0,2.48,.61,.61)
  for(const s of [-1,1]){
   shape(log,timber,0xffbd5a,s*1.25,0,0,.04,.51,.51)
   shape(log,timber,0xc06930,s*1.28,0,0,.03,.31,.31)
   shape(log,timber,0xffcf70,s*1.3,0,0,.02,.22,.22)
  }
  for(let i=0;i<8;i++)box(log,0x642e22,0,.59*Math.sin(i*.785),.59*Math.cos(i*.785),2.41,.08,.08)
  for(const s of [-1,1]){
   ball(log,0x4c231c,s*.47,s*.37,.49,.29,.15,.15)
   ball(log,0xffaf52,s*.47,s*.39,.56,.17,.09,.11)
  }
 }
}
