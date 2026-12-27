// Keep one sheet in memory so switching games and rotating the phone
// do not erase a drawing. Only the marker cursor goes on the HUD.
const paper=document.createElement('canvas'),ink=paper.getContext('2d')
let hasPaper=false,dirtyPaper=false
function showPaper(c){
 endStroke()
 const bg=$('bg')
 if(!hasPaper||paper.width!==bg.width||paper.height!==bg.height){
  if(hasPaper)c.drawImage(paper,0,0,w,h)
  paper.width=bg.width;paper.height=bg.height
  if(hasPaper)ink.drawImage(bg,0,0)
  hasPaper=true
 }
 ink.setTransform(paper.width/w,0,0,paper.height/h,0,0)
 paintPaper()
}
function paintPaper(){
 const c=$('bg').getContext('2d')
 c.fillStyle='#fffefa';c.fillRect(0,0,w,h)
 c.drawImage(paper,0,0,w,h)
 dirtyPaper=false
}
function clearPaper(){
 endStroke()
 ink.clearRect(0,0,w,h)
 paintPaper()
}
$('clearPaper').onclick=clearPaper
const strokes=new Map()
const wells=[['Red','#f22335'],['Orange','#ff8214'],['Yellow','#ffda00'],
 ['Green','#14af4f'],['Blue','#116aff'],['Purple','#8d32dc']]
const palette=$('palette')
const voices=wells.map(([name,color],i)=>{
 const button=document.createElement('button')
 button.style.setProperty('--ink',color)
 button.setAttribute('aria-label',name)
 button.setAttribute('aria-pressed',String(!i))
 button.onpointerdown=e=>{
  if(e.pointerType==='mouse')return
  e.preventDefault()
  chooseInk(i)
 }
 button.onclick=e=>{if(e.detail===0||e.pointerType==='mouse')chooseInk(i)}
 palette.append(button)
 const clip=new Audio('color-'+name.toLowerCase()+'.wav')
 clip.volume=.78
 return clip
})
let inkIndex=0
function stopColors(){
 for(const clip of voices)clip.pause()
 theme.volume=.16
}
function chooseInk(i){
 if(!playing||mode!==3)return
 inkIndex=i
 for(const [j,button] of [...palette.children].entries())button.setAttribute('aria-pressed',String(j===i))
 stopColors()
 if(muted)return
 const clip=voices[i]
 clip.currentTime=0
 theme.volume=.04
 clip.onended=()=>{if(inkIndex===i)theme.volume=.16}
 clip.play().catch(()=>{if(inkIndex===i)theme.volume=.16})
}
const penColor=()=>wells[inkIndex][1]
const penSize=()=>clamp(Math.min(w,h)*.041,14,36)
function endStroke(id){
 if(id===undefined)strokes.clear()
 else strokes.delete(id)
}
function startStroke(a,b,id='mouse'){
 const color=penColor()
 strokes.set(id,{a,b,color})
 oval(ink,a,b,penSize()/2,penSize()/2,color)
 dirtyPaper=true
}
function drawTo(a,b,id='mouse'){
 const stroke=strokes.get(id)
 if(!stroke)return
 ink.lineCap='round';ink.lineWidth=penSize();ink.strokeStyle=stroke.color
 ink.beginPath();ink.moveTo(stroke.a,stroke.b);ink.lineTo(a,b);ink.stroke()
 stroke.a=a;stroke.b=b
 dirtyPaper=true
}
function aimedAt(button){
 const r=button.getBoundingClientRect()
 return x*w>=r.left&&x*w<=r.right&&y*h>=r.top&&y*h<=r.bottom
}
function markerDown(){
 if(aimedAt($('clearPaper')))return clearPaper()
 const i=[...palette.children].findIndex(aimedAt)
 if(i>=0)return chooseInk(i)
 startStroke(x*w,y*h)
}
function drawFrame(){
 if(dirtyPaper)paintPaper()
 if(touchPlay)return
 for(const el of [$('clearPaper'),...palette.children])el.classList.toggle('aimed',aimedAt(el))
 const radius=penSize()/2
 for(const [extra,color] of [[4,'#162e71'],[2,'white'],[0,penColor()]])
  oval(ctx,x*w,y*h,radius+extra,radius+extra,color)
}
