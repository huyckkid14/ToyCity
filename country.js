// Follow the route behind the hitch, even after the cab has entered the next street.
function trailerYaw(v){
 if(v.fromRamp&&!v.path)return v.yaw
 const path=v.belt?.ramp||v.path||v.lane.link
 if(!path)return v.yaw
 const s=v.belt?.ramp?v.belt.d:v.path?v.s:path.length+v.s
 if(s<.01)return v.yaw
 const cab=sample(path,s),rear=sample(path,s-7.65)
 const dx=cab.x-1.46*Math.sin(v.yaw)-rear.x
 const dz=cab.z+1.46*Math.cos(v.yaw)-rear.z
 return s<7.65?sample(path,s*.5).yaw:Math.atan2(dx,-dz)
}
// Each outbound lane feeds the next street along the coastal road.
// At the four corners the route follows the shoreline around the headland.
function countryLink(n,h,track,bike=false){
 const turn=track?1:-1,side=(h+turn+4)%4
 const [dx,dz]=directions[h],[tx,tz]=directions[side]
 const corner=atEdge(n,side)
 const dest=corner?n:network.get(keyAt(n.x+64*tx,n.z+64*tz))
 const heading=corner?(h+2+turn+4)%4:(h+2)%4
 const r=bike?8.35:inner+track*laneWidth
 const east=n.x===256&&h===1&&!track
 const harborRoute=east&&(n.z===0||n.z===64)
 const extension=east&&(n.z===192||n.z===-128)
 const coast=harborRoute||extension?249:43-turn*(bike?5.45:1.85)
 const path={points:[],length:0,node:dest,h:heading,harborRoute,extension}
 const local=(u,v)=>[n.x+dx*u+tx*v,n.z+dz*u+tz*v]
 const vertices=[local(stop,turn*r),local(coast,turn*r)]
 if(corner)vertices.push(local(coast,coast),local(turn*r,coast),local(turn*r,stop))
 else vertices.push(local(coast,64-turn*r),local(stop,64-turn*r))
 function add([x,z]){
  const prev=path.points.at(-1)
  if(prev)path.length+=Math.hypot(x-prev.x,z-prev.z)
  path.points.push({x,z,s:path.length})
 }
 add(vertices[0])
 for(let i=1;i<vertices.length-1;i++){
  const p=vertices[i]
  const inset=q=>p.map((v,k)=>v+Math.sign(q[k]-v)*(bike?4:7))
  const a=inset(vertices[i-1]),b=inset(vertices[i+1])
  for(let j=0;j<=18;j++){
   const t=j/18
   add(p.map((v,k)=>a[k]*(1-t)**2+2*t*(1-t)*v+t*t*b[k]))
  }
 }
 add(vertices.at(-1))
 if(harborRoute){
  const original=path.points
  path.points=[]
  path.length=0
  add([original[0].x,original[0].z])
  for(let i=1;i<original.length;i++){
   const a=original[i-1],b=original[i]
   if(Math.abs(b.x-a.x)>150){
    const dir=Math.sign(b.x-a.x)
    for(let x=dir>0?340:492;x>=340&&x<=492;x+=dir*2)add([x,a.z+lakeBend(x)])
   }
   add([b.x,b.z])
  }
 }
 for(const [i,p] of path.points.entries()){
  const a=path.points[Math.max(0,i-1)],b=path.points[Math.min(path.points.length-1,i+1)]
  p.yaw=Math.atan2(b.x-a.x,a.z-b.z)
 }
 // The two western causeways cross both directions of the coast road.
 if(h===3&&!corner){
  const gate=railSites.find(site=>site[0]===-299&&site[1]===(n.z+dest.z)/2)
  if(gate){
   const a=path.points.findIndex((p,i)=>i&&((p.z-gate[1])*(path.points[i-1].z-gate[1])<=0))
   const prev=path.points[a-1]
   path.gate=gate
   path.stopAt=prev.s+Math.abs(gate[1]-prev.z)-path.length-(bike?stop+6:9)
  }
 }
 return path
}
for(const n of nodes)for(let h=0;h<4;h++)if(atEdge(n,h)){
 for(const track of [0,1]){
  const link=countryLink(n,h,track),lane=link.node.incoming[2*link.h+track]
  lane.link=link
  n.incoming[2*h+track].coastExit=lane
 }
 n.incoming[2*h].bikeExit=countryLink(n,h,1,true)
}
