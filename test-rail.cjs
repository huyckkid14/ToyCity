const assert=require('node:assert/strict')
const html=require('fs').readFileSync('Button-Bay.html','utf8')
const PI=Math.PI,paints=[1,2,3,4,5,6,7,8],cars=[],lights=[],clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),wrap=x=>x-448*Math.floor((x+192)/448)
const code=html.slice(html.indexOf('function isCircle'),html.indexOf('const canvas='))+html.slice(html.indexOf('const circles='),html.indexOf('advance(0)'))
eval(code+`
for(const site of railSites){
 const t=35+(site[2]-firstRail)/railSpeed
 const pose=trainPose(site[2])
 assert(Math.hypot(pose.x-site[0],pose.z-site[1])<.001)
 assert(!railClosed(site,t-30.01))
 assert(railClosed(site,t-29.99))
 assert(railClosed(site,t+passTime+4.99))
 assert(!railClosed(site,t+passTime+7.01))
 assert(railClosed(site,t+90))
}
let checks=0
for(let i=0;i<=1850;i++){
 const t=i/10
 advance(t)
 for(const l of lanes){
  if(!l.rail)continue
  const p=railPhase(l.rail,t)
  if(p>=passTime)continue
  checks++
  for(const v of l.queue){
   assert(v.s<=-24+.01||v.s>=(v.semi?-5.1:-11),'vehicle on track '+[t,l.node.x,v.id,v.s])
  }
 }
 for(const b of bikes)if(railLane(b.node,b.h)&&railPhase(railLane(b.node,b.h),t)<passTime)
  assert(b.s<=-38+.01||b.s>=-28,'bike on track')
}
console.log(checks,'crossing checks')
`)
