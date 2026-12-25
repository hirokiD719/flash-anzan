# ドローン・ボス・ダンジョンの敵。使い方: python beast.py 名前 出力.bin
import sys;from sculpt import *
ID,OUT=sys.argv[1:3]
BN=[('body',(0,0,0),-1)]
def bone(n,p=(0,0,0),q=0):BN.append((n,tuple(float(x) for x in p),q));return len(BN)-1
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
NAVY,WHITE,GOLD,STEEL,CYAN,RED,DARK=(.12,.14,.24),(.96,.965,.985),(1,.78,.26),(.88,.92,.98),(.42,.95,1),(1,.16,.24),(.05,.055,.1);W1=(1,1,1);LESS=.72
X,Y,Z=p0=(lambda p:p[...,0]),(lambda p:p[...,1]),(lambda p:p[...,2])
def M(name,f,lo,hi,res,rgb,b=0,tris=1000,**k):add(name,mesh(f,lo,hi,res),rgb,b,tris=tris and int(tris*LESS),**k)       # LESS: 小さく映るので軽くする
INK=dict(ink=1);MET=dict(metal=1,rough=.22)
def shade(lo=-.9,hi=.9,k=.72):return lambda v:np.ones((len(v),3))*(k+(1-k)*sm(lo,hi,v[:,1]))[:,None]
def cyl(p,c,ax,R,h,r=.02):      # 角の丸い円柱
    q=p-V(*c);o=[i for i in range(3) if i!=ax];a=np.sqrt(q[...,o[0]]**2+q[...,o[1]]**2)-R+r;b=np.abs(q[...,ax])-h+r;return np.minimum(np.maximum(a,b),0)+np.sqrt(np.maximum(a,0)**2+np.maximum(b,0)**2)-r
def cone(p,a,b,ra,rb):return cap(p,a,b,ra,rb)
def patch(f,region,o=.01,th=.012,r=.008):return lambda p:smax(np.abs(f(p)-o)-th,region(p),r)
def cut(d,h,w=.012,dep=.016):return d+dep*np.exp(-(h/w)**2)          # 板のつぎ目
front=lambda p,z=0:z-p[...,2]
EYE=[(1,.66),(-1,.06),(-.86,-.5),(-.1,-.74),(.76,-.4)]
def eyepoly(p,cx,cy,s):return poly2(np.abs(p[...,0]),p[...,1],[(cx+a*s,cy+b*s) for a,b in EYE])
def led(f,cx,cy,s,box,b=0,o=.004,res=.014,z=0,th=.016):          # 光る目
    M('eye',patch(f,lambda p:np.maximum(eyepoly(p,cx,cy,s),front(p,z)),o,th,.006),*box,res,W1,b,700,glow=1,rough=.2)
def hit(f,x,y,z0=1.6,z1=-.4,o=0.):
    z=np.linspace(z0,z1,500,dtype=np.float32);q=np.stack([np.full(500,x),np.full(500,y),z],-1).astype(np.float32);d=f(q);return z[np.argmax(d<o)]
def live(f,cx,cy,s,box,b=0,iris=(1,.72,.1),o=.006,res=.0125,z=0,look=.0):        # 生きた目。白目・ひとみ・光
    e=lambda p:np.maximum(eyepoly(p,cx,cy,s),front(p,z));M('eye',patch(f,e,o,.02,.008),*box,res,W1,b,900,glow=1,rough=.25)
    ix,iy=cx-.12*s,cy-.12*s;r=lambda p,a,c:np.sqrt(((np.abs(p[...,0])-ix)/a)**2+((p[...,1]-iy)/c)**2)*a-a
    M('iris',patch(f,lambda p:np.maximum(np.maximum(r(p,.4*s,.5*s),e(p)+.012),front(p,z)),o+.01,.02,.004),*box,res*.8,iris,b,500,glow=.5,rough=.2)
    M('pupil',patch(f,lambda p:np.maximum(np.maximum(r(p,.15*s,.4*s),e(p)+.012),front(p,z)),o+.018,.02,.004),*box,res*.75,(.03,.02,.06),b,300,rough=.1)
    for k in(-1,1):x,y=ix*k+.13*s,iy+.24*s;g=V(x,y,hit(f,x,y)+o+.03);R=.1*s;M('glint',lambda p:ell(p,g,(R,R,R*.6)),g-R*1.6,g+R*1.6,R*.42,W1,b,None,glow=.7)
