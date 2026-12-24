# インク大王を作る。形=距離の式→面、仕上げ(間引き・影の焼きこみ)=Blender。arg: 出力
# 使い方: pip install bpy scikit-image scipy → python king.py ../models/king.bin
import bpy,sys,os,time,json,struct,math
import numpy as np
from skimage.measure import marching_cubes
from mathutils import Vector
T0=time.time();log=lambda *a:print(round(time.time()-T0,1),*a,flush=True)
OUT=sys.argv[1]
V=lambda *a:np.array(a,np.float32)
ln=lambda p:np.sqrt((p*p).sum(-1))
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def ell(p,c,r):q=p-V(*c);k0=ln(q/V(*r));k1=ln(q/(V(*r)**2));return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,ra,rb=None):
    a,b=V(*a),V(*b);rb=ra if rb is None else rb;ba=b-a;h=np.clip(((p-a)@ba)/(ba@ba),0,1);return ln(p-a-h[...,None]*ba)-(ra+(rb-ra)*h)
def mir(p):q=p.copy();q[...,0]=np.abs(q[...,0]);return q
def poly2(x,y,pts):
    pts=np.array(pts,np.float32);d=np.full(x.shape,1e9,np.float32);s=np.ones(x.shape,np.float32);n=len(pts);j=n-1
    for i in range(n):
        ex,ey=pts[j]-pts[i];wx=x-pts[i,0];wy=y-pts[i,1];h=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);d=np.minimum(d,(wx-ex*h)**2+(wy-ey*h)**2)
        c1=y>=pts[i,1];c2=y<pts[j,1];c3=ex*wy>ey*wx;a=(c1&c2&c3)|(~c1&~c2&~c3);s=np.where(a,-s,s);j=i
    return s*np.sqrt(d)
def spline(P,n):
    P=[V(*p) for p in P];P=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]];out=[];m=len(P)-3
    for k in range(n):
        t=k/(n-1)*m;i=min(int(t),m-1);t-=i;a,b,c,d=P[i:i+4];out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(out)
def mesh(f,lo,hi,res):
    ax=[np.arange(lo[i],hi[i]+res,res,dtype=np.float32) for i in range(3)];G=np.empty([len(a) for a in ax],np.float32)
    for i in range(0,len(ax[0]),24):
        X=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1);G[i:i+24]=f(X)
    v,t,_,_=marching_cubes(G,0,spacing=(res,)*3);return v+V(*lo),t[:,::-1]
# ---- 足と腕の道すじ ----
CH=[]   # (点, 半径の始め, 終わり)
N=26
for i in range(8):
    a=(i+.5)/8*2*math.pi;fr=math.cos(a);k=[1.0,.92,1.06,.95,1.0,1.04,.9,1.03][i];side=1 if math.sin(a)>0 else -1;tw=side*(.32 if fr>0 else .2)
    pts=[]
    for r,y,b in[(.26,-.3,0),(.55,-.55,.0),(.8,-.86,.12),(1.02,-1.03,.4),(1.22,-.95,.72),(1.25,-.72,.95),(1.1,-.6,1.02),(1.0,-.71,.95),(1.05,-.8,.88)]:
        q=a+b*tw;R=r*k*(.82 if fr>.3 else .97 if fr>-.2 else .74);pts.append((math.sin(q)*R,y,math.cos(q)*R*.92))
    CH.append((spline(pts,N),.235,.04))
for s in(1,-1):CH.append((spline([(s*.5,-.2,.05),(s*.84,-.42,.24),(s*1.12,-.44,.42),(s*1.3,-.22,.5),(s*1.33,-.02,.52)],16),.19,.105))
def tube(p,c):
    pts,ra,rb=c;n=len(pts);d=np.full(p.shape[:-1],1e9,np.float32)
    for j in range(n-1):
        f=lambda t:ra+(rb-ra)*t**.85
        d=np.minimum(d,cap(p,pts[j],pts[j+1],f(j/(n-1)),f((j+1)/(n-1))))
    return d
