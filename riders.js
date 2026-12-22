function bikePosition(b){
 const [dx,dz]=directions[b.h]
 if(b.link)return sample(b.link,b.link.length+b.s+stop)
 return {x:b.node.x+dx*b.s-dz*cycleOffset,z:b.node.z+dz*b.s+dx*cycleOffset,yaw:b.h*PI/2}
}
// Build each wheel from a tire, a rim and rotating spokes.
function drawBikes(x,z,rx,rz,hidden){
 for(const b of bikes){
  const pos=bikePosition(b),bx=near(pos.x,x),bz=near(pos.z,z)
  if(Math.abs(bx-x)>rx||Math.abs(bz-z)>rz||hidden(bx-x,bz-z,5))continue
  base(bx,.045,bz,pos.yaw)
  const c=paints[b.id%8],frame=paints[(b.id+3)%8],spin=b.run/.39
  if(mode===8&&bikeEye&&b===bikes[bikeIndex]){
   box(frame,0,1.09,-.74,.095,.7,.1,0,-.18)
   box(ink,0,1.44,-.8,1.12,.07,.08)
   box(c,0,1.45,-.8,.17,.1,.12)
   disc(cream,.24,1.51,-.8,.13,.09)
   for(const s of [-1,1]){
    box(navy,s*.46,1.44,-.8,.29,.105,.115)
    disc(lemon,s*.43,1.46,-.78,.175,.16)
    box(c,s*.43,1.34,-.55,.18,.17,.46,0,.36)
   }
   continue
  }
  for(const u of [-.72,.72]){
   disc(ink,0,.39,u,.78,.16,0,PI/2)
   disc(cream,0,.39,u,.59,.17,0,PI/2)
   disc(navy,0,.39,u,.49,.18,0,PI/2)
   for(let i=0;i<3;i++)box(cream,0,.39,u,.195,.048,.49,0,spin+i*PI/3)
  }
  const tube=(color,x,y,z,Y,Z,w)=>box(color,x,(y+Y)/2,(z+Z)/2,w,Math.hypot(Y-y,Z-z),w,0,Math.atan2(Z-z,Y-y))
  tube(frame,0,.39,.72,.92,.23,.1)
  tube(frame,0,.39,.72,.4,0,.11)
  tube(frame,0,.4,0,.94,.23,.12)
  tube(frame,0,.4,0,.92,-.5,.11)
  tube(frame,0,.91,.23,.92,-.5,.1)
  tube(ink,0,.39,-.72,1.28,-.45,.1)
  box(ink,0,1.28,-.45,.91,.09,.1)
  box(ink,0,.96,.22,.34,.11,.38)
  box(c,0,1.39,.08,.6,.74,.43,0,-.34)
  box(navy,0,1.49,.38,.51,.54,.24,0,-.34)
  box(orange,0,1.52,.51,.45,.1,.05)
  disc(lemon,0,1.98,-.14,.63,.54)
  disc(c,0,2.24,-.14,.77,.22)
  disc(white,0,2.39,-.14,.48,.12)
  for(const s of [-1,1]){
   const y=.43+s*.22*Math.cos(spin*.42),u=s*.22*Math.sin(spin*.42)
   tube(navy,s*.2,1.08,.18,y+.32,-.28,.2)
   tube(blue,s*.2,y+.32,-.28,y,u,.17)
   box(ink,s*.22,y,u,.22,.14,.35)
   tube(c,s*.34,1.66,-.03,1.29,-.45,.19)
   disc(lemon,s*.37,1.28,-.45,.2,.21)
   disc(ink,s*.13,2,-.43,.061,.05,PI/2)
  }
 }
 base()
}