def brow(p,cx,cy,s,z,r):m=mir(p);return cap(m,(cx-1.05*s,cy+.22*s,z),(cx+1.1*s,cy+.86*s,z-.12*s),r,r*1.25)
def teeth(xs,y,zf,up,w,h,name='teeth',b=0,**k):        # 並んだ歯。up=1 で下向き
    vs=[(x,y(x) if callable(y) else y,zf(x),h*(1+.35*(i%3==1))) for i,x in enumerate(xs)]
    f=lambda p:union([lock(p,[(x,yy+up*h*.35,z),(x,yy,z+.01),(x,yy-up*q*.6,z+.012),(x,yy-up*q,z)],w,tip=.12,pw=1.8,n=6) for x,yy,z,q in vs],.002)
    a=np.array([(x,yy,z) for x,yy,z,q in vs]);M(name,f,a.min(0)-h*1.6-w,a.max(0)+h*1.6+w,w*.24,(1,.97,.88),b,140*len(vs),rough=.18,**k)
def bolt3(name,f,P,cx,cy,s,rgb,b=0,z=0,o=.004,pad=.05,mirror=False,k=1,**kw):
    zz=hit(f,cx,cy);M(name,patch(f,lambda p:np.maximum(mark(np.abs(p[...,0]) if mirror else p[...,0],p[...,1],P,cx,cy,s,k),front(p,z)),o,.016,.006),(-cx-s-pad if mirror else cx-s-pad,cy-s-pad,zz-.35),(cx+s+pad,cy+s+pad,zz+.15),max(.009,s*.06),rgb,b,420,**kw)
def fist(p,c,s,r=.2,k=1):         # にぎった手。s=左右
    q=(p-V(*c))*V(s,1,1)/r;d=ell(q,(0,0,0),(1,.92,.85))
    for i in range(4):d=smin(d,cap(q,(.62-.02*i,.55-i*.38,.35),(-.1,.55-i*.38,.95),.27,.24),.1)
    d=smin(d,cap(q,(-.75,-.1,.35),(-.15,.5,1.02),.28,.24),.12);return d*r
def cuffR(p,c,R,r,n=0):return tor(p,c,R,r)
def boot(p,x,y,z,s=1.):q=(mir(p)-V(x,y,z))/s;d=smin(ell(q,(0,.0,.12),(.17,.13,.22)),ell(q,(0,.05,-.08),(.14,.16,.15)),.08);return smax(d,-.09-q[...,1],.02)*s
def sole(p,x,y,z,s=1.):q=(mir(p)-V(x,y,z))/s;r=np.sqrt((q[...,0]/.19)**2+((q[...,2]-.04)/.31)**2);return smax((r-1)*.19,np.abs(q[...,1]+.115)-.045,.02)*s
def boots(x,y,z,s=1.,rgb=NAVY,srgb=WHITE,ink=0,b=0,**k):
    lo,hi=(-x-.26*s,y-.2*s,z-.36*s),(x+.26*s,y+.28*s,z+.42*s);M('boot',lambda p:boot(p,x,y,z,s),lo,hi,.016*s,rgb,b,1200,ink=ink,rough=.35);M('bsole',lambda p:sole(p,x,y,z,s),lo,hi,.016*s,srgb,b,700,rough=.6)
    M('bstrap',lambda p:smax(np.abs(boot(p,x,y,z,s)-.012)-.014,np.abs((p[...,2]-z)/s-.08-.3*((p[...,1]-y)/s-.05))-.035,.008),lo,hi,.0135*s,W1,b,700,ink=1,rough=.4)
def gloves(c,r=.2,rgb=WHITE,cuff=W1,ink=1,b0='hand',par=0,cr=None):
    for i,s in enumerate((1,-1)):
        cc=(c[0]*s,c[1],c[2]);b=bone(f'{b0}{i}',cc,par);M('glove',lambda p:fist(p,cc,s,r),V(*cc)-r*1.55,V(*cc)+r*1.7,r*.075,rgb,b,1300,rough=.5);k=V(cc[0],cc[1]-r*.98,cc[2]-r*.1);M('gcuff',lambda p:np.minimum(tor(p,k,r*.55,r*.24),tor(p,k-V(0,r*.36,0),r*.58,r*.15)),k-V(r,r*.7,r),k+V(r,r*.4,r),r*.08,cuff,b,500,ink=ink,rough=.4)
