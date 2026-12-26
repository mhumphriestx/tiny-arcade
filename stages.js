const stageGoal=50
const stages=[
 {name:'City',ground:0x7e399e,road:[0x402e70,0x382761],edge:0xff3467,fog:0xff9797,
  lanes:[0,-3,0,3,3,0,-3],bends:z=>7*Math.sin(z*.029)+4*Math.sin(z*.046)},
 {name:'Mountain',ground:0x75ce77,road:[0x465579,0x404e70],edge:0x1387fa,fog:0xbef5ff,
  lanes:[0,3,0,-3,-3,0,3],bends:z=>6*Math.sin(z*.04)-3*Math.sin(z*.063)},
 {name:'Desert',ground:0xffb54d,road:[0x674055,0x5b394f],edge:0xff4b28,fog:0xffdc95,
  lanes:[0,0,-3,0,3,3,0,-3],bends:z=>9*Math.sin(z*.021)+3*Math.sin(z*.052)},
 {name:'Coast',ground:0x0bcbd6,road:[0x466793,0x405e88],edge:0xff4d81,fog:0x97f4ff,
  lanes:[0,3,3,0,-3,-3,0],bends:z=>-8*Math.sin(z*.032)-2*Math.sin(z*.057)}
]
function coinLane(index){
 const lanes=race.theme.lanes
 return lanes[index%lanes.length]
}
function setupStage(stage){
 race.stage=stage
 race.theme=stages[stage]
 scene.fog.color.setHex(race.theme.fog)
 background(2)
}
const pine=new THREE.ConeGeometry(1,1,9)
function roadside(parent,side,index){
 const m=group(parent),stage=race.stage
 m.position.x=side*(8+index%3*.45)
 if(stage===1){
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
 sky.addColorStop(0,mountain?'#386aec':desert?'#f65155':'#0083ee')
 sky.addColorStop(1,mountain?'#d7ffff':desert?'#ffe689':'#a7fcff')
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
 if(mountain){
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

function startFinish(){
 for(const {m} of [...items,...objects])m.visible=false
 stopBoostSound()
 race.jump=-10;race.slow=race.boost=race.until=0
 const gate=group()
 for(let i=0;i<20;i++)for(let j=0;j<3;j++)
  box(gate,(i+j)%2?white:navy,(i-9.5)*.6,.055,(j-1)*.6,.605,.03,.605,true)
 for(const side of [-1,1]){
  box(gate,navy,side*6.2,3.7,0,.33,7.4,.35)
  box(gate,gold,side*6.2,2.45,.19,.19,4.9,.05,true)
  ball(gate,gold,side*6.2,7.4,0,.32)
 }
 race.finish={gate,at:distance+36,start:time,speed:18}
}
function updateFinish(){
 const f=race.finish,t=time-f.start
 x=y=.5
 f.speed=18*clamp((3.6-t)/1.6)
 if(f.crossed&&time-f.crossed>4.2){
  init((race.stage+1)%stages.length)
 }
}
function moveFinish(road){
 const f=race.finish,z=f.at-distance
 f.gate.position.set(road(z),0,-z)
 if(z<=0&&!f.crossed){
  f.crossed=time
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
function drawGate(){
 const p=race.finish.gate.position.clone()
 p.y=6.05;p.project(camera)
 const scale=h*camera.projectionMatrix.elements[5]/(2*(camera.position.z-race.finish.gate.position.z))
 const cx=(p.x+1)*w/2,cy=(1-p.y)*h/2
 ctx.save()
 ctx.translate(cx,cy);ctx.scale(scale,scale)
 ctx.fillStyle='#241750';ctx.fillRect(-6.35,-1.12,12.7,2.24)
 ctx.fillStyle='#ff2660';ctx.fillRect(-6.1,-.94,12.2,1.88)
 for(const side of [-1,1])waveFlag(side*3.1,-.92,.37,side)
 ctx.restore()
 badge('FINISH',cx,cy,1.43*scale,'center')
}
function drawStageHud(size){
 const f=race.finish
 if(f?.crossed){
  trophyScene(time-f.crossed)
  return
 }
 if(f)drawGate()
 badge('Coins  '+score+' / '+stageGoal,24,37,size)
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
// A race official in team colors lifts the cup by its handles.
function presenter(t){
 const hair='#482148',skin='#ffb379',teal='#04cbbc'
 const dot=(x,y,r,color,ry=r)=>oval(ctx,x,y,r,ry,color)
 const fill=(d,color)=>{ctx.fillStyle=color;ctx.fill(new Path2D(d))}
 ctx.save();ctx.translate(-64,0)
 dot(-48,-68,36,hair,52)
 dot(-38,-105,16,'#ff3973')
 dot(0,-61,62,hair,66)
 fill('M-51 126 L-49 30 Q-49 4 -10 -2 L18 -2 Q47 5 51 31 L54 126Z','#17478b')
 fill('M-40 126 L-40 29 Q-40 8 -12 4 L0 26 L16 4 Q41 9 41 34 L41 126Z',teal)
 line([0,27,0,124],'#fafffb',5)
 line([-44,104,46,104],'#23356a',13)
 for(let i=-4;i<=4;i++)ctx.fillRect(i*10-5,98+(i%2?0:6),10,6)
 dot(0,-50,54,skin,52)
 fill('M-55 -45 Q-68 -107 -2 -117 Q62 -109 53 -45 Q21 -62 14 -89 Q-4 -68 -55 -58',hair)
 for(const s of [-1,1]){
  dot(22*s,-47,6,hair,9);dot(22*s-1,-51,2,'white')
  dot(35*s,-31,9,'#ff8275',5)
 }
 fill('M-14 -32 Q0 -26 14 -32 Q0 -3 -14 -32',hair)
 fill('M-8 -24 Q0 -28 8 -24 Q0 -15 -8 -24','#ff6290')
 fill('M-59 -86 Q-40 -150 19 -121 Q44 -114 54 -85Z','#ff3164')
 fill('M-59 -86 Q7 -109 71 -87 Q57 -71 -59 -86','#ffce32')
 dot(0,-108,10,'white');dot(0,-108,6,'#ff3164')
 const lift=46*(1-clamp((t-.35)*1.6))**2+4*Math.sin(t*5)
 for(const [a,b,end] of [[42,26,163],[-40,27,59]]){
  const mid=a+28
  line([a,b,mid,66,end,lift],'#17478b',32)
  line([a,b,mid,66,end,lift],teal,23)
 }
 ctx.translate(111,lift)
 for(const s of [-1,1]){
  oval(ctx,37*s,-15,22,27,'#ffb300')
  oval(ctx,37*s,-15,13,18,'#784370')
  dot(56*s,0,14,skin)
  dot(50*s,-8,7,skin)
 }
 const metal=ctx.createLinearGradient(-46,0,46,0)
 ;['#ff8a00','#fff694','#ffcd08','#ff9400','#ffe859'].forEach((c,i)=>metal.addColorStop(i/4,c))
 fill('M-44 -55 H44 Q44 8 9 18 L9 40 L30 50 V58 H-30 V50 L-9 40 V18 Q-44 8 -44 -55',metal)
 line([-45,-56,45,-56],'#fff18d',10)
 line([-45,-50,45,-50],'#ff9900',4)
 fill('M0 -43 L6 -30 L21 -29 L10 -18 L13 -4 L0 -11 L-13 -4 L-10 -18 L-21 -29 L-6 -30Z','#fffde5')
 ctx.fillStyle='#31285a';ctx.fillRect(-36,58,72,23)
 ctx.fillStyle='#ffe783';ctx.fillRect(-22,63,44,12)
 for(let i=0;i<4;i++){
  ctx.save();ctx.translate(i%2?54:-52,-69+i*31)
  const r=1+.45*Math.sin(t*8+i*2);ctx.scale(r,r)
  fill('M0 -11 Q1 -1 9 0 Q1 1 0 11 Q-1 1 -9 0 Q-1 -1 0 -11','white')
  ctx.restore()
 }
 ctx.restore()
}
