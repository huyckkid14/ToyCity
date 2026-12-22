const vehicleNames=['Car','Minivan','Pickup','Cargo van','Box truck','Dump truck','Taxi','Semi truck']
const fleet=[0,2,0,3,1,4,0,6,0,5,2,0,1,3,0,0,4,0,6,2,1,0,0]
function workBody(model,c){
 const van=model===3, freight=model===4, dump=model===5
 const top=van?2.65:freight||dump?2.5:2.23
 const front=van||freight||dump?-1.59:-1.08
 const rear=van?.04:freight||dump?-.37:.32
 const mid=(front+rear)/2, depth=rear-front
 box(glass,0,(top+1.1)/2,mid,2.02,top-1.1,depth)
 box(c,0,top,mid,2.18,.2,depth+.16)
 box(0x87deef,0,top-.29,front-.012,1.79,.14,.04)
 for(const s of [-1,1]){
  for(const z of [front,rear])box(c,s*.986,(top+1.2)/2,z,.14,top-1.2,.15)
  disc(c,s*.55,top+.16,mid,.5,.16)
  box(navy,s*1.14,1.1,rear-.24,.045,.075,.26)
 }
 if(van||freight){
  const roof=freight?3.25:top+.1, end=2.2
  const start=rear+.065, center=(start+end)/2, len=end-start
  const body=freight?white:c, stripe=freight?c:cream
  box(body,0,(roof+1.17)/2,center,2.22,roof-1.17,len)
  for(const s of [-1,1]){
   box(stripe,s*1.114,1.65,center,.032,.25,len)
   box(stripe,s*1.114,1.9,center,.032,.08,len)
   for(const z of [start+.56,end-.56])disc(body,s*.55,roof+.06,z,.52,.16)
   box(cream,s*.524,(roof+1.32)/2,2.214,1.01,roof-1.47,.055)
   box(navy,s*.14,1.72,2.25,.085,.28,.06)
   box(red,s*.9,roof-.22,2.26,.2,.1,.05)
  }
  box(navy,0,(roof+1.3)/2,2.22,.048,roof-1.4,.066)
 }else{
  const rim=dump?2.09:1.55, bed=dump?lemon:c
  const start=rear+.12,len=2.2-start,center=start+len/2
  box(ink,0,1.225,center,2,.06,len)
  for(const s of [-1,1]){
   box(bed,s*1.035,(rim+1.2)/2,center,.19,rim-1.2,len)
   box(bed,s*1.035,rim,center,.24,.1,len)
   if(dump)for(let i=0;i<4;i++)box(orange,s*1.14,1.64,start+.26+i*.62,.08,.84,.11)
  }
  for(const z of [start,2.15])box(bed,0,(rim+1.2)/2,z,2.12,rim-1.2,.16)
  if(dump){
   for(let i=0;i<6;i++)box(i%2?0x8091a3:0x576a7c,i%2?.43:-.43,1.75,center+(Math.floor(i/2)-1)*.69,.81,i%3?.85:1.14,.68,0,.13*i)
  }else{
   box(navy,0,1.41,2.24,.45,.09,.04)
   for(let i=-3;i<=3;i++)box(navy,i*.24,1.268,center,.09,.035,len-.2)
  }
 }
}
function taxiTrim(){
 box(ink,0,2.36,.18,.98,.29,.42)
 box(lemon,0,2.39,.18,.82,.19,.45)
 for(const s of [-1,1])for(let i=0;i<12;i++)
  box(i%2?cream:ink,s*1.145,1.1,(i-5.5)*.225,.025,.2,.225)
}

function tractorCab(c){
 box(glass,0,1.9,-.76,2.12,1.32,1.53)
 box(c,0,2.6,-.76,2.24,.25,1.66)
 box(c,0,2.85,-.53,2.14,.35,1.14)
 box(navy,0,1.09,-2.26,1,.59,.09)
 for(let i=-2;i<=2;i++)box(cream,i*.18,1.09,-2.32,.065,.5,.05)
 for(const s of [-1,1]){
  disc(c,s*.55,3.09,-.55,.51,.16)
  box(c,s*1.02,1.9,-1.5,.15,1.35,.14)
  box(c,s*.97,1.92,-.14,.23,1.4,.39)
  disc(0xb9c5ce,s*1.1,2.13,.1,.19,2.19)
  disc(ink,s*1.1,3.23,.1,.14,.02)
  box(lemon,s*.81,2.61,-1.61,.2,.1,.06)
 }
}
function semiTrailer(v,x,z,detail){
 // Aim the rear axle along the tractor's recent route.
 const a=trailerYaw(v)
 base(x-Math.sin(v.yaw)*1.46,v.deck||0,z+Math.cos(v.yaw)*1.46,a)
 const trim=v.c===white?blue:v.c
 box(navy,0,.97,3.82,1.96,.42,5.3)
 box(white,0,2.35,2.96,2.34,2.22,7)
 box(trim,0,3.49,2.96,2.39,.13,7.04)
 for(const s of [-1,1]){
  for(let j=0;j<7;j++){
   disc(trim,s*.56,3.61,j,.49,.14)
   box(0xdadbd4,s*1.175,2.77,j,.045,1.15,.092)
  }
  box(trim,s*1.18,1.75,2.96,.06,.61,7)
  box(lemon,s*1.185,2.13,2.96,.06,.09,7)
  for(const u of [4.65,5.74]){
   disc(ink,s*1.04,.51,u,1.02,.41,0,PI/2)
   disc(cream,s*1.25,.51,u,.59,.08,0,PI/2)
   disc(navy,s*1.3,.51,u,.29,.04,0,PI/2)
  }
  box(cream,s*.568,2.37,6.49,1.08,2.07,.08)
  box(navy,s*.29,2.37,6.55,.062,1.88,.06)
  box(trim,s*.44,2.12,6.59,.37,.11,.05)
  box(red,s*.83,1.03,6.49,.51,.26,.08)
  const lit=v.blink&&s===(v.left&&!v.exitSignal?-1:1)
  box(lit?0xff9b03:0x593123,s*.91,3.34,6.56,.39,.24,.09)
  if(lit)box(0xff9b03,s*.84,1.05,6.57,.52,.28,.09)
 }
 box(cream,0,.72,6.46,2.25,.18,.18)
 licensePlate(v,1,1.03,6.53,detail)
 base(x,v.deck||0,z,v.yaw)
}

// Seven-segment plates use the same one-based number as the camera selector.
const digitMasks=[63,6,91,79,102,109,125,7,127,111]
const strokes=[[0,.135],[.082,.068],[.082,-.068],[0,-.135],[-.082,-.068],[-.082,.068],[0,0]]
function licensePlate(v,side,y,z,detail){
 box(ink,0,y,z,.96,.435,.064)
 box(lemon,0,y,z+side*.035,.91,.388,.032)
 if(!detail)return
 const digits=v.id>=999?4:3
 for(let i=0,n=v.id+1;i<digits;i++,n=Math.floor(n/10)){
  const mask=digitMasks[n%10]
  for(let j=0;j<7;j++){
   if(!(mask&(1<<j)))continue
   const [u,w]=strokes[j]
   box(ink,side*(((digits-1)/2-i)*(digits===4?.218:.272)+u),y+w,z+side*.061,u?.044:.187,u?.142:.043,.022)
  }
 }
}
