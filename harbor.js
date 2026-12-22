function humpHeight(d){return Math.abs(d)>=1.25?0:.10*(1+Math.cos(PI*d/1.25))}
// Shared by the pavement and the vehicle routes. Flat at both bridge ends.
function lakeBend(x){
 if(x<=340||x>=492)return 0
 const a=(x-340)*PI/152
 return 12*Math.sin(2*a)*Math.sin(a)**2
}
const humps=[362,418,478]
function lakeHome(x,z,side,id){
 base(x,0,z,side===1?0:PI)
 const roof=[0x485775,0x984736,0x295e65,0x595268,0x986446][id%5]
 const wall=[0xffdfa6,0xfff4d9,0x9cc9ce,0xe8ab84,0xc2d697][id%5]
 const start=parts[0].length/12
 const h=id%3===1?5.9:3.4
 box(0xe1d6bf,5,.21,10,4.6,.1,12)
 box(cream,-1,.21,8,1.3,.1,8)
 box(wall,-1,h/2+.2,15,10,h,8)
 for(let k=0;k<6;k++)box(wall,-1,h+.4+k*.44,15,10-k*1.66,.45,8)
 for(const d of [-1,1]){
  box(roof,-1+d*2.65,h+1.82,15,6.15,.46,9.3,0,0,-d*.48)
  for(let y=2;y<h;y+=2.55){
   box(white,-1+d*3,y,10.94,2.36,1.86,.18)
   box(glass,-1+d*3,y,10.8,2,1.54,.13)
   box(cream,-1+d*3,y,10.7,.12,1.6,.1)
   box(glass,-1+d*5,y,15,.15,1.6,2.3)
  }
 }
 box(roof,-1,1.55,10.9,1.6,2.7,.38)
 box(white,-1,.4,10,3,.4,2)
 box(roof,-1,3.12,10,3.5,.25,2.5)
 for(const d of [-1,1])box(cream,-1+d*1.45,1.78,9.1,.18,2.65,.18)
 box(wall,5.6,1.72,15,4.8,3.1,6)
 box(roof,5.6,3.4,15,5.35,.38,6.7)
 box(white,5.6,1.55,11.9,4,2.6,.2)
 for(let k=0;k<3;k++)box(0xadbcc2,5.6,.9+k*.65,11.77,3.9,.08,.1)
 box(0xab6547,-4,h+2,16,1.1,3.6,1.2)
 box(navy,2,1,6.4,.14,1.6,.14)
 box(roof,2,1.7,6.4,.52,.5,.72)
 box(red,2.31,1.9,6.4,.09,.4,.23)
 frontDoor(start,x-side,z+side*10.52,-side,'Lakeside')
 tree(-6,8)
 box(0x33945c,-4,.65,10,3,.95,1)
 for(let k=0;k<4;k++)disc(k%2?rose:lemon,-5+k*.63,1.19,10,.44,.34)
 if(id%3===0)car(x+side*5,z+side*8.9,side===1?0:PI,paints[id%8],0,0,0,false,0,.27)
 base()
}
function harborGardens(){
 base()
 const paving=coastPaving
 box(0x43cacc,434,-1.38,0,217,.16,216)
 box(0x768b98,434,-.64,0,194,1.54,190)
 box(0x90cf68,434,.06,0,192,.19,188)
 for(const s of [-1,1]){
  box(cream,434,.26,s*94,194,.36,2)
  box(cream,434,.22,s*90,186,.12,3)
  box(cream,528,.24,s*46,2,.24,92)
  for(let i=0;i<16;i++)if(s*lakeBend(345+i*11)<3)tree(345+i*11,s*88)
  // Wooded shoreline and a small fishing pier.
  for(const [dx,dz,w] of [[-6,-6,25],[2,2,30],[8,9,20],[-3,12,13]]){
   for(const [c,y,pad] of [[0x58a964,.17,5],[0x57d7cd,.2,2],[0x2898bd,.23,0]])
    disc(c,420+dx,y,(32+dz)*s,w+pad,.028)
  }
  for(let i=0;i<22;i++){
   const a=i*2.4
   tree(420+Math.cos(a)*(20+i%4),(32+Math.sin(a)*(21+i%3))*s)
  }
  box(0xad7551,433,.42,s*32,12,.36,3)
  for(let i=0;i<6;i++)box(cream,428+i,.62,s*32,.1,.06,2.9)
  for(let i=0;i<7;i++)box(0x80e4e3,412+i%3*4,.26,s*(26+i*2),2,.04,.23)
  // Pocket groves on the quiet side of each pond.
  const grove=s>0?469:371
  for(let i=0;i<38;i++){
   const x=grove+16*Math.sin(i*2.4)*Math.sqrt(i/38)
   tree(x,s*32+lakeBend(x)+9*Math.cos(i*2.4)*Math.sqrt(i/38))
  }
  // Short courts end in circular turnarounds between the through streets.
  const cx=s>0?371:467,cz=32*s+lakeBend(cx)
  box(paving,cx,.12,cz-16*s,6,.14,32)
  disc(paving,cx,.12,cz,17,.14)
  disc(0x85ca60,cx,.25,cz,6,.26)
  tree(cx,cz)
  for(const d of [-1,1]){
   base(cx+d*13,0,cz)
   box(cream,0,.35,0,7,.48,4)
   for(let k=-2;k<=2;k++)tree(0,k*4)
   base()
  }
  for(const x of [345,391,448,494])for(let k=-2;k<=2;k++)tree(x,s*32+lakeBend(x)+k*4)
 }
 let id=0
 for(const z of [-64,0,64]){
  box(navy,325,-.32,z,33,.75,10)
  box(paving,319,.12,z,42,.14,8.6)
  for(const side of [-1,1]){
   box(cream,325,.62,z+side*4.68,30,.98,.4)
   for(let k=312;k<=338;k+=5)box(0x168481,k,.9,z+side*4.68,.55,1.45,.62)
  }
  for(let x=340;x<505;x+=3){
   const dz=lakeBend(x+3)-lakeBend(x),len=Math.hypot(3,dz)
   base(x+1.5,0,z+lakeBend(x)+dz/2,Math.atan2(dz,3))
   box(paving,0,.12,0,len+.34,.14,8.6)
   for(const d of [-1,1]){
    if(z===0&&Math.abs(x+1.5-(d>0?371:467))<4)continue
    if(x<498)box(0xe8dfc9,0,.19,d*4.89,len+.42,.1,1.24)
   }
  }
  for(const x of humps){
   base(x,0,z+lakeBend(x),Math.atan2(lakeBend(x+1)-lakeBend(x-1),2))
   for(let i=-5;i<=5;i++){
    const y=.19+humpHeight(i*.23)
    box(ink,i*.23,y-.11,0,.24,.22,7.9)
    for(let k=-2;k<=2;k++)box(lemon,i*.23,y+.009,k*1.55,.24,.02,.92)
   }
   for(const d of [-1,1]){
    box(navy,d*5,1.4,d*5.8,.14,2.5,.14)
    box(lemon,d*5,2.55,d*5.8,.12,1,1,0,PI/4)
    box(ink,d*5,2.53,d*5.8,.16,.16,.69)
    box(ink,d*5,2.67,d*5.8,.17,.17,.34)
   }
  }
  base()
  for(const side of [-1,1])for(const x of [353,371,389,451,469,487]){
   if(z===0&&Math.abs(x-(side>0?371:467))<9)continue
   lakeHome(x,z+lakeBend(x),side,id++)
  }
 }
 box(paving,505,.12,0,8.5,.14,130)
 for(const s of [-1,1]){
  disc(paving,502,.12,s*62,14,.14)
  for(let k=0;k<14;k++)tree(515+k%2*6,s*(4+k*6))
  for(let j=0;j<3;j++)box(0xb37646,537,.29,(16+j*21)*s,21,.52,4)
 }
 base()
}
harborGardens()
const harbor=parts.map(batch)
parts=[[],[]]
