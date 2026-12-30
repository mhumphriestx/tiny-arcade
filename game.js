const T=THREE, canvas=$('art'),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,220)
const instructions=['Aim and click to launch!','Move the mouse through the gold rings!','Move sideways to steer • Up to speed up • Down to slow down','Click an ink well, then hold the left mouse button to draw.','Steer sideways • Move up for speed!','Click or slide across the keys!']
let renderer,mode=-1,playing=false,muted=false,audio,w,h,x=.5,y=.5,time=0,score=0,particles=[],objects=[],hero,prop,track=[],distance=0,kick=0
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v))
function resize(){
 w=innerWidth;h=innerHeight
 const ratio=Math.min(devicePixelRatio,2)
 for(const el of [canvas,$('bg')]){el.width=w*ratio;el.height=h*ratio}
 ctx.setTransform(ratio,0,0,ratio,0,0)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 renderer?.setSize(w,h,false);background(mode)
 if(mode===0&&rangeDeck?.parent)layoutRange()
}
window.addEventListener('resize',resize);resize()
function beep(freq,end,duration=.15){
 if(!audio||muted)return
 const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime
 o.connect(g);g.connect(audio.destination);o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,now+duration)
 g.gain.value=.09;g.gain.exponentialRampToValueAtTime(.0001,now+duration);o.start();o.stop(now+duration)
}
// A short air snap over a falling rubbery thump. Reuse the samples on rapid hits.
let popBuffer
const activePops=new Set()
function balloonPop(count=1){
 if(!audio||muted)return
 if(!popBuffer){
  const rate=audio.sampleRate
  popBuffer=audio.createBuffer(1,Math.ceil(rate*.15),rate)
  const samples=popBuffer.getChannelData(0)
  let phase=0,air=0
  for(let i=0;i<samples.length;i++){
   const t=i/rate
   air+=(Math.random()*2-1-air)*(1-Math.exp(-24000/rate))
   phase+=2*Math.PI*(115+640*Math.exp(-t*85))/rate
   const snap=.32*air*Math.exp(-t*115)
   const thump=.29*Math.sin(phase)*Math.exp(-t*39)
   samples[i]=Math.min(1,t*1400)*(snap+thump)
  }
 }
 // A deep first snap, a quickening volley and a low final pop.
 const now=audio.currentTime
 let delay=0
 for(let i=0;i<count;i++){
  const source=audio.createBufferSource()
  source.buffer=popBuffer
  const progress=i/count
  source.playbackRate.value=count===1 ? .92+Math.random()*.16
   : i===count-1 ? .62 : .76+progress*.95+Math.random()*.12
  source.connect(audio.destination)
  source.onended=()=>activePops.delete(source)
  activePops.add(source)
  source.start(now+delay)
  delay+=.092-.05*progress
 }
}
const quack=new Audio('quack.wav')
quack.volume=.65
// A short cartoon crash with a low impact and two smaller rattles.
function crash(){
 vibrateHit([45,35,55])
 if(muted)return
 if(!armed&&!sky.stage){
  quack.currentTime=0
  quack.play().catch(()=>{})
 }
 if(!audio)return
 const rate=audio.sampleRate,buffer=audio.createBuffer(1,Math.ceil(rate*.5),rate)
 const data=buffer.getChannelData(0)
 for(const start of [0,.09,.19]){
  let noise=0
  for(let i=Math.round(start*rate);i<data.length;i++){
   const t=Math.max(0,i/rate-start)
   noise+=(Math.random()*2-1-noise)*(1-Math.exp(-14500/rate))
   const rumble=Math.sin(2*Math.PI*(76*t+3*(1-Math.exp(-42*t))))
   const clang=Math.sin(2*Math.PI*(386+start*850)*t)
   data[i]+=.57*Math.min(1,t*700)*Math.exp(-start*7-t*16)*(.46*noise+.15*rumble+.055*clang)
  }
 }
 const source=audio.createBufferSource()
 source.buffer=buffer
 source.connect(audio.destination)
 source.start()
}
const ouch=new Audio('ouch.wav')
ouch.volume=.65
const cheers=['whoa','boom','amazing'].map(name=>{
 const clip=new Audio(name+'.wav')
 clip.volume=.55
 return clip
})
let lastCheer,nextCheer=0
const remainingCheers=[]
function cheer(){
 if(muted||!playing||time<nextCheer||!ouch.paused||(lastCheer&&!lastCheer.paused))return
 // Play each line once per round and avoid repeats across round boundaries.
 if(!remainingCheers.length)remainingCheers.push(...cheers)
 const choices=remainingCheers.filter(clip=>clip!==lastCheer)
 lastCheer=choices[Math.floor(Math.random()*choices.length)]
 remainingCheers.splice(remainingCheers.indexOf(lastCheer),1)
 nextCheer=time+.9
 lastCheer.currentTime=0
 lastCheer.play().catch(()=>{}) // Keep the original pop if playback is blocked.
}
function stopClips(){
 if(mode===5)piano.stop()
 for(const source of activePops)source.stop()
 activePops.clear()
 stopColors()
 stopBoostSound()
 crowd.pause();screech.pause()
 for(const clip of obstacleSounds)clip.pause()
 quack.pause();eagleCall.pause();rocketEngine.pause();rocketRoar.pause();ouch.pause()
 lastCheer?.pause()
 nextCheer=0
}
const theme=new Audio('soaring.wav'),retro=new Audio('retro.wav')
theme.loop=retro.loop=true
theme.volume=.16;retro.volume=.17
let musicEnabled=true
function syncMusic(){
 const music=(mode===2||mode===4)?retro:theme
 if(music===retro)theme.pause()
 else retro.pause()
 if(mode===5||!playing||muted||!musicEnabled)music.pause()
 else if(music.paused)music.play().catch(()=>{})
}
$('music').onclick=()=>{
 musicEnabled=!musicEnabled
 $('music').setAttribute('aria-pressed',String(musicEnabled))
 $('musicSlash').style.display=musicEnabled?'none':''
 syncMusic()
}
// Model the propeller and piston pulses together so the pitch follows flight.
let motor
function syncMotor(){
 if(!audio||mode<1||mode===3||mode===5||!playing||muted){
  if(motor){
   const {shaft,level}=motor
   level.gain.setTargetAtTime(0,audio.currentTime,.012)
   shaft.stop(audio.currentTime+.08)
   motor=null
  }
  return
 }
 if(motor)return
 const shaft=audio.createOscillator(),level=audio.createGain()
 const harmonics=Float32Array.from((mode===2||mode===4)?[0,.36,1,.44,.53,.28,.1,.21,.12,.05,.08]:[0,.12,.55,.18,1,.14,.35,.12,.24,.07,.12,.06,.08,.04,.03])
 shaft.setPeriodicWave(audio.createPeriodicWave(new Float32Array(harmonics.length),harmonics))
 shaft.frequency.value=(mode===2||mode===4)?48:26
 level.gain.value=0
 level.gain.setTargetAtTime(.065,audio.currentTime,.12)
 shaft.connect(level).connect(audio.destination)
 shaft.onended=()=>{shaft.disconnect();level.disconnect()}
 shaft.start()
 motor={shaft,level}
}
$('sound').onclick=()=>{
 muted=!muted;$('sound').ariaLabel=muted?'Enable sound':'Mute sound'
 if(muted)stopClips()
 syncMotor();syncMusic()
 $('waves').setAttribute('d',muted?'M19 10L26 18M19 18L26 10':'M19 10Q23 14 19 18M23 6Q30 14 23 22')
}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function pause(failed=false){
 clearTouch()
 firing=false;burst=0
 stopClips()
 playing=false;$('tools').hidden=false;$('pause').hidden=false
 syncMotor();syncMusic()
 $('status').textContent=failed?'Mouse capture needed':'Paused'
 $('help').textContent=failed?'Allow mouse capture in your browser, then try again.':gameHint()
 $('resume').textContent=failed?'Try again':'Resume'
 syncControls()
}
function lock(){
 audio?.resume()
 if(touchPlay){
  enterLandscape()
  startPlaying()
  return
 }
 try{
  canvas.requestPointerLock()?.catch(()=>{if(mode>=0&&!playing)pause(true)})
 }catch{pause(true)}
}
document.addEventListener('pointerlockchange',()=>{
 if(mode<0||touchPlay)return
 if(document.pointerLockElement!==canvas){pause();return}
 startPlaying()
})
function startPlaying(){
 playing=true;$('pause').hidden=$('tools').hidden=true
 syncControls();syncMotor();syncMusic()
 if(mode!==5)beep(300,700)
}
document.addEventListener('pointerlockerror',()=>{if(mode>=0&&!playing)pause(true)})
window.addEventListener('blur',()=>pauseGame())
document.addEventListener('keydown',e=>{
 if(!playing)return
 if(e.key==='Escape'){pauseGame();return}
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!/^\d$/.test(e.key))return
 const count=mode===1?flightNames.length:mode===2?stages.length:0
 const stage=Number(e.key)-1
 if(stage<0||stage>=count)return
 e.preventDefault()
 stopClips();clearTouch()
 $('bg').style.transform=''
 init(stage)
})
$('resume').onclick=lock
$('back').onclick=()=>{
 stopClips()
 $('bg').style.transform=''
 mode=-1;playing=false;scene.clear();renderer?.clear();ctx.clearRect(0,0,w,h)
 syncMotor();syncMusic()
 $('menu').hidden=false;$('pause').hidden=true;background(mode)
 syncControls()
}
document.addEventListener('mousemove',e=>{
 if(!playing||touchPlay)return
 x=clamp(x+e.movementX/Math.min(w,1150)*1.25)
 y=clamp(y+e.movementY/Math.min(h,780)*1.15)
 if(mode===3)drawTo(x*w,y*h)
 if(mode===5&&(e.buttons&1))piano.touch('mouse',x*w,y*h)
})
document.addEventListener('mousedown',e=>{if(playing)e.preventDefault()})
document.addEventListener('auxclick',e=>{if(playing)e.preventDefault()})
document.oncontextmenu=e=>e.preventDefault()
document.querySelectorAll('.card').forEach((button,i)=>button.onclick=e=>{
 if(mode>=0)return
 touchPlay=e.pointerType==='touch'||e.pointerType==='pen'||(!e.pointerType&&matchMedia('(pointer:coarse)').matches)
 mode=i;$('menu').hidden=true
 try{
  if(mode!==3&&mode!==5&&!renderer){
   renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true})
   renderer.setPixelRatio(Math.min(devicePixelRatio,touchPlay?1.25:1.6))
  }
 }catch{
  pause();$('status').textContent='WebGL unavailable';$('help').textContent='Try a browser with graphics acceleration enabled.';$('resume').hidden=true;return
 }
 if(window.AudioContext){audio??=new AudioContext();audio.resume()}
 resize();init();lock()
})
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,24,16),hoop=new T.TorusGeometry(1,.082,12,64)
const mats=new Map(),navy=0x212048,red=0xff291f,gold=0xffbb00,white=0xffffff
function group(parent=scene){
 const g=new T.Group();parent.add(g);return g
}
function shape(p,geo,color,a,b,d,s,t=s,u=s,flat=false){
 const key=color+'-'+flat
 if(!mats.has(key))mats.set(key,flat?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,shininess:42,specular:0x303030}))
 const m=new T.Mesh(geo,mats.get(key));p.add(m);m.position.set(a,b,d);m.scale.set(s,t,u);return m
}
const box=(p,...args)=>shape(p,cube,...args),ball=(p,...args)=>shape(p,sphere,...args)
function plane(enemy=false){
 const hero=group(),paint=enemy?0x7624ed:red
 ball(hero,paint,0,0,0,.48,.47,1.6)
 ball(hero,gold,0,0,-1.18,.5,.5,.37)
 ball(hero,0x153868,0,.38,-.1,.33,.34,.52)
 ball(hero,0xffac52,0,.51,.12,.27,.29,.26)
 ball(hero,0x96431c,0,.63,.1,.29,.22,.28)
 for(const side of [-1,1]){
  for(const z of [-.65,.04])box(hero,navy,side*1.78,.32,z,.063,1.15,.063)
  ball(hero,navy,side*.45,-.64,-.35,.105,.21,.21)
  box(hero,navy,side*.4,-.44,-.35,.08,.48,.08)
 }
 for(const b of [-.23,.88]){
  ball(hero,paint,0,b,-.36,2.85,.115,.61)
  for(const s of [-1,1])ball(hero,white,s*2.08,b,-.36,.17,.092,.43)
 }
 ball(hero,paint,0,.04,1.28,1.02,.083,.46)
 ball(hero,paint,0,.35,1.34,.09,.61,.38)
 ball(hero,white,0,.51,1.36,.098,.095,.33)
 const prop=group(hero);prop.position.z=-1.61
 ball(prop,navy,0,0,0,.095,1.2,.06)
 hero.scale.setScalar(.57)
 if(enemy){
  hero.rotation.y=Math.PI
  hero.visible=false
  ball(hero,navy,0,.55,0,.38,.36,.49)
 }
 return {body:hero,prop}
}
const repairs=3
let duckThreshold=10,powerThreshold=25
let armed=false,firing=false,burst=0,nextShot=0,armedAt=0,hits=0,shotSound
let barrel=1
const rounds=[]
const halos=[.45,.29,.17].map(radius=>({
 geometry:new T.TorusGeometry(2.55,radius,8,64),
 material:new T.MeshBasicMaterial({color:0x00ffed,transparent:true,depthWrite:false})
}))
function setGlow(on){
 for(const ring of objects){
  ring.glow.visible=on
  ring.face.visible=!on
 }
}
function powerUp(index){
 armed=true;armedAt=time
 setGlow(false)
 for(const member of flock.members)scene.remove(member.body)
 flock.members=Array.from({length:repairs},()=>sky.stage?makeEagle(true):plane(true))
 sendFlock(index+1)
 flyFlock()
 beep(410,1650,.55)
}
function gunSound(){
 if(!audio||muted)return
 if(!shotSound){
  const rate=audio.sampleRate
  shotSound=audio.createBuffer(1,Math.ceil(rate*.095),rate)
  const data=shotSound.getChannelData(0)
  let noise=0
  for(let i=0;i<data.length;i++){
   const t=i/rate
   noise+=(Math.random()*2-1-noise)*(1-Math.exp(-18000/rate))
   data[i]=Math.min(1,t*1500)*Math.exp(-t*52)*(.21*noise+.12*Math.sin(6.28*(145*t+2*(1-Math.exp(-90*t)))))
  }
 }
 const source=audio.createBufferSource()
 source.buffer=shotSound
 source.playbackRate.value=between(.92,1.1)
 source.connect(audio.destination);source.start()
}
function updateGun(dt){
 // Assist aiming by picking the nearest approaching plane.
 let target=null
 for(const enemy of flock.members){
  if(!enemy.body.visible||enemy.body.position.z>-.4||flock.hit)continue
  if(sky.stage&&enemy.body.position.z< -16)continue
  if(!target||enemy.body.position.z>target.body.position.z)target=enemy
 }
 if((firing||burst>0||(touchPlay&&target))&&time>=nextShot){
  nextShot=time+.115
  if(burst>0)burst--
  gunSound()
  const shot=rounds.find(s=>!s.visible)
  if(shot){
   shot.visible=true
   barrel=-barrel
   shot.position.set(barrel*1.5,.05,-1.2)
   hero.localToWorld(shot.position)
   shot.rotation.set(0,0,0)
   shot.target=target
   shot.wave=flock.index
   shot.direction.set(0,0,-1)
  }
 }
 for(const shot of rounds){
  if(!shot.visible)continue
  const enemy=shot.target
  if(enemy&&enemy.body.visible&&shot.wave===flock.index&&!flock.hit){
   const end=enemy.body.position
   const gap=shot.position.distanceTo(end)
   if(gap<dt*70+.55){
    shot.visible=false;enemy.down=true;enemy.body.visible=false;hits++
    if(sky.stage){vibrateHit(25);screechEagle()}
    else spiralDown(enemy)
    checkWave()
    camera.updateMatrixWorld()
    const pos=end.clone().project(camera)
    for(let i=0;i<26;i++)particles.push({
     a:w*(1+pos.x)/2,b:h*(1-pos.y)/2,vx:between(-240,240),vy:between(-320,80),
     spin:between(-10,10),size:between(5,12),life:.65,star:i%3===0,c:i%2?'#ff5cbe':'#ffbc22'
    })
    continue
   }
   shot.direction.subVectors(end,shot.position).normalize()
   shot.lookAt(end)
  }
  shot.position.addScaledVector(shot.direction,70*dt)
  if(shot.position.z< -55||shot.position.length()>60)shot.visible=false
 }
}
const between=(low,high)=>low+Math.random()*(high-low)
function spread(limit){
 const n=between(-1,1)
 return Math.sign(n)*Math.pow(Math.abs(n),.55)*limit
}
// Pick a target only when a ring enters the course. Keep the opening ring centered.
function placeRing(ring){
 if(sky.stage===2){placePass(ring);return}
 if(!ring.i){ring.tx=ring.ty=0;return}
 const prev=objects.find(o=>o.i===ring.i-1)
 for(let attempt=0;attempt<30;attempt++){
  ring.tx=spread(sky.stage?4.75:5.8)
  ring.ty=spread(sky.stage?2.25:3.35)
  const gap=Math.hypot(ring.tx-prev.tx,ring.ty-prev.ty)
  if(gap>3&&gap<11.3)break
 }
}
let flock,damage=0,impact=-10,repaired=-10
const smoke=[]
function makeDuck(){
 const body=group(),wings=[]
 body.visible=false
 ball(body,0xc2b8ad,0,-.08,-.22,.58,.44,.92)
 ball(body,0x9b4020,0,-.04,.23,.52,.48,.52)
 ball(body,white,0,.24,.4,.46,.14,.45)
 ball(body,0x00865a,0,.59,.5,.53,.51,.5)
 ball(body,0xff8700,0,.405,1.12,.415,.085,.43)
 ball(body,0xffc315,0,.49,1.09,.44,.096,.48)
 for(const side of [-1,1]){
  const wing=group(body)
  wing.position.set(side*.38,.04,0)
  wings.push(wing)
  for(let i=0;i<3;i++){
    ball(wing,[0x534438,0x3475de,white][i],side*(.55-i*.1),0,.24-i*.25,.7-i*.08,.135,.23)
  }
  ball(body,white,side*.225,.735,.91,.15,.17,.105)
  ball(body,navy,side*.21,.73,1,.09,.11,.055)
  ball(body,white,side*.21-.02,.77,1.05,.026)
  ball(body,0x8a4918,side*.125,.576,1.18,.035,.013,.055)
  ball(body,0xff8110,side*.32,-.41,-.77,.15,.055,.29)
 }
 return {body,wings}
}
const rollDuration=1.05
let ringStreak=0,rollStart=-2,rollDirection=1
// Sample both upper wingtips in world space. Older sections drift back toward
// the camera as the plane advances, following the bank and pitch of each turn.
function makeRainbowTrails(){
 const colors=[0xff3554,0xff9224,0xffed39,0x38ed86,0x27caff,0x974fff].map(c=>new T.Color(c))
 const capacity=64,history=[]
 const geometry=new T.BufferGeometry()
 const vertices=2*colors.length*2*capacity
 const positions=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage)
 const shades=new T.BufferAttribute(new Float32Array(vertices*4),4).setUsage(T.DynamicDrawUsage)
 const indices=[],stride=colors.length*4
 for(let i=0;i<capacity-1;i++)for(let j=0;j<stride;j+=2){
  const k=i*stride+j
  indices.push(k,k+1,k+stride,k+1,k+stride+1,k+stride)
 }
 geometry.setIndex(indices)
 geometry.setAttribute('position',positions)
 geometry.setAttribute('color',shades)
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
  side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false
 }))
 mesh.frustumCulled=false
 function reset(){
  history.length=0
  mesh.visible=false
 }
 function update(){
  if(!sky.victory&&ringStreak<5){reset();return}
  hero.updateMatrixWorld()
  const tips=[-1,1].map(side=>new T.Vector3(side*2.8,.88,-.36).applyMatrix4(hero.matrixWorld))
  // Tilt the stripe cross-section toward the radius of the loop while
  // rolling, then ease it back to vertical for straight flight.
  const phase=clamp((time-rollStart)/rollDuration)
  const twist=sky.victory?hero.rotation.x:rollDirection*Math.PI*(1-Math.cos(Math.PI*phase)-.5*Math.sin(Math.PI*phase))
  history.unshift({tips,at:time,nx:-Math.sin(twist),ny:Math.cos(twist)})
  while(history.length>capacity||time-history[history.length-1].at>.54)history.pop()
  let k=0
  for(const sample of history){
   const t=(time-sample.at)/.54
   for(let side=0;side<2;side++){
    const tip=sample.tips[side],head=tips[side]
    const x=sky.victory?tip.x:tip.x+(head.x-tip.x)*t*.55+(side?1:-1)*t*t*.65
    const y=sky.victory?tip.y:tip.y-.42*t*t+.055*t*Math.sin(sample.at*11)
    const z=sky.victory?tip.z:tip.z+t*4.86
    for(let band=0;band<colors.length;band++){
     const c=colors[band]
     for(let edge=0;edge<2;edge++){
      const offset=(.5-(band+edge)/colors.length)*(.15+.46*t)
      positions.setXYZ(k,x+offset*sample.nx,y+offset*sample.ny,z)
      shades.setXYZW(k++,c.r,c.g,c.b,.95*(1-t**3))
     }
    }
   }
  }
  geometry.setDrawRange(0,(history.length-1)*stride*3)
  positions.needsUpdate=shades.needsUpdate=true
  mesh.visible=true
 }
 return {mesh,update,reset}
}
const rainbowTrails=makeRainbowTrails()
function prepareFlight(stage){
 setupSky(stage)
 ringStreak=0;rollStart=-2
 rainbowTrails.reset()
 scene.add(rainbowTrails.mesh)
 prepareFalls()
 armed=firing=false;burst=nextShot=hits=0
 if(!rounds.length)for(let i=0;i<10;i++){
  const shot=group()
  ball(shot,0xff6217,0,0,0,.145,.145,1.1,true)
  ball(shot,0xfff555,0,0,.57,.12,.12,.85,true)
  shot.direction=new T.Vector3()
  rounds.push(shot)
 }
 for(const shot of rounds){shot.visible=false;shot.target=null;scene.add(shot)}
 damage=0;impact=repaired=-10
 flock={members:stage===2?[]:Array.from({length:repairs},()=>stage?makeEagle(false):makeDuck()),nextPuff:0}
 // Reuse the same translucent puffs across flights.
 if(!smoke.length)for(let i=0;i<20;i++){
  const material=new T.MeshBasicMaterial({color:i%2?0x46516a:0x788196,transparent:true,depthWrite:false})
  smoke.push(new T.Mesh(sphere,material))
 }
 for(const puff of smoke){puff.visible=false;scene.add(puff)}
}
function sendFlock(i){
 // Stagger crossings in the open space between two rings.
 flock.index=i
 flock.crossing=17+21*i+10.5
 flock.hit=false;flock.cleared=false;flock.fired=false
 flock.count=0
 const first=objects.find(o=>o.i===i),second=objects.find(o=>o.i===i+1)
 const [lead,other]=flock.members
 flock.members.forEach((duck,k)=>{
  duck.down=false
  // Keep the lead duck near the route. Scatter the others across the sky.
  if(k===0){
   duck.x=clamp((first.tx+second.tx)/2+between(-1.8,1.8),-4,4)
   duck.y=clamp((first.ty+second.ty)/2+between(-1.3,1.3),-2.4,2.4)
  }else{
   for(let attempt=0;attempt<50;attempt++){
    duck.x=between(-5.7,5.7)
    duck.y=between(-3,3)
    if(flock.members.slice(0,k).some(d=>Math.hypot((d.x-duck.x)/3.7,(d.y-duck.y)/2.2)<1))continue
    // Avoid lining up all three silhouettes.
    if(k===2&&Math.abs((other.x-lead.x)*(duck.y-lead.y)-(other.y-lead.y)*(duck.x-lead.x))<7)continue
    break
   }
  }
  duck.depth=between(-3,3)
  duck.drift=between(.06,.17)*(Math.random()<.5?-1:1)
  duck.phase=between(0,Math.PI*2)
  duck.flap=between(10,15)
 })
}
function flyFlock(){
 if(score<duckThreshold)return
 if(distance>flock.crossing+6)sendFlock(flock.index+2)
 const {members}=flock
 const ahead=(flock.crossing-distance)*(sky.stage?1.5:1)
 // Only add ducks while the formation is still at least two seconds away.
 if(ahead>=21&&!flock.cleared){
  const unlocked=1+Math.floor((score-duckThreshold)/5)
  flock.count=Math.min(unlocked,repairs-damage)
 }
 for(let i=0;i<members.length;i++){
  const {body,wings,x,y,depth,drift,phase,flap}=members[i]
  body.visible=i<flock.count&&!members[i].down
  if(!body.visible)continue
  const z=ahead+depth
  const bx=x+drift*z+.42*Math.sin(time*1.7+phase)
  const by=y+.32*Math.sin(time*flap*.32+phase)
  const escape=flock.hit?(time-impact)*10:0
  const turn=Math.sign(drift)
  body.position.set(bx+escape*turn,by+escape,-z)
  body.rotation.y=-turn*.42+turn*escape*.4
  body.rotation.z=turn*.12
  if(armed&&!sky.stage){
   body.rotation.y=Math.PI-drift+turn*escape*.4
   body.rotation.z=.23*Math.sin(time*2+phase)
   members[i].prop.rotation.z=time*35
  }else{
   wings[0].rotation.z=-.22-.65*Math.sin(time*flap+phase)
   wings[1].rotation.z=-wings[0].rotation.z
  }
  if(sky.stage&&armed&&!flock.hit&&!flock.fired&&z<=32&&z>3)fireLaser(body)
  const dx=hero.position.x-bx,dy=hero.position.y-by
  if(!flock.hit&&Math.abs(z)<.62&&Math.hypot(dx/1.82,dy/.91)<1){
   // Scatter the entire flock so one encounter only counts as one hit.
   flock.hit=true;impact=time
   damage=Math.min(damage+1,repairs)
   if(sky.stage===1)screechEagle()
   crash()
  }
 }
}
function exhaust(dt){
 for(const puff of smoke){
  if(!puff.visible)continue
  puff.position.z+=dt*7
  puff.position.y+=dt*.55
  const age=puff.position.z/5
  puff.scale.setScalar(.09+.29*age)
  puff.material.opacity=(.38+.4*damage/repairs)*(1-age)
  if(age>=1)puff.visible=false
 }
 if(!damage||time<flock.nextPuff)return
 const puff=smoke.find(p=>!p.visible)
 if(!puff)return
 flock.nextPuff=time+.145-.033*damage
 puff.visible=true
 puff.position.copy(hero.position)
 puff.position.x+=.39+Math.random()*.16
 puff.position.y+=.04
 puff.position.z=.38
 puff.scale.setScalar(.09)
 puff.material.opacity=.7
}
// A single faceted shell shared by all races. Each station describes one
// half of the cross-section from the sill to the center of the roof.
function coupeShell(){
 const positions=[],colors=[]
 function face(paint,...points){
  const c=new T.Color(paint)
  for(const i of [0,1,2,0,2,3]){
   positions.push(...points[i])
   colors.push(c.r,c.g,c.b)
  }
 }
 const sections=[
  [-2.26,.98,.42,.8,.50,.72,.51],
  [-1.38,1.22,.73,.93,.77,.81,.76],
  [-.43,1.19,.79,1,.85,.78,1.29],
  [.29,1.24,.83,1,.90,.81,1.30],
  [1.36,1.32,.91,.95,.99,.79,1.01],
  [1.95,1.24,.83,.98,.91,.80,.92]
 ]
 for(const side of [-1,1]){
  let previous
  sections.forEach(([z,width,belt,shoulder,deck,roof,top],i)=>{
   const row=[[0,.2],[width*.88,.2],[width,.4],[width,belt],
    [shoulder,deck],[roof,top],[0,top]].map(([x,y])=>[side*x,y,z])
   if(previous){
    const paint=[0x181128,0xf36c00,0xffa205,0xffcc12,
     i===3?0x1b2041:0xffbc03,i===2?0x21315b:i===4?0x16152d:0xffc400]
    for(let j=0;j<paint.length;j++)face(paint[j],previous[j],previous[j+1],row[j+1],row[j])
   }
   if(i===0||i===sections.length-1){
    for(let j=1;j<row.length-1;j++)face(0xffa400,row[j],row[j+1],[0,row[j+1][1],z],[0,row[j][1],z])
   }
   previous=row
  })
  // Side intake and rear quarter glass.
  const flank=(x,y,z)=>[side*x,y,z]
  face(0x211b36,flank(1.21,.43,-.82),flank(1.29,.74,.86),flank(1.28,.43,.58),flank(1.24,.39,.12))
  face(0x333058,flank(1.01,.87,-1.08),flank(.8,1.25,-.4),flank(.84,1.25,.26),flank(1.01,.91,.89))
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,shininess:48}))
}
const coupe=coupeShell(),wheel=new T.CylinderGeometry(1,1,1,24).rotateZ(Math.PI/2)
function car(){
 hero=group()
 prepareRace()
 // Spin around the car's center while the camera follows the jump arc.
 race.rollPivot=group(hero)
 race.rollPivot.position.y=.65
 const body=race.body=group(race.rollPivot)
 body.position.y=-.65
 body.add(coupe)
 addTailpipes(body)
 const carbon=0x120f23
 for(const s of [-1,1]){
  for(const z of [-1.42,1.38]){
   shape(body,wheel,carbon,s*1.1,.395,z,.4,.405,.405)
   shape(body,wheel,0x535067,s*1.31,.395,z,.035,.29,.29)
   shape(body,wheel,navy,s*1.33,.395,z,.025,.23,.23)
  }
  box(body,carbon,s*1.2,.23,0,.12,.12,2.17)
  box(body,carbon,s*1.11,.88,-.72,.36,.06,.09)
  box(body,gold,s*1.32,.94,-.71,.26,.13,.22).rotation.y=s*.32
  box(body,white,s*.71,.46,-2.268,.45,.07,.04,true)
 }
 // Louvers across the sloped engine cover.
 for(let j=0;j<5;j++){
  box(body,0x373454,0,1.275-j*.054,.47+j*.19,1.48,.05,.104).rotation.x=.2
 }
 box(body,carbon,0,.685,1.962,2.33,.293,.065)
 box(body,carbon,0,.305,1.964,2.14,.21,.07)
 box(body,gold,0,.935,1.866,2.38,.067,.18)
 box(body,0xeaefff,0,.569,2.013,.36,.105,.026,true)
 for(const s of [-1,1]){
  box(body,carbon,s*.88,.49,1.987,.64,.16,.05).rotation.z=s*.23
  for(const j of [.18,.36,.93])box(body,carbon,s*j,.234,2.015,.047,.19,.15)
  // Forked LED signatures with hot cores.
  for(const [x,y,width,angle] of [[.534,.686,.53,0],[.936,.744,.35,.33],[.936,.628,.35,-.33]]){
   box(body,0xff0036,s*x,y,2.014,width,.084,.027,true).rotation.z=angle*s
   box(body,0xffb394,s*x,y,2.034,width,.028,.014,true).rotation.z=angle*s
  }
 }
 race.carBounds=new T.Box3().setFromObject(hero)
}
function init(stage=0){
 combo=null
 scene.clear();objects=[];track=[];particles=[];x=y=.5;time=distance=score=kick=0
 scene.add(new T.HemisphereLight(0xffffff,0xd8e2ff,1.85))
 const sun=new T.DirectionalLight(0xfff9df,2.05);sun.position.set(-6,9,5);scene.add(sun)
 camera.position.set(0,0,10);camera.rotation.set(0,0,0)
 camera.fov=55
 camera.far=mode===2?roadLength+60:220
 camera.updateProjectionMatrix()
 scene.fog=mode===2?new T.Fog(0xff9797,75,roadLength-18):mode===1?new T.Fog(0xbfedff,38,136):null
 if(mode===5){piano.freePlay();return}
 if(mode===4)return startBuggy()
 if(mode===3)return
 if(mode===0){
  prepareRange()
  for(let i=0;i<11;i++)addBalloon(i)
 }else if(mode===1){
  const player=plane()
  hero=player.body;prop=player.prop;prepareFlight(stage)
  for(let i=0;i<6;i++){
   const m=group();shape(m,hoop,0xffac00,0,0,0,2.55)
   const face=shape(m,hoop,0xffed56,0,0,.11,2.54,2.54,.7,true)
   const glow=group(m);glow.visible=false
   shape(glow,hoop,0xeaffff,0,0,.22,2.55,2.55,1,true)
   for(const {geometry,material} of halos)glow.add(new T.Mesh(geometry,material))
   for(let j=0;j<12;j++)ball(m,white,2.55*Math.cos(j*Math.PI/6),2.55*Math.sin(j*Math.PI/6),.18,.13)
   const ring={m,face,glow,z:17+i*21,i}
   placeRing(ring)
   objects.push(ring)
  }
  for(let i=0;i<45;i++){
   const m=group()
   for(let j=0;j<6;j++)ball(m,white,(j-3)*1.6,Math.random()*2,Math.random()*3,2+Math.random(),1.6+Math.random(),2)
   m.position.set((i%2?1:-1)*(16+Math.random()*17),Math.random()*21-13,-i*3)
   track.push(m)
  }
 }else{
  car()
  setupStage(stage)
  for(let i=0;i<roadLength;i++){
   const m=group()
   box(m,race.theme.ground,0,-.21,0,200,.2,1.1,true)
   if(stage===3)box(m,0xffda87,-53,-.17,0,100,.2,1.1,true)
   box(m,race.theme.road[Number(i%4<2)],0,-.06,0,12,.1,1.08,true)
   for(const s of [-1,1]){
    box(m,i%4<2?race.theme.edge:white,s*5.8,0,0,.45,.05,1.08,true)
    if(i%6<3)box(m,white,s*1.92,0,0,.105,.025,1.06,true)
    if(i%12===0)roadside(m,s,i/12)
   }
   track.push(m)
  }
  for(let i=0;i<Math.ceil(roadLength/coinSpacing);i++){
   const m=group()
   ball(m,gold,0,0,0,.71,.71,.21)
   ball(m,0xffec3b,0,0,.12,.54,.54,.15)
   objects.push({m,i,z:(i+1)*coinSpacing})
  }
 }
}
function celebrate(a,b,ringIndex,points=1){
 vibrateHit(mode===2?12:20)
 const previousScore=score
 score+=points
 if(mode===0){
  balloonPop(points);cheer();recordPop()
  if(previousScore<blackThreshold&&score>=blackThreshold)addBalloon(11,true)
 }
 else if(mode===2)collectCoin()
 else if(mode===1){
  ringStreak++
  if(ringStreak>=3){
   if(!combo)combo={start:time,glow:0}
   combo.count=ringStreak
   rollStart=time
   rollDirection=ringStreak%2 ? -1:1
   const pitch=650+Math.min(ringStreak-3,6)*85
   beep(pitch,pitch*2.25,.34)
  }else beep(540,1180,.24)
  if(score===powerThreshold)setGlow(true)
  else if(score>powerThreshold&&!armed)powerUp(ringIndex)
  if(score===duckThreshold){
   flock.arrival=time
   sendFlock(ringIndex+1)
   flyFlock()
  }
  if(damage){
   damage--
   if(!damage)repaired=time
  }
  camera.updateMatrixWorld()
  const center=hero.position.clone().project(camera)
  a=(center.x+1)*w/2
  b=(1-center.y)*h/2
 }
 if(mode===0||mode===1){
  const pop=mode===0
  const spreadX=pop?Math.min(w,h)*.78:w*.65
  const spreadY=pop?Math.min(w,h)*.78:h*.91
  const palette=['#ff2367','#ffcd00','#00deb0','#8639ff','#ff702b','#1673ff']
  for(let i=0;i<(pop?108:144);i++){
   const angle=i*2.4, speed=.55+Math.random()*.85
   particles.push({a,b,
    vx:Math.cos(angle)*speed*spreadX,vy:(Math.sin(angle)*speed-.48)*spreadY,
    life:(pop ? .78 : 1.05)+Math.random()*.5,spin:Math.random()*18-9,
    size:clamp(h/70,7,17)*(.65+Math.random()*.75),star:i%6===0,c:palette[(i+Math.floor(i/6))%6]})
  }
  return
 }
 for(let i=0;i<32;i++)particles.push({a,b,vx:Math.random()*470-235,vy:Math.random()*440-310,life:.76,c:['#fff','#ffcf10','#ff3068','#18ffd5','#9942ff'][i%5]})
}
document.addEventListener('mouseup',e=>{
 if(touchPlay||e.button!==0)return
 firing=false;endStroke()
 if(mode===5)piano.release('mouse')
})
canvas.addEventListener('mousedown',e=>{
 if(!playing||touchPlay)return
 if(mode===5&&e.button===0)piano.touch('mouse',x*w,y*h,true)
 if(mode===3&&e.button===0)markerDown()
 if(mode===1&&armed&&e.button===0){firing=true;burst=3}
 if(mode)return
 launchShot()
})
const blackThreshold=15
let blast=null
function balloonRate(i){
 // Keep a mix of easy targets and quicker balloons on every pass.
 return [.04,.078,.132,.055,.106][i%5]*(.87+Math.random()*.26)
}
function resetBalloon(o){
 o.y=o.black?1.22:1.01
 setDepth(o,(o.layer+1+Math.floor(Math.random()*2))%3)
 o.rate=o.black ? .095:balloonRate(o.phase)
 if(o.black)o.x=.13+Math.random()*.74
 o.r=0
 o.reserved=false
 o.m.visible=false
}
function explodeBalloon(o){
 vibrateHit(65)
 blast={a:o.a,b:o.b,r:o.r,start:time}
 impactSound(true)
 if(!muted){
  lastCheer?.pause()
  nextCheer=time+1
  ouch.currentTime=0
  ouch.play().catch(()=>{})
 }
 for(let i=0;i<62;i++){
  const angle=i*2.4,speed=o.r*(3+Math.random()*11)
  particles.push({a:o.a,b:o.b,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-h*.4,
   life:.5+Math.random()*.5,spin:Math.random()*20-10,size:o.r*(.12+Math.random()*.22),
   c:['#302944','#ff521a','#ffb000','#fff497'][i%4]})
 }
}
function drawBlast(){
 const {a,b,r,start}=blast,t=(time-start)/.8
 if(t>=1){blast=null;return}
 ctx.save()
 ctx.globalAlpha=clamp((1-t)*3)
 ctx.translate(a,b)
 const radius=r*(1.25+2.4*Math.sqrt(t))
 for(const [scale,color] of [[1,'#ff4917'],[.76,'#ffc600'],[.56,'#fff9bb']]){
  ctx.beginPath()
  for(let i=0;i<28;i++){
   const angle=i*Math.PI/14,d=scale*radius*(i%2 ? .64:1)
   ctx.lineTo(Math.cos(angle)*d,Math.sin(angle)*d)
  }
  ctx.fillStyle=color;ctx.fill()
 }
 badge('Ouch!',0,0,r*1.06,'center')
 ctx.restore()
}
function line(points,color,width){
 ctx.beginPath();ctx.lineCap='round';ctx.lineJoin='round'
 for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function reticle(){
 const scale=clamp(Math.min(w,h)/770,.83,1.35)*(1+kick*.58)
 const ink='#000'
 ctx.save()
 ctx.translate(x*w,y*h)
 ctx.scale(scale,scale)
 ctx.lineCap='round'
 for(const [color,width] of [[ink,12],['white',7]]){
  for(let i=0;i<4;i++){
   ctx.strokeStyle=color
   ctx.lineWidth=width
   ctx.beginPath()
   ctx.arc(0,0,35,.32,Math.PI/2-.32)
   ctx.stroke()
   line([21,0,48,0],color,width)
   ctx.rotate(Math.PI/2)
  }
 }
 oval(ctx,0,0,9,9,ink)
 oval(ctx,0,0,7,7,'white')
 oval(ctx,0,0,5,5,'#f00')
 ctx.restore()
}
const curve=z=>race.theme.bends(z)
function travel(dt){
 const fly=mode===1
 steerByTilt(dt)
 if(fly&&sky.victory){
  updateVictory(dt)
  return 9
 }
 if(!fly&&race.finish)updateFinish()
 const speed=fly?flightSpeed(dt):roadSpeed()
 distance+=dt*speed
 const px=(x-.5)*(fly?12:8.8),py=fly?(.5-y)*7:0
 const dx=px-hero.position.x,dy=py-hero.position.y
 hero.position.x+=dx*(1-Math.exp(-8*dt));hero.position.y+=dy*(1-Math.exp(-8*dt))
 const a=hero.position.x,b=hero.position.y
 const road=z=>curve(distance+z)-curve(distance)
 camera.position.set(a*.79,fly?b*.78+1.25:3.24,(fly?7:7.7)*Math.max(1,.77*h/w))
 camera.rotation.x=fly?-.035:-.19
 hero.rotation.y=-clamp(dx*.18,-.35,.35)
 if(fly){
  if(sky.stage!==2)flyFlock()
  exhaust(dt)
  if(armed){updateGun(dt);updateFalls(dt);if(sky.stage)updateLaser(dt)}
  else if(score===powerThreshold)halos.forEach(({material},i)=>material.opacity=(.2+.11*Math.sin(time*6))*(i+1))
  hero.rotation.z=-clamp(dx*.44,-.7,.7);hero.rotation.x=clamp(dy*.2,-.34,.34)
  hero.rotation.z+=.22*Math.sin((time-impact)*33)*clamp(1-(time-impact)*2)
  const sputter=damage/repairs*(.5+.5*Math.sin(time*32+1.8*Math.sin(time*9)))
  const shaftHz=26+sky.thrust*14+Math.sin(time*4)*.32+clamp(dy*1.8,-3,4)+Math.abs(hero.rotation.z)*2-10*sputter
  // Layer a full eased roll over the steering bank, leaving the camera,
  // engine pitch and collision center independent of the flourish.
  const roll=(time-rollStart)/rollDuration
  if(roll<1)hero.rotation.z+=rollDirection*Math.PI*(1-Math.cos(Math.PI*roll))
  if(motor){
   motor.shaft.frequency.setTargetAtTime(shaftHz,audio.currentTime,.03)
   motor.level.gain.setTargetAtTime(.065*(1-.91*sputter),audio.currentTime,.02)
  }
  prop.rotation.z+=dt*shaftHz*1.4
  for(const m of track){m.position.z+=speed*dt;if(m.position.z>13)m.position.z-=135}
 }else{
  hero.rotation.y-=Math.atan(road(2)*.5)*.7
  drive(dt,speed,road)
  updateSkid(dx)
  for(let i=0;i<track.length;i++){
   const z=((i-distance)%roadLength+roadLength+7)%roadLength-7
   const m=track[i];m.position.set(road(z),0,-z)
   m.matrix.makeShear(0,0,0,0,road(z-.5)-road(z+.5),0).setPosition(m.position)
   m.matrixAutoUpdate=false;m.matrixWorldNeedsUpdate=true
  }
 }
 if(fly&&sky.victory)return speed
 if(!fly&&race.finish){
  moveFinish(road)
  for(const o of objects){
   if(!o.m.visible)continue
   o.z-=speed*dt
   const scale=clamp(1-(time-race.finish.start)*1.5)
   o.m.scale.setScalar(scale)
   o.m.position.set(road(o.z)+coinLane(o.i),1,-o.z)
   if(!scale)o.m.visible=false
  }
  return speed
 }
 for(const o of objects){
  const previousZ=o.z
  o.z-=speed*dt
  // An uncollected ring breaks the chain only after the hit window closes.
  if(fly&&o.m.visible&&previousZ>-.78&&o.z<=-.78){
   ringStreak=0;combo=null
  }
  if(o.z< (fly?-2:-6)){
   o.z+=objects.length*(fly?21:coinSpacing);o.i+=objects.length;o.m.visible=true
   if(fly)placeRing(o)
  }
  const orbit=time*1.18+o.i*2.4
  if(fly&&sky.stage===2)updatePass(o)
  const tx=fly?o.tx+(sky.stage===1?1.15*Math.cos(orbit):0):road(o.z)+coinLane(o.i)
  const ty=fly?o.ty+(sky.stage===1?1.15*Math.sin(orbit):0):1
  o.m.position.set(tx,ty,-o.z)
  if(!fly)o.m.rotation.y=time*3
  if(!fly&&o.m.visible&&o.z<=-1.1){
   o.m.visible=false;performanceChange(-.45)
   race.coinStreak=0;combo=null
  }
  if(!o.m.visible||Math.abs(o.z)>=(fly ? .78 : 1.1))continue
  const turbo=fly&&o.blue?.visible&&Math.hypot(a-o.blue.position.x,b-o.blue.position.y)<2.52
  if(turbo||(fly?Math.hypot(a-tx,b-ty)<2.52:Math.abs(a-tx)<1.9)){
   if(o.blue)o.blue.visible=false
   if(turbo)boostFlight()
   o.m.visible=false;celebrate(w*.5,h*.56,o.i)
   if(!fly&&race.finish)break
  }
 }
 return speed
}
function badge(str,a,b,size,align='left'){
 ctx.font=size+'px Fun, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle'
 ctx.lineJoin='round';ctx.strokeStyle='#183678';ctx.lineWidth=size*.25;ctx.strokeText(str,a,b)
 ctx.fillStyle='white';ctx.fillText(str,a,b)
}
const heart=new Path2D('M0 11 C-22 -3 -9 -16 0 -7 C9 -16 22 -3 0 11Z')
function flightHud(size){
 ctx.save()
 ctx.translate(24+size*.5,42+size*1.35)
 ctx.scale(size/24,size/24)
 for(let i=0;i<repairs;i++){
  ctx.lineWidth=4;ctx.strokeStyle='#183678';ctx.stroke(heart)
  ctx.fillStyle=i<repairs-damage?'#ff3762':'#c5d9eb';ctx.fill(heart)
  ctx.translate(32,0)
 }
 ctx.restore()
 if(sky.stage===2){
  if(time-impact<.8||time-repaired<1.3)badge(time-impact<.8?'Bump!':'All fixed!',w/2,h*.74,size,'center')
  return
 }
 if(armed)badge('Hits  '+hits,24,45+size*2.7,size*.8)
 if(score===powerThreshold||armed&&time-armedAt<5){
  badge(armed?(touchPlay?'Power up! Auto-fire!':'Power up! Click or hold to fire!'):'Fly through a glowing ring!',w/2,h*.745,Math.min(size*1.1,w/18),'center')
  return
 }
 const message=time-impact<.8?'Oops!':damage?'Fly through rings to repair!':time-repaired<1.5?'All fixed!':sky.stage?'Dodge the eagles!':'Dodge the ducks!'
 if(damage||time-repaired<1.5||time-flock.arrival<2.6)
  badge(message,w/2,h*.745,Math.min(size*1.1,w/17),'center')
}
const star=new Path2D()
for(let i=0;i<10;i++){
 const r=i%2?.65:1.48
 star.lineTo(r*Math.sin(i*Math.PI/5),-r*Math.cos(i*Math.PI/5))
}
star.closePath()
function flutter(p,dt){
 const drag=Math.exp(-1.7*dt)
 p.vx*=drag;p.vy=p.vy*drag+dt*h*1.62
 ctx.save()
 ctx.translate(p.a,p.b);ctx.rotate(p.spin*p.life)
 ctx.globalAlpha=clamp(p.life*3.5)
 ctx.scale(p.size,p.size)
 if(p.star){
  ctx.fillStyle='#ffe32d';ctx.lineWidth=.18;ctx.strokeStyle='#ff8d10'
  ctx.fill(star);ctx.stroke(star)
 }else{
  ctx.fillStyle=p.c
  const width=.12+.43*Math.abs(Math.cos(p.life*13+p.spin))
  ctx.fillRect(-width,-1,width*2,2)
 }
 ctx.restore()
}
let last=0
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.05,(now-last)/1000);last=now
 if(!playing)return
 time+=dt;ctx.clearRect(0,0,w,h)
 if(mode===5)return piano.draw()
 if(mode===3)return drawFrame()
 if(mode===4)return driveBuggy(dt)
 const speed=mode?travel(dt):balloons(dt)
 if(mode===1)rainbowTrails.update()
 renderer.render(scene,camera)
 drawCombo(dt)
 if(mode===1){
  if(sky.victory){
   ctx.fillStyle='rgba(53,24,117,'+.38*clamp((time-sky.victory.start)*2)+')'
   ctx.fillRect(0,0,w,h)
  }else if(sky.laser?.bolt.visible)drawLaser()
  if(sky.thrust)drawFlightBoost()
  if(!sky.victory)flightStick(2*x-1,1-2*y)
 }
 if(mode===2&&race.finish?.crossed){
  ctx.fillStyle='rgba(27,12,78,'+(.64*clamp((time-race.finish.crossed)*3))+')'
  ctx.fillRect(0,0,w,h)
 }
 for(const p of particles){
  p.life-=dt;p.a+=dt*p.vx;p.b+=dt*p.vy
  if(p.spark){
   p.vy+=dt*h*.7
   ctx.globalAlpha=clamp(p.life*2.7)
   line([p.a,p.b,p.a-p.vx*.075,p.b-p.vy*.075],p.c,3)
   oval(ctx,p.a,p.b,2,2,'white')
   ctx.globalAlpha=1
   continue
  }
  if(mode!==2){flutter(p,dt);continue}
  p.vy+=dt*480
  oval(ctx,p.a,p.b,5,9,p.c,p.life*9)
 }
 particles=particles.filter(p=>p.life>0)
 const size=clamp(w/36,19,42)
 if(mode!==2)badge(['Pops','Rings'][mode]+'  '+score,24,40,size)
 if(!touchPlay)badge('Esc  •  Pause',w-24,38,size*.65,'right')
 if(mode===1)skyHud(size)
 if(mode===2){
  raceHud(size,speed)
  if(!race.finish?.crossed)steeringWheel(2*x-1)
 }
 if(time<4&&!combo&&!(mode===1&&sky.stage)&&(mode!==2||(!race.stage&&!race.finish))){ctx.globalAlpha=clamp(4-time);badge(gameHint(),w/2,h*.16,Math.min(w/26,h/19,38),'center');ctx.globalAlpha=1}
 if(mode===1)cloudTransition()
 if(mode===0){reticle();if(blast)drawBlast();if(bonusBurst)drawBonusBurst()}
}
requestAnimationFrame(frame)






