const assert=require('node:assert/strict')
const html=require('fs').readFileSync('Button-Bay.html','utf8')
const PI=Math.PI,paints=[1,2,3,4,5,6,7,8],cars=[],lights=[],clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),wrap=x=>x-448*Math.floor((x+192)/448)
const code=html.slice(html.indexOf('function isCircle'),html.indexOf('const canvas='))+html.slice(html.indexOf('const circles='),html.indexOf('advance(0)'))
eval(code+`
let count=0
for(const n of nodes)for(const l of n.incoming){
 const out=l.coastExit
 if(!out)continue
 const link=out.link
 const start=link.points[0],end=link.points.at(-1)
 const [dx,dz]=directions[l.h],r=inner+laneWidth*l.track
 assert(Math.hypot(start.x-n.x-dx*stop+dz*r,start.z-n.z-dz*stop-dx*r)<.01)
 const [fx,fz]=directions[out.h]
 assert(Math.hypot(end.x-out.node.x+fx*stop+fz*r,end.z-out.node.z+fz*stop-fx*r)<.01)
 for(const p of link.points)assert((link.harborRoute||link.extension?p.x<=505:Math.abs(p.x)<302)&&Math.abs(p.z)<238)
 // Check the outside rear corners throughout each right turn off the coastal road.
 if(l.track){
  const side=(l.h+1)%4
  const corner=atEdge(n,side)
  const [nx,nz]=directions[corner?side:l.h]
  for(let s=-36;s<=-10;s+=.1){
   const cab=sample(link,link.length+s)
   const yaw=trailerYaw({...cab,s,lane:out})
   for(const w of [-1.2,1.2]){
    const x=cab.x-1.46*Math.sin(cab.yaw)-6.55*Math.sin(yaw)+w*Math.cos(yaw)
    const z=cab.z+1.46*Math.cos(cab.yaw)+6.55*Math.cos(yaw)+w*Math.sin(yaw)
    assert((x-out.node.x)*nx+(z-out.node.z)*nz<43,'trailer crossed opposing lane')
   }
  }
 }
 count++
}
assert.equal(count,64)
const drives=lanes.filter(l=>l.link?.harborRoute)
assert.equal(drives.length,2)
assert.equal(lanes.filter(l=>l.link?.extension).length,2)
for(const lane of drives){
 assert(lane.queue.some(v=>v.x>337))
 assert(lane.link.points.some(p=>p.x>500))
}
let moving=0
for(let i=0;i<360;i++){
 advance(i/4)
 for(const l of lanes)if(l.link)for(const v of l.queue){
  if(v.s>=-18)continue
  assert(v.speed>.1,'vehicle stopped mid-route '+v.id+' at '+v.s)
  moving++
 }
}
assert(moving>1000)
console.log(moving,'moving vehicle samples')
console.log(count,'outer road connections verified')
`)
