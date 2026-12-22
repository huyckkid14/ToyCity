from pathlib import Path
js=Path('toy.js').read_text().split('const ctx=')[0]
js=js.replace('4096','1280').replace('uniform float zoom,pass;', 'uniform float zoom,pass,aspect,shift;').replace('zoom*.5625','zoom/aspect').replace('world=center+turn(p*size);','world=center+turn(p*size);world.z+=shift;').replace('eye.y>100.?0.:','eye.y>30.?0.:')
js=js.replace('for(let i=-3;i<=3;i++)','const tiles=[],ground=parts.map(batch);parts=[[],[]];\nfor(let i=-3;i<=3;i++)').replace('\n}\nbase()\nfor(let j=0;j<42;j++){','\n tiles.push({x:X+32,z:Z+32,draw:parts.map(batch)});parts=[[],[]]\n}\nbase()\nfor(let j=0;j<42;j++){')
js=js[:js.index(' for(let k=0;k<3;k++){disc([0x5a2736')]+js[js.index('\n }',js.index('disc([red,0x6c5430')):]
js=js.replace('aspect,shift;', 'aspect,shift,shiftX;').replace('world.z+=shift;', 'world.z+=shift;world.x+=shiftX;')
js=js.replace('float haze=', 'if(distance(col,vec3(255.,155.,3.)/255.)<.002)c=vec3(1.45,.64,.025);float haze=')
js=js.replace('float haze=', 'if(distance(col,vec3(37.,255.,115.)/255.)<.002)c=vec3(.11,1.5,.42);float haze=')
# The junction mouth remains wide enough for the circulating lane.
js=js.replace('47.8,.22,47.8','45.4,.22,45.4').replace('l=-6.6;l<=6.7','l=-7.7;l<=7.8').replace('9.4*s','10.6*s').replace(',.025,41)',',.025,38.6)').replace(',41,.025,.1)',',38.6,.025,.1)')
js=js.replace('[9,55]','[10.2,53.8]').replace('10.4,l','11.6,l').replace('53.5,l','52.4,l').replace('l,10.4','l,11.6').replace('l,53.5','l,52.4')
# Omit each corner's signal pole when the adjoining crossing is a roundabout.
js=js[:js.index(' for(let s of [10.2,53.8]')]+js[js.index('\n tiles.push'):]
js=js.replace('for(let l=13;l<54;l+=5){box(cream,3.84*s,.014,l,.14,.025,2.45);box(cream,l,.014,3.84*s,2.45,.025,.14)}',"""
 for(let j of [0,1]){
  const slab=(m,u,v,w,h,d,y)=>box(m,j?v:u,y,j?u:v,j?d:w,h,j?w:d)
  slab(0x239978,8.35*s,32,2.34,.026,44,.015)
  for(let edge of [7.18,9.52])slab(white,edge*s,32,.1,.03,44,.032)
  for(let u of [1,3,5,7,9,55,57,59,61,63])slab(0x43c99b,8.35*s,u,1.8,.025,1.4,.019)
  slab(white,8.35*s,32,.13,.027,2.1,.043)
  for(let k of [-1,1])box(white,j?32+s*.8:8.35*s+k*.26,.044,j?8.35*s+k*.26:32-s*.8,.14,.03,.89,(j?PI/2:0)-s*k*.72)
  slab(white,6.89*s,32,.14,.03,40,.02)
  for(let d=14.5;d<=50;d+=5)slab(cream,3.45*s,d,.14,.025,2.45,.014)
 }""").replace('l=-7.7;l<=7.8','l=-6.05;l<=6.06')
