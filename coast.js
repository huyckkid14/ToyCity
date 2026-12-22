// The waterfront is a single fixed island. A two-lane road follows the seawall.
box(0x27a9cf,0,-2,0,3100,1,3100)
box(0x505e72,0,-1,0,624,1.99,496)
// One finished grade for the perimeter, bridges and residential streets.
const coastGrade=.19,coastPaving=0x606d80
function approachHeight(u){
 const t=Math.max(0,Math.min(1,(u-219)/9))
 return coastGrade*t
}
function pavementHeight(x,z){
 return approachHeight(Math.max(Math.abs(x)-64,Math.abs(z)))
}
for(let h=0;h<4;h++){
 const extra=h%2?0:64,depth=64-extra
 base(-Math.sin(h*PI/2)*depth,0,Math.cos(h*PI/2)*depth,h*PI/2)
 box(0x43cacc,0,-1.42,261,552+2*extra,.14,28)
 const opening=u=>!(h%2)&&(Math.abs(Math.abs(u)-128)<16||Math.abs(u-5)<5)||h===1&&(Math.abs(u+96)<6||Math.abs(u+32)<6)||h===3&&[-192,-128,-64,0,64,128,192].some(z=>Math.abs(u-z)<5.5)
 for(const [lo,hi] of h===1?[[-250,-101],[-91,-37],[-27,250]]:h===3?[[-250,-197],[-187,-133],[-123,-69],[-59,-5],[5,59],[69,123],[133,187],[197,250]]:! (h%2)?[[-314,-144],[-112,1],[10,112],[144,314]]:[[-250-extra,250+extra]]){
 const mid=(lo+hi)/2
 box(0x608292,mid,-.52,249,hi-lo,2.32,3)
 box(cream,mid,.72,249,hi-lo,.3,3.2)
 box(navy,mid,1.34,250,hi-lo,.15,.2)
 }
 for(let i=-248-extra;i<=248+extra;i+=8){
  if(opening(i))continue
  box(white,i,1.14,250,.46,1.12,.46)
  box(i%16?blue:lemon,i,1.75,250,.61,.2,.61)
 }
 for(let i=-220-extra;i<222+extra;i+=5){
  const d=251+((i+220)*31+h*7)%59
  box(i%3?0x91e7ed:white,i,-1.26,d,2+Math.abs(i%7),.09,.56)
 }
 box(0x84c75e,0,.012,235.5,496+2*extra,.03,25)
 box(coastPaving,0,.12,235,470+2*extra,.14,8.25)
 box(0x239978,0,.14,229.55,460+2*extra,.08,2.2)
 // Break the paint at junctions instead of running it across the exits.
 const count=3+extra/64
 for(let j=-count;j<=count+1;j++){
  const lo=j===-count?-230-extra:(j-1)*64+9
  const hi=j===count+1?230+extra:j*64-9
  for(let u=lo+2;u<hi-1.3;u+=5)box(lemon,u,.203,235,2.55,.018,.15)
  for(const s of [-1,1])box(white,(lo+hi)/2,.203,235+s*3.88,hi-lo,.018,.14)
 }
 for(let j=-count;j<=count;j++){
  const x=j*64
  // A single continuous 2.1% grade avoids transverse seams in the asphalt.
  const tilt=-Math.atan2(coastGrade,9)
  const strip=(color,offset,w,y,h)=>box(color,x+offset,coastGrade/2+y,223.5,w,h,9.04,0,tilt)
  strip(coastPaving,0,14,-.07,.14)
  strip(lemon,0,.16,.015,.016)
  for(const s of [-1,1]){
   strip(0x239978,s*8.35,2.2,-.015,.05)
   strip(white,s*6.88,.15,.015,.016)
  }
  box(coastPaving,x,.12,231.5,14,.14,7.04)
  box(lemon,x,.204,229.45,.16,.018,2.9)
  for(const s of [-1,1]){
   disc(coastPaving,x+s*5.75,.12,233,6,.14)
  }
  box(white,x-3.45,.204,230.1,6.6,.018,.34)
  for(let k=-2;k<=2;k++){
   const u=x+k*11
   if(opening(u)||h===1&&opening(u+4))continue
   box(0x8a582f,u,.77,244,.6,1.55,.6)
   disc(k%2?0x36a25d:0x6bb13c,u,2.25,244,3.6,2.6)
   disc(0x93c953,u,3.85,244,2.35,1.1)
   box(cream,u+4,.56,241,.28,1.1,.28)
   box(orange,u+4,1.15,241,.33,.22,.33)
  }
 }
 // Rounded road shoulders at the four bends.
 disc(coastPaving,233+extra,.12,233,12,.14)
 disc(0x239978,228.6+extra,.14,228.6,4,.08)
 // Striped harbor lights on the corners.
 disc(0x566f84,249+extra,-.18,249,11,2.9)
 for(let k=0;k<5;k++)disc(k%2?white:red,249+extra,2.5+k*2.45,249,6.7-k*.55,2.5)
 disc(navy,249+extra,13.75,249,6,.65)
 disc(lemon,249+extra,15.1,249,4.4,2.12)
 disc(navy,249+extra,16.51,249,5.7,.8)
 disc(red,249+extra,17.4,249,3.8,1.1)
}
base()
// Clip the pavement of the half blocks facing the sea.
function trimCoast(){
 for(const arr of parts){
  let write=0
  for(let i=0;i<arr.length;i+=12){
   let keep=true
   for(const k of [0,2]){
    const center=arr[i+k],size=arr[i+k+3]
    const edge=k===0?287.5:223.5,lo=Math.max(-edge,center-size/2),hi=Math.min(edge,center+size/2)
    // Stop the original flat lane markings where the sloped ones begin.
    if(arr[i+1]<.08&&arr[i+4]<.1&&size>1){
     const limit=edge-4.5
     if(lo>=limit||hi<=-limit){keep=false;break}
     if(hi>limit||lo< -limit){
      const l=Math.max(-limit,lo),r=Math.min(limit,hi)
      arr[i+k]=(l+r)/2;arr[i+k+3]=r-l
      continue
     }
    }
    if(hi<=lo){keep=false;break}
    arr[i+k]=(lo+hi)/2;arr[i+k+3]=hi-lo
   }
   if(keep){
    for(let k=0;k<12;k++)arr[write++]=arr[i+k]
   }
  }
  arr.length=write
 }
}
