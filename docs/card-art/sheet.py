import sys; from PIL import Image
n=sys.argv[3:]; c=int(sys.argv[2]); w=int(1500/c)
I=[Image.open(f"out/{k}.png").convert("RGB") for k in n]; h=int(w*1.4); o=Image.new("RGB",(c*w,-(-len(I)//c)*h))
for i,x in enumerate(I): o.paste(x.resize((w-4,h-4)),((i%c)*w,(i//c)*h))
o.save(sys.argv[1])
