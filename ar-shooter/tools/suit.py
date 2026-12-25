# 衣装とママ（9人は looks.py、追加の20人は looks2.py）。使い方: python suit.py 名前 出力.bin   （名前: spark beat cap cyber punk ninja rider phantom mama）
import sys;from sculpt import *
ID,OUT=sys.argv[1:3]
# ---- 基準の立ち姿。肩の高さが0、+Zが正面。骨の順番は figure.js と同じ ----
SH,EL,WR=V(.19,0,0),V(.39,-.2,0),V(.565,-.37,.02);HP,KN,AN=V(.1,-.52,0),V(.125,-.95,.02),V(.14,-1.36,0);H=V(0,.30,0)
BN=[('body',(0,-.26,0),-1),('head',H,0)]
for n,p,q in(('up',SH,0),('fore',EL,2),('hand',WR,4),('thigh',HP,0),('shin',KN,8),('foot',AN,10)):
    for s in(0,1):BN.append((n+str(s),(p[0]*(1-2*s),p[1],p[2]),q+s if q else 0))
def bone(name,p,par):BN.append((name,tuple(float(x) for x in p),par));return len(BN)-1
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def seg(p,a,b):ba=b-a;return ((p-a)@ba)/(ba@ba)
def limb(p,A,B,C):       # 折れ線からの距離と、通り道の位置 T(0〜2)、まわりの角度
    t1=seg(p,A,B);t2=seg(p,B,C);d1=ln(p-A-np.clip(t1,0,1)[...,None]*(B-A));d2=ln(p-B-np.clip(t2,0,1)[...,None]*(C-B));q=d1<d2
    T=np.where(q,np.clip(t1,-.6,1),1+np.clip(t2,0,1.2));u=(C-A)/ln(C-A);x=np.cross(u,V(0,0,1));o=p-A;return np.minimum(d1,d2),T,np.arctan2(o@x-0*T,p[...,2]-A[2])
def folds(T,a,seed,L):   # 布のしわ。L=(位置, 高さ, 幅, こまかさ)
    o=0
    for i,(t,h,w,f) in enumerate(L):
        ph=f*T+1.5*np.sin(a+seed+i)+.7*np.sin(2*a+seed*2.3+i);o=o+h*np.exp(-((T-t)/w)**2)*((.5+.5*np.sin(ph))**1.6-.3)
    return o
def armW(v):
    W=np.zeros((len(v),len(BN)));s=(v[:,0]<0).astype(int);m=mir(v);t1=seg(m,SH,EL);t2=seg(m,EL,WR);r=np.arange(len(v));d=limb(m,SH,EL,WR)[0];a=sm(-.12,.42,t1)*sm(.12,.2,m[:,0])*sm(.2,.135,d)*np.maximum(sm(.0,.045,barrel(m,JACK)),sm(-.09,-.02,v[:,1]));b=np.where(t1>.5,sm(-.28,.28,t2),0)
    W[:,0]=1-a;W[r,2+s]=a*(1-b);W[r,4+s]=a*b;return W
def legW(v):
    W=np.zeros((len(v),len(BN)));s=(v[:,0]<0).astype(int);m=mir(v);t2=seg(m,KN,AN);r=np.arange(len(v));a=sm(-.5,-.68,v[:,1]);b=sm(-.2,.2,t2);W[:,0]=1-a;c=np.maximum(.5+.5*sm(0,.05,m[:,0]),sm(-.6,-.72,v[:,1]))      # ひざから下は、左右をまぜない
    for k,x in((s,c),(1-s,1-c)):W[r,8+k]+=a*(1-b)*x;W[r,10+k]+=a*b*x
    return W
def pair(name,vt,rgb,b,**k):
    for s,x in((0,vt),(1,flip(vt))):
        f=rgb if not callable(rgb) else (lambda v,s=s:rgb(v*V(1-2*s,1,1)))
        add(name+str(s),x,f,(b+s) if isinstance(b,int) else b,**k)
hm=lambda f,lo,hi,res:(lambda vt:(vt[0]+H,vt[1]))(mesh(f,lo,hi,res))         # 頭の中心を原点にして作る
NAVY,WHITE,GOLD,STEEL,CYAN=(.105,.125,.215),(.96,.965,.985),(1,.78,.26),(.72,.77,.83),(.42,.95,1)
W1=(1,1,1)
# ---- 頭 ----
def skull(p):
    d=ell(p,(0,.03,-.02),(.232,.232,.23));m=mir(p);d=smin(d,ell(p,(0,-.125,.055),(.135,.115,.145)),.1);d=smin(d,ell(m,(.095,-.075,.095),(.11,.1,.11)),.06);return d
