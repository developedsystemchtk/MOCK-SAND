"""Flat line icons (Lucide, ISC licence) in place of the earlier illustrated artwork."""
import io,glob,os,cairosvg
from PIL import Image,ImageDraw,ImageFont
L=os.environ.get('LUCIDE','/tmp/node_modules/lucide-static/icons')
NAVY='#14235a'
def icon(name,px,color=NAVY):
    s=open(f'{L}/{name}.svg').read().replace('currentColor',color)
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=px,output_height=px))).convert('RGBA')
def tile(name,size,bg='#e8eefb',color=NAVY,full=False,ratio=.6):
    w,h=size; im=Image.new('RGBA',size,(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rectangle((0,0,w,h),fill=bg) if full else d.rounded_rectangle((0,0,w-1,h-1),min(w,h)//5,fill=bg)
    n=int(min(w,h)*ratio); g=icon(name,n,color); im.alpha_composite(g,((w-n)//2,(h-n)//2)); return im
def put(path,name,**kw):
    if not os.path.exists(path): return
    size=Image.open(path).size; im=tile(name,size,**kw)
    if path.endswith('.ico'): im.save(path,sizes=[(16,16),(32,32),(48,48)])
    else: im.save(path)
M=dict(alert='triangle-alert',ems='ambulance',fuel='fuel',inspect='clipboard-check',odometer='gauge',repair='wrench',
       report='file-text',route='route',schedule='calendar-days',settings='settings',swap='arrow-left-right',vehicle='car')
for k,v in M.items():
    for p in glob.glob(f'assets/sand/icons/{k}*'): put(p,v)
for k,v in dict(cheer='circle-check',idea='info',laptop='log-in',ok='inbox').items(): put(f'assets/sand/poses/{k}.webp',v)
for k,v in dict(alert='triangle-alert',loading='loader',wave='car').items():
    for p in (f'assets/sand/anim/{k}.webp',f'assets/sand/anim/{k}-still.webp'): put(p,v)
for p in glob.glob('assets/sand/app/*'): put(p,'car',bg=NAVY,color='#ffffff',full=True)
put('assets/sand-logo-icon.png','car',bg=NAVY,color='#ffffff')
put('assets/sand-mascot-run-static.png','car'); put('assets/sand-mascot-run.gif','car')
p='assets/sand/hero/hero-scene.webp'; w,h=Image.open(p).size
im=Image.new('RGBA',(w,h),NAVY); n=h//5
for i,v in enumerate(['car','clipboard-check','fuel','route','calendar-days']):
    im.alpha_composite(icon(v,n,'#ffffff'),(int(w*(i+.5)/5-n/2),(h-n)//2))
im.save(p)
