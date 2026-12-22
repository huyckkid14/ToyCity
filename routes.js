// Reverse lane graph. A route only changes a decision before entering a junction.
const destinations={
 merge:'Highway merge',exit:'Highway exit',lake:'Lakeside neighborhood',
 west:'West Cottages',city:'Downtown',country:'Country road',circle:'Roundabout',rail:'Rail crossing'
}
const routes=new Map()
for(const {on} of junctionRamps)on.source.entrance=on
for(const l of lanes)l.predecessors=[]
for(const l of lanes){
 const add=(out,dir,shift=false,path=null)=>{
  const cost=(out.link?.length??block)+31+(shift?25:dir?8:0)
  out.predecessors.push({l,dir,shift,out,cost,path})
 }
 add(exitLane(l,0),0)
 const turn=l.track?1:-1
 add(exitLane(l,turn),turn)
 if(!l.track&&!l.node.round&&rampLeftPaths[l.h]){
  const ramp=l.node.incoming[2*((l.h+3)%4)+1].coastExit
  if(ramp?.entrance)add(ramp,-1,false,rampLeftPaths[l.h])
 }
 if(!l.node.round&&!atEdge(l.node,l.h)){
  const straight=exitLane(l,0)
  add(straight.node.incoming[2*l.h+1-l.track],0,true)
 }
}
function routeTarget(l,goal){
 switch(goal){
  case 'merge':case 'exit':return !!l.entrance
  case 'lake':return !!l.link?.harborRoute
  case 'west':return l.node.x===-256&&Math.abs(l.node.z)<=64&&!l.edge
  case 'city':return !l.node.x&&!l.node.z
  case 'country':return l.edge&&!l.link.harborRoute&&!l.link.extension&&!l.entrance
  case 'circle':return l.node.round
  case 'rail':return !!l.rail
 }
}
function routeTable(goal){
 if(routes.has(goal))return routes.get(goal)
 const table=new Map(),open=[]
 for(const l of lanes)if(routeTarget(l,goal)){
  table.set(l,{cost:0});open.push(l)
 }
 while(open.length){
  const out=open.shift(),d=table.get(out).cost
  for(const step of out.predecessors){
   const cost=d+step.cost
   if(cost>=(table.get(step.l)?.cost??Infinity))continue
   table.set(step.l,{...step,cost})
   open.push(step.l)
  }
 }
 routes.set(goal,table)
 return table
}
function arrived(v){
 v.reached=v.goal;v.goal=null
}
function wantsRamp(v){return v.goal==='merge'||v.goal==='exit'}
function navigate(v){
 const l=v.lane
 if(!v.goal||v.belt||v.path||v.fromRamp)return
 const step=routeTable(v.goal).get(l)
 if(!step)return
 if(!step.out){
  if(v.goal==='country')arrived(v)
  return
 }
 v.rampTurn=step.path?step:null
 v.shiftLane=step.shift
 v.dir=step.dir;v.left=step.shift?!!l.track:step.dir<0;v.turn=step.shift||!!step.dir
}
function setDestination(v,goal,t){
 v.goal=goal||null;v.reached=null
 if(v.belt){
  const b=v.belt
  if(!goal){
   if(!b.order){pendingExits.delete(v);b.retry=0;b.requested=false}
  }else if(goal==='merge'&&!b.ramp)arrived(v)
  else if(b.order&&b.order.due-t>1)selectOffRamp(v,b.order,t)
  else if(goal!=='merge'&&!b.ramp?.on)requestExit(v,t)
 }else if(!v.path){
  plan(v,v.lane,!!v.fromRamp)
 }
}
function routeProgress(v){
 if(!v.goal||v.path||v.fromRamp||!routeTarget(v.lane,v.goal))return
 if(v.goal==='lake'&&v.x>355||v.goal==='rail'&&v.s>=-15||['circle','city','west'].includes(v.goal)&&v.s>=-2)arrived(v)
}

// Estimate the streets the driver will actually take. Ramp arrivals must
// continue straight through their first junction, just as in plan().
function streetSeconds(ramp,goal,due){
 if(!goal||goal==='exit'||goal==='merge')return 0
 const table=routeTable(goal)
 let lane=ramp.dest
 let elapsed=2*ramp.length/(freewaySpeed+10)+Math.max(0,64-stop-34.15)/10
 elapsed+=2*((ramp.car?1:0)+(ramp.waiting?.length||0))
 for(let j=0;j<=lanes.length;j++){
  const step=j?table.get(lane):{out:exitLane(lane,0),dir:0}
  if(!step?.out)break
  elapsed+=Math.min(6,load(lane)*1.25)
  if(!lane.node.round){
   const phase=(due+elapsed+(lane.h%2?half:0))%cycle
   const green=lane.h<2?yellow:lastYellow
   const wait=phase<green?0:cycle-phase
   // Exact timing becomes less reliable farther down the route.
   const predicted=1/(1+j*.35)
   elapsed+=predicted*wait+(1-predicted)*(cycle-green)**2/(2*cycle)
  }
  const path=step.path||(step.shift?shiftPaths[2*lane.h+lane.track]:pathFor(lane,step.dir))
  elapsed+=path.length/(lane.node.round||step.dir?7:10)
  lane=step.out
  if(goal==='country'&&routeTarget(lane,goal))break
  if(goal==='lake'&&lane.link?.harborRoute){
   elapsed+=(lane.link.points.find(p=>p.x>=355)?.s??lane.link.length)/7
   break
  }
  if(goal==='rail'&&lane.rail){elapsed+=(block-15)/10;break}
  const site=lane.rail||lane.link?.gate
  if(site){
   const phase=railPhase(site,due+elapsed+1)
   if(phase>=warningStart)elapsed+=railPeriod-phase+passTime+7
   else elapsed+=Math.max(0,passTime+7-phase)
  }
  elapsed+=(lane.link?.length??block)/10
 }
 return elapsed
}
function selectOffRamp(v,order,t,skip=false){
 const dir=Math.sign(v.belt.r),length=beltLength(dir*outerLane)
 const {start,duration,position,difference=0,coast=0}=order
 const here=position*dir+difference*duration*.5
 const lead=Math.max(8+duration*freewaySpeed,(t-start)*freewaySpeed+8-coast)
 const blocked=skip?order.ramp:null
 let best=Infinity
 for(const r of allRamps){
  if(r.on||Boolean(r.reverse)!==(dir<0)||r===blocked)continue
  const s=dir*r.s
  const distance=s+length*Math.ceil((here+lead-s)/length)-here
  let travel=distance/freewaySpeed
  if(coast)for(let i=0;i<8;i++)
   travel=(distance+coast*smooth(clamp((travel-duration)/5,0,1)))/freewaySpeed
  const due=start+travel
  const eta=due+streetSeconds(r,v.goal,due)
  if(eta<best){best=eta;order.ramp=r;order.due=due}
 }
}
