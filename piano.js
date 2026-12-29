// The instrument accepts individual MIDI note numbers (middle C through high C).
// Each input owns a key independently, even when two fingers share one note.
const piano=(()=>{
 const colors=['#ff3462','#ff8123','#ffca13','#1fc971','#00b9e8','#5364ff','#bc42ed']
 const offsets=[0,2,4,5,7,9,11]
 const held=new Map(),voices=new Map(),lights=new Map(),puffs=[]
 let keys=[],rows=[],width=0,height=0
 function layout(){
  if(w===width&&h===height)return
  width=w;height=h
  keys=[];rows=[]
  const split=w/h<1.11
  const margin=w*.054
  const size=w-2*margin
  const length=split?Math.min(h*.336,size*.7):Math.min(h*.59,size*.37)
  const gap=split?Math.min(.06*h,.1*w):0
  const bottom=h*.89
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
 function strike(note){
  if(!audio||muted)return
  const t=audio.currentTime,hz=440*2**((note-69)/12)
  const volume=audio.createGain()
  volume.connect(audio.destination)
  // A soft mallet attack. Higher partials fade before the resonant fundamental.
  for(const [ratio,level,decay] of [[1,.092,2.6],[2.002,.043,1.12],[3.009,.022,.55],[5.04,.016,.18]]){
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
 function press(id,note){
  if(held.get(id)===note)return
  release(id)
  if(!Number.isInteger(note)||note<60||note>84)return
  held.set(id,note)
  if(lights.get(note)===Infinity)return
  lights.set(note,Infinity)
  strike(note)
  puffs.push({note,start:time})
  if(puffs.length>20)puffs.shift()
 }
 function touch(id,px,py){
  layout()
  for(let i=keys.length-1;i>=0;i--){
   const k=keys[i]
   if(px>=k.left&&px<k.left+k.width&&py>=k.top&&py<k.top+k.length){
    press(id,k.note)
    return
   }
  }
  release(id)
 }
 function stop(){
  for(const id of held.keys())release(id)
  lights.clear();puffs.length=0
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
 function shell(){
  const {top,margin,size,step}=rows[0],base=rows[rows.length-1].base
  const pad=step*.37,header=Math.min(top*.66,w*.159),y=top-header
  const left=margin-pad,len=size+2*pad,depth=base+pad-y
  rect(left,y+pad*.56,len,depth,pad*1.5,'#361476')
  rect(left,y,len,depth,pad*1.5,gradient(y,depth,'#ac65ff','#6822d3'))
  rect(left+pad*.72,y+pad*.24,len-pad*1.44,pad*.13,pad,'#d89eff')
  const cy=y+header*.54
  for(const side of [-1,1]){
   for(let i=-2;i<=2;i++){
    const length=header*(.51-.064*Math.abs(i))
    const cx=w*.5+side*(size*.36+i*header*.164)
    rect(cx-header*.047,cy-length/2+2,header*.094,length,step,'#bb86ff')
    rect(cx-header*.047,cy-length/2,header*.094,length,step,'#5521a5')
   }
   for(let i=0;i<3;i++){
    const cx=w*.5+side*(header*.9+i*header*.41)
    const r=header*.115
    oval(ctx,cx,cy+r*.22,r,r,'#5b259b')
    oval(ctx,cx,cy,r,r,colors[3+side*(i+1)])
    oval(ctx,cx-r*.18,cy-r*.35,r*.5,r*.23,'#ffffff99',-.25)
   }
  }
  for(const row of rows)rect(margin-step*.11,row.top-step*.1,size+step*.22,row.length+.2*step,step*.2,'#261059')
  star(w*.5,cy,header*.55)
 }
 function drawKey(k){
  const {left,top,width:s,length:l,black,color,note}=k
  const glow=clamp(((lights.get(note)||0)-time)*5)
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
 function draw(){
  layout()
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
  if(!touchPlay){
   const r=clamp(h*.026,9,22)
   oval(ctx,x*w,y*h,r,r,'#28115c')
   oval(ctx,x*w,y*h,r*.81,r*.81,'white')
   oval(ctx,x*w,y*h,r*.54,r*.54,'#ff3363')
  }
  ctx.restore()
 }
 return {press,release,touch,draw,stop}
})()
