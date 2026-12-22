// Distances along a crossing increase from the near end to the far end.
// Project the swept vehicle body onto that line, including the rider's length.
const cycleOffset=8.35
function clearance(path,h,offset,bike,semi,byDistance=false){
 const [dx,dz]=directions[h]
 let last=-Infinity
 for(let i=0;i<path.samples.length;i++){
  const p=path.samples[i]
  const side=-dz*p.x+dx*p.z,along=dx*p.x+dz*p.z
  const across=Math.abs(dx*p.c+dz*p.s),forward=Math.abs(dx*p.s-dz*p.c)
  const extra=semi&& (path.round||path.dir)?.85:0
  if(Math.abs(side-offset)>1.29*forward+2.52*across+.56+extra)continue
  if(byDistance){last=i*.55+.6+(semi?6.5:0);continue}
  last=Math.max(last,along+1.29*across+2.52*forward+(bike?1.35:.79)+extra)
 }
 return last
}
for(const path of paths){
 const limits=(bike,semi,byDistance=false)=>directions.map((_,h)=>clearance(path,h,bike?cycleOffset:path.round?10.5:11.36,bike,semi,byDistance))
 if(path.round)path.rearClear=[limits(false,false,true),limits(true,false,true),limits(false,true,true),limits(true,true,true)]
 path.walkEnd=limits(false,false);path.bikeEnd=limits(true,false)
 path.truckWalk=limits(false,true);path.truckBike=limits(true,true)
}
function activeWalk(w){return w.stage==='clearing'||w.stage==='crossing'}
function walkAlong(w){return w.side*(2*w.progress-1)}
function pedestrianPriority(n,path,semi=false){
 const w=n.walker
 if(activeWalk(w)&&walkAlong(w)<(semi?path.truckWalk:path.walkEnd)[w.h])return true
 for(const b of n.riders)if(b.s<(semi?path.truckBike:path.bikeEnd)[b.h])return true
 return false
}
// Perpendicular travelers meet at the projection of the other lane's offset.
function meeting(h,other,offset){return (h+1)%4===other?-offset:offset}
function bikeMeetsWalk(b,w){
 return b.h%2!==w.h%2&&b.s<meeting(b.h,w.h,w.side)+1.65&&walkAlong(w)<meeting(w.h,b.h,cycleOffset)+.98
}
// A circulating vehicle no longer blocks a crossing once its rear is past it.
function crossingBusy(n,h,bike){
 const blocks=(path,s,semi)=>{
  const limit=bike?(semi?path.truckBike:path.bikeEnd):(semi?path.truckWalk:path.walkEnd)
  if(limit[h]===-Infinity)return false
  if(!n.round)return true
  return s<=path.rearClear[(semi?2:0)+(bike?1:0)][h]
 }
 if(!n.round&&n.tail)return true
 if(n.trailers)for(const {truck,route} of n.trailers)
  if(blocks(route,route.length+truck.s+(truck.lane.link?.length??block),true))return true
 return n.crossing.some(v=>blocks(v.path,v.s,v.semi))
}
const bikes=[]
for(const n of nodes)n.riders=[]
for(let h=0;h<4;h++)for(let i=h%2?-3:-4;i<=(h%2?3:4);i++){
 for(const j of [0,3]){
  const node=network.get(keyAt(64*(h%2?j:i),64*(h%2?i:j)))
  const b={node,h,id:bikes.length,s:-18-(bikes.length*7%27),speed:0,run:0,trips:0}
  bikes.push(b)
 }
}
function bikeCanGo(b){
 const n=b.node,w=n.walker
 if(!n.round&&signals[b.h].dot!==3)return false
 if(activeWalk(w)&&bikeMeetsWalk(b,w))return false
 if(crossingBusy(n,b.h,true))return false
 return !n.riders.some(r=>r.h%2!==b.h%2&&r.s<meeting(r.h,b.h,cycleOffset)+1.8)
}
function bikeStep(dt,t){
 for(const b of bikes){
  const [dx,dz]=directions[b.h]
  let spacing=Infinity
  for(const other of bikes){
   if(other===b||b.h!==other.h)continue
   const x=other.node.x-b.node.x,z=other.node.z-b.node.z
   if(x*dz!==z*dx)continue
   const distance=x*dx+z*dz+other.s-b.s
   if(distance>0)spacing=Math.min(spacing,distance)
  }
  const free=b.s> -stop||b.s< -stop-6||bikeCanGo(b)
  const site=b.node.incoming[b.h*2].rail
  const gate=b.link?.gate&&b.s<=b.link.stopAt&&railClosed(b.link.gate,t)?b.link.stopAt-b.s:site&&b.s<=-38&&railClosed(site,t)?-38-b.s:Infinity
  const room=Math.max(0,Math.min(gate,spacing-3,free?Infinity:-stop-b.s))
  b.speed=Math.min(5.8,b.speed+dt*3.4,Math.sqrt(9*room))
  const step=Math.min(room,b.speed*dt)
  if(b.s<=-stop&&b.s+step> -stop){b.link=null;b.node.riders.push(b)}
  b.s+=step;b.run+=step
  if(b.s>=stop){
   const n=b.node
   n.riders.splice(n.riders.indexOf(b),1)
   if(atEdge(n,b.h)){
    b.link=n.incoming[2*b.h].bikeExit
    b.h=b.link.h;b.node=b.link.node
    b.s-=2*stop+b.link.length
   }else{
    b.node=network.get(keyAt(n.x+64*dx,n.z+64*dz))
    b.s-=64
   }
   b.trips++
  }
 }
}