def skull(p):
    m=mir(p);d=ell(p,(0,.2,-.02),(.84,.74,.76));d=smin(d,ell(p,(0,.5,-.3),(.66,.58,.6)),.25)
    d=smin(d,ell(m,(.4,-.16,.34),(.36,.32,.36)),.16);d=smin(d,ell(p,(0,-.4,.3),(.4,.2,.36)),.14);return d
def brow(p):m=mir(p);return cap(m,(.1,.27,.76),(.64,.53,.5),.1,.13)
EYE=[(.1,.09),(.36,.24),(.62,.36),(.66,.2),(.56,.03),(.36,-.05),(.18,-.02)]
def mouthS(p):
    x,y=p[...,0],p[...,1];u=np.abs(x);top=-.19+.24*u*u;bot=-.36+.62*u*u;c=(top+bot)/2;h=(top-bot)/2
    d=np.maximum(np.abs(y-c)-np.maximum(h,-.02),(u-.5))-.012;return np.maximum(d,.2-p[...,2])
def body0(p):
    d=smin(skull(p),brow(p),.07);d=smin(d,ell(mir(p),(.47,-.03,.62),(.2,.12,.14)),.1)      # ほお骨
    for j,c in enumerate(CH):d=smin(d,tube(p,c),.1 if j<8 else .12)
    return d
def body(p):
    d=body0(p);lip=np.abs(mouthS(p))-.03;d=smin(d,np.maximum(lip,np.abs(skull(p))-.022),.05);d=smax(d,-mouthS(p),.02)
    m=mir(p);w=ln((m-V(0,.98,0))*V(1,1.0,1));return d
def face_out(v,t,c):     # 面を c から見て外向きにそろえる
    a,b,d=v[t[:,0]],v[t[:,1]],v[t[:,2]];return t if (np.cross(b-a,d-a)*((a+b+d)/3-c)).sum()>0 else t[:,::-1]
parts=[]   # name, v, t, rgb fn, ink, metal, rough, glow, weight fn
def add(name,vt,rgb,ink=0,metal=0,rough=.5,glow=0,bone=None,tris=None,fix=True):
    if fix:vt=(vt[0],face_out(vt[0],vt[1],vt[0].mean(0)))
    parts.append(dict(name=name,v=vt[0],t=vt[1],rgb=rgb,ink=ink,metal=metal,rough=rough,glow=glow,bone=bone,tris=tris))
# ---- 骨 ----
BN=[('root',(0,0,0),-1),('head',(0,-.3,0),0),('crown',(0,.86,-.08),1)];CB=[]
for i,(pts,_,_) in enumerate(CH):
    n=5 if i<8 else 4;par=1;ids=[]
    for j in range(n):BN.append((f't{i}_{j}',tuple(pts[int(j/n*(len(pts)-1))]),par));par=len(BN)-1;ids.append(par)
    CB.append(ids)
for s,i in((1,8),(-1,9)):BN.append((f'hand{0 if s>0 else 1}',tuple(CH[i][0][-1]),CB[i][-1]))
HAND=[len(BN)-2,len(BN)-1];CAPE=[]
for k,x in enumerate((-.6,0,.6)):BN.append((f'cape{k}',(x,-.28,-.5),1));CAPE.append(len(BN)-1)
def chainW(v,i):
    pts,ra,rb=CH[i];n=len(CB[i]);best=np.full(len(v),1e9);T=np.zeros(len(v));m=len(pts)-1
    for j in range(m):
        a,b=pts[j],pts[j+1];ba=b-a;h=np.clip(((v-a)@ba)/(ba@ba),0,1);t=(j+h)/m;d=ln(v-a-h[:,None]*ba)-(ra+(rb-ra)*t**.85);q=d<best;best[q]=d[q];T[q]=t[q]
    return best,T
