const trainViews=['Chase','Cab','Passenger']
let trainView=0
function trainCameraPose(){return trainView===2?trainPose(engineDistance()-16):enginePose()}
function passengerInterior(){
 // Window facing the inside of the rail loop, with a recessed rubber seal.
 box(0x188598,0,2, -1.62,7.8,1.1,.17)
 box(cream,0,3.82,-1.62,7.8,.38,.17)
 for(const sign of [-1,1]){
  box(cream,sign*1.19,3.09,-1.62,.27,1.25,.18)
  box(navy,sign*1.055,3.09,-1.58,.055,1.15,.12)
  box(navy,0,3.09+sign*.54,-1.58,2.13,.055,.12)
  box(0x188598,sign*.98,2.36,-1.15,.26,.58,.72)
  box(cream,sign*.98,2.67,-1.15,.25,.07,.72)
 }
 box(cream,0,2.51,-1.49,2.17,.08,.34)
 box(lemon,0,2.42,-1.34,2.17,.048,.05)
}
function engineDistance(){return firstRail+(now-35)*railSpeed-railWidth-4}
function enginePose(){return trainPose(engineDistance())}
function trainLabel(){
 const text='Train · '+trainViews[trainView]+' · '+Math.round(railSpeed*2.236936)+' MPH'
 const next='V → '+trainViews[(trainView+1)%trainViews.length]
 if($('trainSwitch').textContent!==next)$('trainSwitch').textContent=next
 if($('info').textContent!==text)$('info').textContent=text
}
function cabInterior(){
 box(navy,3.68,2.29,0,.86,.65,3.36)
 box(0xff6337,3.26,2.46,0,.12,.09,3.36)
 box(ink,3.39,2.69,0,.22,.32,.76)
 box(0x59dfdf,3.26,2.69,0,.045,.21,.62)
 for(const s of [-1,1]){
  box(cream,3.85,3.22,1.49*s,.24,1.51,.19)
  disc(white,3.34,2.68,.62*s,.32,.15,0,PI/2)
  disc(navy,3.25,2.68,.62*s,.24,.055,0,PI/2)
  box(lemon,3.21,2.72,.625*s,.024,.14,.035,.0,s*.55)
  for(let k=0;k<3;k++)disc([red,lemon,mint][k],3.36,2.65,s*(.96+.14*k),.1,.08)
 }
 box(0xff6337,3.78,4.07,0,.57,.22,3.47)
}
let railIndex=2,bellAudio,lastChime=-1
function enableBell(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 bellAudio??=new Audio()
 if(bellAudio.state==='suspended'||bellAudio.state==='interrupted')bellAudio.resume().catch(()=>{})
}
addEventListener('pointerdown',enableBell,true)
addEventListener('keydown',enableBell,true)
function railStatus(){
 const p=railPhase(railSites[railIndex],now)
 const state=p<passTime?'Train passing':p<passTime+5?'Gates up in '+Math.ceil(passTime+5-p)+'s':p<passTime+7?'Gates opening':(p>=warningStart?'Warning · ':'')+'Train in '+Math.ceil(railPeriod-p)+'s'
 const text='Rail crossing '+(railIndex+1)+' · '+state
 if($('info').textContent!==text)$('info').textContent=text
}
function ringBell(x,z){
 if(paused||!bellAudio||bellAudio.state!=='running'||document.hidden)return
 // CCTV monitors only its own gates. Elsewhere mix the nearest active bell.
 const range=mode===10?100:80
 let dist=range
 for(const site of railSites){
  if(mode===9&&site!==railSites[railIndex])continue
  const phase=railPhase(site,now)
  if(phase<passTime+5||phase>=warningStart)
   dist=Math.min(dist,Math.hypot(site[0]-x,site[1]-z))
 }
 if(dist>=range)return
 const volume=Math.min(1,(range-dist)/(range-24))
 const beat=Math.floor(now*1.65)
 if(beat===lastChime)return
 lastChime=beat
 const t=bellAudio.currentTime
 for(const [hz,level] of [[780,.21],[1228,.13],[1845,.08],[2740,.045]]){
  const tone=bellAudio.createOscillator(),gain=bellAudio.createGain()
  tone.frequency.value=hz
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(level*volume,t+.006)
  gain.gain.exponentialRampToValueAtTime(level*volume*.18,t+.28)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.72)
  tone.connect(gain).connect(bellAudio.destination)
  tone.start(t);tone.stop(t+.73)
 }
}
function drawRail(x,z,rx,rz){
 for(const site of railSites){
  const a=near(site[0],x),trackZ=near(site[1],z),p=railPhase(site,now)
  if(Math.abs(a-x)>rx+36||Math.abs(trackZ-z)>rz+36)continue
  const coast=site[0]===-299,level=coast?coastGrade:0
  base(a,level,trackZ,site[3])
  const warning=p>=warningStart||p<passTime+5
  const raised=p>=warningStart?1-smooth(clamp((p-warningStart-2)/4,0,1)):smooth(clamp((p-passTime-5)/2,0,1))
  const angle=raised*1.49
  for(const s of [-1,1]){
   base(a,level,trackZ,site[3]+(s===1?0:PI))
   box(navy,9.93,1.15,4,1,1.94,.87)
   disc(cream,9.93,2.74,4,.27,5.3)
   for(const r of [-1,1]){
    box(white,9.93,4.95,4,2.89,.38,.2,0,0,r*.61)
    disc(ink,9.93+r*.53,3.55,4,.98,.49,PI/2)
    const on=warning&&((p*3%2<1)===(r>0))
    for(const f of [-1,1])disc(on?0xff2020:0x572431,9.93+r*.53,3.55,4+f*.27,.69,.1,PI/2)
   }
   for(let i=0;i<14;i++){
    const d=(i+.5)*.69
    box(i%2?white:red,9.93-d*Math.cos(angle),1.4+d*Math.sin(angle),4.52,.71,.27,.28,0,0,-angle)
   }
  }
 }
 const nose=engineDistance()+4
 for(let j=0;j<6;j++){
  const pose=trainPose(nose-4-8*j),cx=near(pose.x,x),cz=near(pose.z,z)
  if(Math.abs(cx-x)>rx+6||Math.abs(cz-z)>rz+6)continue
  const firstBox=parts[0].length,firstDisc=parts[1].length
  base(cx,pose.y,cz,pose.yaw)
  if(j===2&&mode===10&&trainView===2)passengerInterior()
  else if(!j&&mode===10&&trainView===1)cabInterior()
  else {
  const paint=j?0x188598:0xff6337
  box(ink,0,1,0,8.1,.46,2.88)
  box(paint,0,1.88,0,7.78,1.46,3.35)
  box(cream,0,3.07,0,7.74,1.62,3.31)
  box(paint,0,4,0,7.88,.33,3.52)
  for(const s of [-1,1]){
   box(lemon,0,2.32,s*1.68,7.76,.2,.07)
   for(let k=-2;k<=2;k++){
    box(glass,k*1.43,3.11,s*1.666,1.17,1.02,.09)
    box(0x7ed7ef,k*1.43,3.46,s*1.722,1.04,.15,.03)
   }
   for(let k of [-2.9,-1.83,1.83,2.9]){
    disc(ink,k,.76,s*1.25,1.14,.54,PI/2)
    disc(0xa5b3c6,k,.76,s*1.54,.56,.08,PI/2)
   }
   for(let k=-3;k<=3;k++)disc(paint,k,4.24,s*.91,.6,.18)
   if(!j){
    box(glass,3.9,3.09,s*.79,.12,1.17,1.4)
    disc(white,3.93,1.88,s*1.13,.5,.16,0,PI/2)
   }
   if(j===5)disc(red,-3.93,1.88,s*1.13,.5,.16,0,PI/2)
  }
  }
  if(pose.pitch){
   const dx=Math.cos(pose.yaw),dz=Math.sin(pose.yaw)
   for(let k=0;k<2;k++){
    const data=parts[k]
    for(let i=k?firstDisc:firstBox;i<data.length;i+=12){
     const along=(data[i]-cx)*dx+(data[i+2]-cz)*dz
     data[i+1]+=along*Math.tan(pose.pitch)
     data[i+11]+=pose.pitch
    }
   }
  }
 }
 base()
}

