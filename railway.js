// Tangent straights and quarter circles, measured along the rail centerline.
// Crossing offsets are local to each straight, before rounding its corners.
const radius=12,arc=PI*radius/2,railSites=[],railLegs=[]
const route=[
 [-160,96,[32,96,160,224,288]],
 [160,96,[32,96,160,224]],
 [160,-160,[32,96,160,224,288]],
 [-160,-160,[32]],
 [-160,-96,[32,96,139]],
 [-544,-96,[]],
 [-544,-32,[245,288,352]],
 [-160,-32,[32,96]]
]
let circuit=0
for(let i=0;i<route.length;i++){
 const [x,z,sites]=route[i], [bx,bz]=route[(i+1)%route.length], [cx,cz]=route[(i+2)%route.length]
 const length=Math.hypot(bx-x,bz-z),dx=(bx-x)/length,dz=(bz-z)/length
 const turn=Math.sign(dx*(cz-bz)-dz*(cx-bx))
 const leg={x,z,dx,dz,length,turn,start:circuit,angle:Math.atan2(dz,dx)}
 railLegs.push(leg)
 for(const d of sites)railSites.push([x+dx*d,z+dz*d,circuit+d-radius,leg.angle])
 circuit+=length-2*radius+arc
}
const railSpeed=12.57,railPeriod=circuit/railSpeed,warningStart=railPeriod-30
const trainLength=48,railWidth=10,passTime=(trainLength+2*railWidth)/railSpeed
const firstRail=railSites[2][2]
function railHeight(x){return coastGrade*smooth(clamp((-x-276)/23,0,1))}
function trainPose(distance){
 const d=((distance%circuit)+circuit)%circuit
 let l=railLegs[0]
 for(const leg of railLegs)if(d>=leg.start)l=leg
 const u=d-l.start+radius
 const a=Math.max(0,(u-l.length+radius)/radius)
 const along=Math.min(u,l.length-radius)+radius*Math.sin(a),side=l.turn*radius*(1-Math.cos(a))
 const x=l.x+l.dx*along-l.dz*side,z=l.z+l.dz*along+l.dx*side
 const pitch=Math.atan2(railHeight(x+3*l.dx)-railHeight(x-3*l.dx),6)
 return {x,z,y:railHeight(x),yaw:l.angle+l.turn*a,pitch}
}
function railPhase(site,t){
 const elapsed=t-35-(site[2]-firstRail)/railSpeed
 return elapsed-railPeriod*Math.floor(elapsed/railPeriod)
}
function railClosed(site,t){
 const p=railPhase(site,t)
 return p>=warningStart||p<passTime+7
}
function railLane(n,h){
 const [dx,dz]=directions[h]
 return railSites.find(([x,z])=>x-n.x+32*dx===0&&z-n.z+32*dz===0)
}
function gateRoom(v,leader,t){
 const link=v.lane.link
 if(link?.gate&&v.s<=link.stopAt&&railClosed(link.gate,t))return link.stopAt-v.s
 if(!v.lane.rail||v.s> -24)return Infinity
 // Reserve enough space beyond the rails for the entire vehicle.
 const blocked=leader&&leader.s-gap*slots(leader)<(v.semi?-5:-10.5)
 return blocked||railClosed(v.lane.rail,t)?-24-v.s:Infinity
}
