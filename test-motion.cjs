const assert=require('node:assert/strict')
const html=require('fs').readFileSync('Button-Bay.html','utf8')
const PI=Math.PI,paints=[1,2,3,4,5,6,7,8],cars=[],lights=[],clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),wrap=x=>x-448*Math.floor((x+192)/448)
const code=html.slice(html.indexOf('function isCircle'),html.indexOf('const canvas='))+html.slice(html.indexOf('const circles='),html.indexOf('advance(0)'))
eval(code+`
const prev=new Float64Array(cars.length)
let doubles=0,skips=0,short=0,samples=0
for(let i=1;i<=720;i++){
 const dt=1/60
 simulate(dt,(i-1)*dt)
 for(const v of cars){
  const distance=v.run-prev[v.id]
  prev[v.id]=v.run
  if(v.speed<1)continue
  samples++
  if(distance>10*dt+1e-8)doubles++
  if(distance<1e-9)skips++
  if(distance<v.speed*dt-1e-7)short++
 }
}
console.log({samples,doubles,skips,short})
assert.equal(doubles+skips+short,0)
`)
