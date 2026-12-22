// Westside cottages and eastside courtyard condos. Keep the central paths
// clear to connect the entrances to the existing sidewalks.
function housing(i,j){
 const east=i>=3
 box(0xe4d5ae,32,.33,32,38,.08,3)
 box(0xe4d5ae,32,.33,32,3,.08,38)
 if(east){
  box(white,32,.4,32,10,.32,19)
  box(0x28c9ef,32,.6,32,8.5,.12,17.5)
  for(const s of [-1,1])for(let k=-1;k<=1;k++){
   box(cream,32+s*6,.52,32+k*4,1.45,.3,2.7)
   box(k?rose:lemon,32+s*6,.72,32+k*4,1.22,.12,2.3)
  }
 }
 for(const dx of [-1,1])for(const dz of [-1,1]){
  const x=32+dx*12,z=32+dz*11
  if(east){
   const floors=4+Math.abs(j+dz)%3,accent=dz>0?0x149b9a:0x296baf
   box(cream,x,1.85*floors+.32,z,12,3.7*floors,15)
   for(let f=0;f<floors;f++){
    const y=2.2+3.7*f
    for(const s of [-1,1]){
     box(glass,x+s*6,y,z,.16,2.48,12.8)
     for(const u of [-4,0,4])box(white,x+s*6.1,y,z+u,.26,2.8,.3)
     box(white,x+s*6.8,y-1.39,z,2.3,.32,14.4)
     box(accent,x+s*7.9,y-.78,z,.18,.93,14.4)
     box(glass,x,y,z+s*7.53,9.7,2.31,.12)
     box(accent,x,y,z+s*7.65,.65,3.7,.3)
    }
   }
   const top=floors*3.7+.55
   box(white,x,top,z,15.9,.58,15.8)
   box(accent,x,top+.65,z,6,1,5)
   for(const u of [-4,4])for(const w of [-5,5])disc(cream,x+u,top+.5,z+w,1.7,.55)
  }else{
   const start=parts[0].length/12
   const roof=[0xb04736,0x266781,0x475477,0xe0803a][(j+dx+2*dz+12)%4]
   box(0xfce3ae,x,3.08,z,12,5.5,11)
   for(const s of [-1,1]){
    box(roof,x+s*3.2,7.48,z,7.58,.54,12.9,0,0,-s*.51)
    for(const d of [-3.8,3.8]){
     box(white,x+d,3.47,z+5.56*s,2.74,2.7,.24)
     box(glass,x+d,3.48,z+5.71*s,2.35,2.31,.13)
     box(cream,x+d,3.48,z+5.82*s,.16,2.31,.16)
     box(glass,x+6.04*s,3.47,z+d*.75,.18,2.26,3)
    }
   }
   for(let k=0;k<6;k++)box(cream,x,6+k*.52,z,11.8-k*1.98,.55,11)
   box(roof,x,.35+1.8,z+5.65*dz,2.28,3.6,.28)
   box(white,x,.55,z+6.35*dz,4,.48,1.4)
   box(0xe4d5ae,x,.35,z+8*dz,2.45,.08,3)
   box(0x9f5747,x+3.6,8,z+2,1.65,3.9,1.64)
   frontDoor(start,origin[0]+x,origin[2]+z+6*dz,dz,origin[0]<0?'West Cottages':'Shore Cottages')
   box(0x309b60,x-dx*8.64,.95,z,1.1,1.3,15)
   tree(x+dx*7,z+dz*4)
   for(let k=-2;k<=2;k++)disc(k%2?rose:lemon,x+k*.78,1,z-dz*6.9,.78,.76)
  }
 }
}
