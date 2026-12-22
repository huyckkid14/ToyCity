const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2',{antialias:true}),PI=Math.PI
const plus=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=a=>mul(a,1/Math.hypot(...a)),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
function shader(type,src){
 let s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
}
const prog=gl.createProgram()
gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 center;
layout(location=3) in vec3 size;
layout(location=4) in vec3 color;
layout(location=5) in vec3 spin;
uniform vec3 eye,right,up,forward,focus;
uniform float zoom,pass;
out vec3 n,col,world,shadow;
vec2 rot(vec2 a,float t){return mat2(cos(t),sin(t),-sin(t),cos(t))*a;}
vec3 turn(vec3 a){a.xy=rot(a.xy,spin.z);a.yz=rot(a.yz,spin.y);a.xz=rot(a.xz,spin.x);return a;}
void main(){
 world=center+turn(p*size);n=turn(normal);col=color;
 vec3 r=world-focus;
 vec3 sun=normalize(vec3(-.65,1.,.43)),b=normalize(cross(vec3(0,1,0),sun));
 shadow=vec3(dot(r,b)/83.,dot(r,cross(sun,b))/83.,-dot(r,sun)/190.);
 vec3 d=world-eye;float z=dot(d,forward);
 gl_Position=pass>0.?vec4(shadow,1):vec4(dot(d,right)*zoom*.5625,dot(d,up)*zoom,z*1.0002-.12,z);
}`))
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
in vec3 n,col,world,shadow;
uniform highp sampler2DShadow depthMap;
uniform vec3 eye;
uniform float pass;
out vec4 frag;
void main(){
 if(pass>0.){frag=vec4(1);return;}
 vec3 L=normalize(vec3(-.65,1.,.43)),N=normalize(n),V=normalize(eye-world);
 vec3 uv=shadow*.5+.5;
 float light=1.;
 if(max(abs(shadow.x),abs(shadow.y))<.996){
 light=texture(depthMap,vec3(uv.xy,uv.z-.00032));
 }
 float diffuse=max(dot(N,L),0.);
 float glint=pow(max(0.,dot(N,normalize(L+V))),38.);
 vec3 c=col*(vec3(.61,.66,.76)+.1*N.y+vec3(.49,.44,.35)*diffuse*light)+.19*glint*light;
 c+=.042*pow(1.-max(dot(N,V),0.),3.);
 float haze=eye.y>100.?0.:smoothstep(50.,260.,distance(eye,world));
 frag=vec4(mix(c,vec3(.73,.89,.96),haze*.92),1.);
}`))
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog)
const loc=name=>gl.getUniformLocation(prog,name),vec=(name,a)=>gl.uniform3fv(loc(name),a),num=(name,v)=>gl.uniform1f(loc(name),v)
const maps=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,maps)
gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,4096,4096)
for(let [k,v] of [[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)
const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,maps,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
gl.enable(gl.DEPTH_TEST);gl.clearColor(.63,.86,.97,1)
function geometry(round){
 let d=[]
 function quad(a,b,c,e,n){for(let p of [a,b,c,a,c,e])d.push(...p,...n)}
 if(round){
 for(let i=0;i<16;i++){
 let a=i*PI/8,b=a+PI/8,P=(t,y)=>[.5*Math.cos(t),y,.5*Math.sin(t)]
 quad(P(a,-.5),P(b,-.5),P(b,.5),P(a,.5),mul(P(a+PI/16,0),2))
 for(let s of [-1,1])quad(P(a,s*.5),P(b,s*.5),[0,s*.5,0],[0,s*.5,0],[0,s,0])
 }
 }else{
 for(let j=0;j<3;j++)for(let s of [-1,1]){
 let q=(x,y,z)=>j===0?[z,x,y]:j===1?[y,z,x]:[x,y,z]
 let p=(x,y)=>q(x*.47,y*.47,s*.5)
 quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),q(0,0,s))
 for(let t of [-1,1]){
 quad(p(t,-1),p(t,1),q(t*.5,.47,s*.47),q(t*.5,-.47,s*.47),unit(q(t,0,s)))
 for(let u of [-1,1])quad(p(t,u),q(t*.5,u*.47,s*.47),q(t*.47,u*.5,s*.47),p(t,u),unit(q(t,u,s)))
 }
 }
 }
 return new Float32Array(d)
}
const shapes=[geometry(false),geometry(true)]
function batch(data,i){
 const vao=gl.createVertexArray();gl.bindVertexArray(vao)
 function upload(a,start,count){
 let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW)
 for(let l=0;l<count;l++){gl.enableVertexAttribArray(start+l);gl.vertexAttribPointer(start+l,3,gl.FLOAT,false,12*count,12*l);gl.vertexAttribDivisor(start+l,start?1:0)}
 return b
 }
 upload(shapes[i],0,2);let buf=upload(new Float32Array(data),2,4),n=data.length/12
 return arr=>{gl.bindVertexArray(vao);if(arr){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.DYNAMIC_DRAW);n=arr.length/12}
 gl.drawArraysInstanced(gl.TRIANGLES,0,shapes[i].length/6,n)}
}
let parts=[[],[]],origin=[0,0,0],angle=0
function base(x=0,y=0,z=0,a=0){origin=[x,y,z];angle=a}
function put(type,c,x,y,z,w,h,d,a=0,b=0,r=0){
 let co=Math.cos(angle),si=Math.sin(angle)
 parts[type].push(origin[0]+co*x-si*z,origin[1]+y,origin[2]+si*x+co*z,w,h,d,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,a+angle,b,r)
}
const box=(...a)=>put(0,...a),disc=(c,x,y,z,w,h,b=0,r=0)=>put(1,c,x,y,z,w,h,w,0,b,r)
const cream=0xfff1cd,white=0xfff9ec,navy=0x20344b,ink=0x192638,glass=0x286080,red=0xf24438,lemon=0xffc52c,mint=0x3ed4ae,blue=0x318bea,rose=0xfd7792,orange=0xff8634,green=0x57b85a
let state=57
const rng=()=>((state=state*16807%2147483647)/2147483647),pick=a=>a[Math.floor(rng()*a.length)]
const paints=[red,lemon,mint,blue,rose,orange,cream,0x9b76d6]
function tree(x,z){
 disc(0x905340,x,1.45,z,.52,2.9)
 let c=pick([0x39a863,0x64c84f,0x99cf40])
 for(let j=0;j<3;j++)disc(c,x,2.6+j*.9,z,3.1-.72*j,1.24)
 disc(c,x,5,z,.83,.25)
}
box(0x505e72,0,-.28,0,700,.55,700)
for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
 let X=64*i,Z=64*j
 base(X,0,Z)
 box(0xc9c9b9,32,.1,32,47.8,.22,47.8);box(0x96cf63,32,.22,32,39,.12,39)
 for(let s of [-1,1]){
 for(let l=13;l<54;l+=5){box(cream,3.84*s,.014,l,.14,.025,2.45);box(cream,l,.014,3.84*s,2.45,.025,.14)}
 for(let l=-6.6;l<=6.7;l+=1.1){box(white,l,.018,9.4*s,.62,.03,2.6);box(white,9.4*s,.018,l,2.6,.03,.62)}
 box(lemon,.13*s,.016,32,.1,.025,41);box(lemon,32,.016,.13*s,41,.025,.1)
 }
 for(let a of [0,1,2,3]){
 let dx=[1,1,-1,-1][a],dz=[1,-1,-1,1][a]
 let x=32+10*dx,z=32+10*dz,H=3+Math.floor(rng()*6),wall=pick([0xffab66,0xfa7463,0x47bcbc,0xffd569,0x739de1,0xe488aa,0xa994de])
 if((i*7+j*3+a)%11===0){
 for(let l=-1;l<2;l++)tree(x+l*5,z+3)
 disc(white,x,.5,z-3,8,.7);disc(0x50cdec,x,.88,z-3,7,.18);disc(cream,x,1.5,z-3,1.3,2)
 continue
 }
 box(wall,x,H*1.7+.32,z,17.5,H*3.4,17.5)
 for(let f=0;f<H;f++){
 let y=2+3.4*f
 box(cream,x,y+1.5,z,17.96,.34,17.96)
 for(let q=-6;q<=6;q+=3){
 let pane=rng()<.09?0xffe596:glass
 box(pane,x+dx*8.76,y,z+q,.23,2.1,2.2)
 box(pane,x+q,y,z+dz*8.76,2.2,2.1,.23)
 if(Math.abs(i)<=2&&Math.abs(j)<=2){
 box(0x80dbee,x+dx*8.9,y+.51,z+q,.08,.52,2)
 box(0x80dbee,x+q,y+.51,z+dz*8.9,2,.52,.08)
 }
 }
 }
 let roofY=H*3.4+.53
 box(wall,x,roofY,z,18.3,.62,18.3)
 for(let u of [-6,-2,2,6])for(let v of [-6,-2,2,6])disc(wall,x+u,roofY+.52,z+v,2.36,.5)
 let aw=pick([red,mint,blue,lemon])
 for(let l=-7;l<=7;l++){
 box(l%2?white:aw,x+dx*9.65,3,z+l,2.4,.55,1)
 box(l%2?white:aw,x+l,3,z+dz*9.65,1,.55,2.4)
 }
 }
 for(let l of [15,28,39,51]){tree(10.4,l);tree(53.5,l);tree(l,10.4);tree(l,53.5)}
 for(let s of [9,55])for(let t of [9,55]){
 disc(navy,s,2.7,t,.27,5.2);box(navy,s,4.85,t,1,2.8,1)
 for(let k=0;k<3;k++){disc([0x5a2736,0x6c5430,0x44ff91][k],s,5.68-k*.81,t+(t===9?-.52:.52),.63,.2,PI/2)
 disc([red,0x6c5430,0x265d52][k],s+(s===9?-.52:.52),5.68-k*.81,t,.63,.2,0,PI/2)}
 }
}
base()
for(let j=0;j<42;j++){
 let a=j*2.4
 for(let k=-1;k<=1;k++)box(white,178*Math.cos(a)+k*10,36+j%5*8,178*Math.sin(a),14,k?5:10,11)
}
const streets=parts.map(batch),moving=[batch([],0),batch([],1)]
function person(x,z,t,c,a){
 base(x,.22,z,a)
 let step=.45*Math.sin(t*6+x)
 for(let s of [-1,1]){
 box(navy,s*.165,.42,step*s*.28,.29,.75,.32,0,step*s)
 box(ink,s*.165,.15,step*s*.56-.06,.31,.23,.48)
 box(c,s*.45,1.11,-step*s*.27,.24,.69,.34,0,-step*s)
 disc(lemon,s*.45,.79,-step*s*.58,.26,.25)
 disc(ink,s*.13,1.79,-.306,.065,.056,PI/2)
 }
 box(c,0,1.12,0,.7,.78,.48);disc(lemon,0,1.74,0,.69,.6)
 disc(c,0,2.09,0,.77,.23);disc(c,0,2.23,0,.39,.13);box(c,0,2.02,-.37,.62,.1,.42)
}
function car(x,z,yaw,c,v,t,model,inside=false){
 base(x,0,z,yaw)
 let van=model===1
 box(ink,0,.47,0,2.1,.39,4.08)
 box(c,0,.88,0,2.28,.67,4.47)
 box(c,0,1.23,-1.55,2.16,.18,1.22)
 box(cream,0,.63,2.25,2.1,.19,.18)
 box(cream,0,.63,-2.25,2.1,.19,.18)
 box(lemon,0,.87,2.255,.65,.26,.09)
 box(navy,0,.94,-2.24,.82,.28,.09)
 if(!inside){
 box(glass,0,1.66,van?.48:.28,1.99,van?1.22:.96,van?3.1:2.43)
 box(c,0,van?2.34:2.17,van?.48:.28,2.12,.22,van?3.28:2.62)
 for(let s of [-1,1]){
 for(let k of [-1,1])box(c,s*.951,1.7,van?.48+k*1.48:.28+k*1.15,.14,van?1.23:.96,.17)
 box(c,s*1.01,1.67,.35,.1,1,.14)
 box(0x75d2e6,s*1.005,1.9,-.28,.03,.14,.93)
 for(let l of [-.35,.82])disc(c,s*.54,van?2.52:2.35,l,.52,.17)
 }
 box(0x76cde9,0,1.87,van?2.04:1.51,1.66,.16,.045)
 }else{
 box(navy,0,1.25,-.83,2.26,.48,.67);box(c,0,1.24,-.466,2.24,.17,.095)
 box(ink,-.37,1.53,-.57,.98,.36,.18)
 for(let s of [-1,1]){
 box(c,1.02*s,1.82,-.94,.17,1.15,.21,0,.21)
 box(navy,1.04*s,1.26,0,.19,.5,2.1)
 }
 box(navy,0,2.21,-.78,2.19,.14,.45)
 box(ink,.3,2.05,-.67,.62,.22,.08);box(0x8cd4e6,.3,2.05,-.615,.54,.15,.05)
 for(let j=0;j<2;j++){
 let u=-.59+j*.44
 disc(white,u,1.548,-.463,.35,.047,PI/2);disc(navy,u,1.548,-.43,.3,.036,PI/2)
 let a=.95+.24*Math.sin(t*1.6+j)
 box(orange,u-.061*Math.sin(a),1.548+.061*Math.cos(a),-.402,.024,.15,.018,0,0,a)
 }
 for(let j=0;j<24;j++){
 let a=j*PI/12
 box(j===6?lemon:ink,-.38+.31*Math.cos(a),1.228+.31*Math.sin(a),-.16,.09,.092,.081,0,0,a)
 }
 disc(ink,-.38,1.228,-.16,.26,.13,PI/2);disc(c,-.38,1.228,-.08,.151,.07,PI/2)
 for(let s of [-1,1]){
 box(ink,-.38+s*.18,1.228,-.16,.27,.055,.07)
 disc(lemon,-.38+s*.31,1.26,-.135,.136,.14,PI/2)
 box(blue,-.38+s*.345,1.13,-.038,.15,.33,.15,0,-.48)
 }
 }
 for(let s of [-1,1]){
 disc(white,s*.75,.96,-2.246,.41,.127,PI/2)
 box(0xe52639,s*.8,.97,2.249,.5,.28,.14)
 box(c,s*1.185,1.47,-.81,.34,.22,.25)
 for(let j of [-1,1]){
 let u=j*1.4
 disc(ink,s*1.055,.49,u,.98,.38,0,PI/2)
 disc(cream,s*1.263,.49,u,.59,.064,0,PI/2)
 disc(navy,s*1.31,.49,u,.28,.05,0,PI/2)
 box(c,s*1.34,.49,u,.03,.47,.082,0,-v*t/.49)
 }
 }
}
const ctx=document.createElement('canvas');ctx.width=1920;ctx.height=1080
const overlay=ctx.getContext('2d')
window.shoot=(i,f)=>{
 parts=[[],[]]
 let t=f/24,k=i%3,driver=i<3,top=i>=3&&i<6,aerial=i===9,cam=i>=10&&i<14,hood=i>=14,h=i-14
 let X=cam?(i%2?64:0):64*(k-1),Z=cam?(i>11?-64:0):0
 let lane=k===1?5.77:1.93,speed=[9,11,12][k],x=X+lane,z=Z+[52,77,60][k]-speed*t
 if(cam)z=Z+48-speed*t
 let color=[red,lemon,0x309dff][k]
 if(hood){
 X=[-128,0,64,-64][h];Z=[0,0,0,0][h]
 lane=[1.93,5.77,1.93,5.77][h];speed=[10,12,13,8][h]
 x=X+lane;z=[44,82,66,35][h]-speed*t
 color=[mint,orange,rose,blue][h]
 }
 car(x,z,0,color,speed,t,0,driver)
 if(hood){
 for(let side of [-1,1]){
 box(cream,side*.33,1.327,-1.55,.127,.018,1.08)
 disc(color,side*.76,1.357,-1.86,.245,.077)
 }
 }
 for(let q=-2;q<=2;q++){
 if(!aerial&&q!==0)continue
 for(let j=-10;j<=10;j++)for(let l=0;l<4;l++){
 let sign=l<2?1:-1,bx=X+q*64+[1.93,5.77,-1.93,-5.77][l]
 let same=q===0&&Math.abs(bx-x)<.5
 let v=same?speed:[7,8,9,11][l]
 let bz=same?z+26*j:Z+j*27+[50,66,-56,-74][l]-sign*v*t
 if((same&&!j)||Math.abs(bz-(cam||aerial?Z:z))>(aerial?128:104))continue
 car(bx,bz,sign===1?0:PI,paints[(l*3+j+q+24)%8],v,t,(l+j)%3===0?1:0)
 }
 }
 for(let j=-1;j<=1;j++)for(let side of [-1,1]){
 let zz=Z+j*64
 for(let l=0;l<5;l++){
 person(X+side*(9.2+l%2*2.44),zz+14+l*6+t*.89,t,paints[(l+j+4)%8],PI)
 }
 for(let l=0;l<3;l++)car(X+side*(14+l*7),zz-1.96*side,-side*PI/2,paints[(l*2+j+6)%8],0,0,l%2)
 }
 base()
 let eye,target,up=[0,1,0],zoom=1.86
 if(hood){
 let height=[1.91,1.87,1.94,1.89][h]+.004*Math.sin(t*10)
 eye=[x,height,z-1.13];target=[x,height-.11,z-2.13];zoom=[1.63,1.74,1.56,1.7][h]
 }else if(driver){eye=[x-.38,1.86+.006*Math.sin(t*8),z+.45];target=[x-.38,1.645,z-1];zoom=1.37}
 else if(top||aerial){
 eye=aerial?[0,154,20-3*t]:[x,[16,25,33][k],z-1.2];target=plus(eye,[0,-1,0]);up=[0,0,-1]
 }else if(cam){
 eye=[X+[10,-10,-10,10][i-10],[10,15,11,19][i-10],Z+[18,-17,19,-18][i-10]];target=[X,0,Z];zoom=1.42
 }else{
 eye=[x+[0,1.7,-2.4][k], [3.5,5.6,2.77][k],z+[9,11,8][k]];target=[x,1,z-3];zoom=1.71
 }
 let forward=unit(plus(target,mul(eye,-1))),right=unit(cross(forward,up))
 vec('eye',eye);vec('forward',forward);vec('right',right);vec('up',cross(right,forward));num('zoom',zoom)
 vec('focus',[X,0,cam||aerial?Z:z-10])
 for(let pass of [1,0]){
 gl.bindFramebuffer(gl.FRAMEBUFFER,pass?fb:null);gl.bindTexture(gl.TEXTURE_2D,pass?null:maps)
 gl.viewport(0,0,pass?4096:1920,pass?4096:1080);num('pass',pass)
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 streets.forEach(draw=>draw());moving.forEach((draw,j)=>draw(pass?parts[j]:null))
 }
 overlay.drawImage(canvas,0,0)
 if(cam){
 overlay.fillStyle='#15263dd9';overlay.beginPath();overlay.roundRect(44,44,409,62,16);overlay.fill()
 overlay.fillStyle='#ff5942';overlay.beginPath();overlay.arc(76,75,10,0,PI*2);overlay.fill()
 overlay.fillStyle='white';overlay.font='bold 28px monospace';overlay.fillText('CAM 0'+(i-9)+'   09:24:'+String(Math.floor(t)).padStart(2,'0'),103,85)
 }
 return ctx.toDataURL('image/jpeg',.95)
}