def chainBones(T,i,W,k):
    n=len(CB[i]);x=np.clip(T*n-.5,0,n-1);a=np.floor(x).astype(int);f=x-a;b=np.minimum(a+1,n-1);r=np.arange(len(T));ids=np.array(CB[i]);np.add.at(W,(r,ids[a]),k*(1-f));np.add.at(W,(r,ids[b]),k*f)
def bodyW(v):
    W=np.zeros((len(v),len(BN)));W[:,1]=np.exp(-np.maximum(0,skull(v))/.05)*1.0+1e-5
    for i in range(10):
        d,T=chainW(v,i);s=np.clip((T-.06)/.2,0,1);chainBones(T,i,W,np.exp(-np.maximum(0,d+.02)/.022)*s*s*(3-2*s)*1.6)
    return W
rigid=lambda b:(lambda v:np.eye(len(BN))[np.full(len(v),b)])
log('bones',len(BN))
# ---- 体 ----
lo,hi=(-1.62,-1.25,-1.45),(1.62,1.15,1.45)
bv=mesh(body,lo,hi,.024);log('body',len(bv[0]))
def bodyC(v):
    c=np.ones((len(v),3));y=v[:,1];g=np.clip((y+1.1)/1.9,0,1)[:,None];c*=.76+.24*g**.7                      # 下ほど濃い
    for i in range(10):
        d,T=chainW(v,i);k=(np.exp(-np.maximum(0,d)/.03)*np.clip((T-.45)/.5,0,1))[:,None]*(1 if i<8 else .0);c=c*(1-k)+c*V(.62,.55,.8)*k     # 足の先は濃い色
    return c
add('body',bv,bodyC,ink=1,rough=.3,bone=bodyW,tris=15000)
# 吸盤
def lathe(prof,n=14):
    v=[];t=[]
    for i in range(n):
        a=i/n*2*math.pi
        for r,z in prof:v.append((math.cos(a)*r,math.sin(a)*r,z))
    m=len(prof)
    for i in range(n):
        for j in range(m-1):a,b,c,d=i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+j+1,i*m+j+1;t+=[(a,b,c),(a,c,d)]
    return np.array(v,np.float32),np.array(t)
sv,st=lathe([(0,.02),(.45,.03),(.68,.32),(.98,.22),(1.05,-.3)],8)
VS=[];TS=[];off=0
for i in range(8):
    pts,ra,rb=CH[i];n=len(pts);out=V(pts[8][0],0,pts[8][2]);out/=ln(out)
    for q in range(9):
        t=.46+q*.058
        if t>.97:break
        x=t*(n-1);j=min(int(x),n-2);c=pts[j]+(pts[j+1]-pts[j])*(x-j);tan=pts[min(j+1,n-1)]-pts[max(j-1,0)];tan/=ln(tan)
        up=V(0,1,0);sd=np.cross(tan,up);sd/=max(ln(sd),1e-5);nrm=-np.cross(sd,tan);nrm/=ln(nrm)         # 外側（下を向いた面）
        r=(ra+(rb-ra)*t**.85)
        for s in(-1,1):
            dr=nrm*.86+sd*s*.5;dr/=ln(dr);z=dr;xx=np.cross(tan,z);xx/=ln(xx);yy=np.cross(z,xx);k=r*.42;VS.append(c+z*r*.96+(sv[:,0:1]*xx+sv[:,1:2]*yy+sv[:,2:3]*z)*k);TS.append(face_out(VS[-1],st,c)+off);off+=len(sv)
