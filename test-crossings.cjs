const assert=require('node:assert/strict')
const html=require('fs').readFileSync('Button-Bay.html','utf8')
const PI=Math.PI,paints=[1,2,3,4,5,6,7,8],cars=[],lights=[],clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),wrap=x=>x-448*Math.floor((x+192)/448)
const code=html.slice(html.indexOf('function isCircle'),html.indexOf('const canvas='))+html.slice(html.indexOf('const circles='),html.indexOf('advance(0)'))
eval(code+`
const early={walk:0,bike:0,semi:0}
let min=Infinity
for(let i=0;i<1800;i++){
 advance(i/10)
 for(const n of nodes){
  const w=n.walker
  for(const v of n.crossing){
   const p=v.path
   if(v.s<1&&w.stage==='crossing'&&Number.isFinite(p.walkEnd[w.h])){
    assert(walkAlong(w)>=(v.semi?p.truckWalk:p.walkEnd)[w.h])
    early.walk++;if(v.semi)early.semi++
   }
   for(const b of n.riders){
    if(v.s<1&&Number.isFinite(p.bikeEnd[b.h])&&b.s>=p.bikeEnd[b.h])early.bike++
    const [dx,dz]=directions[b.h]
    const x=wrap(n.x+b.s*dx-cycleOffset*dz-v.x),z=wrap(n.z+b.s*dz+cycleOffset*dx-v.z)
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
    min=Math.min(min,Math.hypot(Math.max(0,Math.abs(x*c+z*s)-1.14),Math.max(0,Math.abs(z*c-x*s)-2.32)))
   }
  }
 }
}
console.log(early,min,cars.filter(v=>!v.trips).length,Math.min(...bikes.map(b=>b.trips)))
assert(early.walk&&early.bike&&early.semi)
assert(min>.5)
assert(bikes.every(b=>b.trips))
assert(cars.every(v=>v.trips))
`)