const railLinks=[]
for(let i=0;i<railSites.length;i++){
 const start=railSites[i][2]+20,end=(railSites[i+1]?.[2]??circuit+railSites[0][2])-20
 const n=Math.ceil(end-start)
 for(let j=0;j<n;j++)railLinks.push(trainPose(start+(j+.5)*(end-start)/n))
}


// Pine Ridge is at the same elevation as the two coast road crossings.
function pineRidge(){
 const offset=coastGrade-6.5
 base(0,offset,0)
 for(const z of [-96,-32]){
  for(let x=-380;x<=-318;x+=15)box(0x566982,x,5.35,z,2.3,1.8,4)
  for(const s of [-1,1])for(let x=-385;x< -311;x+=6){
   box(navy,x,7.5,z+s*2.64,.22,1.74,.22)
   box(orange,x+3,8.29,z+s*2.64,6.1,.22,.18)
  }
 }
 // Terraced cliffs, with a clear corridor for both tracks.
 for(let i=0;i<3;i++){
  box([0x526e84,0x7e9293,0x9ba583][i],-484,i*2.6-.15,-66,210-i*6,2.8,160-i*7)
 }
 box(0x79bc66,-484,6.39,-66,196,.2,144)
 // The south wall opens into a lakeside gallery with stone arches.
 for(let i=0;i<6;i++){
  box(i<3?0x687d83:0x53975b,-467,7.8+i*2.45,-110,110-i*8,2.6,15-i)
  box(i<3?0x69818a:0x549451,-467,19.5+i*1.6,-99,94-i*9,1.8,26-i*2)
 }
 disc(0x41bbaa,-464,6.53,-64,47,.08)
 disc(0x2889c0,-464,6.6,-64,43,.09)
 for(let i=0;i<12;i++)box(0x92e1ea,-479+i*2.7,6.67,-63+Math.sin(i*5)*10,2,.03,.33)
 box(0x253449,-467,12,-103,100,12,1)
 box(0x253449,-467,18.35,-96,101,.8,15)
 box(0x78818d,-467,7,-89,100,1.25,.9)
 for(const s of [-1,1]){
  box(orange,-467,7.82,-96+s*6.32,100,.18,.18)
  box(0xffe6a3,-467,16.7,-96+s*4,100,.14,.34)
  for(const x of [-510,-424])box(0x334358,x,12,-96+s*7,14,12,1)
 }
 for(let x=-517;x<=-417;x+=10){
  const trim=x===-517||x===-417?cream:0x59697d
  for(const s of [-1,1]){
   box(trim,x,12,-96+s*6.25,1.1,11.8,1)
   box(0xffdf73,x,10,-96+s*5.7,.62,1.42,.17)
   box(trim,x,16.1,-96+s*4.95,1.1,4.35,1,0,-s*.76)
  }
  box(trim,x,17.77,-96,1.1,.8,13)
  box(cream,x,17.2,-96,.9,.32,3)
 }
 base(-484,coastGrade,-66)
 for(let i=0;i<165;i++){
  const x=89*Math.sin(i*23.71),z=67*Math.cos(i*13.38)
  if(Math.abs(z-34)<6||Math.abs(z+30)<7||Math.abs(x+60)<7)continue
  if(Math.hypot(x-20,z-2)<25)continue
  if(x> -41&&x<76&&Math.abs(z+30)<23)continue
  tree(x,z)
 }
 for(let j=0;j<9;j++){
  base(-491+j*6,28.4+offset,-96)
  tree(0,j%2?3:-3)
 }
 base()
}
pineRidge()
const ridge=parts.map(staticBatch)
parts=[[],[]]

