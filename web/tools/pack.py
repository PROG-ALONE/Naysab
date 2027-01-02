"""يجمع لقطات كل شخصية في شريط واحد: صورة وقناع (أحمر للثوب، أخضر للبشرة). python tools/pack.py IN OUT"""
import sys,glob,os
from PIL import Image
I,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
for n in sorted({os.path.basename(f)[:-7] for f in glob.glob(I+'/*_00.png')}):
    a=Image.new('RGBA',(3360,350)); b=Image.new('RGB',(1680,175))
    for i in range(12):
        x=Image.open(f'{I}/{n}_{i:02d}.png').resize((280,350),Image.LANCZOS); a.paste(x,(i*280,0)); m=Image.open(f'{I}/{n}_{i:02d}_m.png').convert('RGBA'); k=Image.new('RGBA',m.size,(0,0,0,255)); k.alpha_composite(m); b.paste(k.convert('RGB').resize((140,175),Image.LANCZOS),(i*140,0))
    a.save(f'{O}/{n}.webp',quality=86,method=6); b.save(f'{O}/{n}-m.webp',quality=80,method=6)
