const assert=require('node:assert/strict')
const html=require('fs').readFileSync(__dirname+'/toy.html','utf8')
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const code=html.slice(html.indexOf('let cadence='),html.indexOf('function resize()'))
for(const fps of [30,60,120]){
 const tick=new Function('clamp',code+';return pacedStep')(clamp)
 let displayed=0,elapsed=0,maxError=0
 for(let i=0;i<fps*40;i++){
  const dt=1/fps+(i%2?.001:-.001)+(i%fps===17?.012:0)
  const step=tick(dt)
  elapsed+=dt;displayed+=step
  if(i>fps)maxError=Math.max(maxError,Math.abs(step-1/fps))
 }
 console.log(fps,'Hz: worst step deviation (ms)',(1000*maxError).toFixed(2),'clock lag (ms)',((elapsed-displayed)*1000).toFixed(2))
 assert(maxError<.005)
 assert(Math.abs(elapsed-displayed)<.06)
}
