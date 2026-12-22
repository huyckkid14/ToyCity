// Reuse the static city color and depth between frames of a stationary map.
// The regular geometry pass still runs for picking, zoom and camera changes.
const backdrop=gl.createFramebuffer(),blit=gl.createProgram()
gl.attachShader(blit,shader(gl.VERTEX_SHADER,`
void main(){
 vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(corner*2.-1.,0.,1.);
}`))
gl.attachShader(blit,shader(gl.FRAGMENT_SHADER,`
uniform highp sampler2D paint;
uniform highp sampler2D depths;
out vec4 result;
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 result=texelFetch(paint,p,0);
 gl_FragDepth=texelFetch(depths,p,0).r;
}`))
gl.linkProgram(blit)
if(!gl.getProgramParameter(blit,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(blit))
gl.useProgram(blit)
gl.uniform1i(gl.getUniformLocation(blit,'paint'),1)
gl.uniform1i(gl.getUniformLocation(blit,'depths'),2)
gl.useProgram(prog)
let cachedX,cachedZ,cachedHeight,cacheWidth=0,cacheHeight=0,cacheOK=true
function prepareBackdrop(){
 if(cacheWidth===canvas.width&&cacheHeight===canvas.height)return
 cacheWidth=canvas.width;cacheHeight=canvas.height;cachedHeight=0
 gl.bindFramebuffer(gl.FRAMEBUFFER,backdrop)
 for(const [i,attachment,format] of [[1,gl.COLOR_ATTACHMENT0,gl.RGBA8],[2,gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]]){
  gl.activeTexture(gl.TEXTURE0+i)
  gl.deleteTexture(gl.getParameter(gl.TEXTURE_BINDING_2D))
  const tex=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texStorage2D(gl.TEXTURE_2D,1,format,cacheWidth,cacheHeight)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,tex,0)
 }
 cacheOK=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
 gl.activeTexture(gl.TEXTURE0)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
function copyBackdrop(){
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.useProgram(blit)
 gl.bindVertexArray(null)
 gl.depthFunc(gl.ALWAYS)
 gl.drawArrays(gl.TRIANGLES,0,3)
 gl.depthFunc(gl.LESS)
 gl.useProgram(prog)
}