suck=(np.concatenate(VS),np.concatenate(TS))
def suckC(v):l=np.tile(np.concatenate([np.array([.5,.55,1,1,.85])]*8),len(v)//len(sv))[:,None];return np.clip(V(1,.9,.93)*l,0,1)
add('suck',suck,suckC,ink=.18,rough=.35,bone=bodyW,fix=False)
# ---- 顔 ----
def visor(p):
    x=np.abs(p[...,0]);y=p[...,1];b=poly2(x,y,[(-.1,.04),(0,.13),(.13,.16),(.4,.33),(.72,.47),(.86,.3),(.8,.02),(.58,-.12),(.32,-.15),(.13,-.09),(0,-.11),(-.1,-.1)])-.025
    return smax(np.maximum(b,.05-p[...,2]),np.abs(skull(p)-.0)-.03,.02)
add('visor',mesh(visor,(-.95,-.25,.0),(.95,.6,.95),.016),lambda v:np.tile(V(.075,.085,.16),(len(v),1)),rough=.28,bone=rigid(1),tris=2600)
def eye(p):x=np.abs(p[...,0]);b=poly2(x,p[...,1],EYE)+.012;return smax(np.maximum(b,.1-p[...,2]),np.abs(skull(p)-.02)-.035,.02)
add('eye',mesh(eye,(-.75,-.12,.3),(.75,.42,1),.013),lambda v:np.ones((len(v),3)),glow=1,rough=.3,bone=rigid(1),tris=1600)
def iris(k,o):
    def f(p):
        m=mir(p);x,y=m[...,0]-.335,m[...,1]-.1;b=np.sqrt((x/k[0])**2+(y/k[1])**2)*min(k)-min(k);e=poly2(m[...,0],m[...,1],EYE)+.022;return np.maximum(np.maximum(np.maximum(b,e),.1-p[...,2]),np.abs(skull(p)-.02)-o)
    return f
add('iris',mesh(iris((.1,.125),.043),(-.5,-.06,.5),(.5,.3,.95),.0095),lambda v:np.tile(V(1,.72,.1),(len(v),1)),glow=.5,rough=.2,bone=rigid(1),tris=700)
add('pupil',mesh(iris((.034,.1),.05),(-.42,-.06,.5),(.42,.25,.95),.0085),lambda v:np.tile(V(.03,.02,.06),(len(v),1)),rough=.1,bone=rigid(1),tris=360)
def spark(p):m=p-0;d=np.minimum(ln(p-V(.375,.155,.78)),ln(p-V(-.295,.155,.8)));return d
def glint(c):
    z=np.linspace(1,.4,240);q=np.stack([np.full(240,c[0]),np.full(240,c[1]),z],-1).astype(np.float32);s=skull(q);return V(c[0],c[1],z[np.argmax(s<.07)])
for c in((.385,.165),(-.285,.165)):
    g=glint(c);add('glint',mesh(lambda p,g=g:ell(p,g,(.026,.026,.014)),g-.045,g+.045,.009),lambda v:np.ones((len(v),3)),glow=.8,bone=rigid(1))
add('mouth',mesh(lambda p:np.maximum(mouthS(p)-.02,skull(p)+.075),(-.6,-.5,.15),(.6,.06,.95),.02),lambda v:np.tile(V(.22,.02,.09),(len(v),1)),rough=.6,bone=rigid(1),tris=700)
def face(x,y,o):
    z=np.linspace(1.1,.2,400);q=np.stack([np.full(400,x),np.full(400,y),z],-1).astype(np.float32);return z[np.argmax(skull(q)<o)]
tv,tt=lathe([(1,-.35),(1.05,0),(.95,.35),(.7,.7),(.38,.95),(.0,1.05)],10)
def teeth(gold):
    VS=[];TS=[];o=0
    for up,xs in((1,[-.4,-.28,-.155,-.04,.08,.2,.32,.43]),(-1,[-.33,-.2,-.08,.05,.17,.29])):
        for k,x in enumerate(xs):
            g=up>0 and k in(5,)
            if g!=gold:continue
            u=abs(x);y=(-.185+.24*u*u) if up>0 else (-.365+.62*u*u);z=face(x,y,-.045);big=(.135 if k in(1,6) else .1) if up>0 else .075;w=.052 if up>0 else .045
            VS.append(np.stack([tv[:,0]*w+x,y-up*tv[:,2]*big,tv[:,1]*w*.75+z],-1));TS.append(face_out(VS[-1],tt,V(x,y-up*big*.3,z))+o);o+=len(tv)
    return np.concatenate(VS),np.concatenate(TS)
add('teeth',teeth(False),lambda v:np.tile(V(1,.97,.88),(len(v),1)),rough=.18,bone=rigid(1),fix=False);add('tooth',teeth(True),lambda v:np.tile(V(1,.74,.16),(len(v),1)),metal=1,rough=.18,bone=rigid(1),fix=False)
# ---- 王冠 ----
ca,sa=math.cos(-.2),math.sin(-.2);cx,sx=math.cos(-.1),math.sin(-.1);C0=V(.06,.98,-.12)
Rz=np.array([[ca,-sa,0],[sa,ca,0],[0,0,1]],np.float32);Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]],np.float32);RC=Rz@Rx
def wc(v):return v@RC.T+C0
def ring2(p,R,h):return ln(p[...,[0,2]])-R,np.abs(p[...,1])-h
def crown(p):
    r=ln(p[...,[0,2]]);a=np.arctan2(p[...,0],p[...,2]);y=p[...,1];n=6;s=2*math.pi/n;f=np.abs((a+s/2)%s-s/2)/(s/2);R=.46+.12*np.clip(y/.45,-.3,1.2)**1
    top=.12+.36*np.clip(1-f*1.25,0,1)**1.35;w=np.abs(r-R)-.028;d=smax(smax(w,(y-top)*.62,.025),-.12-y,.02)
    for h,t in((-.1,.045),(.07,.032)):d=smin(d,np.sqrt((r-(.46+.12*h/.45)-.012)**2+(y-h)**2)-t,.02)
    for i in range(n):q=i*s;d=smin(d,ln(p-V(math.sin(q)*.585,.51,math.cos(q)*.585))-.062,.03)
    return d*.8
