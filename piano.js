// The instrument accepts individual MIDI note numbers (middle C through high C).
// Each input owns a key independently, even when two fingers share one note.
const piano=(()=>{
 const colors=['#ff3462','#ff8123','#ffca13','#1fc971','#00b9e8','#5364ff','#bc42ed']
 const offsets=[0,2,4,5,7,9,11]
 const held=new Map(),voices=new Map(),lights=new Map(),puffs=[]
 // Short public-domain themes, transposed for this keyboard (scores in README).
 // A dash extends the preceding note. Each string is one untimed echo challenge.
 const songs=[
  ['Mary Had a Little Lamb',['EDCD','EEE-','DDD-','EGG-']],
  ['Three Blind Mice',['EDC-','G-FFE-']],
  ['Twinkle, Twinkle, Little Star',['CCGG','AAG-','FFEE','DDC-']],
  ['Chopsticks',['FFF','FFF','EEE','EEE','DDD','DDD','CCC'],{F:67,E:67,D:71,C:72}],
  ['The Mulberry Bush',['GGG','G-B','d-BG-','GA-AA-','GF#ED-']],
  ['Yankee Doodle',['GGAB','GBA-D','GGAB','GF#ED-']]
 ].map(([title,parts,harmony])=>({
  title,phrases:parts.map(part=>part.match(/[A-Ga-g]#?-*/g).map(token=>{
   const name=token[0],sharp=token.includes('#')
   return {note:(name===name.toLowerCase()?72:60)+offsets['CDEFGAB'.indexOf(name.toUpperCase())]+Number(sharp),
    beats:1+(token.match(/-/g)||[]).length,extra:harmony?.[name]}
  }))
 }))
 const demo=Symbol('demonstration')
 let game=null,buttons=[],starButton
 let keys=[],rows=[],width=0,height=0
 function layout(){
  if(w===width&&h===height)return
  width=w;height=h
  keys=[];rows=[]
  const split=w/h<1.11
  const margin=w*.054
  const size=w-2*margin
  const length=split?Math.min(h*.316,size*.7):Math.min(h*.55,size*.37)
  const gap=split?Math.min(.06*h,.1*w):0
  const bottom=h*.85
  function row(start,count,base){
   const step=size/count,top=base-length
   rows.push({top,base,margin,size,step,length})
   for(let i=0;i<count;i++){
    const j=i%7,note=start+offsets[j]+12*Math.floor(i/7)
    const left=margin+i*step
    keys.push({note,left,top,width:step,length,color:colors[j],letter:'CDEFGAB'[j]})
    if(i<count-1&&j!==2&&j!==6){
     keys.push({note:note+1,left:left+step*.69,top,width:step*.62,length:length*.59,color:colors[j],black:true})
    }
   }
  }
  if(split)row(72,8,bottom-length-gap)
  row(60,split?7:15,bottom)
  keys.sort((a,b)=>Number(!!a.black)-Number(!!b.black))
 }
 function strike(note,extra){
  if(!audio||muted)return
  const t=audio.currentTime,hz=440*2**((note-69)/12)
  const volume=audio.createGain()
  volume.connect(audio.destination)
  // A soft mallet attack. Higher partials fade before the resonant fundamental.
  const partials=[[1,.092,2.6],[2.002,.043,1.12],[3.009,.022,.55],[5.04,.016,.18]]
  if(extra)partials.push([2**((extra-note)/12),.078,1.6])
  for(const [ratio,level,decay] of partials){
   const osc=audio.createOscillator(),env=audio.createGain()
   osc.frequency.value=hz*ratio
   env.gain.setValueAtTime(0,t)
   env.gain.linearRampToValueAtTime(level,t+.006)
   env.gain.exponentialRampToValueAtTime(.0001,t+decay)
   osc.connect(env).connect(volume)
   osc.start(t);osc.stop(t+decay)
  }
  voices.set(note,volume)
 }
 function release(id){
  const note=held.get(id)
  if(note===undefined)return
  held.delete(id)
  if([...held.values()].includes(note))return
  const voice=voices.get(note)
  if(voice){
   voice.gain.setTargetAtTime(0,audio.currentTime+.055,.072)
   voices.delete(note)
  }
  lights.set(note,time+.22)
 }
 function press(id,note,extra){
  if(held.get(id)===note)return
  release(id)
  if(!Number.isInteger(note)||note<60||note>84)return
  held.set(id,note)
  if(lights.get(note)===Infinity)return
  lights.set(note,Infinity)
  strike(note,extra)
  puffs.push({note,start:time})
  if(puffs.length>20)puffs.shift()
 }
 function freePlay(){
  game=null
  stop()
 }
 function listen(index,round=0,finale=false){
  freePlay()
  const song=songs[index]
  game={index,round,song,finale,phase:'listen',step:0,next:time+.36,
   phrase:finale?song.phrases.flat():song.phrases[round]}
 }
 function updateSong(){
  if(!game)return
  const g=game
  if(g.phase==='turn'||time<g.next)return
  if(g.phase==='done'){freePlay();return}
  if(g.phase==='correct'){
   const next=g.round+1
   listen(g.index,next,next===g.song.phrases.length)
   return
  }
  if(g.phase==='sound'){
   release(demo)
   g.phase='listen'
   g.next=time+(g.finale ? .09:.21)
  }else if(g.step<g.phrase.length){
   const event=g.phrase[g.step++]
   press(demo,event.note,event.extra)
   g.phase='sound'
   g.next=time+(g.finale ? .24:.38)*event.beats
  }else if(g.finale){
   g.phase='done';g.next=time+2
  }else{
   g.phase='turn';g.step=0;g.next=time+2
  }
 }
 function answer(id,note){
  if(!game)return press(id,note)
  if(game.phase!=='turn'||held.get(id)===note)return
  const expected=game.phrase[game.step]
  const right=note===expected.note
  press(id,note,right?expected.extra:null)
  if(!right){game.next=time;return}
  game.step++
  game.next=time+2
  if(game.step===game.phrase.length){
   game.phase='correct';game.next=time+.84
  }
 }
 function touch(id,px,py,down=false){
  layout()
  if(down){
   const index=buttons.findIndex(b=>Math.abs(b.cx-px)<=b.width/2&&Math.abs(b.cy-py)<=b.height/2)
   if(index!==-1){
    listen(index,index===game?.index&&!game.finale?game.round:0)
    return
   }
   const starHit=starButton&&Math.hypot(starButton.cx-px,starButton.cy-py)<starButton.r
   if(starHit||(game&&px>w*.7&&py>h*.9)){freePlay();return}
  }
  for(let i=keys.length-1;i>=0;i--){
   const k=keys[i]
   if(px>=k.left&&px<k.left+k.width&&py>=k.top&&py<k.top+k.length){
    answer(id,k.note)
    return
   }
  }
  release(id)
 }
 function stop(){
  for(const id of held.keys())release(id)
  lights.clear();puffs.length=0
  if(game?.phase==='sound'||game?.phase==='listen'){
   game.phase='listen';game.step=0;game.next=time+.36
  }
 }
 function rect(x,y,w,h,r,fill){
  ctx.fillStyle=fill
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
 }
 function gradient(y,len,top,bottom){
  const g=ctx.createLinearGradient(0,y,0,y+len)
  g.addColorStop(0,top);g.addColorStop(1,bottom)
  return g
 }
 function star(cx,cy,r){
  ctx.save()
  ctx.translate(cx,cy)
  ctx.rotate(.07*Math.sin(time*3))
  ctx.beginPath()
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5,s=i%2?r*.59:r
   ctx.lineTo(Math.sin(a)*s,-Math.cos(a)*s)
  }
  ctx.closePath()
  ctx.lineJoin='round'
  ctx.strokeStyle='#ff9929';ctx.lineWidth=.19*r;ctx.stroke()
  ctx.fillStyle='#ffe533';ctx.fill()
  for(const side of [-1,1]){
   oval(ctx,side*.25*r,-.045*r,.066*r,.11*r,'#302051')
   oval(ctx,side*.38*r,.13*r,.095*r,.062*r,'#ff977c')
  }
  ctx.beginPath();ctx.arc(0,.07*r,.15*r,.1,Math.PI-.1)
  ctx.strokeStyle='#432055';ctx.lineWidth=.065*r;ctx.stroke()
  if(held.size){ctx.fillStyle='#9c2853';ctx.fill()}
  ctx.restore()
 }
 function songButton({cx,cy,width,height},index){
  const active=game?.index===index
  const color=colors[index<3?index:index+1]
  ctx.save()
  ctx.translate(cx,cy)
  const scale=Math.min(width*.93,height*.81)
  ctx.scale(scale,scale)
  ctx.rotate(active ? .13*Math.sin(time*7):-.09)
  if(active){
   ctx.shadowColor='#fff689';ctx.shadowBlur=scale*.35
   oval(ctx,0,0,.51,.51,'#fff7a6')
   ctx.shadowBlur=0
  }
  // A matching stem, flag and notehead make the whole silhouette tappable.
  for(const [fill,pad,offset] of [['#532091',.061,.061],['white',.052,0],[color,0,0]]){
   ctx.save();ctx.translate(0,offset)
   line([.025,.22,.025,-.38,.3,-.25,.34,-.16],fill,.135+2*pad)
   oval(ctx,-.113,.235,.25+pad,.185+pad,fill,-.36)
   ctx.restore()
  }
  oval(ctx,-.17,.18,.095,.042,'#ffffffa8',-.4)
  ctx.restore()
 }
 function shell(){
  const {top,margin,size,step}=rows[0],base=rows[rows.length-1].base
  const pad=step*.37,header=Math.min(top*.66,w*.159),y=top-header
  const left=margin-pad,len=size+2*pad,depth=base+pad-y
  rect(left,y+pad*.56,len,depth,pad*1.5,'#361476')
  rect(left,y,len,depth,pad*1.5,gradient(y,depth,'#ac65ff','#6822d3'))
  rect(left+pad*.72,y+pad*.24,len-pad*1.44,pad*.13,pad,'#d89eff')
  const cy=y+header*.54
  const slot=Math.min(w*.119,header*.93)
  const center=Math.max(header*.63,slot*.66)
  const outer=center+slot*3
  buttons=[]
  starButton={cx:w/2,cy,r:header*.59}
  if(outer<w*.35)for(const side of [-1,1]){
   for(let i=-2;i<=2;i++){
    const length=header*(.51-.064*Math.abs(i))
    const cx=w*.5+side*(w*.385+i*header*.115)
    rect(cx-header*.047,cy-length/2+2,header*.094,length,step,'#bb86ff')
    rect(cx-header*.047,cy-length/2,header*.094,length,step,'#5521a5')
   }
  }
  for(let i=0;i<6;i++){
   const cx=w*.5+Math.sign(i-2.5)*(center+slot*Math.abs(i-2.5))
   const button={cx,cy,width:slot,height:header*.89}
   buttons.push(button)
   songButton(button,i)
  }
  for(const row of rows)rect(margin-step*.11,row.top-step*.1,size+step*.22,row.length+.2*step,step*.2,'#261059')
  star(w*.5,cy,header*.55)
 }
 function drawKey(k){
  const {left,top,width:s,length:l,black,color,note}=k
  const hint=game?.phase==='turn'&&time>=game.next&&game.phrase[game.step].note===note
  const glow=Math.max(clamp(((lights.get(note)||0)-time)*5),hint ? .55+.24*Math.sin(time*6):0)
  const gap=s*(black ? .035:.025),r=s*.14
  const depth=Math.min(s*.19,l*.068)*(1-glow*.68)
  const face=l-depth,cx=left+s/2
  rect(left+gap,top,s-2*gap,l,r,black?'#11102c':'#bfbce6')
  rect(left+gap,top,s-2*gap,face,r,black?gradient(top,l,'#171638','#43436a'):gradient(top,l,'#d9d8fa','#ffffff'))
  if(glow){
   ctx.save()
   ctx.globalAlpha=glow
   ctx.shadowColor=color;ctx.shadowBlur=s*.38
   rect(left+gap,top,s-2*gap,face,r,gradient(top,l,'#fff7bf',color))
   ctx.restore()
  }
  if(black){
   rect(left+s*.18,top+face-s*.34,s*.64,s*.1,r,'#ffffff59')
   return
  }
  const radius=Math.min(s*.31,l*.115),cy=top+face-radius*1.58
  oval(ctx,cx,cy,radius,radius,glow?'white':color)
  ctx.fillStyle=glow?'#33205b':color===colors[2]?'#63341d':'white'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=radius*1.38+'px Fun, sans-serif'
  ctx.fillText(k.letter,cx,cy+radius*.07)
 }
 function songStatus(){
  const size=Math.min(h*.053,w*.043)
  const cy=rows[0].top-Math.min(rows[0].top*.66,w*.159)
  const title=game?game.song.title:'Tap a note to play a song!'
  badge(title,w/2,cy*.5,Math.min(cy*.55,size*1.1),'center')
  if(!game)return
  const g=game
  const text=g.phase==='done'?'You did it!':g.finale?'Great job!':g.phase==='correct'?'Well done!':
   g.phase==='turn'?'Your turn!':'Listen…'
  const y=h*.954
  const panel='#342072'
  rect(w*.5-size*8,y-size*.77,size*12,size*1.54,size,panel)
  badge(text,w*.5,y,size,'center')
  if(!g.finale){
   const count=g.phrase.length
   for(let i=0;i<count;i++){
    const cx=w/2-(5+count-i)*size*.82
    oval(ctx,cx,y,size*.34,size*.34,'#332267')
    oval(ctx,cx,y,size*.24,size*.24,i<g.step?'#ffdb22':'white')
   }
  }
  const cx=w*.83
  rect(cx-size*3,y-size*.77,size*6,size*1.54,size,panel)
  badge('★ Free play',cx,y,size*.72,'center')
 }
 function draw(){
  layout()
  updateSong()
  ctx.save()
  shell()
  for(const k of keys)drawKey(k)
  for(let i=puffs.length-1;i>=0;i--){
   const p=puffs[i],t=(time-p.start)/.78
   if(t>=1){puffs.splice(i,1);continue}
   const k=keys.find(key=>key.note===p.note)
   const cx=k.left+k.width*.5,cy=k.top-t*Math.min(k.top*.8,h*.22)
   const r=Math.min(w,h)*.027
   ctx.globalAlpha=clamp((1-t)*3)
   line([cx,cy,cx,cy-r*2.6,cx+r,cy-r*2.2],'white',r*.83)
   line([cx,cy,cx,cy-r*2.6,cx+r,cy-r*2.2],k.color,r*.47)
   oval(ctx,cx-r*.63,cy,r*1.09,r*.86,'white',-.38)
   oval(ctx,cx-r*.63,cy,r*.9,r*.67,k.color,-.38)
  }
  ctx.globalAlpha=1
  songStatus()
  if(!touchPlay){
   const r=clamp(h*.026,9,22)
   oval(ctx,x*w,y*h,r,r,'#28115c')
   oval(ctx,x*w,y*h,r*.81,r*.81,'white')
   oval(ctx,x*w,y*h,r*.54,r*.54,'#ff3363')
  }
  ctx.restore()
 }
 return {press,release,touch,draw,stop,freePlay}
})()
