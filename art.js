const $=id=>document.getElementById(id), ctx=$('art').getContext('2d')
const names=['Balloon Pop','Sky Flyer','Turbo Dash','Rainbow Draw','Dune Buggy','Toy Piano'],colors=['#f13370','#0986eb','#8043ea','#008876','#df5014','#9e32db']
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const grad=(id,a,b)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
const cloud=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="white" d="M0 0Q0 -35 33 -34A44 44 0 0 1 117 -48Q159 -55 161 -18Q197 -24 200 0Z"/>`
const spark=(x,y,s)=>`<path fill="white" transform="translate(${x} ${y}) scale(${s})" d="M0 -12Q1 0 9 0Q1 1 0 12Q-1 1 -9 0Q-1 0 0 -12"/>`
const balloon=(x,y,s,r,a,b)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
${grad('b'+x,a,b)}
<path fill="none" stroke="#844889" stroke-width="2" d="M0 62C-30 115 40 110 0 190"/>
<path fill="url(#b${x})" d="M0 59C-48 48 -79 -59 0 -62C79 -59 48 48 0 59L7 67H-7Z"/>
<path fill="white" opacity=".43" d="M-41 -10Q-49 -47 -9 -53Q-36 -39 -41 -10"/>
<ellipse cx="-24" cy="-32" rx="7" ry="13" transform="rotate(36 -24 -32)" fill="white"/>
<circle cx="-33" cy="-15" r="4" fill="white"/>
<path d="M-21 45Q19 59 47 -4Q42 44 0 58Z" opacity=".12" fill="#41125b"/></g>`
const palm=(x,y,s)=>`<g fill="#301858" transform="translate(${x} ${y}) scale(${s})"><path d="M-10 0Q8 -60 0 -99Q-1 -50 -23 0M0 -98Q-30 -145 -63 -92Q-38 -107 -30 -101L-27 -110L-25 -101ZM0 -98Q-49 -106 -43 -53Q-33 -73 -22 -77L-24 -84L-18 -80ZM0 -98Q-5 -145 39 -138Q10 -123 0 -98M0 -98Q32 -126 57 -82L36 -92L31 -101L31 -94ZM0 -98Q36 -94 33 -60Z"/></g>`
const illustrations=[
cloud(-70,155,.86)+cloud(215,120,.8)+cloud(-25,259,1.3)+cloud(150,260,1.4)+
balloon(55,142,.86,-17,'#b4f735','#25b61d')+balloon(237,92,.94,18,'#fff548','#ff9600')+
balloon(109,92,1.09,-12,'#ff6270','#ed0545')+balloon(203,179,.97,12,'#bc74ff','#7116e7')+
`<g stroke="white" stroke-width="5" fill="none"><circle cx="111" cy="100" r="28"/><path d="M111 61v21M111 118v21M72 100h21M129 100h21"/></g>`+spark(33,46,1)+spark(173,35,.8)+spark(272,180,1.1),
cloud(-52,82,.65)+cloud(190,117,.87)+cloud(-40,251,1.3)+cloud(150,252,1.1)+
`<ellipse cx="73" cy="147" rx="46" ry="75" fill="none" stroke="#ed8a10" stroke-width="17" transform="rotate(-17 73 147)"/>
<ellipse cx="73" cy="144" rx="46" ry="75" fill="none" stroke="#ffdd26" stroke-width="12" transform="rotate(-17 73 144)"/>
<g transform="rotate(-14 150 130)">
<path d="M67 141Q39 90 66 91Q79 90 93 131L180 114L212 162Q144 175 67 141" fill="url(#red)"/>
<path d="M100 128L108 156L122 159L114 126" fill="white"/>
<ellipse cx="151" cy="123" rx="22" ry="19" fill="#244679"/><path d="M142 119Q147 102 162 111" stroke="#7ceeff" stroke-width="6" fill="none"/>
<path d="M177 144L277 124Q312 128 268 146L192 164" fill="#d51e26"/>
<path d="M175 150L67 180Q48 201 110 196L206 163" fill="url(#red)"/>
<path d="M94 174L123 194L143 189L113 169" fill="white"/>
<path d="M113 177L102 85M134 171L131 83M250 131L239 86M167 160L175 190M212 162L220 181" stroke="#283665" stroke-width="6"/>
<path d="M79 77Q61 83 83 96L250 91Q279 83 246 70Z" fill="url(#red)"/>
<path d="M90 77L105 95H125L110 76M223 71L240 91H250L236 71" fill="white"/>
<circle cx="175" cy="190" r="12" fill="#22244f"/><circle cx="175" cy="190" r="5" fill="#b6cdf4"/><circle cx="220" cy="181" r="10" fill="#22244f"/>
<ellipse cx="200" cy="139" rx="35" ry="34" fill="url(#red)"/><ellipse cx="216" cy="139" rx="26" ry="32" fill="#ffbe16"/>
<ellipse cx="222" cy="139" rx="23" ry="28" fill="#30315c"/>
<ellipse cx="232" cy="139" rx="10" ry="60" transform="rotate(34 232 139)" fill="#24345c"/>
<circle cx="232" cy="139" r="11" fill="#ff4a29"/><circle cx="234" cy="136" r="4" fill="white"/></g>`+spark(50,39,1)+spark(266,60,.9),
`<circle cx="159" cy="102" r="66" fill="url(#sun)"/>
${repeat(6,i=>`<rect y="${89+i*10}" width="300" height="${2+i}" fill="#ff7b84"/>`)}
<path fill="#9842b9" d="M0 78L59 132L90 99L145 144L216 91L247 110L300 63V250H0"/>
<path fill="#542584" d="M0 96L100 145H200L300 92V250H0"/>
${palm(32,151,1.16)+palm(78,150,.55)+palm(261,151,-0.01).replace('scale(-0.01)','scale(-.98 .98)')+palm(234,150,.46)}
<path fill="#302264" d="M-55 250L126 143H174L355 250"/>
<path fill="#ff89cb" d="M0 213L126 143L0 226M300 213L174 143L300 226"/>
<path fill="white" d="M19 250L127 154L39 250M281 250L173 154L261 250"/>
<g stroke="#2c1a4e" stroke-width="4" stroke-linejoin="round">
<rect x="55" y="178" width="39" height="48" rx="9" fill="#20163f"/><rect x="206" y="178" width="39" height="48" rx="9" fill="#20163f"/>
<path fill="url(#gold)" d="M57 203L49 164L75 151Q95 112 106 110Q150 103 194 110Q205 112 225 151L251 164L243 203Q150 215 57 203Z"/>
<path fill="#342457" d="M90 146L109 117H191L210 146Z"/>
<path fill="#7453ae" stroke="none" d="M100 142L114 120H146L124 142M132 142L154 120H165L144 142"/>
<path fill="#ff9b13" d="M49 158H251V166H49Z"/>
<path fill="#261745" d="M57 175H243L239 193H61ZM80 202H220L211 215H89Z"/>
<path stroke="#ff3855" stroke-width="10" d="M68 184H119M181 184H232"/>
<path stroke="white" stroke-width="3" d="M69 182H117M183 182H231"/>
<rect x="133" y="179" width="34" height="16" rx="3" fill="white"/></g>`+spark(86,44,.7)+spark(222,31,1),
`<g transform="rotate(-8 150 123)">
<rect x="38" y="35" width="216" height="182" rx="15" fill="#0d987d"/>
<rect x="38" y="27" width="216" height="182" rx="15" fill="#fffef5"/>
${['#ff396d','#ff9625','#ffda16','#58d447','#04bcfa','#9952ff'].map((c,i)=>`<path d="M65 158 A${85-i*11} ${85-i*11} 0 0 1 ${235-i*22} 158" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round" transform="translate(${i*11} 0)"/>`).join('')}
<g transform="translate(205 165) rotate(34)">
<path d="M-19 -119 Q0 -128 19 -119V-19L0 12L-19 -19Z" fill="#34357b"/>
<rect x="-19" y="-109" width="38" height="85" fill="#ff3270"/><path d="M-10 -107V-27" stroke="#ff97ba" stroke-width="8"/>
<path d="M-19 -24H19L5 0H-5Z" fill="#ffdd94"/></g></g>`+spark(30,52,1)+spark(261,180,1.2)+spark(89,194,.8)]
illustrations.push(`
<circle cx="229" cy="64" r="38" fill="#fff590"/>
<path d="M0 116Q70 85 152 128T300 109V246H0" fill="#ffca4c"/>
<path d="M0 188Q72 218 141 165T300 143V246H0" fill="#ff9627"/>
<path d="M0 195L150 157 0 224M39 246L220 157 133 246" fill="#ffe482"/>
<g transform="rotate(-14 150 136)">
<path d="M92 138L76 26" stroke="#292449" stroke-width="6"/>
<path d="M76 25L10 40 80 59Z" fill="#ff245c"/>
<path d="M84 128L117 73Q122 65 136 65H172Q184 65 190 76L216 132" fill="#135084" stroke="#212048" stroke-width="13"/>
<path d="M107 113L129 76H176L198 113" fill="#64ecff"/>
<path d="M48 111H215L260 143 245 179H61Z" fill="#152047" stroke="#172349" stroke-width="11" stroke-linejoin="round"/>
<path d="M42 105H182L203 129H264V155H54Z" fill="#00e5dc"/>
<path d="M72 108H176L190 121H74Z" fill="#fffbaf"/>
<path d="M154 132H184L169 154H139Z" fill="#ff5821"/>
<rect x="199" y="136" width="55" height="12" rx="5" fill="#ffdc23"/>
<path d="M41 134L59 117H124L145 144M178 146L197 118H250L273 144" fill="none" stroke="#ff7022" stroke-width="12" stroke-linejoin="round"/>
`+[91,222].map(x=>`<g transform="translate(${x} 165)"><circle r="42" fill="#171735" stroke="#30355b" stroke-width="7" stroke-dasharray="12 5"/><circle r="26" fill="#ff9426"/><circle r="17" fill="#462650"/><circle r="8" fill="#fff3c4"/></g>`).join('')+'</g>'+spark(246,44,1)+spark(32,164,.8))
illustrations.push(`
<g transform="rotate(-9 150 140)">
<rect x="20" y="71" width="260" height="149" rx="20" fill="#40167c"/>
<rect x="20" y="63" width="260" height="147" rx="20" fill="#7730df"/>
<rect x="32" y="108" width="236" height="91" rx="10" fill="#201451"/>
${repeat(7,i=>`<rect x="${35+33*i}" y="111" width="31" height="84" rx="5" fill="white"/>
<circle cx="${50+33*i}" cy="179" r="8" fill="${['#ff315f','#ff8012','#ffc800','#28ce65','#00bfe8','#4864ff','#bc48ff'][i]}"/>`)}
${[1,2,4,5,6].map(i=>`<rect x="${24+i*33}" y="110" width="20" height="50" rx="4" fill="#211747"/>`).join('')}
<path d="M49 84H93M49 94H93M207 84H251M207 94H251" stroke="#41239b" stroke-width="5" stroke-linecap="round"/>
<path d="M150 59L159 76L179 79L164 93L168 112L150 103L132 112L136 93L121 79L141 76Z" fill="#ffe433" stroke="#ff9322" stroke-width="4"/></g>
<path d="M75 55V21L124 12V43" fill="none" stroke="#4824ad" stroke-width="9"/>
<ellipse cx="66" cy="55" rx="14" ry="10" fill="#4824ad"/><ellipse cx="115" cy="43" rx="14" ry="10" fill="#4824ad"/>`+spark(180,27,1.1)+spark(274,204,1.2)+spark(20,66,.75))
$('games').innerHTML=names.map((n,i)=>`<button class="card" style="--c:${colors[i]}"><svg aria-hidden="true" viewBox="0 0 300 246" xmlns="http://www.w3.org/2000/svg">
${grad('sky'+i,['#10bdf7','#3389fe','#6432df','#17d6ae','#16bafa','#ff5cab'][i],['#cbffff','#a9f6ff','#ff8692','#b6ffe8','#fff1b5','#ffe698'][i])}
${i===1?grad('red','#ff6041','#de001d'):i===2?grad('sun','#fff87e','#ff862a')+grad('gold','#fff243','#ff9900'):''}
<rect width="300" height="246" fill="url(#sky${i})"/>${illustrations[i]}</svg><div class="label">${n}</div></button>`).join('')


function oval(c,x,y,w,h,color,rot=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,rot,0,Math.PI*2);c.fill()
}
function sunset(c,w,h){
 // The chase camera puts the road horizon about a third of the way down.
 const sky=c.createLinearGradient(0,0,0,h*.34)
 for(const [at,color] of [[0,'#4920b8'],[.46,'#c63aaf'],[.8,'#ff7889'],[1,'#ffb15c']])sky.addColorStop(at,color)
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 const radius=Math.min(h*.145,w*.19),cy=h*.285
 const glow=c.createRadialGradient(w/2,cy,0,w/2,cy,radius*2.1)
 glow.addColorStop(0,'#ffea71');glow.addColorStop(1,'#ff995500')
 c.fillStyle=glow;c.fillRect(0,0,w,h*.5)
 c.save()
 c.beginPath();c.arc(w/2,cy,radius,0,Math.PI*2);c.clip()
 const sun=c.createLinearGradient(0,cy-radius,0,cy+radius)
 sun.addColorStop(0,'#fffca3');sun.addColorStop(.65,'#ffbd29')
 c.fillStyle=sun;c.fillRect(0,0,w,h*.5)
 c.fillStyle='#ff7977'
 for(let i=0;i<7;i++)c.fillRect(0,cy+radius*(i*.13-.4),w,radius*(.009+i*.009))
 c.restore()
 c.save();c.scale(w,h)
 function polygon(color,points){
  c.fillStyle=color;c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fill()
 }
 const ridge=[[0,.17],[.045,.21],[.11,.115],[.14,.17],[.155,.16],[.22,.24],[.29,.156],[.32,.2],[.34,.19],[.44,.31],[.51,.34],[.57,.305],[.645,.21],[.66,.23],[.72,.145],[.8,.24],[.81,.22],[.85,.18],[.86,.19],[.91,.118],[.955,.196],[1,.16]]
 polygon('#8437ac',[[0,.42],...ridge,[1,.42]])
 for(const [x,y,dx,dy] of [[.11,.115,.11,.125],[.29,.156,.15,.154],[.72,.145,-.15,.16],[.91,.118,-.1,.102]]){
  polygon('#e65d9d',[[x,y],[x+dx*.18,y+dy*.52],[x+dx*.37,y+dy*.59],[x+dx*.51,y+dy],[x+dx,y+dy]])
 }
 polygon('#552986',[[0,.22],[.043,.175],[.13,.27],[.18,.214],[.275,.306],[.32,.264],[.43,.338],[.56,.36],[.6,.312],[.67,.266],[.74,.29],[.79,.185],[.87,.28],[.95,.202],[1,.25],[1,.4],[0,.4]])
 c.restore()
 // A fixed pattern keeps the skyline and window lights stable on resize.
 const unit=Math.min(h/730,w/1050)
 for(let layer=0;layer<2;layer++){
  const span=Math.min(w*.19,h*.33)
  for(let i=0,x=w/2-span;x<w/2+span;i++){
   const n=(i+layer*17)*73.31
   const width=unit*(10+11*Math.abs(Math.sin(n)))
   const valley=1-Math.abs(x-w/2)/span
   const y=h*(.321-valley*(.041+.057*Math.sin(n*3)**4)-.014*Math.cos(n)**2+layer*.027)
   c.fillStyle=layer?'#32205f':'#61338e'
   c.fillRect(x,y,width,h*.42-y)
   if(i%5===0){
    c.fillRect(x+width*.2,y-5*unit,width*.6,6*unit)
    c.fillRect(x+width*.46,y-15*unit,unit,12*unit)
    c.fillStyle='#ff9e69';c.fillRect(x+width*.46,y-16*unit,2*unit,2*unit)
   }
   c.fillStyle=i%3?'#ffad75':'#69eadc'
   for(let row=0;row<9;row++)for(let col=0;col<3;col++){
    if(Math.sin(n+col*12+row*39)>.18)c.fillRect(x+width*(.12+col*.3),y+(4+row*5)*unit,width*.14,1.7*unit)
   }
   x+=width+unit*(layer?4:1)
  }
 }
}
function background(mode){
 const c=$('bg').getContext('2d'),w=innerWidth,h=innerHeight
 c.setTransform($('bg').width/w,0,0,$('bg').height/h,0,0)
 if(mode===3)return showPaper(c)
 if(mode===2)return stageSky(c,w,h,race?.stage||0)
 const g=c.createLinearGradient(0,0,0,h*.8)
 const ridge=mode===1&&sky?.stage===1
 g.addColorStop(0,ridge?'#534dc9':'#209ff9')
 g.addColorStop(.56,ridge?'#f9a3ac':'#6edfff')
 g.addColorStop(1,ridge?'#ffe0a8':'#f1ffff')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 if(ridge)drawRidge(c,w,h)
 const puff=(x,y,s)=>{
  for(let k=1;k>=0;k--)for(const [a,b,r] of [[-90,0,36],[-48,-12,48],[12,-28,66],[68,-6,44],[103,6,30],[0,5,44]])
   oval(c,x+a*s,y+(b+k*10)*s,r*s,r*s,k?'#d8f5ff':'white')
 }
 for(const [x,y,s] of [[.015,.22,1.18],[.16,.12,.46],[.865,.2,.64],[1,.35,1.35],[.06,.54,.73],[.91,.64,.74]])
  puff(x*w,y*h,s*w/1250)
 for(let i=0;i<19;i++)puff(w*i/17,h*(.76+.04*Math.sin(i)),w/1000)
 if(mode===1)return
 if(mode===0){
  // A distant valley beyond the lip of the launch platform.
  for(let i=0;i<6;i++){
   oval(c,i*w*.21,h*.885,w*.19,h*(.17+.055*Math.cos(i*2)),'#83dac1')
  }
  for(let i=0;i<3;i++){
   const cx=w*(i*.49+.015),cy=h*(i===1?.99:.93)
   oval(c,cx,cy,w*.32,h*.204,'#75d365')
   for(let j=-6;j<=6;j++){
    const f=j*.135,tx=cx+f*w*.32
    const ty=cy-h*.204*Math.sqrt(1-f*f)
    const size=Math.min(w,h)*(.023+.025*Math.sin(i+j*18)**2)
    if(ty>h*.839||j%4===0)continue
    c.fillStyle='#379d79';c.fillRect(tx-size*.055,ty-size*.54,size*.11,size*.58)
    oval(c,tx,ty-size*.68,size*.33,size*.58,j%2?'#36b879':'#279d75')
   }
  }
  return
 }
 for(let i=0;i<3;i++)oval(c,w*(.08+.45*i),h*1.04,w*.42,h*(i===1?.27:.35),'#8ae64a')
 oval(c,w*.76,h*1.32,w*.9,h*.52,'#52d54b')
 oval(c,w*.08,h*1.29,w*.87,h*.46,'#36bf53')
 for(let i=0;i<60;i++){
  let x=w*((i*.618)%1),y=h*(.87+.12*Math.sin(i*46)**2),s=Math.min(w,h)/900*(.65+i%4*.2)
  if(i%4){oval(c,x,y,3*s,9*s,'#99ef57',.48);oval(c,x-6*s,y,3*s,7*s,'#99ef57',-.48)}
  else{
   for(let a=0;a<6;a++)oval(c,x+7*s*Math.cos(a*1.047),y+7*s*Math.sin(a*1.047),5*s,5*s,i%3?'white':'#ff98af')
   oval(c,x,y,5*s,5*s,'#ffbc12')
  }
 }
}