w=mesh(crown,(-.72,-.2,-.72),(.72,.62,.72),.017);add('crown',(wc(w[0]),w[1]),lambda v:np.tile(V(1,.79,.27),(len(v),1)),metal=1,rough=.2,bone=rigid(2),tris=4200)
def puff(p):a=np.arctan2(p[...,0],p[...,2]);return ell(p,(0,.1,0),(.45,.3,.45))+.018*np.cos(a*12)
w=mesh(puff,(-.55,-.1,-.55),(.55,.5,.55),.03);add('velvet',(wc(w[0]),w[1]),lambda v:np.tile(V(.62,.05,.2),(len(v),1)),rough=.85,bone=rigid(2),tris=900)
gv,gt=lathe([(0,.55),(.5,.5),(.85,.22),(1,0),(1,-.3)],8)
def gems(k):
    VS=[];TS=[];o=0
    for i in range(6):
        if i%2!=k:continue
        a=(i)/6*2*math.pi+.0;z=V(math.sin(a),0,math.cos(a));x=V(math.cos(a),0,-math.sin(a));r=.085 if k==0 else .07;VS.append(wc(z*.47+(gv[:,0:1]*x*.9+gv[:,1:2]*V(0,1,0)+gv[:,2:3]*z)*r+V(0,-.012,0)));TS.append(face_out(VS[-1],gt,wc(z*.4)[None][0])+o);o+=len(gv)
    return np.concatenate(VS),np.concatenate(TS)
add('ruby',gems(0),lambda v:np.tile(V(1,.05,.2),(len(v),1)),rough=.06,glow=.12,bone=rigid(2),fix=False);add('sapphire',gems(1),lambda v:np.tile(V(.1,.75,1),(len(v),1)),rough=.06,glow=.12,bone=rigid(2),fix=False)
# ---- 毛皮のえりとマント ----
rng=np.random.default_rng(4)
def collar():
    A=[];
    for i in range(46):
        a=(i/45-.5)*2*math.radians(166)+math.pi
        for l in range(3):
            q=a+(l-1)*.035+rng.uniform(-.03,.03);R=(.86,.93,.88)[l];y=(-.18,-.3,-.42)[l]+rng.uniform(-.02,.02);lift=.1*max(0,-math.cos(a))-.27*max(0,math.cos(a))**1.5;A.append(((math.sin(q)*R,y+lift,math.cos(q)*R*.95-.02),(math.sin(q)*(R+.1),y+lift-.1,math.cos(q)*(R+.1)*.95-.02),.105))
    def f(p):
        d=np.full(p.shape[:-1],9,np.float32)
        for a,b,r in A:
            d=smin(d,cap(p,a,b,r,.035),.022)
        return d
    return mesh(f,(-1.2,-.72,-1.2),(1.2,.22,1.2),.032)
