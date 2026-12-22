// Beltway centerline, clockwise from the northwest tangent. Offset lanes have
// their own arc lengths so the speedometer agrees with distance on curves.
const highwayLimit=65*.44704,freewaySpeed=highwayLimit-5.5*.44704,bridgeLevel=10.4,outerLane=10.8
const beltLegs=[[-422,-312,1,0,848],[566,-172,0,1,344],[426,312,-1,0,848],[-562,172,0,-1,344]]
const beltRadius=140
function beltLength(r){return 2384+2*PI*(beltRadius-r)}
function beltPoint(distance,r=0,p={}){
 if(p.belt){p.belt.mapLane=r;p.belt.mapS=distance}
 const length=beltLength(r),radius=beltRadius-r
 let d=distance-length*Math.floor(distance/length)
 for(let i=0;i<beltLegs.length;i++){
  const leg=beltLegs[i],x=leg[0],z=leg[1],dx=leg[2],dz=leg[3],n=leg[4]
  if(d>n+radius*PI/2){d-=n+radius*PI/2;continue}
  const a=Math.max(0,d-n)/radius,c=Math.cos(a),s=Math.sin(a)
  const u=Math.min(n,d)+radius*s,w=r+radius*(1-c)
  p.x=x+dx*u-dz*w;p.z=z+dz*u+dx*w
  p.yaw=Math.atan2(dx,dz*-1)+a
  p.curve=a>0?1/radius:0
  break
 }
 return p
}
const junctionRamps=[]
function rampHeight(f){
 // Stay level through the coastal junction and at the merge.
 return coastGrade+(bridgeLevel-coastGrade)*smooth(clamp((f-.12)/.64,0,1))
}
function rampPath(sign,center,on){
 const dir=on?1:-1,endX=center+dir*5.175
 const s=(sign===1?0:beltLength(outerLane)/2)+(sign===1?422:426)+endX+dir*109
 const path={length:0,points:[],sign,on,s,center}
 // From the end of the city's straight approach to the acceleration lane.
 for(let i=0;i<=64;i++){
  const t=(on?i:64-i)/64,q=1-t
  const u=endX+dir*(3*q*t*t*37+109*t*t*t)
  const v=226.15+3*q*q*t*39+75.05*(3-2*t)*t*t
  const x=u*sign,z=-v*sign,last=path.points.at(-1)
  if(last)path.length+=Math.hypot(x-last.x,z-last.z)
  path.points.push({x,z,s:path.length})
 }
 for(const [i,p] of path.points.entries()){
  const a=path.points[Math.max(0,i-1)],b=path.points[Math.min(64,i+1)]
  p.yaw=Math.atan2(b.x-a.x,a.z-b.z)
  p.y=rampHeight(on?p.s/path.length:1-p.s/path.length)
 }
 return path
}
for(const sign of [1,-1])for(const center of [-128,128]){
 const n=network.get(keyAt(center*sign,-192*sign)),h=sign===1?0:2
 const neighbor=network.get(keyAt((center+64)*sign,-192*sign))
 const entry=n.incoming[h*2+1].coastExit
 const dest=n.incoming[((h+2)%4)*2+1]
 const on=rampPath(sign,center,true),off=rampPath(sign,center,false)
 on.source=entry;off.dest=dest
 on.cross=neighbor.incoming[h*2].coastExit
 off.cross=n.incoming[h*2].coastExit
 junctionRamps.push({on,off})
}
const highwayTiles=[]
function beltBatch(x,z){
 highwayTiles.push({x,z,draw:parts.map((data,i)=>batch(data,i,mapShapes[i]))})
 parts=[[],[]]
}
function beltStrip(a,b,color,y,w,h,extra=.1){
 const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y
 const len=Math.hypot(dx,dz)
 base((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,Math.atan2(dz,dx))
 box(color,0,y,0,Math.hypot(len,dy)+extra,h,w,0,0,Math.atan2(dy,len))
}
function beltSign(x,z,angle,exit){
 base(x,bridgeLevel,z,angle)
 box(navy,0,2.4,0,.21,4.8,.21)
 if(exit){
  box(0x096852,0,5.05,0,.26,2.7,5.5)
  box(lemon,0,3.88,0,.29,.4,5.5)
  for(const s of [-1,1]){
   box(white,-.16,5.12,s*1.23,.08,1.35,.19,0,.55)
   box(white,-.16,5.68,s*1.23+.32,.08,.16,.64)
   box(white,-.16,5.42,s*1.23+.57,.08,.64,.16)
  }
 }else{
  box(navy,0,4,0,.24,2.85,2.54)
  box(white,-.14,4,0,.08,2.62,2.31)
  for(let i=0;i<2;i++)for(let j=0;j<7;j++)if(digitMasks[i?5:6]&(1<<j)){
   const [u,v]=strokes[j]
   box(ink,-.2,4+v*6,(i-.5)*1.03+u*4.3,.055,u?.84:.15,u?.15:.84)
  }
 }
}
// Opposite traffic leaves to the outside, descends clear of the bridge,
// then passes under both decks before reaching the coastal junction.
function returnRamp(sign){
 const end=-5.175,begin=end+190,h=sign===1?0:2
 const dest=network.get(keyAt(0,-192*sign)).incoming[((h+2)%4)*2+1]
 const path={sign,center:0,reverse:true,dest,points:[],length:0,
  cross:network.get(keyAt(0,-192*sign)).incoming[h*2].coastExit,
  s:(sign===1?422:426+beltLength(-outerLane)/2)+begin}
 function point(u,z,y){
  const x=u*sign,last=path.points.at(-1)
  z*=-sign
  if(last)path.length+=Math.hypot(x-last.x,z-last.z)
  path.points.push({x,z,y,s:path.length})
 }
 for(let i=0;i<=64;i++){
  const t=i/64
  point(begin-130*t,322.8+31.2*smooth(t),bridgeLevel-(bridgeLevel-coastGrade)*smooth(clamp((t-.31)/.69,0,1)))
 }
 for(let i=1;i<=36;i++){
  const a=i*PI/72
  point(end+60*(1-Math.sin(a)),294+60*Math.cos(a),coastGrade)
 }
 for(let i=1;i<=24;i++)point(end,294-67.85*i/24,coastGrade)
 path.points.forEach((p,i)=>{
  const a=path.points[i-1]||p,b=path.points[i+1]||p
  p.yaw=Math.atan2(b.x-a.x,a.z-b.z)
 })
 return path
}
const returnRamps=[returnRamp(1),returnRamp(-1)]
const allRamps=[...junctionRamps.flatMap(pair=>[pair.on,pair.off]),...returnRamps]
// Build a single continuous ribbon. Clip triangles against the edges of
// both existing roads instead of laying a second slab over either surface.
function rampMesh(r){
 const faces=[]
 const offset=(p,k)=>({x:p.x+k*Math.cos(p.yaw),y:p.y,z:p.z+k*Math.sin(p.yaw)})
 function clip(poly,dist){
  const out=[]
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b)
   if(da>=0)out.push(a)
   if((da>=0)!==(db>=0)){
    const f=da/(da-db)
    out.push({x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y),z:a.z+f*(b.z-a.z)})
   }
  }
  return out
 }
 function emit(poly){
  for(let k=2;k<poly.length;k++)for(const p of [poly[0],poly[k-1],poly[k]])faces.push(p.x,p.y,p.z,0,1,0)
 }
 for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i]
  const outside=p=>Math.abs(p.z)-239.125
  const main=p=>r.reverse?Math.abs(p.z)-326:298-Math.abs(p.z)
  const join=!r.reverse||i<=64
  let top=clip([offset(a,-2.85),offset(b,-2.85),offset(b,2.85),offset(a,2.85)],outside)
  if(join)top=clip(top,main)
  emit(top)
  for(const sign of [-1,1]){
   let line=[offset(a,sign*2.73),offset(b,sign*2.73)]
   for(const dist of join?[outside,main]:[outside]){
    const da=dist(line[0]),db=dist(line[1])
    if(da<0&&db<0){line=null;break}
    if(da<0||db<0){
     const [p,q]=line,t=da/(da-db)
     line[da<0?0:1]={x:p.x+t*(q.x-p.x),y:p.y+t*(q.y-p.y),z:p.z+t*(q.z-p.z)}
    }
   }
   if(!line)continue
   const [l,m]=line
   beltStrip(l,m,coastPaving,-.37,.21,.74,.04)
   beltStrip(l,m,white,.03,.21,.04,.04)
   if(outside(l)>1.5)beltStrip(l,m,0xb2c7d0,.4,.24,.69,.04)
  }
  if(i%12===0&&a.y>2&&(!join||main(a)>3)){
   base(a.x,0,a.z)
   box(0x849ba9,0,a.y/2-1,0,2,a.y+1.8,3)
  }
 }
 if(!r.on)beltSign(r.reverse?215*r.sign:(r.center-146)*r.sign,(r.reverse?-326.8:-297.8)*r.sign,(r.sign===1?0:PI)+(r.reverse?PI:0),true)
 beltBatch((r.reverse?90:r.center)*r.sign,-287*r.sign)
 highwayTiles.at(-1).draw.push(batch([0,0,0,1,1,1,66/255,79/255,101/255,0,0,0],0,new Float32Array(faces)))
}
// Trim each mainline barrier to the actual intersections of the two
// ramp shoulders with the deck, including partial highway segments.
function openingAt(r){
 const ends=[]
 for(const sign of [-1,1]){
  let prev
  for(const p of r.points){
   const x=p.x+sign*2.73*Math.cos(p.yaw)
   const z=p.z+sign*2.73*Math.sin(p.yaw)
   const d=Math.abs(z)-(r.reverse?326:298)
   if(prev&&prev.d*d<=0){
    ends.push(prev.x+(x-prev.x)*prev.d/(prev.d-d))
    break
   }
   prev={x,d}
  }
 }
 return {lo:Math.min(...ends),hi:Math.max(...ends),side:r.reverse?-1:1,sign:r.sign}
}
function buildBelt(){
 const openings=allRamps.map(openingAt)
 const sections=480,len=beltLength(0)/sections
 const edge=(s,r)=>{const p=beltPoint(s);p.x+=Math.cos(p.yaw)*r;p.z+=Math.sin(p.yaw)*r;p.y=bridgeLevel;return p}
 for(let i=0;i<sections;i++){
  const s=i*len,p=edge(s,0),a=p.yaw-PI/2
  const strip=(r,w,c,y,h,from=0,to=1,extra=.12)=>beltStrip(edge(s+from*len,r),edge(s+to*len,r),c,y,w,h,extra)
  strip(0,28,0x424f65,-.54,1.08,0,1,1.05)
  strip(0,.88,0xd4d2c9,.36,.72)
  const gap=junctionRamps.some(({on})=>{
   const d=Math.abs(p.x*on.sign-on.center)
   return d>73&&d<115&&p.z*on.sign< -300
  })
  for(const sign of [-1,1]){
   strip(sign*.82,.16,lemon,.028,.035)
   for(const k of [4.8,8.8])strip(sign*k,.17,white,.028,.036,0,.48)
   let from=0,to=1
   if(Math.abs(p.z)>310){
    const span=edge(s+len,0).x-p.x
    for(const cut of openings){
     if(cut.side!==sign||cut.sign*p.z>0)continue
     const u=(cut.lo-p.x)/span,v=(cut.hi-p.x)/span
     const lo=Math.min(u,v),hi=Math.max(u,v)
     if(hi<=0||lo>=1)continue
     if(lo<=0)from=hi
     else to=lo
    }
   }
   if(from>=to)continue
   strip(sign*12.88,.19,white,.03,.04,from,to)
   strip(sign*13.75,.48,0xc5d2d8,.46,.92,from,to)
   strip(sign*13.75,.52,0x45708a,1,.15,from,to)
  }
  base(p.x,0,p.z,a)
  if(i%6===0&&Math.abs(p.x)>17){
   box(0x8c9fad,0,8.67,0,3.3,1.55,25)
   for(const sign of [-1,1]){
    box(0x92a8b9,0,3.42,sign*8,2.6,10.1,3)
    box(0x526475,0,-.91,sign*8,4.4,1.8,5)
   }
  }
  if(i%9===0){
   box(navy,0,14,0,.19,7,.19)
   box(navy,0,17.55,0,.25,.25,5)
   for(const sign of [-1,1])box(cream,0,17.34,sign*2.35,.9,.27,1.7)
  }
  if(i%30===6&&!gap){
   const sign=i%60===6?1:-1,q=edge(s,14.1*sign)
   beltSign(q.x,q.z,a+(sign<0?PI:0),false)
  }
  if(i%16===15)beltBatch(p.x,p.z)
 }
 for(const ramp of allRamps)rampMesh(ramp)
 base()
}
buildBelt()

