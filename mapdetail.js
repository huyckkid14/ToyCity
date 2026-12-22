// Use a low-poly mesh for distant city blocks, keeping detailed geometry up close.
const doors=[],doorGroups=[]
let doorIndex=0,pickingHomes=false
function frontDoor(start,x,z,dz,street){
 const entry={start,end:parts[0].length/12,x,z,dz,street,id:doors.length}
 doors.push(entry)
 ;(parts[0].doors??=[]).push(entry)
}
const mapShapes=[geometry(false,true),geometry(true,true)]
function staticBatch(data,i){
 // Pavement must meet flush. Toy brick bevels otherwise leave dark bands
 // across joined slabs. Preserve instance order for the picking pass.
 const surface=[],detail=[]
 if(i===0)for(let k=0;k<data.length;k+=12){
  const flat=data[k+4]<=.15&&Math.round(data[k+6]*255)===96&&Math.round(data[k+7]*255)===109&&Math.round(data[k+8]*255)===128
  for(let j=0;j<12;j++)(flat?surface:detail).push(data[k+j])
 }
 const full=batch(surface.length?detail:data,i)
 const asphalt=surface.length?batch(surface,i,mapShapes[i]):null
 const pickFull=asphalt&&data.doors?batch(data,i):full
 const small=[]
 for(let k=0;k<data.length;k+=12){
  const w=data[k+3],h=data[k+4],d=data[k+5]
  if(Math.max(w,h,d)<.9)continue
  if(data[k+1]>1&&Math.min(w,d)<.27&&Math.max(w,d)<4)continue
  for(let j=0;j<12;j++)small.push(data[k+j])
 }
 const distant=batch(small,i,mapShapes[i])
 const group=data.doors?doorGroups.push(data.doors)-1:-1
 return simple=>{
  if(pickingHomes&&group>=0){
   num('pass',-4-group)
   pickFull()
   num('pass',-1)
  }else if(simple)distant()
  else {full();if(asphalt)asphalt()}
 }
}
function mapVehicle(v,x,z){
 base(x,v.deck||0,z,v.yaw)
 box(v.c,0,.88,0,2.34,1.35,4.56)
 box(glass,0,1.71,0,2.02,1.01,3)
 box(v.c,0,2.25,.08,2.11,.18,2.35)
 if(v.model===4||v.model===5)box(v.model===4?white:lemon,0,2,.99,2.31,1.75,2.56)
 if(v.semi){
  base(x-Math.sin(v.yaw)*1.46,v.deck||0,z+Math.cos(v.yaw)*1.46,trailerYaw(v))
  box(white,0,2.31,2.96,2.35,2.36,7)
  box(v.c,0,3.55,2.96,2.39,.14,7)
 }
}