cv=collar();log('collar',len(cv[0]))
add('collar',cv,lambda v:np.tile(V(.97,.95,.92),(len(v),1)),rough=.95,bone=rigid(1),tris=4200)
def cape():
    nu,nv=61,17;v=[];
    for j in range(nv):
        t=j/(nv-1)
        for i in range(nu):
            u=i/(nu-1)*2-1;a=math.pi+u*math.radians(112);R=.8+.62*t**.8+math.sin(u*15)*.06*t;y=-.25-.93*t+.05*abs(math.sin(u*math.pi*3.5))*t*t;v.append((math.sin(a)*R,y,math.cos(a)*R*.98-.02))
    t=[];c=[]
    for j in range(nv-1):
        for i in range(nu-1):a=j*nu+i;t+=[(a,a+nu,a+1),(a+1,a+nu,a+nu+1)]
    return np.array(v,np.float32),np.array(t),nu,nv
cp=cape();nu,nv=cp[2:]
def capeW(v):
    a=np.arctan2(v[:,0],-v[:,2]);x=np.clip(a/1.4,-1,1);t=np.clip((-.25-v[:,1])/.5,0,1);W=np.zeros((len(v),len(BN)));W[:,1]=1-t;W[:,CAPE[0]]=np.clip(-x,0,1)*t;W[:,CAPE[2]]=np.clip(x,0,1)*t;W[:,CAPE[1]]=(1-np.abs(x))*t;return W
q=cp[1];sp=(nv-3)*(nu-1)*2
def solid(v,t,th,shift):    # 厚みを付ける
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);n=np.zeros_like(v)
    for k in range(3):np.add.at(n,t[:,k],fn)
    n/=np.maximum(ln(n),1e-9)[:,None];used=np.unique(t);mp=-np.ones(len(v),int);mp[used]=np.arange(len(used));t=mp[t];a=v[used]+n[used]*(shift+th/2);b=v[used]+n[used]*(shift-th/2);m=len(used)
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);es=set(map(tuple,e));bd=np.array([x for x in map(tuple,e) if(x[1],x[0]) not in es]);sd=np.concatenate([np.stack([bd[:,1],bd[:,0],bd[:,0]+m],-1),np.stack([bd[:,1],bd[:,0]+m,bd[:,1]+m],-1)]);return np.concatenate([a,b]),np.concatenate([t,t[:,::-1]+m,sd])
m1=solid(cp[0],q[:sp],.03,0);m2=solid(cp[0],q[sp:],.055,0)
inner=lambda v:(ln(v[:,[0,2]]))
def capeC(v):
    h=len(v)//2;c=np.tile(V(.15,.1,.36),(len(v),1));c[h:]=V(.6,.05,.2);return c