// Through lanes are evenly staggered. The collector lane has reservable gaps
// so entering cars reach cruising speed alongside traffic before joining.
const highwayStart=cars.length,collectorLength=beltLength(outerLane)
const highwayLane={edge:false,node:{x:0,z:0}},collector=new Array(51).fill(null)
const slotSpacing=collectorLength/collector.length
// Two slow waves per lap, plus a smaller individual speed variation.
// Neighboring phases stay close even across the loop seam, so faster
// traffic cannot run through the car in front. Integrate both terms
// exactly so exit planning and the displayed speed use the same motion.
const mph=.44704,flowRate=.19,driverRate=.31
function cruiseDistance(b,t){
 return b.pace?b.pace*t+b.swing/flowRate*Math.sin(b.phase+t*flowRate)+mph/driverRate*Math.sin(b.driver+t*driverRate):freewaySpeed*t
}
function cruiseSpeed(b,t){
 return b.pace?b.pace+b.swing*Math.cos(b.phase+t*flowRate)+mph*Math.cos(b.driver+t*driverRate):freewaySpeed
}
// Ease lateral velocity in and out with a cosine. The middle section
// has constant sideways speed, including through the second lane.
const steerTime=1.2,laneSeconds=2.2
function laneShift(t,duration){
 if(t<=0)return 0
 if(t>=duration)return 1
 const edge=Math.min(t,duration-t)
 const distance=edge<steerTime
  ?(edge-steerTime/PI*Math.sin(PI*edge/steerTime))/2
  :edge-steerTime/2
 const fraction=distance/(duration-steerTime)
 return t<duration/2?fraction:1-fraction
}
// Integral of the remaining speed difference during a smooth transition.
// Use the same distance for rendering, gap prediction and the ramp handoff.
function shiftDistance(seconds,duration,difference){
 if(!duration)return freewaySpeed*seconds
 const u=clamp(seconds/duration,0,1)
 return freewaySpeed*seconds+difference*duration*u*(1-u*u*(1-u*.5))
}
function driveBelt(v,t){
 const b=v.belt
 if(b.ramp){
  const r=b.ramp
  sample(r,b.d,v)
  v.laneYaw=0;v.cameraLag=0
  v.deck=v.roadY
  v.curve=0
  v.turn=r.on?r.length-b.d<48:b.d<25
  v.blink=v.turn&&(t%.8)<.4
  v.left=r.on
 }else{
  const dir=Math.sign(b.r)
  v.laneYaw=0;v.cameraLag=0
  const travel=cruiseDistance(b,t),d=b.start+dir*travel
  const order=b.order
  v.speed=cruiseSpeed(b,t)
  let progress=0
  if(order&&t>=order.start){
   const elapsed=t-order.start
   const u=clamp((elapsed-order.duration)/5,0,1)
   const coast=order.coast||0
   const difference=order.difference||0
   const blend=order.duration?smooth(clamp(elapsed/order.duration,0,1)):1
   progress=shiftDistance(elapsed,order.duration,difference)-coast*smooth(u)
   v.speed=freewaySpeed+difference*(1-blend)-coast*6*u*(1-u)/5
   beltPoint(order.position+dir*progress,dir*outerLane,v)
  }
  else if(order){
   const u=clamp((t-order.requested)/order.wait,0,1)
   const adjust=smooth(u)
   // Derivative of the same displacement used for the wheels and position.
   v.speed+=6*u*(1-u)*order.offset/order.wait
   v.run=travel+adjust*order.offset
   beltPoint(d+dir*adjust*order.offset,b.r,v)
  }
  else beltPoint(d,b.r,v)
  if(dir<0)v.yaw+=PI
  v.deck=bridgeLevel
  if(!order)v.run=travel
  else if(t>=order.start)v.run=cruiseDistance(b,order.start)+(order.offset||0)+progress
  v.turn=false;v.blink=false
  if(order&&order.duration&&t>=order.start){
   const elapsed=t-order.start,duration=order.duration
   const width=outerLane-Math.abs(b.r)
   const remaining=width*(1-laneShift(elapsed,duration))
   v.x-=Math.cos(v.yaw)*remaining
   v.z-=Math.sin(v.yaw)*remaining
   const edge=clamp(Math.min(elapsed,duration-elapsed)/steerTime,0,1)
   const sideways=width*(1-Math.cos(PI*edge))/(2*(duration-steerTime))
   v.laneYaw=Math.atan2(sideways,v.speed)
   v.yaw+=v.laneYaw
   const cameraP=laneShift(elapsed-.24,duration)
   v.cameraLag=width*(1-cameraP)-remaining
  }
  const shifting=order&&order.duration>0&&t<order.start+order.duration&&(t-order.requested<1.6||order.start-t<.8)
  const nearExit=order?order.due-t<1.5:b.r===outerLane&&b.leave-d<65
  if(shifting||nearExit||(b.retry&&t-b.waitSince<1.6)){
   v.turn=true;v.left=false;v.blink=((t-(order?.requested??0))%.8)<.44
  }
 }
}
function nextExit(b,d){
 let closest=Infinity
 for(const {off} of junctionRamps){
  const at=off.s+collectorLength*Math.ceil((d-off.s)/collectorLength)
  if(at<closest){closest=at;b.exit=off}
 }
 b.leave=closest
}
function tripLength(id){
 return [110,650,1350,collectorLength+240,2*collectorLength+330][id%5]
}
function addBeltCar(r,start,i,count){
 const id=cars.length
 const v={id,c:paints[(19*i+id*7+Math.floor(i/3))%paints.length],lane:highwayLane,
  speed:freewaySpeed,run:0,s:0,trips:0,semi:r!==outerLane&&i%21===8,
  belt:{r,start},pitch:0,heave:0}
 if(Math.abs(r)<outerLane){
  const fast=Math.abs(r)<4
  v.belt.pace=(fast?79:60)*mph
  v.belt.swing=9*mph
  v.belt.phase=4*PI*i/count+r
  v.belt.driver=i*1.17+r
 }
 if(r===outerLane){
  collector[i]=v;v.belt.slot=i
  nextExit(v.belt,start+tripLength(i))
 }
 cars.push(v)
 driveBelt(v,0)
}
for(const r of [-10.8,-6.8,-2.8,2.8,6.8]){
 const length=beltLength(r),count=Math.ceil(length/(r===-outerLane?64:Math.abs(r)===6.8?51:34))
 for(let i=0;i<count;i++)addBeltCar(r,(i+.44+.032*r+.05*Math.sin(i*2.31+r))*length/count,i,count)
}
for(let i=0;i<collector.length;i++)if(i%3!==1)addBeltCar(outerLane,i*slotSpacing,i)
let collectorCount=collector.filter(Boolean).length
// Check the swept path across the opposite coastal lane before committing.
const crossCheck={}
function rampClear(r){
 const l=r.cross,edge=(r.center+(r.on?5.175:-5.175))*r.sign
 for(const car of l.queue){
  sample(l.link,l.link.length+car.s,crossCheck)
  const ahead=(crossCheck.x-edge)*r.sign
  if(Math.abs(crossCheck.z+236.85*r.sign)<21&&ahead>-(car.semi?15:8)&&ahead<29)return false
 }
 return true
}
// Reserve front and rear clearance in the moving exit lane before a
// vehicle leaves the coastal road. No through driver has to brake for it.
const mergeClearance=freewaySpeed*1.5+8
const parallelRun=28
function mergeOpen(phase){
 if(reservedGap(1,phase,mergeClearance))return false
 for(const w of collector){
  if(!w)continue
  if(Math.abs(wrappedGap(w.belt.start-phase,collectorLength))<mergeClearance)return false
 }
 return true
}
function rampEntry(r,t){
 if(r.car||collectorCount>=collector.length)return
 const q=r.source.queue
 const v=q.find(c=>wantsRamp(c)&&!c.fromRamp&&Math.abs(c.s+r.source.link.length-19)<.25)||q.at(-1)
 if(!v||v.fromRamp||(!wantsRamp(v)&&(v.goal||v.semi||v.speed<5))||v.s+r.source.link.length<18.65||v.s+r.source.link.length>19.25)return
 if(!rampClear(r))return
 const travel=2*(r.length-parallelRun)/(v.speed+freewaySpeed)+parallelRun/freewaySpeed
 const ideal=(r.s-(t+travel)*freewaySpeed)/slotSpacing
 // Pick a free gap and vary the approach acceleration to meet it.
 for(let k=Math.floor(ideal+.14);k>=ideal-1.8;k--){
  const slot=(k%collector.length+collector.length)%collector.length
  if(collector[slot]||!mergeOpen(k*slotSpacing))continue
  const duration=(r.s-k*slotSpacing)/freewaySpeed-t
  q.splice(q.indexOf(v),1);collectorCount++
  v.shiftLane=false;v.lane=highwayLane;v.s=0;v.path=null;v.exitSignal=false
  v.belt={r:outerLane,slot,ramp:r,d:0,elapsed:0,duration,initial:v.speed,start:k*slotSpacing}
  r.car=collector[slot]=v
  return
 }
}
// Distances increase in the travel direction, even on the counterclockwise deck.
const exitOrders=new Set()
// Map the same location onto another lane without changing the turn angle.
function laneDistance(d,from,to){
 const length=beltLength(from)
 d-=length*Math.floor(d/length)
 let result=0
 for(const leg of beltLegs){
  if(d<=leg[4])return result+d
  d-=leg[4];result+=leg[4]
  const angle=d/(beltRadius-from)
  if(angle<=PI/2)return result+angle*(beltRadius-to)
  d-=(beltRadius-from)*PI/2;result+=(beltRadius-to)*PI/2
 }
 return result
}
// Each reservation moves at cruise speed. Compare phases in the destination
// lane, wrapping at the start of the loop, including future ramp arrivals.
function wrappedGap(d,length){return d-length*Math.round(d/length)}
function reservedGap(dir,phase,space){
 const length=beltLength(dir*outerLane)
 for(const v of exitOrders){
  const b=v.belt
  if(Math.sign(b.r)!==dir)continue
  if(Math.abs(wrappedGap(phase-b.order.phase,length))<space+(b.order.coast||0))return true
 }
 return false
}
function requestExit(v,t){
 const b=v.belt
 if(!b||b.order||b.ramp&&!b.ramp.on)return
 if(b.ramp){b.requested=true;return}
 const dir=Math.sign(b.r),target=dir*outerLane,length=beltLength(target)
 const lanesAcross=Math.round((outerLane-Math.abs(b.r))/4)
 const duration=lanesAcross?steerTime+lanesAcross*laneSeconds:0
 // Test clearance from first body overlap until the rear has passed.
 const overlap=(v.semi?3.1:2.65)*laneSeconds/4
 const clearTime=steerTime/2+overlap
 const neighbors=[]
 for(const w of cars){
  const other=w.belt
  if(!other||w===v||other.order||other.r*dir<=0||other.ramp&&!other.ramp.on)continue
  const span=beltLength(other.r)
  const ahead=dir*wrappedGap(other.start+dir*cruiseDistance(other,t)-laneDistance(b.start+dir*cruiseDistance(b,t),b.r,other.r),span)
  if(Math.abs(ahead)<220)neighbors.push({w,ahead})
 }
 // Prefer an immediate merge. In traffic, ease into the nearest open gap
 // before crossing the lane line instead of pushing another car sideways.
 // Outer-lane traffic shares a cruise speed. Reserve the full range
 // from the initial lane change to the final following distance.
 const traffic=[]
 if(duration){
  for(const w of cars){
   const o=w.belt
   if(!o||w===v||o.r*dir<=0||o.ramp&&!o.ramp.on)continue
   if(o.order||o.r===target)traffic.push({phase:o.order?.phase??o.start,loss:o.order?.coast||0,tail:w.semi?6:0})
  }
 }
 let position,start,wait,offset,phase,coast=0
 const tryGap=(delta,delay)=>{
  const when=t+delay
  const at=laneDistance(b.start+dir*(cruiseDistance(b,when)+delta),b.r,target)
  const diff=duration?cruiseSpeed(b,when)-freewaySpeed:0
  const slot=at+dir*(diff*duration*.5-freewaySpeed*when)
  let front=Infinity,rear=Infinity
  for(const car of traffic){
   const d=dir*wrappedGap(car.phase-slot,length)
   if(d>=0)front=Math.min(front,d-car.loss-car.tail)
   else rear=Math.min(rear,-d-(v.semi?6:0))
  }
  // Aim for about one second of clear road beyond the bumpers.
  const loss=Math.max(0,33-front)
  if(loss>14||rear-loss<17)return false
  if(!duration&&reservedGap(dir,slot,16))return false
  for(const {w,ahead} of neighbors){
   const o=w.belt
   if(o.ramp?.on&&Math.abs(wrappedGap(slot-o.start,length))<mergeClearance)return false
   const lateral=(o.r-b.r)*dir
   if(lateral<0)continue
   if(!lateral){
    const clearance=(ahead<0?v.semi:w.semi)?15:9
    const side=Math.sign(ahead)
    const entry=dir*(o.start-b.start)+cruiseDistance(o,when)-cruiseDistance(b,when)-delta
    if(side*wrappedGap(entry,beltLength(b.r))<clearance)return false
    // A fast follower keeps closing until the rear clears the original lane.
    const last=clearTime
    const end=laneDistance(at+dir*shiftDistance(last,duration,diff),target,o.r)
    if(side*wrappedGap(dir*(o.start-end)+cruiseDistance(o,when+last),beltLength(o.r))<clearance)return false
    continue
   }
   const crossing=steerTime/2+lateral/4*laneSeconds-overlap
   const point=laneDistance(at+dir*shiftDistance(crossing,duration,diff),target,o.r)
   const gap=wrappedGap(dir*(o.start-point)+cruiseDistance(o,when+crossing),beltLength(o.r))
   const buffer=(gap>0?w.semi:v.semi)?15:9
   if(Math.abs(gap)<buffer+(gap<0&&Math.abs(o.r)===outerLane?5:0))return false
   if(lateral<outerLane-Math.abs(b.r)){
    const last=crossing+2*overlap
    const end=laneDistance(at+dir*shiftDistance(last,duration,diff),target,o.r)
    const later=wrappedGap(dir*(o.start-end)+cruiseDistance(o,when+last),beltLength(o.r))
    if(later*Math.sign(gap)<buffer)return false
   }
  }
  coast=loss;position=at;phase=slot;start=when;wait=delay;offset=delta
  return true
 }
 if(!tryGap(0,0)){
  // Search by earliest arrival at an open space, bounding acceleration
  // and peak speed throughout the adjustment instead of forcing a cut-in.
  search:for(let delay=1;delay<=10;delay+=.25){
   const mid=cruiseSpeed(b,t+delay/2)
   const margin=b.pace?(b.swing*flowRate+mph*driverRate)*delay/2:0
   const coast=Math.min(21,delay*4,delay*delay*.72,delay*(mid-margin-50*mph)/1.5)
   const gain=Math.min(10,delay*(89*mph-mid-margin)/1.5,delay*delay*.48)
   for(let m=.5;m<=Math.max(coast,gain);m+=.5){
    if(m<=gain&&tryGap(m,delay)||m<=coast&&tryGap(-m,delay))break search
   }
   if(tryGap(0,delay))break
  }
 }
 if(position===undefined){
  b.waitSince??=t;b.retry=t+.55;pendingExits.add(v);driveBelt(v,t);return
 }
 pendingExits.delete(v);b.retry=0
 const difference=duration?cruiseSpeed(b,start)-freewaySpeed:0
 b.order={start,position,duration,difference,requested:t,offset,wait,phase,coast}
 selectOffRamp(v,b.order,t)
 exitOrders.add(v)
 driveBelt(v,t)
}
const pendingExits=new Set()
function serveExits(t){
 for(const v of pendingExits)if(t>=v.belt.retry)requestExit(v,t)
 for(const v of exitOrders){
  const b=v.belt,{due,ramp}=b.order
  if(t<due)continue
  exitOrders.delete(v)
  b.order=null
  // Do not let a ramp queue spill into the moving lane.
  const tail=ramp.waiting?.at(-1)||ramp.car
  if(tail&&tail.belt.d<Math.min(92,ramp.length*.64)){
   const dir=Math.sign(b.r)
   b.order={ramp,start:t,position:ramp.s+dir*(t-due)*freewaySpeed,duration:0,phase:ramp.s-dir*due*freewaySpeed,requested:t}
   selectOffRamp(v,b.order,t,true)
   exitOrders.add(v)
   continue
  }
  if(ramp.car)(ramp.waiting??=[]).push(v)
  else ramp.car=v
  if(b.slot!==undefined){collector[b.slot]=null;collectorCount--}
  b.ramp=ramp;b.d=(t-due)*freewaySpeed;b.requested=false
 }
}
function advanceRamps(dt,t){
 for(const {on,off} of junctionRamps){
  const entering=on.car
  if(entering){
   const b=entering.belt
   b.elapsed+=dt
   const accel=b.duration-parallelRun/freewaySpeed
   const u=Math.min(1,b.elapsed/accel),u2=u*u
   // Cubic with matched endpoint speeds.
   const d=(on.length-parallelRun)*u2*(3-2*u)+accel*u*(1-u)*((1-u)*b.initial-u*freewaySpeed)+Math.max(0,b.elapsed-accel)*freewaySpeed
   entering.speed=(d-b.d)/dt;entering.run+=d-b.d;b.d=d
   if(b.elapsed>=b.duration){
    on.car=null;b.ramp=null;entering.speed=freewaySpeed
    nextExit(b,on.s+tripLength(entering.id+entering.trips))
    if(entering.goal==='merge')arrived(entering)
    if(b.requested||entering.goal)requestExit(entering,t+dt)
   }
  }
  rampEntry(on,t+dt)
 }
 for(const off of allRamps){
  if(off.on)continue
  if(off.waiting?.length){
   let leader=off.car
   for(const follower of off.waiting){
    const b=follower.belt
    const room=Math.max(0,leader.belt.d-b.d-gap*slots(leader))
    const target=Math.sqrt(leader.speed**2+9*room)
    follower.speed=Math.min(freewaySpeed,target,follower.speed+4*dt)
    const step=Math.min(room,dt*follower.speed)
    follower.run+=step;b.d+=step
    leader=follower
   }
  }
  const leaving=off.car
  if(leaving){
   const b=leaving.belt
   const left=off.length-b.d
   let limit=Math.sqrt(100+(freewaySpeed**2-100)*(1-b.d/off.length))
   if(!b.reserved&&left<80)off.dest.rampOccupied=true
   const tail=off.dest.queue.at(-1)
   if(!b.reserved&&left<55&&!off.dest.reserved&&(!tail||tail.s>=-18.65+gap*slots(tail)+.5)){
    off.dest.rampOccupied=true;off.dest.reserved+=slots(leaving);b.reserved=true
   }
   if(!b.committed&&left<49){
    if(left<=24&&b.reserved&&rampClear(off))b.committed=true
    if(!b.committed&&(!b.reserved||!rampClear(off)))limit=Math.min(limit,Math.sqrt(12*Math.max(0,left-21)))
   }
   leaving.speed=Math.min(limit,leaving.speed+dt*4)
   b.d+=dt*leaving.speed;leaving.run+=dt*leaving.speed
   if(b.d>=off.length){
    off.car=off.waiting?.shift()||null;off.dest.reserved-=slots(leaving);off.dest.rampOccupied=false
    // Continue along the ramp tangent. The country link approaches this
    // same lane from the side, so its curve is not part of this trip.
    const end=off.points.at(-1),node=off.dest.node
    leaving.belt=null
    if(leaving.goal==='exit')arrived(leaving)
    leaving.s=stop-Math.abs(end.z-node.z)+(b.d-off.length)
    leaving.speed=Math.min(10,leaving.speed);leaving.trips++;leaving.lastExitTick=tick
    plan(leaving,off.dest,true);off.dest.queue.push(leaving)
   }
  }
 }
 serveExits(t+dt)
 for(const v of collector){
  if(!v||v.belt.ramp||v.belt.order||v.belt.retry)continue
  const b=v.belt,d=b.start+freewaySpeed*(t+dt)
  if(d<b.leave)continue
  const r=b.exit
  if(collectorCount>Math.ceil(collector.length/2)&&!r.car&&load(r.dest)===0&&![...exitOrders].some(w=>w.belt.order.ramp===r&&w.belt.order.due-t<5)){
   collectorCount--
   b.reserved=true;r.dest.reserved++;r.dest.rampOccupied=true;r.car=v;collector[b.slot]=null
   b.ramp=r;b.d=d-b.leave
  }else nextExit(b,d+1)
 }
}
