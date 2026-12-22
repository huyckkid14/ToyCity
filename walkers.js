// A walker goes around the four sides of a junction, turning at each curb.
// The road on the walker's right is reserved until the far curb is reached.
const walkers=[]
for(const n of nodes){
 const id=walkers.length,h=(id*3)%4
 const w={node:n,id,h,yaw:h*PI/2,leg:h,side:n.round?10.5:11.36,
  ready:n.round?(id%4)*1.2:0,stage:'waiting',progress:0,steps:0,walked:0}
 n.walker=w
 walkers.push(w)
}
/*BIKES*/
function walkStep(n,t,dt){
 const w=n.walker
 if(w.stage==='turning'){
  const u=clamp((t-w.arrived)/.85,0,1)
  w.yaw=(w.leg-smooth(u))*PI/2
  if(u>=1){
   w.leg--;w.h=(w.h+3)%4;w.progress=0
   w.ready=t+(n.round?4+w.id%3:0)
   w.stage='waiting'
  }
  return
 }
 if(w.stage==='waiting'){
  const phase=(t+(w.h%2?half:0))%cycle
  if(t<w.ready||(!n.round&&(phase<firstShared||phase>=firstShared+1)))return
  w.stage='clearing';w.road=(w.h+1)%4
 }
 if(w.stage==='clearing'){
  // Cars already in the junction finish crossing before WALK comes on.
  if(n.riders.some(b=>bikeMeetsWalk(b,w))||crossingBusy(n,w.h,false))return
  w.stage='crossing'
 }
 if(w.stage==='crossing'){
  w.progress=Math.min(1,w.progress+dt/10.8)
  w.steps+=dt*7.56
  if(w.progress===1){
   w.stage='turning';w.arrived=t;w.walked++
  }
 }
}
function walkerPose(w){
 const [dx,dz]=directions[w.h],along=w.side*(2*w.progress-1)
 w.x=w.node.x+dx*along-dz*w.side
 w.z=w.node.z+dz*along+dx*w.side
 w.floor=.05+.17*smooth(clamp((Math.abs(along)-8.8)/1,0,1))
}