add('cape',m1,capeC,rough=.7,bone=capeW);add('trim',m2,lambda v:np.tile(V(1,.79,.27),(len(v),1)),metal=1,rough=.3,bone=capeW)
# ---- 手 ----
HP=[CH[8][0][-1],CH[9][0][-1]]
def glove(s,fist):
    c=HP[0 if s>0 else 1]+V(0,.14,.02)
    def f(p):
        q=(p-c)*V(s,1,1);d=ell(q,(0,0,0),(.19,.17,.15));d=smin(d,cap(q,(0,-.2,-.01),(0,-.08,0),.125,.12),.05)
        if fist:
            for i in range(4):y=.1-i*.075;d=smin(d,smin(cap(q,(.13,y,.04),(.09,y,.2),.05),cap(q,(.09,y,.2),(-.07,y,.2),.05,.046),.02),.018)
            d=smin(d,cap(q,(-.13,-.02,.06),(-.03,.13,.23),.055,.05),.025)
        else:
            for a,l in((-.42,.17),(-.05,.23),(.32,.2)):
                b=(math.sin(a)*.14,math.cos(a)*.12,.02);e=(math.sin(a)*(.16+l),math.cos(a)*(.14+l),.07);g=(math.sin(a)*(.17+l),math.cos(a)*(.15+l)-.02,.2);d=smin(d,smin(cap(q,b,e,.066,.06),cap(q,e,g,.06,.05),.02),.035)
            d=smin(d,smin(cap(q,(-.13,-.04,.04),(-.29,.03,.1),.062,.056),cap(q,(-.29,.03,.1),(-.33,.1,.2),.056,.048),.02),.04)
        return d
    return mesh(f,c-V(.55,.36,.3),c+V(.55,.55,.42),.022),c
for s,b in((1,0),(-1,1)):
    (g,c)=glove(s,b==1);add('glove',g,lambda v:np.tile(V(.98,.97,.95),(len(v),1)),rough=.5,bone=rigid(HAND[b]),tris=1900)
    cc=c-V(0,.2,.01);add('cuff',mesh(lambda p,cc=cc:smin(np.sqrt((ln((p-cc)[...,[0,2]])-.12)**2+(p-cc)[...,1]**2)-.045,np.sqrt((ln((p-cc)[...,[0,2]])-.128)**2+((p-cc)[...,1]+.075)**2)-.026,.015),cc-V(.2,.13,.2),cc+V(.2,.08,.2),.016),lambda v:np.tile(V(1,.79,.27),(len(v),1)),metal=1,rough=.2,bone=rigid(HAND[b]),tris=700)
# ---- 杖（にぎっている手） ----
c=HP[1]+V(0,.14,.02)+V(-.0,0,.12)*V(1,1,1)
rod=lambda p:np.minimum(cap(p,c-V(0,.62,0),c+V(0,.55,0),.034),np.minimum(ln(p-(c-V(0,.65,0)))-.062,np.minimum(ell(p,c+V(0,.52,0),(.085,.035,.085)),ell(p,c+V(0,.6,0),(.06,.05,.06)))))
def claws(p):
    d=rod(p);q=p-c-V(0,.63,0)
    for i in range(4):a=i*math.pi/2+.785;S=math.sin(a);K=math.cos(a);d=smin(d,smin(cap(q,(0,0,0),(S*.15,.08,K*.15),.03),cap(q,(S*.15,.08,K*.15),(S*.12,.25,K*.12),.03,.012),.02),.02)
    return d
add('rod',mesh(claws,c-V(.24,.75,.24),c+V(.24,.95,.24),.016),lambda v:np.tile(V(1,.79,.27),(len(v),1)),metal=1,rough=.22,bone=rigid(HAND[1]),tris=1900)
dc=c+V(0,.8,0)
def drop(p):q=p-dc;y=q[...,1];return smin(ln(q)-.115,cap(q,(0,.05,0),(0,.26,0),.08,.004),.05)
add('orb',mesh(drop,dc-.2,dc+V(.2,.32,.2),.02),lambda v:np.ones((len(v),3)),ink=1,glow=.35,rough=.05,bone=rigid(HAND[1]),tris=700)
log('parts',len(parts))
# ==== Blender: 間引き・なめらか・影の焼きこみ ====
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;objs=[]
B=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],-1)      # ゲーム(Yが上)→Blender(Zが上)
for P in parts:
    me=bpy.data.meshes.new(P['name']);me.from_pydata(B(P['v']).tolist(),[],P['t'].tolist());me.update();o=bpy.data.objects.new(P['name'],me);sc.collection.objects.link(o);objs.append(o);bpy.context.view_layer.objects.active=o
    if P['tris']:
        m=o.modifiers.new('s','SMOOTH');m.factor=.5;m.iterations=2
        n=len(P['t']);
        if n>P['tris']:m=o.modifiers.new('d','DECIMATE');m.ratio=P['tris']/n
        dg=bpy.context.evaluated_depsgraph_get();new=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=new
    for f in o.data.polygons:f.use_smooth=True
