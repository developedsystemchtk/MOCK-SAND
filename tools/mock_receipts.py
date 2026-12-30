"""Thermal-style fuel receipts for the demo. Fictional station; watermarked so they cannot pass as real."""
import random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
F=lambda s,b=False: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSansMono{'-Bold' if b else ''}.ttf",s)
def make(name,no,time_,litres,odo,seed):
    r=random.Random(seed); W,H=560,1080
    p=Image.new('RGBA',(W,H),(251,250,245,255)); d=ImageDraw.Draw(p); y=36
    def c(t,s=22,b=False,g=38):
        nonlocal y; d.text((W/2,y),t,font=F(s,b),fill=(g,g,g),anchor='ma'); y+=s+12
    def row(a,v,s=22,b=False):
        nonlocal y; d.text((36,y),a,font=F(s,b),fill=(40,40,40)); d.text((W-36,y),v,font=F(s,b),fill=(40,40,40),anchor='ra'); y+=s+14
    def rule():
        nonlocal y; c('-'*38,20,g=110)
    c('DEMO ENERGY',38,True); c('Mock Service Station No. 000',20); c('123 Example Road, Chiang Mai',20); c('TAX ID 0-0000-00000-00-0',20); rule()
    c('RECEIPT / TAX INVOICE (ABB)',22,True); row('No.',no); row('Date','29/12/2026 '+time_); row('Pump / Nozzle','03 / 1'); rule()
    row('DIESEL B7',''); row(f'  {litres:.3f} L x {1000/litres:.2f}','1,000.00'); rule()
    row('TOTAL (THB)','1,000.00',30,True); row('VAT 7% included','65.42'); row('Before VAT','934.58'); row('Payment','FLEET CARD'); row('Card','**** **** **** 0000'); rule()
    row('Vehicle','DEMO-0000'); row('Odometer',odo); row('Attendant','DEMO STAFF'); rule()
    x=90
    while x<W-90:
        w=r.choice((2,3,5)); d.rectangle((x,y+8,x+w,y+78),fill=(30,30,30)); x+=w+r.choice((3,4,5))
    y+=92; c('* * SAMPLE DOCUMENT * *',24,True); c('Thank you',22)
    m=Image.new('RGBA',(W,H)); md=ImageDraw.Draw(m)
    for yy in (270,620,900): md.text((W/2,yy),'SAMPLE · MOCK',font=F(52,True),fill=(185,28,28,70),anchor='mm')
    p.alpha_composite(m.rotate(24)); d=ImageDraw.Draw(p)
    for x in range(0,W,20): d.polygon([(x,0),(x+10,9),(x+20,0)],fill=(0,0,0,0)); d.polygon([(x,H),(x+10,H-9),(x+20,H)],fill=(0,0,0,0))
    p=p.rotate(r.uniform(-2.5,2.5),expand=True,resample=Image.BICUBIC)
    bg=Image.new('RGBA',(p.width+120,p.height+100),(112,96,82,255))
    sh=Image.new('RGBA',bg.size); sh.paste((0,0,0,110),(70,62),p); bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12))); bg.alpha_composite(p,(60,50))
    noise=Image.effect_noise(bg.size,14).convert('RGBA')
    Image.blend(bg,noise,0.05).convert('RGB').save(f'assets/mock/{name}.jpg',quality=84)
make('fuel-out','DE000-0001542','08:14:22',24.096,'45,210',1)
make('fuel-return','DE000-0001587','15:47:05',23.541,'45,342',2)
