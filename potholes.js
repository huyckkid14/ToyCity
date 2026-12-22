// Seeded separately so the road wear stays fixed without changing city colors.
const potholes=[]
for(const lane of lanes){
 const hash=Math.imul(lane.index+37,0x9e3779b1)>>>0
 if(lane.edge||hash%13!==0)continue
 const [fx,fz]=directions[lane.h]
 const r=inner+lane.track*laneWidth+((hash>>>9)&1?1:-1)
 const s=-11-(hash>>>12)%13
 const hole={x:(lane.node.x+fx*(s-stop)-fz*r),
             z:(lane.node.z+fz*(s-stop)+fx*r),
             s,h:lane.h,side:r>inner+lane.track*laneWidth?1:-1,hits:[],size:1.16+((hash>>>6)%6)*.075}
 lane.hole=hole
 potholes.push(hole)
}
// Sample both tire contacts on the same raised surface as the street mesh.
// Keep suspension state in simulation time so changing cameras never resets it.
function suspension(v,dt){
 const active=!v.path&&v.lane.link?.harborRoute&&v.x>330
 if(!active){
  v.springs=null
  v.pitch=v.heave=0
  return
 }

 let d=Infinity
 for(const x of humps)if(Math.abs(v.x-x)<7){d=v.x-x;break}
 if(!Number.isFinite(d)){
  v.springs=null
  v.pitch=v.heave=0
  return
 }
 const axis=Math.sin(v.yaw)
 const axles=v.springs??=[{offset:1.4},{offset:-1.4}]
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps
 for(const a of axles){
  const contact=humpHeight(d+axis*a.offset)
  if(a.y===undefined){a.y=a.tire=contact;a.speed=0}
  for(let i=1;i<=steps;i++){
   const road=a.tire+(contact-a.tire)*i/steps
   a.speed+=h*(125*(road-a.y)-8*a.speed)
   a.y+=a.speed*h
  }
  a.tire=contact
  a.body=.35*contact+.65*a.y
 }
 v.pitch=Math.atan2(axles[0].body-axles[1].body,2.8)
 v.heave=(axles[0].body+axles[1].body)/2
}
function roadDip(v){
 if(v.deck)return v.deck+(v.heave||0)
 const hole=v.lane.hole
 if(v.path||!hole)return 0
 const d=Math.abs(v.s-hole.s)-1.4
 const u=Math.max(0,1-Math.abs(d)/(.7+hole.size*.45))
 const rebound=Math.max(0,1-Math.abs(d-1.24)/.82)
 return hole.size*(-.145*smooth(u)+.072*smooth(rebound)*Math.min(1,v.speed/6))
}
function roadWear(x,z,rx,rz){
 for(const h of potholes){
  const a=near(h.x,x),b=near(h.z,z),k=h.size
  if(Math.abs(a-x)>rx||Math.abs(b-z)>rz)continue
  base(a,0,b,h.h*PI/2)
  for(const hit of h.hits){
   const age=now-hit.time
   if(age<0||age>.68)continue
   for(let i=0;i<10;i++){
    const t=age/(.42+.06*(i%5))
    if(t>=1)continue
    const arc=4*t*(1-t),spread=hit.force*t
    const dx=h.side*(.18+spread*(1.15+.44*(i%4)))
    const dz=spread*(Math.sin(i*7.7)*2.15+.7)
    const size=(i%3?.19:.43)*(.5+.5*hit.force)*(1-t*t)
    box(i%3?0x958778:0xe5d4b8,dx,.09+arc*hit.force*(.6+i%4*.34),dz,size,size*.8,size,t*6,i+t*4)
   }
  }
  // Chipped rim, shadowed asphalt, gravel and a short crack.
  put(1,0xb5b3a5,0,.004,0,k,.014,k*1.25)
  put(1,0x11192a,0,.014,.02,k*.87,.012,k*1.09)
  put(1,0x242f40,.025,.023,.07,k*.7,.01,k*.84)
  disc(0x30394a,-k*.31,.016,-k*.33,.35*k,.018)
  disc(0xb5b3a5,k*.28,.03,k*.19,.13,.035)
  disc(0x626d7c,-k*.19,.03,-k*.26,.17,.04)
  box(0x283344,.12,.01,k*.69,.055,.015,.48,.3)
  box(0x283344,.115,.01,k*.69+.33,.045,.015,.29,-.52)
 }
 base()
}

// Tilt the assembled body around the axle midpoint in its own heading.
function pitchBody(v,x,z){
 const sn=Math.sin(v.yaw),cs=Math.cos(v.yaw)
 const rise=Math.sin(v.pitch),tilt=Math.cos(v.pitch)
 const pivot=v.deck+v.heave+.49
 for(let j=0;j<2;j++){
  const stream=parts[j],data=stream.data
  for(let i=v.pickStart[j]*12;i<stream.length;i+=12){
   const forward=(data[i]-x)*sn-(data[i+2]-z)*cs
   if(Math.abs(forward)>2.6)continue
   if(Math.abs(data[i+1]-pivot)<.001&&Math.abs(Math.abs(forward)-1.4)<.001){
    data[i+1]=v.deck+.49+v.springs[forward>0?0:1].tire
    continue
   }
   // Rotate around axle height, keeping the roof and bumpers rigid.
   const height=data[i+1]-pivot
   const shift=forward*(tilt-1)-height*rise
   data[i]+=sn*shift
   data[i+2]-=cs*shift
   data[i+1]=pivot+height*tilt+forward*rise
   data[i+10]+=v.pitch
  }
 }
}