log('decimated',sum(len(o.data.polygons) for o in objs))
VV=[];NN=[];TT=[];CC=[];MM=[];WW=[];off=0;gv=lambda b:np.stack([b[:,0],b[:,2],-b[:,1]],-1)
for o,P in zip(objs,parts):
    me=o.data;n=len(me.vertices);co=np.empty(n*3,np.float32);me.vertices.foreach_get('co',co);v=gv(co.reshape(-1,3)).astype(np.float32);no=np.empty(n*3,np.float32);me.vertices.foreach_get('normal',no)
    me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t)
    P['n']=n;VV.append(v);NN.append(gv(no.reshape(-1,3)));TT.append(t.reshape(-1,3)+off);CC.append(np.c_[P['rgb'](v),np.full(n,P['ink'])]);MM.append(np.tile([P['metal'],P['rough'],P['glow'],0],(n,1)));WW.append(P['bone'](v));off+=n
# AO
for o in objs:
    o.select_set(True);me=o.data
    a=me.color_attributes.new('ao','FLOAT_COLOR','POINT');me.color_attributes.active_color=a;mt=bpy.data.materials.new('m');mt.use_nodes=True;me.materials.clear();me.materials.append(mt)
bpy.context.view_layer.objects.active=objs[0]
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=48;w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=.7
sc.render.bake.target='VERTEX_COLORS';bpy.ops.object.bake(type='AO');log('ao')
AO=[]
for o in objs:a=o.data.color_attributes['ao'];x=np.empty(len(a.data)*4,np.float32);a.data.foreach_get('color',x);AO.append(x.reshape(-1,4)[:,0])
AO=np.concatenate(AO);T=np.concatenate(TT);
for _ in range(2):   # ざらつきをならす
    s=AO.copy();c=np.ones(len(AO))
    for a,b in((0,1),(1,2),(2,0)):np.add.at(s,T[:,a],AO[T[:,b]]);np.add.at(c,T[:,a],1)
    AO=s/c
MM=np.concatenate(MM);MM[:,3]=np.clip(AO,0,1);log('ao range',AO.min(),AO.mean())
V_=np.concatenate(VV);N_=np.concatenate(NN);C=np.concatenate(CC);W=np.concatenate(WW)
top=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,top,1);w/=w.sum(1,keepdims=True);wi=np.round(w*255).astype(int);wi[:,0]+=255-wi.sum(1)
Rm=float(np.abs(V_).max());u8=lambda a:np.clip(np.round(a*255),0,255).astype(np.uint8)
buf=[np.round(V_/Rm*32767).astype('<i2').tobytes(),np.round(np.c_[N_,0*N_[:,:1]]*127).astype(np.int8).tobytes(),u8(C).tobytes(),u8(MM).tobytes(),top.astype(np.uint8).tobytes(),wi.astype(np.uint8).tobytes(),T.astype('<u2').tobytes()]
assert len(V_)<65536
head=json.dumps(dict(n=len(V_),i=T.size,scale=Rm,bones=[[a,[round(float(x),4) for x in p],q] for a,p,q in BN])).encode();head+=b' '*(-len(head)%4)
if len(V_)*6%4:buf[0]+=b'\0\0'
import gzip;open(OUT,'wb').write(gzip.compress(struct.pack('<I',len(head))+head+b''.join(buf),9,mtime=0))
log('verts',len(V_),'tris',len(T),'bytes',os.path.getsize(OUT),{P['name']:P['n'] for P in parts})
if len(sys.argv)>2:bpy.ops.wm.save_as_mainfile(filepath=sys.argv[2])
