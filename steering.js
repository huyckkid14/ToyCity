// Measure the change in road heading over the wheelbase, smoothing the
// entry and exit over several metres. Positive yaw is clockwise in the cab.
function wheelAngle(v){
 if(v.belt){
  const order=v.belt.order
  const p=order?.duration?clamp((now-order.start)/order.duration,0,1):0
  return -.32*Math.sign(v.belt.r)*(v.curve?1:0)-.45*Math.sin(2*PI*p)
 }
 const path=v.path
 if(!path)return 0
 const before=sample(path,v.s-2.25).yaw,after=sample(path,v.s+2.75).yaw
 const change=Math.atan2(Math.sin(after-before),Math.cos(after-before))
 return -1.25*Math.tanh(change*1.42)
}
function steeringWheel(c,angle){
 const x=-.38,y=1.228,cs=Math.cos(angle),sn=Math.sin(angle)
 for(let j=0;j<24;j++){
  const a=j*PI/12+angle
  box(j===6?lemon:ink,x+.31*Math.cos(a),y+.31*Math.sin(a),-.16,.09,.092,.081,0,0,a)
 }
 disc(ink,x,y,-.16,.26,.13,PI/2)
 disc(c,x,y,-.08,.151,.07,PI/2)
 box(ink,x+.168*sn,y-.168*cs,-.16,.06,.26,.065,0,0,angle)
 for(const side of [-1,1]){
  box(ink,x+side*.18*cs,y+side*.18*sn,-.16,.27,.055,.07,0,0,angle)
  const hx=x+side*.31*cs-.025*sn,hy=y+side*.31*sn+.025*cs
  const dx=hx-(x+side*.375),dy=hy-.82
  const len=Math.hypot(dx,dy)
  box(blue,hx-dx/2,hy-dy/2,.006,.136,len,.14,0,0,-Math.atan2(dx,dy))
  disc(lemon,hx,hy,-.1,.145,.16,PI/2)
 }
}