FAN=[]
def fan(x,y,z,r,tilt,ink=1,rgb=W1):           # プロペラ。tilt は beast.js の表と同じ
    i=len(FAN);FAN.append(1);c=V(x,y,z);b=bone(f'fan{i}',c);L=lambda p:rot(rot(p,c,0,.25),(0,0,0),2,tilt);R=r*1.22;lo,hi=c-V(R,.42*r+.1,R),c+V(R,.42*r+.1,R);ln2=lambda q:np.sqrt(q[...,0]**2+q[...,2]**2)
    def duct(p):q=L(p);a=ln2(q)-r*1.02;return cut(np.sqrt((np.maximum(np.abs(a)-.02*r,0))**2+(np.maximum(np.abs(q[...,1])-.13*r,0))**2)-.085*r,q[...,1],.012,.012)
    M(f'duct{i}',duct,lo,hi,r*.045,rgb,0,1300,ink=ink,rough=.22)
    M(f'strut{i}',lambda p:(lambda q:union([cap(q,(0,-.1*r,0),(math.sin(a)*r,-.08*r,math.cos(a)*r),.05*r) for a in(.5,2.6,4.7)]+[ell(q,(0,-.1*r,0),(.17*r,.16*r,.17*r))],.03*r))(L(p)),lo,hi,r*.045,NAVY,0,600,rough=.4)
    def bl(p):
        q=L(p);d=ell(q,(0,.06*r,0),(.13*r,.12*r,.13*r))
        for a in(0,2*math.pi/3,4*math.pi/3):
            C,S=math.cos(a),math.sin(a);u=q[...,0]*C+q[...,2]*S;w=-q[...,0]*S+q[...,2]*C;t=np.clip(u/r,0,1);g=.75-.45*t;yy=(q[...,1]-.04*r)*np.cos(g)+w*np.sin(g);ww=-(q[...,1]-.04*r)*np.sin(g)+w*np.cos(g);wd=r*(.12+.13*np.sin(np.pi*np.clip(t*.9+.12,0,1)));d=np.minimum(d,smax(smax(np.abs(yy)-.022*r,np.abs(ww)-wd,.02*r),np.maximum(-u,u-.88*r),.02*r)*.85)
        return d
    M(f'blade{i}',bl,lo,hi,r*.04,(.2,.23,.36),b,900,rough=.3)
def arm(name,pts,r,rgb=NAVY,b=0,k=.0,tris=700,res=.018,**kw):           # じゃばらの腕(左右)
    P=spline(pts,16)
    def f(p):
        m=mir(p);d=np.full(p.shape[:-1],9.,np.float32)
        for j in range(15):d=np.minimum(d,cap(m,P[j],P[j+1],r*(1+k*(j%2)),r*(1+k*((j+1)%2))))
        return d
    a=P.max(0)+r*1.4;lo=P.min(0)-r*1.4;M(name,f,(-a[0],lo[1],lo[2]),a,res,rgb,b,tris,**kw)
def gun(cx,cy,z0,z1,R,shell,ring,ink=0,rink=1,b=0):          # 左右のインク砲
    m=lambda p:mir(p)-V(cx,cy,0);ra=lambda q:np.sqrt(q[...,0]**2+q[...,1]**2);L=z1-z0;lo,hi=(-cx-R*1.7,cy-R*1.7,z0-.05),(cx+R*1.7,cy+R*1.7,z1+R*.5)
    def f(p):q=m(p);r=ra(q);t=(q[...,2]-z0)/L;pr=R*np.interp(t,[0,.06,.12,.5,.56,.62,1],[.72,.95,1,.96,.74,.8,.84]);d=smax(r-pr,np.maximum(z0-q[...,2],q[...,2]-z1),.02);return smax(d,-smax(r-R*.55,z1-L*.35-q[...,2],.01),.015)
    M('gun',f,lo,hi,R*.1,shell,b,1800,ink=ink,rough=.3,metal=0)
    M('gring',lambda p:(lambda q:np.minimum(smax(np.abs(ra(q)-R*.86)-R*.2,np.abs(q[...,2]-z1+.01)-R*.2,.02),smax(np.abs(ra(q)-R*.95)-R*.12,np.abs(q[...,2]-z0-L*.2)-R*.1,.01)))(m(p)),lo,hi,R*.1,ring,b,1300,ink=rink,rough=.25);M('gmuz',lambda p:(lambda q:smax(ra(q)-R*.56,np.abs(q[...,2]-z1+L*.12)-.015,.006))(m(p)),lo,hi,R*.1,W1,b,300,glow=.82)
import os
for F in('zoo.py','guns.py','goods.py','pupil.py','park3.py'):exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),F)).read(),F,'exec'))
globals()['Z_'+ID]();log(ID,len(parts));finish(OUT,BN,.4)
