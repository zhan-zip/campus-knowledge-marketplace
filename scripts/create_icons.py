from PIL import Image,ImageDraw
import os
os.makedirs('public/icons',exist_ok=True)
for size in (192,512):
 scale=size/100
 im=Image.new('RGBA',(size,size),(25,39,70,255))
 d=ImageDraw.Draw(im)
 d.rounded_rectangle((0,0,size-1,size-1),radius=int(25*scale),fill=(25,39,70,255))
 d.polygon([(19*scale,37*scale),(37*scale,31*scale),(50*scale,37*scale),(50*scale,74*scale),(35*scale,68*scale),(19*scale,73*scale)],fill=(244,246,255,255))
 d.polygon([(50*scale,37*scale),(63*scale,31*scale),(81*scale,37*scale),(81*scale,73*scale),(65*scale,68*scale),(50*scale,74*scale)],fill=(198,243,110,255))
 for y in (45,53,61):
  d.line((32*scale,y*scale,43*scale,(y+3)*scale),fill=(82,99,177,255),width=max(2,int(1.8*scale)))
  d.line((57*scale,(y+3)*scale,68*scale,y*scale),fill=(59,83,67,255),width=max(2,int(1.8*scale)))
 im.save('public/icons/icon-%d.png'%size,optimize=True)
 if size==512: im.save('public/icons/icon-512-maskable.png',optimize=True)