def headskin(col,neck=.068,ears=True,lip=.0):
    def f(p):
        d=skull(p);m=mir(p);d=smax(d,-ell(m,(.098,.015,.262),(.075,.06,.035)),.05);d=smin(d,cap(p,(0,-.032,.205),(0,-.052,.226),.006,.0125),.022);d=smin(d,cap(p,(0,-.12,-.02),(0,-.33,-.03),neck,neck*1.12),.05)
        if ears:e=ell(rot(m,(.232,-.03,-.01),1,-.35),(0,0,0),(.02,.056,.036));e=smax(e,-ell(rot(m,(.247,-.028,.002),1,-.35),(0,0,0),(.012,.036,.02)),.012);d=smin(d,e,.018)
        return d
    c=V(*col)
    def rgb(v):
        q=mir(v-H);o=np.tile(c,(len(v),1));b=np.exp(-(ln((q-V(.135,-.07,.19))*V(1,1.3,1))/.05)**2)*.32+np.exp(-(ln(q-V(.24,-.03,0))/.05)**2)*.3;b=b[:,None];return o*(1-b)+c*V(1,.62,.58)*b
    add('face',hm(f,(-.28,-.36,-.28),(.28,.3,.28),.0075),rgb,1,tris=3400,metal=.5,rough=.5,ao=.75)
def hair(locks,base=None,k=.018,tris=4200,ao=1,res=.0075,lo=(-.42,-.4,-.42),hi=(.42,.6,.4),ink=1,rgb=W1,name='hair',w=1,groove=.0035):
    def f(p):
        d=base(p) if base else np.full(p.shape[:-1],1.,np.float32)
        for L in locks:d=smin(d,lock(p,*L[:2],**(L[2] if len(L)>2 else {})),k)
        a=np.arctan2(p[...,0],p[...,2]);return d-groove*np.sin(a*34+p[...,1]*22)
    def c(v):y=np.clip((v[:,1]-H[1]+.25)/.7,0,1)[:,None];return V(*rgb)*(.74+.26*y)
    add(name,hm(f,lo,hi,res),c,w,tris=tris,ink=ink,rough=.38,ao=ao)
# ---- 服 ----
def prof(P):y,x,z=map(np.array,zip(*sorted(P)));X,Z=PchipInterpolator(y,x),PchipInterpolator(y,z);lo,hi=y[0],y[-1];return lambda q:(X(np.clip(q,lo,hi)).astype(np.float32),Z(np.clip(q,lo,hi)).astype(np.float32),lo,hi)
def barrel(p,pr,o=0,cut=.02):
    x,z,lo,hi=pr(p[...,1]);r=np.sqrt((p[...,0]/(x+o))**2+(p[...,2]/(z+o))**2);d=(r-1)*np.minimum(x,z);return smax(smax(d*.92,lo-p[...,1],cut),p[...,1]-hi,cut)
SHIRT=prof([(-.5,.165,.125),(-.38,.155,.115),(-.2,.185,.13),(-.06,.2,.125),(.03,.15,.1),(.075,.085,.075)])
JACK=prof([(-.53,.2,.155),(-.47,.225,.175),(-.3,.225,.172),(-.12,.232,.17),(-.02,.205,.145),(.05,.13,.11),(.085,.1,.095)])
def yoke(p,r=.085,x=.19):return cap(mir(p),(.07,.0,-.005),(x,-.012,0),r*.92,r)
def sleeve(p,r,seed=1.,fo=1.,end=1.86,puff=.012):
    m=mir(p);d,T,a=limb(m,SH,EL,WR);a=a+np.where(p[...,0]<0,1.7,0);R=np.interp(T,[-.2,.3,1,1.6,1.9],[r[0],r[0]*1.02,r[1]*1.05,r[2]+puff,r[2]+puff*.6])
    R=R+fo*folds(T,a,seed,[(.95,.022,.32,17),(1.68,.018,.26,24),(.18,.014,.25,14)]);return smax(d-R,(T-end)*.24,.012)
def bodyfold(p,s=1.):
    a=np.arctan2(p[...,0],p[...,2]);y=p[...,1];return s*(.012*np.exp(-((y+.42)/.08)**2)*np.sin(y*75+2*np.sin(a*3+1))+.008*np.exp(-((y+.12)/.12)**2)*np.exp(-((np.abs(p[...,0])-.17)/.06)**2)*np.sin(y*60+np.abs(p[...,0])*50))
def jacket(pr=JACK,r=(.092,.088,.082),opn=None,fo=1.,seed=1.,shirt=None):
    def f(p):
        d=smin(barrel(p,pr),yoke(p),.05);d=smin(d-bodyfold(p,fo),sleeve(p,r,seed,fo),.035)
        if opn:x=np.abs(p[...,0]);w=opn(p[...,1]);d=smax(d,-np.maximum(x-w,.03-p[...,2]),.012)
        return d
    return f
