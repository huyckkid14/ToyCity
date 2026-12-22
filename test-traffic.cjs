const assert=require('node:assert/strict')
const html=require('fs').readFileSync(__dirname+'/Button-Bay.html','utf8')
const PI=Math.PI,paints=[1,2,3,4,5,6,7,8],cars=[],lights=[],clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),wrap=x=>x-448*Math.floor((x+192)/448)
const code=html.slice(html.indexOf('function isCircle'),html.indexOf('const canvas='))+html.slice(html.indexOf('const circles='),html.indexOf('advance(0)'))
eval(code+`
const n=network.get(keyAt(0,64))
// Isolate the green-light test from independent crosswalk and railway phases.
bikes.length=0
n.walker.ready=Infinity
for(const l of lanes){l.queue=[];l.rail=false}
function stage(h,track,dir){
 const l=n.incoming[2*h+track]
 const v={s:0,run:0,trips:0,speed:0,id:cars.length}
 plan(v,l);v.dir=dir;v.left=dir<0;v.turn=dir!==0;l.queue.push(v)
 return v
}
for(const time of [arrowDelay,secondArrow,half+arrowDelay,half+secondArrow]){
 const h=(time>=half?1:0)+(time%half>=secondArrow?2:0)
 const approach=stage(h,0,-1),straight=stage(h,1,0)
 const enemy=stage((h+2)%4,0,0)
 assert(!laneSignal(time-.01,h).arrow)
 assert(laneSignal(time,h).arrow)
 assert.equal(laneSignal(time,h).dot,3)
 assert.equal(laneSignal(time,(h+2)%4).dot,0)
 simulate(1/30,time)
 assert(approach.path&&straight.path)
 assert(!enemy.path)
 for(let i=1;i<30;i++)simulate(1/30,time+i/30)
 assert(approach.run>2&&straight.run>2)
 for(const l of lanes){l.queue=[];l.reserved=0}
 n.crossing.length=0
}
// Five cars already queued when the dot lights. None should stop again.
for(const h of [0,2,1,3]){
 const start=(h%2)*half+(h>=2?firstShared:0)
 const queue=Array.from({length:5},(_,i)=>{
  const v=stage(h,0,0);v.s=-i*gap;return v
 })
 for(let frame=0;frame<300;frame++){
  simulate(1/30,start+frame/30)
  for(let j=1;j<queue.length;j++){
   const v=queue[j],leader=queue[j-1]
   if(!leader.trips){
    const spacing=leader.run-v.run+gap
    assert(spacing>=7.5,'stopped traffic too close')
    if(v.speed>8)assert(spacing>=15,'moving traffic too close')
   }
  }
  for(const v of queue){
   if(v.speed>1)v.moved=true
   if(v.moved&&v.run<30)assert(v.speed>.1,'unexpected stop on green')
  }
 }
 assert(queue.every(v=>v.run>30),'all five cars should pass the stop line')
 for(const l of lanes){l.queue=[];l.reserved=0}
 n.crossing.length=0
}
// This independent yielding scenario starts with an empty crosswalk.
Object.assign(n.walker,{stage:'waiting',progress:0,ready:20})
const left=stage(2,0,-1),opposite=stage(0,0,0)
simulate(1/30,10)
assert(!left.path&&opposite.path)
for(let i=1;i<180;i++)simulate(1/30,10+i/30)
assert(left.run>0)
console.log('Verified all four arrow transitions, forward movement and permissive yielding')
`)
