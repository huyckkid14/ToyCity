// North-up map, drawn from the same road and ramp coordinates as the simulation.
const gps=$('gps'),screenMap=$('gpsMap'),mapPen=screenMap.getContext('2d')
const atlas=document.createElement('canvas')
atlas.width=2560;atlas.height=1680
const pen=atlas.getContext('2d')
pen.setTransform(2,0,0,2,1280,840)
pen.lineJoin=pen.lineCap='round'
function mapLine(points,color,width){
 pen.beginPath()
 for(const p of points)pen.lineTo(p.x,p.z)
 pen.strokeStyle=color;pen.lineWidth=width;pen.stroke()
}
pen.fillStyle='#172f40';pen.fillRect(-640,-420,1280,840)
pen.fillStyle='#213948';pen.fillRect(-306,-244,612,488)
pen.fillStyle='#224b46';pen.fillRect(303,-65,218,132);pen.fillRect(-300,-63,108,128)
pen.fillStyle='#176280';pen.beginPath();pen.ellipse(423,1,59,17,0,0,2*PI);pen.fill()
for(const l of lanes)if(l.link)mapLine(l.link.points,'#64798b',5)
for(const n of nodes){
 for(const [dx,dz] of [[64,0],[0,64]])if(network.has(keyAt(n.x+dx,n.z+dz)))mapLine([n,{x:n.x+dx,z:n.z+dz}],'#667e92',9)
 if(n.round){pen.beginPath();pen.arc(n.x,n.z,7,0,PI*2);pen.fillStyle='#224b46';pen.fill();pen.strokeStyle='#9bb4bf';pen.lineWidth=4;pen.stroke()}
}
for(const r of allRamps)mapLine(r.points,'#8195a5',5)
for(const side of [-6,6]){
 const road=[]
 for(let i=0;i<=750;i++)road.push(beltPoint(i*beltLength(side)/750,side))
 mapLine(road,'#9aa9b0',9)
}
const mapLabels=[[-226,35,'WEST COTTAGES'],[0,-21,'DOWNTOWN'],[415,11,'LAKESIDE'],[-421,-58,'PINE RIDGE'],[0,-346,'BELTWAY']]
let gpsFolded=false,gpsWide=false,lastGPS=-1,gpsCar=null
function nextRoad(v){
 const b=v.belt
 let tip='',distance=0,icon='↑',points=[{x:v.x,z:v.z}]
 const append=(road,start=0,x=0,z=0,end=Infinity)=>{
  for(const p of road.points)if(p.s>start&&p.s<=end)points.push({x:p.x+x,z:p.z+z})
 }
 const linkEnd=l=>{
  if(wantsRamp(v)&&l.entrance)return 19
  if(v.goal==='lake'&&l.link.harborRoute)return l.link.points.find(p=>p.x>=355)?.s??Infinity
  if(v.goal==='country'&&routeTarget(l,'country'))return 0
  return Infinity
 }
 let lane=v.lane,after=false
 if(b){
  const r=b.ramp
  if(r){
   append(r,b.d);distance=r.length-b.d
   tip=r.on?'Merge onto highway':'Follow exit ramp';icon=r.on?'↖':'↗'
   if(!r.on){lane=r.dest;after=true}
  }else{
   const order=b.order,dir=Math.sign(b.r)
   const dest=order?.ramp||b.exit
   const off=order?Math.max(0,(order.due-now)*freewaySpeed):dest?Math.max(0,b.leave-b.mapS):Infinity
   const r=b.mapLane,start=b.mapS
   const span=dest?dir*wrappedGap(dest.s-laneDistance(start,r,dir*outerLane),beltLength(dir*outerLane)):Infinity
   const dist=span<0?span+beltLength(dir*outerLane):span
   for(let s=5;s<Math.min(dist,3400);s+=5){
    const p=beltPoint(start+dir*s,r)
    if(order){
     const dt=now+s/freewaySpeed-order.start
     const shift=(dir*outerLane-r)*(order.duration?laneShift(dt,order.duration):1)
     p.x+=Math.cos(p.yaw)*shift;p.z+=Math.sin(p.yaw)*shift
    }
    points.push(p)
   }
   if(dest){append(dest);lane=dest.dest;after=true}
   tip=b.retry?'Waiting for a gap':order&&now<order.start+order.duration?'Move to exit lane':off<Infinity?'Take highway exit':'Continue on highway'
   icon=dest?'↗':'↑';distance=off
  }
  if(!after)return {points,tip,icon,distance}
  if(v.goal==='exit')return {points,tip,icon,distance}
  points.push({x:lane.node.x,z:lane.node.z})
  lane=exitLane(lane,0)
  if(lane.link)append(lane.link,0,0,0,linkEnd(lane))
 }else if(v.path){
  append(v.path,v.s,lane.node.x,lane.node.z)
  lane=v.out;distance=v.path.length-v.s+(lane.link?.length??block)
  tip=v.shiftLane?'Change lanes':v.dir<0?'Turn left':v.dir?'Turn right':'Continue straight'
  icon=v.left?'↰':v.turn?'↱':'↑'
  if(lane.link)append(lane.link,0,0,0,linkEnd(lane))
 }else{
  distance=Math.max(0,-v.s)
  if(lane.link&&!v.fromRamp)append(lane.link,lane.link.length+v.s,0,0,linkEnd(lane))
 }
 const goal=v.goal,table=goal&&routeTable(goal)
 for(let j=0;j<40;j++){
  const step=table?.get(lane)
  const current=!j&&!after&&!v.path
  if(step&&!step.out&&!(current&&v.fromRamp)){
   if(lane.entrance&&wantsRamp(v)&&!(current&&lane.link.length+v.s>19.25)){
    append(lane.entrance)
    if(!tip){tip='Take entrance ramp';icon='↗';distance=Math.max(0,distance-lane.link.length+19)}
    break
   }
   if(!wantsRamp(v)){
    if(goal==='rail'){const [x,z]=lane.rail;points.push({x,z})}
    else if(goal!=='lake'&&goal!=='country')points.push(lane.node)
    if(goal==='lake'&&!tip)distance=Math.max(0,distance-lane.link.length+linkEnd(lane))
    if(!tip){tip='Approaching '+destinations[goal];if(goal==='rail')distance=Math.max(0,distance-16)}
    break
   }
  }
  if(!current&&!step){
   if(!tip)tip='Continue straight'
   break
  }
  const dir=current?v.dir:step.dir,shift=current?v.shiftLane:step.shift
  const path=current?plannedPath(v):step.path||(shift?shiftPaths[2*lane.h+lane.track]:pathFor(lane,dir))
  const out=current?plannedOut(v):step.out
  if(!tip){
   const left=shift?lane.track:dir<0
   tip=shift?'Keep '+(left?'left':'right'):dir?('Turn '+(left?'left':'right')):'Continue straight'
   if(lane.node.round)tip=dir<0?'Third exit':dir?'First exit':'Second exit'
   icon=lane.node.round?'↻':left?'↰':dir||shift?'↱':'↑'
  }
  points.push({x:lane.node.x+path.points[0].x,z:lane.node.z+path.points[0].z})
  append(path,0,lane.node.x,lane.node.z)
  if(out.link)append(out.link,0,0,0,linkEnd(out))
  if(!table){if(!out.link)points.push(out.node);break}
  lane=out
 }
 return {points,tip,icon,distance}
}
function showGPS(force=false){
 gps.hidden=mode<1||mode>4
 if(gps.hidden)return
 const v=cars[selected]
 if(gpsCar!==v){gpsCar=v;force=true;$('places').hidden=true;gpsWide=false}
 if(!force&&now>=lastGPS&&now-lastGPS<.065)return
 lastGPS=now
 $('gpsPane').hidden=gpsFolded;$('showGPS').hidden=!gpsFolded
 if(gpsFolded)return
 const {points,tip,icon,distance}=nextRoad(v)
 $('gpsIcon').textContent=icon
 $('gpsTip').textContent=tip
 $('gpsDist').textContent=Number.isFinite(distance)?(distance>999?(distance/1000).toFixed(1)+' km':Math.round(distance)+' m'):''
 $('gpsGoal').textContent=v.goal?destinations[v.goal]:v.reached?'Reached · '+destinations[v.reached]:'Choose destination'
 const c=mapPen,k=gpsWide?.212:.96
 const cx=gpsWide?0:v.x+Math.sin(v.yaw)*26,cz=gpsWide?0:v.z-Math.cos(v.yaw)*26
 const X=x=>144+(x-cx)*k,Y=z=>84+(z-cz)*k
 c.setTransform(2,0,0,2,0,0);c.fillStyle='#172f40';c.fillRect(0,0,288,168)
 c.drawImage(atlas,X(-640),Y(-420),1280*k,840*k)
 c.textAlign='center';c.font='bold 9px system-ui';c.fillStyle='#d6e5ed'
 for(const [x,z,name] of mapLabels)c.fillText(name,X(x),Y(z))
 c.beginPath();c.lineJoin=c.lineCap='round'
 for(const p of points)c.lineTo(X(p.x),Y(p.z))
 c.strokeStyle='#0a3956';c.lineWidth=7;c.stroke();c.strokeStyle='#39deff';c.lineWidth=4;c.stroke()
 if(v.goal){const end=points.at(-1);c.beginPath();c.arc(X(end.x),Y(end.z),5,0,PI*2);c.fillStyle='#ffca40';c.fill()}
 c.save();c.translate(X(v.x),Y(v.z));c.rotate(v.yaw)
 c.beginPath();c.moveTo(0,-11);c.lineTo(8,9);c.lineTo(0,6);c.lineTo(-8,9);c.closePath()
 c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.fillStyle='#1675ed';c.fill();c.restore()
 c.fillStyle='#fff';c.fillText('N',272,17)
}
function toggleGPS(){gpsFolded=!gpsFolded;showGPS(true)}
$('showGPS').onclick=$('hideGPS').onclick=toggleGPS
$('gpsZoom').onclick=()=>{gpsWide=!gpsWide;showGPS(true)}
$('gpsGoal').onclick=()=>{
 const menu=$('places')
 menu.hidden=!menu.hidden
 for(const btn of menu.children){
  const v=cars[selected]
  btn.disabled=btn.value==='merge'&&v.belt&&!v.belt.ramp
  btn.setAttribute('aria-pressed',btn.value===(v.goal||''))
 }
}
for(const [key,label] of Object.entries({...destinations,'':'Free roam'})){
 const btn=document.createElement('button')
 btn.value=key;btn.textContent=label
 btn.onclick=()=>{setDestination(cars[selected],key,now);$('places').hidden=true;showGPS(true)}
 $('places').append(btn)
}