LO,HI=(-.68,-.62,-.24),(.68,.16,.26)
def patch(f,region,o=.006,th=.007,r=.006):return lambda p:smax(np.abs(f(p)-o)-th,region(p),r)     # 服の上にはる布やライン
def band(p,y,h,rx,rz,t,n=0,am=.004):      # すそのゴム
    a=np.arctan2(p[...,0]/rx,p[...,2]/rz);r=np.sqrt((p[...,0]/rx)**2+(p[...,2]/rz)**2);d=np.abs((r-1)*min(rx,rz))-t-(am*np.cos(a*n) if n else 0);return smax(d,np.abs(p[...,1]-y)-h,.014)
AX=(WR-EL)/ln(WR-EL)
def ring(p,A,ax,h,R,t,n=0,am=.004):       # 手首・足首のまわりの輪
    q=p-A;y=q@ax;o=q-y[...,None]*ax;r=ln(o);d=np.abs(r-R)-t
    if n:e1=np.cross(ax,V(0,0,1));e1/=ln(e1);e2=np.cross(ax,e1);d=d-am*np.cos(np.arctan2(o@e1,o@e2)*n)
    return smax(d,np.abs(y)-h,.012)
def cuffs(rgb,ink=0,at=.93,h=.03,R=.07,t=.016,n=22,b=4,**k):
    A=EL+(WR-EL)*at;pair('cuff',mesh(lambda p:ring(p,A,AX,h,R,t,n),A-R-.06,A+R+.06,.0065),rgb,b,tris=620,ink=ink,**k)
def pants(r=(.118,.098,.08),rgb=NAVY,fo=1.,end=1.94,seed=2.,top=-.44,stack=.02,ink=0,rough=.8,tris=3600,extra=None,name='pants'):
    def f(p):
        m=mir(p);d,T,a=limb(m,HP,KN,AN);a=a+np.where(p[...,0]<0,1.3,0);R=np.interp(T,[0,.5,1,1.6,2],[r[0],(r[0]+r[1])/2+.004,r[1],r[2]+.006,r[2]])+fo*folds(T,a,seed,[(1.0,.016,.22,24),(1.8,stack,.2,36),(.12,.014,.2,20)])
        d=smax(d-R,(T-end)*.4,.012);b=ell(p,(0,-.5,-.005),(.19,.13,.145));d=smin(d,smax(b,p[...,1]-top,.015),.05)
        if extra:d=extra(p,d,T,a)
        return smax(d,-np.maximum(np.abs(p[...,0])-.005,p[...,1]+.66),.012)        # 両足の間をあける
    add(name,mesh(f,(-.34,-1.42,-.22),(.34,top+.03,.22),.0095),rgb,legW,tris=tris,ink=ink,rough=rough);return f
# 手：手首から先。指を軽くまげる
def handF(open_=False):
    X=AX;Z=np.cross(X,V(0,0,1));Z/=ln(Z);Y=np.cross(Z,X);O=WR+AX*.012          # X=指の向き Z=親指と反対の横 Y=手の甲(前)
    def f(p):
        q=p-O;q=np.stack([q@X,q@Y,q@Z],-1);d=smin(ell(q,(.05,0,0),(.055,.03,.047)),cap(q,(-.05,0,0),(.02,0,0),.036,.034),.03);c=.35 if open_ else 1
        for i in range(4):
            z=-.034+i*.0235;l=[.9,1.05,1.,.82][i];sp=(z*.5 if open_ else 0);a=(.085,.004,z);b=(.085+.036*l,-.006*c,z+sp*.6);e=(b[0]+.026*l*(1.2-c*.8),b[1]-.028*c,b[2]+sp*.5);g=(e[0]-.012*c+(.02*(1-c)),e[1]-.02*c,e[2]+sp*.3)
            d=smin(d,smin(smin(cap(q,a,b,.0145,.0138),cap(q,b,e,.0138,.0125),.006),cap(q,e,g,.0125,.011),.006),.009)
        return smin(d,smin(cap(q,(.015,-.008,-.034),(.055,-.02,-.066),.018,.0155),cap(q,(.055,-.02,-.066),(.09,-.03,-.07),.0155,.012),.008),.016)
    return f
def hands(rgb,ink=0,rough=.55,tip=None,open_=False,**k):
    f=handF(open_);lo,hi=WR-V(.08,.2,.12),WR+V(.2,.1,.12);pair('hand',mesh(f,lo,hi,.0055),tip or rgb,6,tris=1300,ink=0 if tip else ink,rough=rough,**k)
    if tip:pair('glove',mesh(lambda p:smax(f(p)-.0045,(p-WR)@AX-.112,.004),lo,hi,.0055),rgb,6,tris=1300,ink=ink,rough=rough)
    return f
