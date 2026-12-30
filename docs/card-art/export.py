"""Finished pictures -> frontend/public/card-art. `python3 export.py <out dir> [prefix]`"""
import glob, os, sys
from PIL import Image
out=sys.argv[1]; pre=sys.argv[2] if len(sys.argv)>2 else "f_"; os.makedirs(out,exist_ok=True); total=0
for p in sorted(glob.glob(f"out/{pre}*.png")):
    im=Image.open(p).convert("RGB"); to=os.path.join(out,os.path.basename(p)[len(pre):-4].replace(".","-")+".webp")
    im.resize((552,773),Image.LANCZOS).save(to,"WEBP",quality=80,method=6); total+=os.path.getsize(to)
print(len(os.listdir(out)),"pictures",total//1024,"KB")
