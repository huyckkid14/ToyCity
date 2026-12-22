// Replay the displayed frame at the pressed pixel, with depth testing intact.
// Static objects occlude vehicles. Moving pieces encode their instance index.
const pickBuffer=gl.createFramebuffer(),pixel=new Uint8Array(4)
gl.bindFramebuffer(gl.FRAMEBUFFER,pickBuffer)
for(const [attachment,format] of [[gl.COLOR_ATTACHMENT0,gl.RGBA8],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]]){
 const buffer=gl.createRenderbuffer()
 gl.bindRenderbuffer(gl.RENDERBUFFER,buffer)
 gl.renderbufferStorage(gl.RENDERBUFFER,format,1,1)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,buffer)
}
gl.bindFramebuffer(gl.FRAMEBUFFER,null)
let pickFrame=null
function pickVehicle(e){
 if(!pickFrame)return -1
 const rect=canvas.getBoundingClientRect()
 const x=Math.floor((e.clientX-rect.left)*canvas.width/rect.width)
 const y=canvas.height-1-Math.floor((e.clientY-rect.top)*canvas.height/rect.height)
 gl.bindFramebuffer(gl.FRAMEBUFFER,pickBuffer)
 gl.viewport(-x,-y,canvas.width,canvas.height)
 gl.disable(gl.DITHER)
 gl.clearBufferfv(gl.COLOR,0,new Float32Array(4))
 gl.clear(gl.DEPTH_BUFFER_BIT)
 pickingHomes=true
 pickFrame()
 pickingHomes=false
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
 gl.enable(gl.DITHER)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.viewport(0,0,canvas.width,canvas.height)
 const kind=pixel[3]-1,index=pixel[0]+256*pixel[1]+65536*pixel[2]
 if(kind>=2){
  const house=doorGroups[kind-2]?.find(h=>index>=h.start&&index<h.end)
  if(house)return cars.length+house.id
 }
 if(kind===0||kind===1)for(const v of cars){
  if(index>=v.pickStart[kind]&&index<v.pickEnd[kind])return v.id
 }
 return -1
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,px,pz,hit:pickVehicle(e),mode,moved:false}
}
canvas.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=5)drag.moved=true
 if(drag.moved&&!mode&&!drag.mode){
  startPan()
  px=mapLimit(drag.px-(e.clientX-drag.x)*units())
  pz=mapLimit(drag.pz-(e.clientY-drag.y)*units())
 }
}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{
 if(!drag||!e.isPrimary)return
 const press=drag
 drag=null
 if(press.mode!==mode||press.moved||press.hit<0||Math.hypot(e.clientX-press.x,e.clientY-press.y)>=5)return
 if(press.hit>=cars.length){
  doorIndex=press.hit-cars.length
  change(11)
  return
 }
 selected=press.hit
 change(mode>=1&&mode<=4?mode:2)
}