# 靴：足首が原点。底・本体・つま先・ベロ・ひも・かかと
def shoes(up,sole,acc,ui=0,si=0,ai=0,high=.09,chunk=.042,rough=.45,lace=WHITE,li=0,emb=BOLT):
    A=AN+V(0,0,0);y0=-.148
    def foot(p,o):x,z=p[...,0]*1.,p[...,2];t=np.clip((z+.07)/.24,0,1);return np.sqrt((x-.006*np.sin(t*3))**2+(z-(-.07+.24*t))**2)-(np.interp(t,[0,.35,.75,1],[.056,.057,.072,.062])+o)
    def upper(p):
        q=p-A;d=smin(ell(q,(0,-.075,.15),(.066,.05,.09)),ell(q,(0,-.07,-.02),(.06,.075,.095)),.05);d=smin(d,cap(q,(0,-.045,.0),(0,-.03,.115),.05,.036),.04);d=smin(d,cap(q,(0,-.04,-.018),(0,high-.06,-.012),.058,.066),.03)
        d=smax(d,q[...,1]-(high-.02+.12*np.clip(-q[...,2],0,.08)),.012);return smax(d,foot(q,-.001),.012)
    def base(p):q=p-A;d=smax(foot(q,.013-.006*np.sin((q[...,1]-y0)*110)**2),np.abs(q[...,1]-(y0+chunk/2)-.012*sm(.1,.25,q[...,2]))-chunk/2,.012);return d
    lo,hi=A-V(.1,.17,.16),A+V(.1,high+.05,.27);tr=lambda p:p-A
    pair('shoe',mesh(upper,lo,hi,.0065),up,12,tris=1300,ink=ui,rough=rough);pair('sole',mesh(base,lo,(hi[0],A[1]-.06,hi[2]),.0065),sole,12,tris=900,ink=si,rough=.6)
    toe=patch(upper,lambda p:np.maximum(.175-tr(p)[...,2]-.4*np.abs(tr(p)[...,0]),tr(p)[...,1]+.058),.003,.006)
    hl=patch(upper,lambda p:np.maximum(tr(p)[...,2]+.055,np.abs(tr(p)[...,1]+.03)-.05),.003,.006);em=patch(upper,lambda p:np.maximum(mark(tr(p)[...,2],tr(p)[...,1],emb,.02,-.055,.036),.01-np.abs(tr(p)[...,0])),.002,.005,.003)
    pair('trim',mesh(lambda p:np.minimum(np.minimum(toe(p),hl(p)),em(p)),lo,hi,.0055),acc,12,tris=1000,ink=ai,rough=.4)
    def laces(p):
        q=tr(p);d=np.full(q.shape[:-1],1.,np.float32)
        for i in range(4):z=.062+i*.022;y=.012-i*.0135;d=np.minimum(d,np.minimum(cap(q,(-.033,y-.008,z),(0,y+.002,z+.006),.0055),cap(q,(.033,y-.008,z),(0,y+.002,z+.006),.0055)))
        return d
    pair('lace',mesh(laces,lo,hi,.0055),lace,12,tris=420,ink=li);return upper
def hood(rgb,ink=0,R=.135):
    f=lambda p:smin(tor(rot(p,(0,.075,-.045),0,-.38),(0,0,0),R,.042,1,(1,.86))-.004*np.sin(np.arctan2(p[...,0],p[...,2])*9),ell(p,(0,.005,-.175),(.12,.1,.055)),.06);add('hood',mesh(f,(-.26,-.14,-.3),(.26,.2,.2),.0085),rgb,0,tris=1500,ink=ink,rough=.8)
def ghair(n,lo,hi,y0,y1,z,r,seed=3):    # 輪のように並ぶ房
    g=np.random.default_rng(seed);L=[]
    for i in range(n):a=lo+(hi-lo)*i/(n-1);j=g.uniform(-.05,.05);S,C=math.sin(a+j),math.cos(a+j);L.append(([(S*.17,.2,C*.17-.02),(S*.25,.1,C*.25-.02),(S*.262,(.1+y1)/2,C*.262-.02),(S*z,y1+g.uniform(-.03,.03),C*z-.02)],r))
    return L
scalp=lambda o,cut:(lambda p:smax(ell(p,(0,.045,-.03),(.245+o,.24+o,.24+o)),cut(p),.03))
import os;[exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),n)).read(),n,'exec'),globals()) for n in('looks.py','looks2.py')];globals()['L_'+ID]();log(ID,len(parts))
finish(OUT,BN)
