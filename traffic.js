// All junctions use a local approach frame. Each incoming lane owns its
// queue until a driver enters, then the destination lane reserves a space.
const circles=[],lanes=[],nodes=[],network=new Map()
const laneWidth=3.45,inner=laneWidth/2,stop=15.5,block=64-2*stop,gap=7.6,headway=1.05
let circle=4
const arrowDelay=2,protectedTime=6,sharedTime=12
const firstShared=arrowDelay+protectedTime,yellow=firstShared+sharedTime
const oppositeRed=yellow+1,secondArrow=oppositeRed+arrowDelay
const lastYellow=secondArrow+protectedTime,half=lastYellow+2,cycle=half*2
const boundaries=[arrowDelay,firstShared,yellow,oppositeRed,secondArrow,lastYellow,lastYellow+1,half]
function laneSignal(time,heading){
 const t=(time+(heading%2?half:0))%cycle
 if(heading<2)return {dot:t<yellow?3:t<oppositeRed?1:0,arrow:t>=arrowDelay&&t<firstShared}
 return {dot:t<firstShared?0:t<lastYellow?3:t<lastYellow+1?1:0,arrow:t>=secondArrow&&t<lastYellow}
}
/*RAILWAY*/
const directions=[[0,-1],[1,0],[0,1],[-1,0]]
const smooth=u=>u*u*(3-2*u)
const keyAt=(x,z)=>x+','+z
function atEdge(n,h){
 const [dx,dz]=directions[h]
 return n.x*dx+n.z*dz===(dx?256:192)
}
for(const q of [-3,-2,-1,0,1,2,3,-4,4])for(let j=-3;j<=3;j++){
 const x=q*64,z=j*64,round=isCircle(x,z)
 ;(round?circles:lights).push([x,z])
 const node={x,z,round,incoming:[],crossing:[],cursor:0}
 nodes.push(node);network.set(keyAt(x,z),node)
 for(let h=0;h<4;h++)for(let track=0;track<2;track++){
  const lane={node,h,edge:atEdge(node,(h+2)%4),rail:railLane(node,h),track,queue:[],reserved:0,index:lanes.length}
  lanes.push(lane);node.incoming.push(lane)
 }
}
/*COUNTRY*/
function resolveExit(lane,dir){
 const h=(lane.h+dir+4)%4,[dx,dz]=directions[h],{x,z}=lane.node
 if(atEdge(lane.node,h))return lane.node.incoming[h*2+lane.track].coastExit
 return network.get(keyAt(x+64*dx,z+64*dz)).incoming[2*h+lane.track]
}
// Sample by distance, so a driver retains speed across bends and exit seams.
function makePath(round,h,track,dir,shift=false,endTrack=track){
 const lateral=inner+laneWidth*track,[fx,fz]=directions[h],points=[]
 let length=0
 function add(x,z){
  const a=-fz*x-fx*z,b=fx*x-fz*z,prev=points.at(-1)
  if(prev){const step=Math.hypot(a-prev.x,b-prev.z);if(step<.0001)return;length+=step}
  points.push({x:a,z:b,s:length})
 }
 if(round&&dir<=0){
  const radius=5.8+laneWidth*track
  for(let j=0;j<=40;j++)add(lateral+(radius-lateral)*smooth(j/40),stop*(1-j/40))
  if(dir<0)for(let j=1;j<=36;j++)add(radius*Math.cos(j*PI/72),-radius*Math.sin(j*PI/72))
  for(let j=1;j<=40;j++){
   const d=stop*j/40,r=radius-(radius-lateral)*smooth(j/40)
   if(dir<0)add(-d,-r);else add(r,-d)
  }
 }else if(dir){
  const exitOffset=inner+laneWidth*endTrack
  const r=dir<0?12.5:5.35,corner=r+dir*exitOffset
  add(lateral,stop)
  for(let j=0;j<=44;j++){
   const a=j*PI/88
   add(lateral+dir*r*(1-Math.cos(a)),corner-r*Math.sin(a))
  }
  add(dir*stop,dir*exitOffset)
 }else if(shift){
  for(let i=0;i<=48;i++)add(lateral+(track?-1:1)*laneWidth*smooth(i/48),stop*(1-i/24))
 }else{add(lateral,stop);add(lateral,-stop)}
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(i-1,0)],b=points[Math.min(i+1,points.length-1)]
  points[i].yaw=Math.atan2(b.x-a.x,a.z-b.z)
 }
 return {points,length,h,track,dir,round}
}
const paths=[]
for(const round of [false,true])for(let h=0;h<4;h++)for(let track=0;track<2;track++){
 for(const dir of [0,track?1:-1]){
  const path=makePath(round,h,track,dir)
  path.id=paths.length;paths.push(path)
 }
}
// Include the entire lateral move in vehicle, crosswalk and bike checks.
const shiftPaths=[]
for(let h=0;h<4;h++)for(let track=0;track<2;track++){
 const path=makePath(false,h,track,0,true)
 path.id=paths.length;paths.push(path);shiftPaths.push(path)
}
// A left into a highway entrance finishes in the outside lane. Register
// these curves before building vehicle, cyclist and pedestrian clearances.
const rampLeftPaths=[]
for(const h of [1,3]){
 const path=makePath(false,h,0,-1,false,1)
 path.id=paths.length;paths.push(path);rampLeftPaths[h]=path
}
function plannedPath(v){return v.rampTurn?.path||(v.shiftLane?shiftPaths[v.lane.h*2+v.lane.track]:pathFor(v.lane,v.dir))}
function plannedOut(v){
 if(v.rampTurn)return v.rampTurn.out
 const out=exitLane(v.lane,v.dir)
 return v.shiftLane?out.node.incoming[2*v.lane.h+1-v.lane.track]:out
}
function pathFor(l,dir){return paths[Number(l.node.round)*16+l.h*4+l.track*2+Number(!!dir)]}
function sample(path,s,result={}){
 const points=path.points
 let lo=0,hi=points.length-1
 while(hi-lo>1){const m=(hi+lo)>>1;if(points[m].s<s)lo=m;else hi=m}
 const a=points[lo],b=points[hi],f=clamp((s-a.s)/(b.s-a.s),0,1)
 let angle=b.yaw-a.yaw
 if(angle>PI)angle-=2*PI
 if(angle<-PI)angle+=2*PI
 if(path.dest||path.source)result.roadY=a.y+(b.y-a.y)*f
 result.x=a.x+(b.x-a.x)*f;result.z=a.z+(b.z-a.z)*f;result.yaw=a.yaw+angle*f
 return result
}
// Last point where an occupied route can conflict with a new entry.
// Parallel through lanes are independent, even during an arrow change.
for(const path of paths){
 path.samples=[]
 for(let s=0;s<=path.length;s+=.55){
  const p=sample(path,s)
  p.c=Math.cos(p.yaw);p.s=Math.sin(p.yaw)
  path.samples.push(p)
 }
}
function intersects(a,b,margin=0){
 const x=a.x-b.x,z=a.z-b.z
 if(x*x+z*z>(margin?52:34))return false
 const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.c*b.s-a.s*b.c)
 const width=1.28*(1+c)+2.52*s+margin,depth=2.52*(1+c)+1.28*s+margin
 return Math.abs(x*a.c+z*a.s)<width&&Math.abs(z*a.c-x*a.s)<depth&&
        Math.abs(x*b.c+z*b.s)<width&&Math.abs(z*b.c-x*b.s)<depth
}
for(const a of paths){
 a.clearAt=paths.map(b=>{
  if(a.round!==b.round)return 0
  if(a===b)return gap
  if(a.h===b.h&&a.track===b.track)return gap
  for(let i=a.samples.length-1;i>=0;i--)if(b.samples.some(p=>intersects(a.samples[i],p)))return i*.55+1
  return 0
 })
}
// A curved trailer cuts inside the tractor's path. Reserve extra width and
// keep each conflict occupied until the rear, not just the cab, has passed.
for(const a of paths)if(a.round){
 a.truckClear=paths.map(b=>{
  if(!b.round)return 0
  if(!a.dir&&!b.dir&&Math.abs(a.h-b.h)===2)return a.clearAt[b.id]
  for(let i=a.samples.length-1;i>=0;i--)
   if(b.samples.some(p=>intersects(a.samples[i],p,.8)))return i*.55+1
  return 0
 })
}
function circleBlocks(car,path,semi,progress=car.s,route=car.path){
 const end=(car.semi||semi?route.truckClear:route.clearAt)[path.id]
 return end>0&&progress<end+(car.semi?6.5:0)
}
function plan(v,l,fromRamp=false){
 v.rampTurn=null;v.shiftLane=false;v.fromRamp=fromRamp
 v.lane=l;v.heading=l.h;v.side=!!(l.h%2);v.path=null
 const turn=!fromRamp&&(v.id*13+v.trips*7+l.index*5)%11<3
 v.dir=turn?(l.track?1:-1):0
 v.turn=turn;v.left=v.dir===-1
 if(v.goal)navigate(v)
}
for(const l of lanes)l.exits=[resolveExit(l,-1),resolveExit(l,0),resolveExit(l,1)]
function exitLane(lane,dir){return lane.exits[dir+1]}
function pose(v,t){
 const {lane:l,path,s}=v,{x,z}=l.node
 if(path){
  sample(path,s,v)
  v.x+=x;v.z+=z
 }else{
  const [fx,fz]=directions[l.h],r=inner+l.track*laneWidth
  if(l.edge&&!v.fromRamp)sample(l.link,l.link.length+s,v)
  else {v.x=x+fx*(s-stop)-fz*r;v.z=z+fz*(s-stop)+fx*r;v.yaw=l.h*PI/2}
 }
 v.exitSignal=!!(path&&path.round&&s>path.length*.55)
 v.blink=(v.exitSignal||v.turn&&s>-25)&&(t%.8)<.4
}
for(const l of lanes){
 const {x,z}=l.node
 const count=l.edge?1:1+Number((l.index*17+Math.floor(l.index/8))%5<3)
 for(let rank=0;rank<count;rank++){
  const v={id:cars.length,rank,s:-gap*rank,run:0,speed:0,trips:0,
   c:paints[(cars.length*3+l.index)%paints.length],semi:cars.length%19===0}
  if(rank&&l.queue[0].semi)v.s-=gap
  if(rank&&l.rail&&(v.semi||l.queue[0].semi))v.s=-24
  plan(v,l)
  // A queued left-turner at the initial spectator intersection.
  if(x===0&&z===64&&l.h===0&&!l.track&&!rank){v.dir=-1;v.left=v.turn=true}
  cars.push(v);l.queue.push(v);pose(v,0)
 }
}
// Spread the first residents around both loops before the clock starts.
for(const l of lanes)if(l.link?.harborRoute||l.link?.extension){
 // Start one car on each drive with a reserved landing space.
 for(const v of l.queue){v.s=-100-40*((l.node.z/64+3)%6);v.speed=7;pose(v,0)}

}
/*WALKERS*/
const signals=[]
function slots(v){return v.semi?2:1}
function load(out){
 let total=out.reserved
 for(const car of out.queue)total+=slots(car)
 return total
}
// The short stretch between the last turn and stop line holds two cars or one semi.
function capacity(lane){return lane.rampOccupied?0:lane.link?2:5}
function railQueueFull(out){
 return out.rail&&(out.reserved||out.queue.at(-1)?.s< -17)
}
function routeCost(out,v){
 const total=load(out)
 return railQueueFull(out)||total+slots(v)>capacity(out)?6:total
}
function chooseExit(v){
 if(v.fromRamp||v.goal)return
 const l=v.lane
 const alternate=v.dir?0:l.track?1:-1
 const current=routeCost(plannedOut(v),v),other=routeCost(exitLane(l,alternate),v)
 // A shared lane offers a second legal route when the intended block fills.
 if(current>=3&&other<current){
  v.dir=alternate;v.turn=!!alternate;v.left=alternate<0
 }
}
// Highway-bound vehicles leave the coastal link 19 m into it. A queue
// beyond that fork only matters if its tail reaches the ramp approach.
function entrySpace(v,out){
 if(out.entrance&&wantsRamp(v)){
  if(out.rampOccupied||out.reserved)return false
  const tail=out.queue.at(-1)
  return !tail||out.link.length+tail.s>=19+gap*slots(tail)
 }
 return load(out)+slots(v)<=capacity(out)
}
function canEnter(v,ignoreLeader=false){
 const l=v.lane,n=l.node,signal=signals[l.h]
 const path=plannedPath(v)
 if(!n.round&&n.priority&&n.priority!==v)return false
 if(!n.round&&signal.dot!==3)return false
 if(pedestrianPriority(n,path,v.semi))return false
 const out=plannedOut(v)
 if(railQueueFull(out))return false
 if(!entrySpace(v,out))return false
 if(n.tail&&!n.round)return false
 if(n.round&&n.trailers)for(const {truck,route} of n.trailers){
  const progress=route.length+truck.s+(truck.lane.link?.length??block)
  if(circleBlocks(truck,path,v.semi,progress,route))return false
 }
 for(const other of n.crossing){
  if(ignoreLeader&&other.lane===l)continue
  if(n.round){
   if(circleBlocks(other,path,v.semi)||other.out===out&&other.lane!==l)return false
   continue
  }
  if(v.semi||other.semi)return false
  if(other.s<other.path.clearAt[path.id])return false
  if(other.out===out&&other.lane!==l)return false
 }
 // Yield to approaching traffic on a plain green, but never wait for
 // a vehicle stopped at a red signal or a car also turning left.
 if(v.dir<0&&!n.round&&!signal.arrow&&signals[(l.h+2)%4].dot===3){
  for(let k=0;k<2;k++){
   const oncoming=n.incoming[((l.h+2)%4)*2+k].queue[0]
   if(oncoming&&!oncoming.left&&oncoming.s>=-Math.max(2,oncoming.speed*1.8)){
    const dest=plannedOut(oncoming)
    if(entrySpace(oncoming,dest))return false
   }
  }
 }
 return true
}
function enter(v){
 const l=v.lane
 v.yieldSince=null;l.queue.shift();v.path=plannedPath(v);v.out=plannedOut(v)
 v.out.reserved+=slots(v);l.node.crossing.push(v)
}
// Keep a standstill buffer plus a speed-dependent following distance.
function followingSpeed(room){
 return Math.min(10,Math.max(0,room)/headway)
}
let tick=0
function simulate(dt,t){
 tick++
 for(let h=0;h<4;h++)signals[h]=laneSignal(t,h)
 bikeStep(dt,t)
 for(const n of nodes){
  for(let i=n.crossing.length-1;i>=0;i--){
   const v=n.crossing[i]
   // Measure through the exit so a queue beyond the junction slows traffic early.
   const tail=v.out.queue.at(-1)
   let room=tail?v.path.length-v.s+(v.out.link?.length??block)+tail.s-gap*slots(tail):Infinity
   for(const ahead of n.crossing){
    if(ahead.out===v.out&&ahead.s>v.s)
     room=Math.min(room,ahead.s-v.s-gap*slots(ahead))
   }
   v.speed=Math.min(followingSpeed(room),v.speed+dt*6)
   const step=v.speed*dt
   v.run+=step;v.s+=step
   if(v.s>=v.path.length){
    n.crossing.splice(i,1);v.out.reserved-=slots(v);v.trips++
    if(v.semi){
     n.tail=v
     if(n.round)(n.trailers??=[]).push({truck:v,route:v.path})
    }
    // Carry the overshoot into the next segment and spend this step only once.
    v.s-=v.path.length+(v.out.link?.length??block)
    v.lastExitTick=tick
    v.out.queue.push(v);plan(v,v.out)
   }
  }
 }
 for(const n of nodes){
  if(n.tail&&n.tail.s>=-(n.tail.lane.link?.length??block)+gap)n.tail=null
  if(n.trailers?.length){
   for(let i=n.trailers.length-1;i>=0;i--){
    const {truck}=n.trailers[i]
    if(truck.s+(truck.lane.link?.length??block)>=gap)n.trailers.splice(i,1)
   }
   n.tail=n.trailers.at(-1)?.truck
  }
  walkStep(n,t,dt)
  // Give a waiting tractor-trailer a gap between streams of cars.
  n.priority=null
  if(n.round){
   // A waiting vehicle gets first chance at a gap, never a reservation.
   // If it cannot enter, all other approaches still run their own checks.
   let oldest=Infinity,first=n.cursor
   for(let k=0;k<8;k++){
    const index=(n.cursor+k)%8,car=n.incoming[index].queue[0]
    if(!car||car.s<-.01)continue
    car.yieldSince??=t
    if(car.yieldSince<oldest){oldest=car.yieldSince;first=index}
   }
   n.cursor=first
  }else if(n.crossing.length)for(const approach of n.incoming){
   const truck=approach.queue[0]
   if(!truck?.semi||truck.s<-.01||truck.left)continue
   if(signals[approach.h].dot!==3)continue
   const dest=plannedOut(truck)
   if(railQueueFull(dest)||load(dest)+2>capacity(dest)||pedestrianPriority(n,plannedPath(truck),true))continue
   n.priority=truck
   break
  }
  const start=n.cursor
  for(let j=0;j<8;j++){
   const l=n.incoming[(start+j)%8],q=l.queue
   for(let k=0;k<q.length;k++){
    const v=q[k]
    if(v.lastExitTick===tick)continue
    if(k===0&&v.s>-13)chooseExit(v)
    let leader=k?q[k-1]:null
    if(!k)for(const other of n.crossing)if(other.lane===l&&other.s<gap*2+10*headway&&(!leader||other.s<leader.s))leader=other
    const free=k===0&&v.s>-13&&canEnter(v)
    // Follow the moving bumper, not a stationary stop line. As the leader
    // crosses the line its distance remains continuous into the junction.
    let room=leader?leader.s-v.s-gap*slots(leader):Infinity
    let gate=gateRoom(v,leader,t)
    if(l.entrance&&wantsRamp(v)&&!v.fromRamp){
     const left=19-l.link.length-v.s
     if(left>=-.25)gate=Math.min(gate,Math.max(0,left))
    }
    let target=Math.min(followingSpeed(room),Math.sqrt(15*gate))
    if(l.link?.harborRoute&&v.x>338){
     target=Math.min(target,7)
     for(const x of humps){
      const ahead=(x-v.x)*Math.sin(v.yaw)
      if(ahead>=-3.3&&ahead<16)target=Math.min(target,Math.sqrt(9+3.6*Math.max(0,ahead-3.3)))
      else if(ahead< -3.3&&ahead> -16)target=Math.min(target,Math.sqrt(9+3.6*(-ahead-3.3)))
     }
    }
    room=Math.min(room,gate)
    if(!k&&!free){
     const following=leader&&leader.speed>0&&(n.round||signals[l.h].dot===3)&&canEnter(v,true)
     const approach=Math.max(0,-v.s)
     if(!following||approach<.2)target=Math.min(target,Math.sqrt(15*approach))
     room=Math.min(room,approach)
    }
    v.speed=Math.min(target,v.speed+dt*6)
    const step=Math.max(0,Math.min(v.speed*dt,room))
    if(step<v.speed*dt)v.speed=step/dt
    // Record axle impacts in simulation time so pausing also freezes debris.
    if(l.hole&&v.speed>1){
     const h=l.hole,d=v.s-h.s
     if((d< -1.4&&d+step>=-1.4)||(d<1.4&&d+step>=1.4)){
      h.hits.push({time:t,force:Math.min(1,v.speed/8)})
      if(h.hits.length>4)h.hits.shift()
     }
    }
    v.run+=step;v.s+=step
    if(v.goal)routeProgress(v)
    if(k===0&&free&&v.s>=-1e-6){
     enter(v);n.cursor=(start+j+1)%8
     // The next car shifted into this slot and still needs its turn.
     k--
    }
   }
  }
 }
}
/*HIGHWAY*/
/*ROUTES*/
let simulationTime=0
function advance(seconds){
 while(simulationTime<seconds-1e-8){
  const dt=Math.min(1/30,seconds-simulationTime)
  simulate(dt,simulationTime);advanceRamps(dt,simulationTime);simulationTime+=dt
  for(const v of cars)if(v.lane.link?.harborRoute||v.springs){
   pose(v,simulationTime)
   suspension(v,dt)
  }
 }
 for(const v of cars){
  if(v.belt){driveBelt(v,seconds);continue}
  pose(v,seconds)
  v.deck=v.lane.edge?pavementHeight(v.x,v.z):0
 }
 for(const w of walkers)walkerPose(w)
}
const junctions=lights.concat(circles)
advance(0)
const position=o=>o.z
selected=cars.findIndex(o=>o.left&&o.lane.node.x===0&&o.lane.node.z===64&&o.heading===0)
light=lights.findIndex(([a,b])=>a===0&&b===64)