# Keep video rendering separate from the interactive renderer.
js=js.replace('const loc=name=>gl.getUniformLocation(prog,name)', 'const locations={},loc=name=>locations[name]??(locations[name]=gl.getUniformLocation(prog,name))')
js=js.replace('function base(x=0,y=0,z=0,a=0){origin=[x,y,z];angle=a}', 'let co=1,si=0;function base(x=0,y=0,z=0,a=0){origin[0]=x;origin[1]=y;origin[2]=z;angle=a;co=Math.cos(a);si=Math.sin(a)}').replace(' let co=Math.cos(angle),si=Math.sin(angle)','')
js=js.replace('const box=(...a)=>put(0,...a)','const box=(c,x,y,z,w,h,d,a,b,r)=>put(0,c,x,y,z,w,h,d,a,b,r)')
js=js.replace('gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.DYNAMIC_DRAW);n=arr.length/12','if(arr.length>capacity){capacity=arr.data.length;gl.bufferData(gl.ARRAY_BUFFER,capacity*4,gl.DYNAMIC_DRAW)}if(arr.length)gl.bufferSubData(gl.ARRAY_BUFFER,0,arr.data,0,arr.length);n=arr.length/12')
js=js.replace('const streets=parts.map(batch),moving=[batch([],0),batch([],1)]',"""
const streets=parts.map(batch)
const overviewStreams=Array.from({length:3},()=>mapShapes.map((mesh,i)=>batch([],i,mesh)))
const streams=Array.from({length:3},()=>[batch([],0),batch([],1)])
let streamIndex=0
class InstanceStream {
 constructor(){this.data=new Float32Array(12*8192);this.length=0}
 push(a,b,c,d,e,f,g,h,i,j,k,l){
  const n=this.length
  if(n+12>this.data.length){
   const larger=new Float32Array(this.data.length*2);larger.set(this.data);this.data=larger
  }
  const v=this.data
  v[n]=a;v[n+1]=b;v[n+2]=c;v[n+3]=d;v[n+4]=e;v[n+5]=f
  v[n+6]=g;v[n+7]=h;v[n+8]=i;v[n+9]=j;v[n+10]=k;v[n+11]=l
  this.length=n+12
 }
}
const frameParts=[new InstanceStream(),new InstanceStream()]
""")
# The second triangle on every cylinder cap and bevel corner was degenerate.
js=js.replace('for(let p of [a,b,c,a,c,e])d.push(...p,...n)','d.push(...a,...n,...b,...n,...c,...n);if(e[0]!==a[0]||e[1]!==a[1]||e[2]!==a[2]){if(e[0]!==c[0]||e[1]!==c[1]||e[2]!==c[2])d.push(...a,...n,...c,...n,...e,...n)}')
# Replace only the interactive cockpit's fixed wheel.
start=js.index(' for(let j=0;j<24;j++){',js.index('function car('))
end=js.index('\n }\n for(let s of [-1,1]){\n disc(white,s*.75',start)
js=js[:start]+' steeringWheel(c,steer)'+js[end:]
js=js.replace('model,inside=false){','model,inside=false,steer=0){')+Path('steering.js').read_text()
js=js.replace("function person(x,z,t,c,a){\n base(x,.22,z,a)\n let step=.45*Math.sin(t*6+x)","function person(x,z,t,c,a,floor=.22,gait=null){\n base(x,floor,z,a)\n let step=.45*Math.sin(gait??(t*6+x))")
js=js.replace('[15,28,39,51]','[20,28,36,44]')
js=js.replace(' if(!inside){\n box(glass,0,1.66', ''' if(!inside && model===7)tractorCab(c)
 else if(!inside && model>=2 && model<=5)workBody(model,c)
 else if(!inside){
 if(model===6)taxiTrim()
 box(glass,0,1.66''')+Path('fleet.js').read_text()
js=js.replace('base(x,0,z,yaw)','base(x,dip,z,yaw)').replace('inside=false,steer=0)','inside=false,steer=0,dip=0)')
js=js.replace('out vec3 n,col,world,shadow;', 'flat out int piece; out vec3 n,col,world,shadow;').replace('world=center+', 'piece=gl_InstanceID;world=center+')
js=js.replace('in vec3 n,col,world,shadow;', 'flat in int piece; in vec3 n,col,world,shadow;').replace('if(pass>0.){frag=', '''if(pass<0.){
  frag=vec4(float(piece&255),float((piece>>8)&255),float(piece>>16),-pass-1.)/255.;
  return;
 }
 if(pass>0.){frag=''')
js=js.replace('z=32+10*dz','z=32+(j===1||j===-3?12.15:10)*dz').replace('[20,28,36,44]','[20,25,39,44]')
js=js.replace('let x=32+10*dx','let x=32+(i===2||i===-3?12.15:10)*dx')
js=js.replace(' if((i*7+j*3+a)%11===0){',''' if((i===2||i===-3)&&(j===1||j===-3)&&dx===(i===2?-1:1)&&dz===(j===1?-1:1)){tree(x,z);continue}
 if((i*7+j*3+a)%11===0){''')
