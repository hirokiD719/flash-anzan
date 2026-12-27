# 撮った絵を1枚に並べる: python montage.py 名前 列数 b_l0 b_l1 … → out/名前.png
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'))
import sys; from PIL import Image
o,c,*n=sys.argv[1:]; c=int(c); I=[Image.open(x+'.png').convert('RGB') for x in n]; w,h=I[0].size; W=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for i,m in enumerate(I): W.paste(m,(i%c*w,i//c*h))
W.save(o+'.png')
