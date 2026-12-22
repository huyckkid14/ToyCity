from pathlib import Path
import os,subprocess as sp,glob,time,shutil
from PIL import Image,ImageDraw
ff=os.getenv('FFMPEG') or shutil.which('ffmpeg') or 'ffmpeg'
names=[f'{kind}-{i}' for kind in ('cockpit','overhead','chase') for i in range(1,4)]+['city']+[f'intersection-{i}' for i in range(1,5)]
hoods=[f'hood-{i}' for i in range(1,5)]
names+=hoods
def ready(path):
 if not path.exists():return False
 with path.open('rb') as file:return b'moov' in file.read(128)
poster=Image.new('RGB',(1440,6*304),'#152339')
draw=ImageDraw.Draw(poster)
for i,name in enumerate(names):
 path=Path('videos',name+'.mp4')
 for j in range(480):
  if ready(path):break
  time.sleep(1)
 else:raise RuntimeError(name)
 decode=sp.run([ff,'-hide_banner','-xerror','-i',str(path),'-vf',r'select=eq(n\,0)+eq(n\,144)+eq(n\,287),scale=480:270','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'],capture_output=True,check=True)
 metadata=decode.stderr.decode()
 assert all(s in metadata for s in ['h264','1920x1080','24 fps','00:00:12.00']),metadata
 n=480*270*3
 assert len(decode.stdout)==3*n
 samples=[decode.stdout[k*n:(k+1)*n] for k in range(3)]
 assert len(set(samples))==3
 x,y=i%3*480,i//3*304
 poster.paste(Image.frombytes('RGB',(480,270),samples[1]),(x,y))
 draw.text((x+13,y+277),name.replace('-',' ').upper(),font_size=16,fill='#ffcd45')
 print(name,'verified',flush=True)
poster.save('Button-Bay.jpg',quality=93)
Path('order.txt').write_text(''.join('file videos/'+name+'.mp4\n' for name in names))
sp.run([ff,'-loglevel','error','-y','-f','concat','-safe','0','-i','order.txt','-c','copy','-movflags','+faststart','Button-Bay.mp4'],check=True)
summary=sp.run([ff,'-hide_banner','-i','Button-Bay.mp4'],capture_output=True).stderr.decode()
assert '00:03:36.00' in summary,summary
print('Verified 216 seconds')
Path('hoods.txt').write_text(''.join('file videos/'+name+'.mp4\n' for name in hoods))
sp.run([ff,'-loglevel','error','-y','-f','concat','-safe','0','-i','hoods.txt','-c','copy','-movflags','+faststart','Hood-Cameras.mp4'],check=True)
assert '00:00:48.00' in sp.run([ff,'-hide_banner','-i','Hood-Cameras.mp4'],capture_output=True).stderr.decode()
print('Verified 48 seconds')