js=js.replace('box(0x505e72,0,-.28,0,700,.55,700)',Path('coast.js').read_text())
js=js.replace('for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){','for(let i=-5;i<=4;i++)for(let j=-4;j<=3;j++){').replace(' tiles.push',' if(i===-5||j===-4||i===4||j===3)trimCoast(); tiles.push')
js=js.replace('z*1.0002-.12','z*1.00004-(eye.y>30.?12.:.12)')
js=js.replace('const tiles=[]',Path('homes.js').read_text()+'\nconst tiles=[]').replace(' for(let a of [0,1,2,3]){',' if(i<=-4||i>=3)housing(i,j);else for(let a of [0,1,2,3]){')
# Both western bends need the same setbacks as the original loop.
js=js.replace('z=32+(j===1||j===-3?12.15:10)', 'z=32+(j===1||j===-3||i===-3&&(j===-2||j===-1)?12.15:10)').replace(' if((i*7+j*3+a)%11===0){',' if(i===-3&&dx===-1&&((j===-2&&dz===-1)||(j===-1&&dz===1)))continue; if((i*7+j*3+a)%11===0){')
js=js.replace('const streets=parts.map(batch)', 'const streets=parts.map(batch);parts=[[],[]]')+'\n'+Path('harbor.js').read_text()
js+='\n'+Path('outskirts.js').read_text()
js=js.replace('function geometry(round){','function geometry(round,simple=false){').replace('for(let i=0;i<16;i++){\n let a=i*PI/8,b=a+PI/8','for(let i=0;i<(simple?8:16);i++){\n let a=i*PI/(simple?4:8),b=a+PI/(simple?4:8)').replace('q(x*.47,y*.47,s*.5)','q(x*(simple?.5:.47),y*(simple?.5:.47),s*.5)').replace(' for(let t of [-1,1]){\n quad',' if(simple)continue; for(let t of [-1,1]){\n quad')
js=js.replace('function batch(data,i){','function batch(data,i,mesh=shapes[i]){').replace('upload(shapes[i],','upload(mesh,').replace('shapes[i].length/6','mesh.length/6')
# Share the instance buffer between detailed visible meshes and simple shadow casters.
js=js.replace('return arr=>{gl.bindVertexArray(vao);', '''
 let caster
 if(!data.length&&mesh===shapes[i]){
  caster=gl.createVertexArray();gl.bindVertexArray(caster)
  upload(mapShapes[i],0,2)
  gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  for(let j=0;j<4;j++){
   gl.enableVertexAttribArray(2+j)
   gl.vertexAttribPointer(2+j,3,gl.FLOAT,false,48,j*12)
   gl.vertexAttribDivisor(2+j,1)
  }
 }
 return (arr,shadow=false)=>{
 const simple=shadow&&caster
 gl.bindVertexArray(simple||vao);
''').replace('mesh.length/6,n)', '(simple?mapShapes[i]:mesh).length/6,n)')
js=js.replace('parts.map(batch)','parts.map(staticBatch)').replace('const tiles=[]',Path('mapdetail.js').read_text()+'\nconst tiles=[]')
js=js.replace('if(max(abs(shadow.x)','if(eye.y<100.&&max(abs(shadow.x)')
js=js.replace('let buf=upload(', 'let capacity=0,buf=upload(')
js+='\n'+Path('backdrop.js').read_text()
viewer = (Path('viewer.template').read_text().replace('/*SCENE*/',js).replace('/*TRAIN*/',Path('train.js').read_text()).replace('/*PICKING*/',Path('picking.js').read_text()).replace('/*ROADWEAR*/',Path('potholes.js').read_text()+Path('riders.js').read_text()).replace('/*TRAFFIC*/',Path('traffic.js').read_text().replace('/*HIGHWAY*/',Path('highway.js').read_text()).replace('/*COUNTRY*/',Path('country.js').read_text()).replace('/*RAILWAY*/',Path('railway.js').read_text()).replace('/*WALKERS*/',Path('walkers.js').read_text().replace('/*BIKES*/',Path('bikes.js').read_text()))))
viewer=viewer.replace('/*GPS*/',Path('gps.js').read_text()).replace('/*ROUTES*/',Path('routes.js').read_text())
for name in ('Button-Bay.html', 'toy.html'):
    Path(name).write_text(viewer)
