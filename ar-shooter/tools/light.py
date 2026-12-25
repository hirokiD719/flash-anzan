# town.py が焼いた光(.npy)を、ざらつきをならして world/*.webp にする。 python light.py 入力フォルダ 出力フォルダ 場所...
import sys,numpy as np,cv2,shutil,os
a,b=sys.argv[1:3]
for z in sys.argv[3:]:
    p=np.load(f'{a}/{z}.npy').astype(np.float32);m=(p[...,3]>.5).astype(np.float32);c=np.sqrt(np.clip(p[...,:3],0,4)/4)
    md=cv2.medianBlur((c*255).astype(np.uint8),5).astype(np.float32)/255;full=cv2.erode(m,np.ones((5,5),np.uint8))>.5;f=((c-md).max(2)>.07)&(md.sum(2)>0)|(np.abs(c-md).max(2)>.05)&full;c[f]=md[f]       # 光の粒を消す
    for _ in range(int(os.environ.get('N','2'))):       # 明るさの差が小さい所だけをならす
        o=np.zeros_like(c);w=np.zeros_like(m);g=c.mean(2)
        for dy in range(-2,3):
            for dx in range(-2,3):
                q=np.roll(c,(dy,dx),(0,1));k=np.roll(m,(dy,dx),(0,1))*np.exp(-((np.roll(g,(dy,dx),(0,1))-g)/.09)**2-(dx*dx+dy*dy)/5);o+=q*k[...,None];w+=k
        c=np.where((m*w)[...,None]>1e-4,o/np.maximum(w,1e-4)[...,None],c)
    for _ in range(4):       # 余白をうめる
        k=np.ones((3,3),np.float32);s=cv2.filter2D(c*m[...,None],-1,k);n=cv2.filter2D(m,-1,k);f=(m<.5)&(n>0);c[f]=s[f]/n[f][:,None];m[f]=1
    cv2.imwrite(f'{b}/{z}.webp',(np.clip(c,0,1)[...,::-1]*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82]);shutil.copy(f'{a}/{z}.bin',f'{b}/{z}.bin');print(z,os.path.getsize(f'{b}/{z}.webp'))
