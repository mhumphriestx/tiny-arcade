// Keep one sheet in memory so switching games and rotating the phone
// do not erase a drawing. Only the marker cursor goes on the HUD.
const paper=document.createElement('canvas'),ink=paper.getContext('2d')
let markerHue=335,stroke=null,hasPaper=false,dirtyPaper=false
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
const penColor=()=>'hsl('+markerHue+',90%,51%)'
const penSize=()=>clamp(Math.min(w,h)*.041,14,36)
function endStroke(){stroke=null}
function startStroke(a,b){
 markerHue=(markerHue+10)%360
 stroke={a,b}
 oval(ink,a,b,penSize()/2,penSize()/2,penColor())
 dirtyPaper=true
}
function drawTo(a,b){
 if(!stroke)return
 const dx=a-stroke.a,dy=b-stroke.b,length=Math.hypot(dx,dy)
 if(!length)return
 // Change hue with distance, subdividing fast swipes for an even gradient.
 const n=Math.ceil(length/4)
 ink.lineJoin=ink.lineCap='round';ink.lineWidth=penSize()
 let px=stroke.a,py=stroke.b
 for(let i=1;i<=n;i++){
  const nx=stroke.a+dx*i/n,ny=stroke.b+dy*i/n
  markerHue=(markerHue+length*360/(n*Math.max(350,Math.min(w,h)*1.2)))%360
  ink.strokeStyle=penColor()
  ink.beginPath();ink.moveTo(px,py);ink.lineTo(nx,ny);ink.stroke()
  px=nx;py=ny
 }
 stroke={a,b};dirtyPaper=true
}
function overClear(){
 const a=x*w,b=y*h,r=$('clearPaper').getBoundingClientRect()
 return a>=r.left&&a<=r.right&&b>=r.top&&b<=r.bottom
}
function markerDown(){
 if(overClear())clearPaper()
 else startStroke(x*w,y*h)
}
function drawFrame(){
 if(dirtyPaper)paintPaper()
 if(touchPlay)return
 $('clearPaper').classList.toggle('aimed',overClear())
 const radius=penSize()/2
 for(const [extra,color] of [[4,'#162e71'],[2,'white'],[0,penColor()]])
  oval(ctx,x*w,y*h,radius+extra,radius+extra,color)
}