// Bake fixed track and crossing surfaces into spatial tiles for the backdrop.
const trackTiles=[]
{
 const cells=new Map()
 function trackCell(x,z){
  const i=Math.floor(x/96),j=Math.floor(z/96),key=i+','+j
  if(!cells.has(key))cells.set(key,{x:i*96+48,z:j*96+48,data:[[],[]]})
  parts=cells.get(key).data
 }
 for(const site of railSites){
  const coast=site[0]===-299
  trackCell(site[0],site[1])
  base(site[0],coast?coastGrade:0,site[1],site[3])
  for(const s of [-1,1]){
   box(0x696879,15.4*s,.235,0,9.2,.09,4.5)
   for(let i=11;i<20;i++)box(0x785849,(i+.5)*s,.31,0,.39,.14,3.2)
   box(navy,0,.08,s*1.03,40,.11,.32)
   box(0xc7d1d6,0,.157,s*1.03,40,.08,.16)
   for(const side of [-1,1])box(0xc7d1d6,side*15.5,.4,s*1.03,9,.12,.16)
   box(white,s*4.8,.07,s*5,9.4,.035,.26)
  }
  if(coast)box(0x475870,Math.cos(site[3])>0?-15.5:15.5,-.29,0,10,.61,5.6)
 }
 for(const piece of railLinks){
  trackCell(piece.x,piece.z)
  base(piece.x,piece.y,piece.z,piece.yaw)
  if(piece.x< -276){
   const slope=Math.atan2(railHeight(piece.x+.5*Math.cos(piece.yaw))-railHeight(piece.x-.5*Math.cos(piece.yaw)),1)
   box(0x475870,0,-.21,0,1.28,.82,5.6,0,0,slope)
   box(0x785849,0,.31,0,.4,.16,3.2,0,0,slope)
   for(const s of [-1,1]){
    box(0xc7d1d6,0,.4,s*1.03,1.23,.13,.16,0,0,slope)
    if(piece.x> -388)box(cream,0,.51,s*2.62,1.26,.65,.26,0,0,slope)
   }
   continue
  }
  box(0x696879,0,.235,0,1.2,.09,4.5)
  box(0x785849,0,.31,0,.39,.14,3.2)
  for(const s of [-1,1])box(0xc7d1d6,0,.4,s*1.03,1.17,.12,.16)
 }
 for(const {x,z,data} of cells.values())trackTiles.push({x,z,draw:batch(data[0],0,mapShapes[0])})
 parts=[[],[]]
 base()
}
