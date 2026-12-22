// Separate northern and southern parcels stop at the existing harbor walls.
function shoreBlock(side){
 base()
 const road=coastPaving
 box(0x43cacc,437,-1.42,261*side,242,.14,28)
 box(0x43cacc,544,-1.42,side*138,26,.14,275)
 box(0x768b98,422,-.75,171.5*side,220,1.53,153)
 box(0x88cf69,422,.06,171.5*side,220,.18,153)
 box(cream,422,.3,248*side,220,.5,3)
 box(cream,531,.3,171.5*side,2,.5,153)
 box(0xe9d5a8,519,.18,171.5*side,4,.12,147)
 box(0xe9d5a8,420,.18,112*side,190,.12,3)
 for(const z of [128,192]){
  box(road,402,.12,z*side,206,.14,8.6)
  for(const sign of [-1,1])box(white,403,.205,z*side+sign*3.96,191,.025,.14)
  for(let x=311;x<495;x+=24){
   const dir=(z===192?1:-1)*side
   box(white,x,.215,z*side+dir*1.725,2.55,.04,.22)
   for(const k of [-1,1])box(white,x+.88*dir,.217,z*side+dir*1.725+k*.33,1.1,.034,.19,-k*dir*.72)
  }
  disc(road,502,.12,z*side,14,.14)
 }
 box(road,505,.12,160*side,8.6,.14,64)
 for(const sign of [-1,1])box(white,505+sign*3.95,.21,160*side,.15,.03,55)
 for(let i=0;i<3;i++){
  base(338+54*i,0,160*side-32)
  housing(-4,i)
 }
 base()
 for(let k=0;k<15;k++){
  tree(326+k*13,side*102)
  tree(327+k*13,side*239)
 }
 for(let k=0;k<4;k++){
  const x=351+k*46
  box(0xe4dac2,x,.18,217*side,40,.1,31)
  if(k%2){
   box(0x27877a,x,.27,217*side,34,.12,19)
   for(const d of [-1,1]){
    box(white,x+d*15,.35,217*side,.16,.03,17)
    box(white,x,.35,217*side+d*8.5,30,.03,.16)
   }
   box(navy,x,.84,217*side,.16,1.2,18)
  }else{
   disc(white,x,.34,side*217,23,.32)
   disc(0x43cacc,x,.5,side*217,21,.12)
   disc(cream,x,1.1,side*217,4,1.3)
   disc(0x61e0ed,x,2,side*217,6,.55)
  }
 }
}
const outskirts=[-1,1].map(side=>{
 shoreBlock(side)
 const draw=parts.map(batch)
 parts=[[],[]]
 return {z:side*171.5,draw}
})
base()
