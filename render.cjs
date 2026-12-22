const fs=require('fs'),{spawn}=require('child_process'),{chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
const tab=await browser.newPage()
tab.on('pageerror',console.error);tab.on('console',m=>console.log(m.text().slice(0,160)))
await tab.goto('file://'+__dirname+'/render-frame.html')
const order=[10,11,12,13,0,1,2,3,4,5,6,7,8,9,14,15,16,17]
for(const i of order){
 if(process.argv.includes("--hood")&&i<14)continue
 if(process.argv.includes("--intersections")&&(i<10||i>13))continue
 let name=i>=14?"hood-"+(i-13):i===9?'city':i>=10?'intersection-'+(i-9):['cockpit','overhead','chase'][Math.floor(i/3)]+'-'+(1+i%3)
 let enc
 if(process.argv.includes("all")){
 enc=spawn(process.env.FFMPEG||'ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','videos/'+name+'.mp4'],{stdio:['pipe','ignore','inherit']})
 }
 for(let f=0;f<(enc?288:1);f++){
 let buf=Buffer.from((await tab.evaluate(([i,f])=>shoot(i,f),[i,f])).split(',')[1],'base64')
 if(f===0)fs.writeFileSync('previews/'+name+'.jpg',buf)
 if(enc&&!enc.stdin.write(buf))await new Promise(r=>enc.stdin.once('drain',r))
 }
 if(enc){enc.stdin.end();await new Promise(r=>enc.on('close',r))}
 console.log(Date.now(),name)
}
}finally{await browser.close()}
})()
