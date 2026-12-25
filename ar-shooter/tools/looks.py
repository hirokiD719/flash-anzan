# 9人分のデザイン。suit.py から読みこまれる
def openw(a,b):return lambda y:np.interp(y,[-.55,-.1,.09],[a,(a+b)/2,b])
def tee(rgb=WHITE,ink=0,mk=None,mr=W1,mi=1,s=.055,y=-.2):
    f=lambda p:smin(barrel(p,SHIRT,.008),yoke(p,.06,.12),.04)-bodyfold(p,.5);add('tee',mesh(f,(-.24,-.63,-.17),(.24,.1,.19),.0095),rgb,0,tris=1300,ink=ink,rough=.85)
    if mk:add('print',mesh(patch(f,lambda p:np.maximum(mark(p[...,0],p[...,1],mk,0,y,s),.02-p[...,2]),.003,.005,.003),(-.1,y-.1,.05),(.1,y+.1,.2),.005),mr,0,tris=420,ink=mi,rough=.5)
def coat(f,rgb,tris=6200,**k):add('coat',mesh(f,LO,HI,.0095),rgb,armW,tris=tris,**k)
def coat2(f,reg,A,B,ia,ib,tris=(3600,3000),lo=LO,hi=HI,**k):      # 色の切りかえ。境目はぬい目になる
    for n,s,c,i,t in(('coatA',1,A,ia,tris[0]),('coatB',-1,B,ib,tris[1])):add(n,mesh(lambda p:smax(f(p),reg(p)*s,.007),lo,hi,.0088),c,armW,tris=t,ink=i,**k)
def zipper(f,o,rgb=STEEL,ink=0,metal=1,w=.009):
    add('zip',mesh(patch(f,lambda p:np.maximum(np.maximum(np.abs(np.abs(p[...,0])-o(p[...,1])-.004)-w,.02-p[...,2]),np.abs(p[...,1]+.22)-.29),.0,.012),(-.16,-.54,.0),(.16,.1,.26),.0065),rgb,0,tris=900,ink=ink,metal=metal,rough=.3)
def hem(rgb,ink=0,y=-.515,rx=.205,rz=.16,o=None):
    def f(p):
        d=band(p,y,.034,rx,rz,.018,46,.0035)
        return smax(d,-np.maximum(np.abs(p[...,0])-o(p[...,1]),-p[...,2]),.01) if o else d
    add('hem',mesh(f,(-.26,-.58,-.22),(.26,-.45,.22),.007),rgb,0,tris=1500,ink=ink,rough=.85)
def pockets(f,rgb,ink=0,x=.13,y=-.36,w=.045,h=.05,**k):add('pocket',mesh(patch(f,lambda p:np.maximum(np.maximum(np.abs(np.abs(p[...,0])-x)-w,np.abs(p[...,1]-y)-h),.02-p[...,2]),.006,.01),(-.24,y-.09,0),(.24,y+.09,.24),.0065),rgb,0,tris=700,ink=ink,rough=.75,**k)
def side(f,rgb,ink=0,w=.016,glow=0):add('stripe',mesh(patch(f,lambda p:np.maximum(np.maximum(np.abs(p[...,2]+.0)-w,.06-(np.abs(p[...,0])-.02*0)+.0*p[...,1]-np.clip(-p[...,1]-.52,0,.1)*.6),np.maximum(np.abs(p[...,1]+.9)-.4,.04-np.abs(p[...,0]))),.002,.006),(-.3,-1.32,-.05),(.3,-.48,.05),.0065),rgb,legW,tris=1000,ink=ink,glow=glow,rough=.6)
def L_spark():
    headskin((1,.80,.64));g=[]
    for x,y,z,X,Y,Z,r in[(0,.19,.1,.03,.5,.1,.075),(-.1,.18,.08,-.2,.46,.12,.07),(.11,.18,.07,.24,.44,.08,.07),(-.17,.13,.02,-.38,.33,.03,.07),(.17,.13,.02,.4,.3,.0,.07),(0,.2,-.06,.05,.5,-.14,.085),(-.12,.17,-.09,-.27,.42,-.2,.08),(.13,.17,-.09,.29,.4,-.22,.08),(0,.12,-.17,.0,.33,-.4,.09),(-.14,.06,-.15,-.32,.16,-.33,.08),(.14,.06,-.15,.33,.14,-.33,.08),(0,-.02,-.2,.02,-.04,-.38,.08),(-.12,-.06,-.17,-.22,-.13,-.3,.07),(.12,-.06,-.17,.22,-.14,-.3,.07)]:g.append(([(x*.7,y*.6,z*.7),(x*1.25,y*1.15,z*1.2),((x+X)/2*1.05,(y+Y)/2,(z+Z)/2),(X,Y,Z)],r))
    for x,X,Y in[(-.13,-.2,.03),(-.04,-.1,.075),(.06,.02,.07),(.15,.12,.05),(.2,.225,-.02),(-.2,-.235,-.03)]:c=math.sqrt(max(.01,1-(X/.26)**2));g.append(([(x*.7,.2,.12),(x,.19,.2*c+.01),((x+X)/2,.13,.25*c),(X,Y,.243*c)],.042))
    hair(g,scalp(.012,lambda p:np.maximum(.08-p[...,1]-.0*p[...,0],-9)*(p[...,2]>0)+np.where(p[...,2]>0,0,-.12-p[...,1])),tris=5200)
    fr=lambda p:(lambda m:np.maximum(np.sqrt((ln((m*V(1,1.12,0)))-.066)**2+np.maximum(np.abs(m[...,2])-.02,0)**2)-.016,-9))(rot(mir(p),(.083,.222,.215),0,-.62))
    lens=lambda p:(lambda m:smax(ln(m*V(1,1.12,0))-.062,np.abs(m[...,2]-.012)-.012,.012))(rot(mir(p),(.083,.222,.215),0,-.62))
    strap=lambda p:(lambda q:smax(np.abs(ell(q,(0,0,0),(.268,.3,.285)))-.009,np.abs(q[...,1]-.02)-.022,.008))(rot(p,(0,.13,-.02),0,-.33))
    add('gogg',hm(lambda p:smin(fr(p),cap(p,(-.03,.232,.232),(.03,.232,.232),.014),.01),(-.18,.1,.1),(.18,.33,.32),.0065),NAVY,1,tris=1500,rough=.3);add('lens',hm(lens,(-.17,.1,.1),(.17,.33,.32),.0065),CYAN,1,tris=500,rough=.05,glow=.45);add('strap',hm(strap,(-.31,-.05,-.34),(.31,.32,.2),.008),(.16,.18,.3),1,tris=900,rough=.7)
    o=openw(.085,.075);tee(mk=BOLT);f=jacket(opn=o);coat(f,NAVY,rough=.62);zipper(f,o,W1,1,0,.012);hem(W1,1,o=lambda y:.08);cuffs(W1,1);hood(W1,1);pockets(f,(.15,.175,.3),x=.155)
    f=pants(rgb=(.13,.15,.25),r=(.112,.092,.07));side(f,W1,1);hands(WHITE,tip=(1,.80,.64));shoes(WHITE,WHITE,W1,ai=1,li=1,lace=W1)
def L_beat():
    headskin((1,.86,.76));g=[]
    for i in range(13):a=.98+i/12*(2*math.pi-1.96);S,C=math.sin(a),math.cos(a);b=1 if abs(math.sin(a))>.6 and C>0 else 0;g.append(([(S*.13,.2,C*.13-.03),(S*.26,.1,C*.255-.03),(S*.285,-.05,C*.28-.03),(S*(.225-.0*b),-.205-.02*b,C*.22-.02+b*.03)],.066,dict(tip=.25)))
    for x,X,Y in[(-.17,-.205,.0),(-.1,-.14,.045),(-.03,-.065,.05),(.04,.01,.048),(.11,.085,.046),(.17,.16,.03),(.2,.215,-.02)]:c=math.sqrt(max(.01,1-(X/.262)**2));g.append(([(x*.6,.23,.05),(x*.95,.21,.18*c),((x+X)/2,.13,.252*c),(X,Y,.246*c)],.046,dict(tip=.2)))
    hair(g,scalp(.018,lambda p:np.where(p[...,2]>.02,.1-p[...,1],-.14-p[...,1])),tris=4600);
    clip=lambda p:cap(p,(-.17,.135,.19),(-.125,.155,.215),.012)
    add('clip',hm(clip,(-.21,.1,.15),(-.09,.19,.25),.005),GOLD,1,tris=160,metal=1,rough=.25)
    m=lambda p:mir(p);bandf=lambda p:smax(np.sqrt((np.sqrt((p[...,0]/.93)**2+(p[...,1]-.01)**2)-.325)**2+(np.maximum(np.abs(p[...,2]+.01)-.018,0))**2)-.016,-p[...,1]+.02,.01)
    cupf=lambda p:(lambda q:smax(ln(q[...,1:]*V(1,1.08))-.09,np.abs(q[...,0]-.3)-.036,.028))(m(p)-V(0,-.02,-.005));padf=lambda p:(lambda q:np.sqrt((ln(q[...,1:]*V(1,1.08))-.068)**2+(q[...,0]-.262)**2)-.026)(m(p)-V(0,-.02,-.005));disc=lambda p:(lambda q:smax(ln(q[...,1:])-.056,np.abs(q[...,0]-.337)-.01,.008))(m(p)-V(0,-.02,-.005));bo=lambda p:(lambda q:smax(mark(q[...,2],q[...,1],BOLT,0,0,.04),np.abs(q[...,0]-.348)-.007,.003))(m(p)-V(0,-.02,-.005))
    lo,hi=(-.4,-.16,-.13),(.4,.38,.13);add('phones',hm(lambda p:np.minimum(bandf(p),cupf(p)),lo,hi,.0075),WHITE,1,tris=2600,rough=.22);add('pad',hm(padf,lo,(.4,.12,.13),.0075),NAVY,1,tris=900,rough=.7);add('disc',hm(disc,lo,(.4,.1,.13),.006),CYAN,1,tris=400,glow=.5,rough=.1);add('dbolt',hm(bo,lo,(.4,.1,.13),.0045),NAVY,1,tris=260)
    B=prof([(-.6,.205,.165),(-.53,.24,.19),(-.35,.238,.188),(-.12,.238,.178),(-.02,.21,.15),(.05,.13,.11),(.085,.1,.095)]);f=jacket(B,(.106,.108,.1),fo=1.25,seed=3);add('coat',mesh(f,(-.7,-.68,-.24),(.7,.16,.26),.0095),(.95,.95,.97),armW,tris=6200,rough=.85)
    add('print',mesh(patch(f,lambda p:np.maximum(mark(p[...,0],p[...,1],BOLT,0,-.17,.095),.02-p[...,2]),.002,.006,.004),(-.12,-.29,.05),(.12,-.05,.25),.0055),W1,0,tris=600,ink=1,rough=.5)
    add('kanga',mesh(patch(f,lambda p:np.maximum(poly2(np.abs(p[...,0]),p[...,1],[(-.01,-.33),(.075,-.33),(.135,-.43),(.135,-.51),(-.01,-.51)]),.02-p[...,2]),.007,.009),(-.16,-.54,.05),(.16,-.3,.26),.007),(.9,.9,.94),0,tris=900,rough=.85)
    add('hem',mesh(lambda p:band(p,-.595,.032,.21,.17,.018,46,.0035),(-.27,-.65,-.23),(.27,-.53,.23),.007),W1,0,tris=1500,ink=1,rough=.85);cuffs(W1,1,R=.078);hood(W1,1,.142)
    st=lambda p:np.minimum(cap(mir(p),(.045,.045,.15),(.056,-.1,.2),.0062),cap(mir(p),(.056,-.1,.2),(.056,-.125,.203),.0095));add('string',mesh(st,(-.09,-.15,.1),(.09,.08,.24),.005),NAVY,0,tris=360)
    pants((.095,.076,.06),(.11,.125,.2),.35,tris=2600);A=KN+(AN-KN)*.72;u=(AN-KN)/ln(AN-KN)
    def warm(p):q=p-A;y=q@u;r=ln(q-y[...,None]*u);a=np.arctan2(q[...,0],q[...,2]);return smax(np.abs(r-.078-.02*sm(-.1,.1,y)-.012*np.sin(y*85+np.sin(a*2)))-.012,np.abs(y)-.1,.014)
    pair('warm',mesh(warm,A-V(.15,.14,.15),A+V(.15,.14,.15),.0075),(.95,.95,.97),10,tris=1100,rough=.9);hands(NAVY,tip=(1,.86,.76));shoes(W1,WHITE,NAVY,ui=1,chunk=.055)
def L_cap():
    sk=(.62,.38,.25);headskin(sk);hair([],scalp(.004,lambda p:np.where(p[...,2]>.06,.08-p[...,1],-.09-p[...,1]+.25*np.clip(p[...,2]+.05,0,1))),ink=0,rgb=(.16,.12,.12),tris=1300,groove=.004)
    dome=lambda p:smax(ell(p,(0,.075,-.02),(.268,.235,.262)),.095-p[...,1]+.12*p[...,2],.012)
    c=lambda p:np.minimum(dome(p)+.0025*np.exp(-(np.sin(np.arctan2(p[...,0],p[...,2]+.02)*3)/.05)**2),ell(p,(0,.312,-.02),(.022,.014,.022)))
    add('cap',hm(c,(-.3,.0,-.32),(.3,.35,.28),.0085),W1,1,tris=2200,ink=1,rough=.75)
    add('capband',hm(patch(dome,lambda p:np.abs(p[...,1]-.105+.12*p[...,2]*-1)-.024,.002,.008),(-.3,.02,-.32),(.3,.19,.28),.0075),NAVY,1,tris=1500,rough=.7)
    brim=lambda p:(lambda q:smax(np.abs(q[...,1]-.55*q[...,0]**2*-1-.0)-.009,np.sqrt((q[...,0]/.17)**2+((q[...,2]+.02)/.185)**2)*.17-.17,.01))(rot(p,(0,.07,-.24),0,-.22));add('brim',hm(brim,(-.2,-.05,-.48),(.2,.2,-.05),.0075),W1,1,tris=900,ink=1,rough=.75)
    add('capstar',hm(patch(dome,lambda p:np.maximum(mark(p[...,0],p[...,1],STAR,0,.2,.05),.05-p[...,2]),.002,.007,.003),(-.07,.13,.1),(.07,.27,.3),.0055),WHITE,1,tris=360)
    gl=lambda p:(lambda m:poly2(m[...,0],m[...,1],[(.012,.05),(.1,.062),(.196,.045),(.2,.0),(.165,-.05),(.075,-.052),(.028,-.02)])-.006)(mir(p));srf=lambda p:ell(p,(0,0,.01),(.25,.3,.262))
    add('shade',hm(lambda p:np.maximum(smax(np.abs(srf(p))-.007,gl(p)+.007,.006),-p[...,2]),(-.23,-.09,.05),(.23,.09,.31),.006),(.07,.08,.16),1,tris=900,rough=.04)
    add('frame',hm(lambda p:np.maximum(np.minimum(smax(np.abs(srf(p))-.012,np.abs(gl(p))-.007,.006),np.minimum(smax(np.abs(srf(p))-.009,np.maximum(np.abs(p[...,1]-.03)-.01,np.abs(p[...,0])-.03),.005),cap(mir(p),(.2,.03,.16),(.246,.02,-.02),.009))),-p[...,2]-.03),(-.27,-.09,-.04),(.27,.09,.31),.006),GOLD,1,tris=1700,metal=1,rough=.2)
    o=openw(.08,.07);tee((.13,.15,.25),mk=None);f=jacket(opn=o,seed=5)
    def reg(p):m=mir(p);d=limb(m,SH,EL,WR)[0];return np.where(d<.17,m[...,0]-.2+.12*np.clip(p[...,1]+.02,-.12,.12),-1.)
    coat2(f,reg,W1,WHITE,1,0,rough=.7)
    zipper(f,o,WHITE,0,0,.01);hem(WHITE,o=lambda y:.075);cuffs(WHITE);pockets(f,WHITE,x=.16,w=.012)
    add('letter',mesh(patch(f,lambda p:np.maximum(mark(p[...,0],p[...,1],STAR,.145,-.13,.045),.02-p[...,2]),.002,.007,.003),(.08,-.19,.05),(.21,-.07,.22),.005),GOLD,0,tris=360,rough=.5)
    def chain(p):
        d=np.full(p.shape[:-1],1.,np.float32)
        for i in range(27):a=(i-13)/13*2.3;d=np.minimum(d,ell(p,(math.sin(a)*.1,-.05-math.cos(a)*.1+.06,.125+.045*math.cos(a)),(.0125,.0125,.009)))
        return d
    add('chain',mesh(chain,(-.13,-.14,.05),(.13,.08,.2),.0055),GOLD,0,tris=1500,metal=1,rough=.2);add('pend',mesh(lambda p:smax(mark(p[...,0],p[...,1],STAR,0,-.145,.042),np.abs(p[...,2]-.178)-.011,.006),(-.06,-.2,.15),(.06,-.09,.21),.0045),GOLD,0,tris=360,metal=1,rough=.18)
    P=(.3,.36,.55);cg=lambda p,d,T,a:smin(d,smax(box(mir(p),(.228,-.86,.005),(.028,.075,.062),.014),-9*np.ones_like(d),.01),.008)
    pants((.138,.128,.112),P,1.5,stack=.026,extra=cg,seed=4);fl=lambda p:box(mir(p),(.246,-.803,.005),(.018,.022,.068),.008);add('flap',mesh(fl,(-.28,-.84,-.08),(.28,-.77,.09),.006),(.24,.29,.46),legW,tris=300,rough=.8)
    hands(sk);shoes((.13,.15,.25),WHITE,W1,ai=1,chunk=.05,emb=STAR)
def L_cyber():
    headskin((1,.88,.79));b=[];g=[]
    for x,X,Y in[(-.17,-.2,.03),(-.1,-.13,.07),(-.02,-.05,.075),(.05,.03,.07),(.12,.11,.07),(.18,.19,.04)]:c=math.sqrt(max(.01,1-(X/.262)**2));g.append(([(x*.5,.24,.04),(x*.95,.21,.18*c),((x+X)/2,.14,.252*c),(X,Y,.247*c)],.044,dict(tip=.2)))
    for s in(-1,1):g.append(([(s*.2,.12,.1),(s*.245,.02,.12),(s*.235,-.12,.12),(s*.2,-.25,.13)],.034));g.append(([(s*.1,.2,-.1),(s*.2,.2,-.09),(s*.26,.19,-.08)],.07,dict(tip=.6)))
    for i in range(9):a=1.5+i/8*(2*math.pi-3);S,C=math.sin(a),math.cos(a);q=1 if S>0 else -1;g.append(([(S*.22,-.12,C*.23-.02),(S*.262,.03,C*.262-.03),(S*.2+q*.05,.17,C*.19-.04),(q*.24,.2,-.09)],.055,dict(tip=.5)))
    hair(g,scalp(.016,lambda p:np.where(p[...,2]>.02,.09-p[...,1],-.1-p[...,1])),tris=4200)
    TP=[(.27,.2,-.08),(.38,.27,-.1),(.46,.13,-.12),(.47,-.1,-.12),(.44,-.33,-.09),(.4,-.52,-.03)]
    ids=[[bone(f'tail{s}_{j}',H+V(*TP[[0,2,3][j]])*V(1-2*s,1,1),1) for j in range(3)] for s in(0,1)]
    for s in(0,1):
        for j in(1,2):BN[ids[s][j]]=(BN[ids[s][j]][0],BN[ids[s][j]][1],ids[s][j-1])
    def tl(p):
        d=lock(p,TP,.085,tip=.05,pw=2.2,n=14)
        for o,r in((V(.05,-.02,.02),.05),(V(-.045,-.05,.03),.05),(V(.0,-.04,-.05),.055)):d=smin(d,lock(p,[tuple(V(*q)+o*min(1,i*.6)*(1.3 if i>3 else 1)) for i,q in enumerate(TP)],r,tip=.05,pw=2.4,n=12),.014)
        return d
    vt=hm(tl,(.18,-.62,-.28),(.62,.42,.14),.0085)
    for s in(0,1):
        def w(v,s=s):W=np.zeros((len(v),len(BN)));q=(v-H);y=q[:,1];x=np.abs(q[:,0]);a=sm(.38,.44,x)*sm(.25,.0,y);b=sm(.0,-.22,y);W[:,ids[s][0]]=1-a;W[:,ids[s][1]]=a*(1-b);W[:,ids[s][2]]=a*b;return W
        add(f'twin{s}',vt if s==0 else flip(vt),lambda v:V(1,1,1)*(.62+.38*sm(-.5,.2,v[:,1]-H[1]))[:,None],w,tris=2300,ink=1,rough=.35,ao=.35)
    e=V(.27,.205,-.08);ax=V(.9,.42,-.1);ax/=ln(ax);rg=hm(lambda p:np.minimum(ring(p,e,ax,.02,.058,.017),1),e-.1,e+.1,.006);[add(f'tie{i}',x,CYAN,1,tris=420,glow=.55,rough=.1) for i,x in enumerate((rg,flip(rg)))]
    srf=lambda p:ell(p,(0,.0,.0),(.262,.3,.262));vz=lambda y0,h0,h1:lambda p:np.maximum(np.abs(p[...,1]-y0)-(h0+(h1-h0)*sm(.05,.22,np.abs(p[...,0]))),-p[...,2]-.02)
    add('visor',hm(lambda p:smax(np.abs(srf(p)-.008)-.014,vz(.015,.062,.04)(p),.012),(-.3,-.07,-.05),(.3,.1,.3),.007),(.08,.09,.17),1,tris=1700,rough=.06)
    add('vline',hm(lambda p:np.minimum(smax(np.abs(srf(p)-.018)-.0075,vz(.018,.024,.008)(p)*1.,.006),9),(-.3,-.03,-.0),(.3,.07,.31),.006),CYAN,1,tris=1000,glow=.7,rough=.1);pod=lambda p:(lambda m:smax(ln(m[...,1:]-V(.015,-.02))-.055,np.abs(m[...,0]-.27)-.026,.016))(mir(p));add('pod',hm(pod,(-.32,-.06,-.1),(.32,.09,.06),.007),WHITE,1,tris=700,rough=.25)
    D=(.17,.2,.33);P=prof([(-.42,.19,.148),(-.36,.212,.165),(-.12,.226,.166),(-.02,.2,.145),(.05,.135,.115),(.12,.125,.118),(.15,.128,.122)]);o=lambda y:np.interp(y,[-.5,-.05,.16],[.004,.004,.05]);f=jacket(P,(.09,.094,.088),opn=o,seed=7,fo=.9);tee(WHITE)
    def reg(p):m=mir(p);d,T,_=limb(m,SH,EL,WR);return np.where(d<.17,np.minimum(.24-m[...,0],(1.1-T)*.25),1.)
    coat2(f,reg,WHITE,D,0,0,tris=(2200,4600),rough=.4);R=lambda p:np.minimum(np.maximum(np.abs(np.abs(p[...,0])-.1-.25*np.maximum(0,p[...,1]+.2))-.0075,np.abs(p[...,1]+.2)-.17),np.maximum(np.abs(p[...,1]+.335)-.0075,.1-np.abs(p[...,0])));add('neon',mesh(patch(f,lambda p:np.maximum(R(p),.02-p[...,2]),.002,.006,.003),(-.24,-.4,0),(.24,.0,.24),.006),CYAN,0,tris=900,glow=.65,rough=.1)
    A=EL+(WR-EL)*.35;pair('aline',mesh(lambda p:ring(p,A,AX,.008,.1,.008),A-.15,A+.15,.0065),CYAN,4,tris=420,glow=.65);cuffs(CYAN,n=0,t=.013,glow=.35,rough=.3);collar=patch(f,lambda p:np.abs(p[...,1]-.142)-.012,.0,.009);add('ctrim',mesh(collar,(-.17,.1,-.16),(.17,.18,.17),.0065),CYAN,0,tris=700,glow=.6)
    f=pants((.108,.082,.075),(1,.88,.79),.0,tris=1800,rough=.5);sh=lambda p,d=None:smax(f(p)-.022-.008*np.sin(np.arctan2(p[...,0],p[...,2])*5),-.76-p[...,1],.012);add('shorts',mesh(sh,(-.3,-.8,-.22),(.3,-.42,.22),.009),NAVY,legW,tris=1800,rough=.7)
    bt=lambda p:smax(f(p)-.017-.006*np.sin(p[...,1]*40)**6,p[...,1]+1.02-.03*np.sin(np.arctan2(p[...,2],1)),.012);add('boot',mesh(bt,(-.3,-1.42,-.2),(.3,-.98,.2),.0085),WHITE,legW,tris=2000,rough=.28);bl=patch(bt,lambda p:np.minimum(np.abs(p[...,1]+1.045)-.01,np.maximum(np.abs(p[...,2])-.008,.1-np.abs(p[...,0]))),.002,.006,.003);add('bline',mesh(bl,(-.3,-1.32,-.2),(.3,-1.0,.2),.0065),CYAN,legW,tris=1300,glow=.6)
    hands((.13,.15,.25),tip=CYAN);shoes(WHITE,CYAN,W1,ai=1,chunk=.06,rough=.25,lace=NAVY)
def L_punk():
    headskin((.97,.78,.63));D=(.17,.15,.22);hair([],scalp(.002,lambda p:np.where(p[...,2]>.04,.1-p[...,1]-.0*p[...,0],-.13-p[...,1]+.3*np.clip(p[...,2]+.03,0,1))),ink=0,rgb=D,tris=1500,groove=.002);g=[]
    for i in range(9):
        a=.86-i*.37;S,C=math.sin(a),math.cos(a);l=[.3,.36,.4,.42,.4,.37,.32,.27,.2][i];n=V(0,C,S);t=V(0,S,-C);b=V(0,.03,-.02)
        for x in(-.024,.024):q=lambda k,m:tuple(b+n*k+t*m+V(x*(1 if m<.05 else .2),0,0));g.append(([q(.17,0),q(.25,.01),q(.24+l*.55,.05),q(.24+l*.8,.14+.02*(i%2))],.058))
    hair(g,None,k=.022,tris=4200,lo=(-.12,-.3,-.62),hi=(.12,.66,.5),name='mohawk')
    stu=lambda p:np.minimum(tor(rot(mir(p),(.25,-.08,.0),1,.2),(0,0,0),.024,.0055,0),ln(mir(p)-V(.243,.0,-.01))-.008);add('ear',hm(stu,(-.29,-.13,-.05),(.29,.03,.05),.0045),GOLD,1,tris=420,metal=1,rough=.2)
    sp=lambda p:union([cap(p,(math.sin(a)*.095,.125,math.cos(a)*.095-.02),(math.sin(a)*.14,.128,math.cos(a)*.14-.02),.0135,.002) for a in np.arange(-2.6,2.7,.52)],.001);add('choke',mesh(lambda p:band(p+V(0,0,.02),.125,.022,.09,.092,.01),(-.13,.08,-.14),(.13,.17,.11),.006),(.1,.1,.14),0,tris=700,rough=.35);add('spike',mesh(sp,(-.17,.09,-.18),(.17,.16,.15),.0055),STEEL,0,tris=900,metal=1,rough=.2)
    L=(.12,.125,.17);o=openw(.075,.1);tee(W1,1,STAR,(.08,.08,.12),0,.06,-.22);f=jacket(opn=o,seed=9,fo=1.2);coat(f,L,rough=.3);zipper(f,o)
    lap=lambda p:np.maximum(poly2(np.abs(p[...,0]),p[...,1],[(.085,.07),(.15,.06),(.185,-.05),(.15,-.075),(.165,-.1),(.082,-.25)]),.02-p[...,2]);add('lapel',mesh(patch(f,lap,.008,.009),(-.22,-.28,0),(.22,.12,.24),.0065),(.17,.175,.24),0,tris=1500,rough=.28)
    pin=lambda p:union([ln(mir(p)-V(.13+.0*i,-.0-.0*i,.13))-.001 for i in range(1)]+[cap(mir(p),(.12+i*.036,.078-i*.012,z),(.128+i*.04,.122-i*.012,z),.0135,.002) for i in range(4) for z in(-.035,.03)],.001);add('studs',mesh(pin,(-.28,.02,-.07),(.28,.15,.16),.0055),STEEL,armW,tris=1400,metal=1,rough=.2)
    zp=lambda p:np.minimum(cap(mir(p),(.115,-.33,.175),(.175,-.29,.13),.0065),cap(p,(.1,-.17,.17),(.17,-.15,.13),.0055));add('zpk',mesh(patch(f,lambda p:np.minimum(cap(mir(p)*V(1,1,0),(.115,-.34,0),(.18,-.29,0),.008),cap(p*V(1,1,0),(-.17,-.13,0),(-.115,-.15,0),.007)),.001,.007,.003),(-.22,-.38,.02),(.22,-.1,.23),.0055),STEEL,0,tris=700,metal=1,rough=.25)
    blt=lambda p:band(p,-.545,.02,.185,.142,.012);add('belt',mesh(blt,(-.22,-.58,-.18),(.22,-.51,.18),.0065),(.08,.08,.1),0,tris=900,rough=.35);add('buckle',mesh(lambda p:box(p,(0,-.545,.155),(.03,.024,.012),.006),(-.05,-.58,.13),(.05,-.51,.18),.0045),GOLD,0,tris=200,metal=1,rough=.2);add('chain',mesh(lambda p:union([ell(p,(.1+.11*math.sin(i/9*3.14)*.9+.03*i/9,-.55-.13*math.sin(i/9*3.14),.13-.12*i/9),(.0115,.0115,.0115)) for i in range(10)],.002),(.06,-.72,-.02),(.26,-.52,.17),.005),STEEL,0,tris=900,metal=1,rough=.2)
    def rgb(v):y=v[:,1];r=np.zeros(len(v));m=mir(v);r=((np.abs(y+.93)<.012)|(np.abs(y+.965)<.01)|(np.abs(y+.76)<.01))&(v[:,2]>.05)&(np.abs(m[:,0]-.125)<.055)&~((np.abs(y+.93)<.02)&(v[:,0]<0));p=(np.sin(v[:,1]*60)>.86)|(np.sin(np.arctan2(m[:,0]-.13,v[:,2])*7)>.93);c=np.where(p[:,None],V(.72,.2,.32),V(.46,.12,.24));return np.where(r[:,None],V(.97,.78,.63),c)
    pants((.106,.088,.072),rgb,1.,tris=9000);hands(L,tip=(.97,.78,.63),rough=.3);cuffs(STEEL,n=0,at=.98,h=.014,t=.012,R=.06,metal=1,rough=.25);shoes((.12,.125,.17),(.2,.2,.26),W1,ai=1,high=.15,chunk=.058,rough=.25,li=1,lace=W1,emb=STAR)
def L_ninja():
    headskin((.97,.80,.66),ears=False);D,D2=(.15,.18,.31),(.1,.115,.2);op=lambda p:np.maximum(ell(p,(0,.035,.24),(.198,.1,.2)),-p[...,2]+.02)
    def hd(p):d=ell(p,(0,.04,-.035),(.272,.27,.265));d=smin(d,ell(p,(0,-.11,-.02),(.215,.17,.2)),.08);d=smin(d,cap(p,(0,.2,-.12),(0,.3,-.31),.14,.025),.1);a=np.arctan2(p[...,0],p[...,2]);d=d-.006*np.sin(p[...,1]*38+a*2+2*np.sin(a*2))*sm(.1,-.2,p[...,2]);d=smax(d,-op(p),.018);return smin(d,smax(np.abs(op(p))-.017,np.abs(ell(p,(0,.03,-.03),(.27,.27,.262)))-.014,.01),.012)
    add('hood',hm(hd,(-.3,-.31,-.4),(.3,.38,.29),.0085),D,1,tris=3400,rough=.8);mk=lambda p:smax(np.abs(skull(p)-.016-.004*np.sin(p[...,1]*70+4*p[...,0]**2*60))-.012,np.maximum(p[...,1]+.035-.35*np.abs(p[...,0])**1.4,-p[...,2]),.01);add('mask',hm(mk,(-.28,-.29,-.02),(.28,.05,.3),.0075),D2,1,tris=1700,rough=.8)
    pl=lambda p:smax(np.abs(ell(p,(0,.04,-.035),(.272,.27,.265))-.02)-.01,np.maximum(poly2(np.abs(p[...,0]),p[...,1],[(-.01,.145),(.1,.135),(.115,.17),(.09,.2),(-.01,.21)]),-p[...,2]),.007);add('plate',hm(pl,(-.14,.11,.1),(.14,.24,.3),.006),STEEL,1,tris=700,metal=1,rough=.25);add('pbolt',hm(lambda p:smax(np.abs(ell(p,(0,.04,-.035),(.272,.27,.265))-.032)-.006,np.maximum(mark(p[...,0],p[...,1],BOLT,0,.172,.032),-p[...,2]),.002),(-.05,.12,.1),(.05,.22,.3),.0045),W1,1,tris=220,ink=1)
    g=[([(x*.6,.14,.2),(x,.12,.245),(X,.05,.252)],.026) for x,X in((-.09,-.13),(-.03,-.06),(.04,.03),(.1,.13))];hair(g,None,tris=700,lo=(-.18,.0,.15),hi=(.18,.18,.31),res=.006,groove=0)
    f=jacket(prof([(-.6,.225,.17),(-.5,.2,.152),(-.4,.178,.14),(-.12,.222,.162),(-.02,.2,.145),(.05,.13,.11),(.09,.105,.1)]),(.1,.108,.078),fo=1.35,seed=11);add('coat',mesh(f,(-.68,-.68,-.24),(.68,.16,.26),.0095),D,armW,tris=6200,rough=.8)
    ov=lambda p:np.abs(p[...,0]*.55-(p[...,1]+.13)*.62)-.02;add('lapel',mesh(patch(f,lambda p:np.maximum(np.minimum(np.maximum(ov(p),-(p[...,0]+.1)),np.maximum(ov(p*V(-1,1,1)),np.maximum(p[...,0]-.02,-9))),np.maximum(.0-p[...,2],-.36-p[...,1])),.004,.009),(-.22,-.4,0),(.22,.1,.24),.007),D2,0,tris=900,rough=.7)
    sash=lambda p:band(p,-.41,.045,.185,.147,.016)-.004*np.sin(p[...,1]*150);add('sash',mesh(lambda p:np.minimum(sash(p),np.minimum(box(rot(p,(.1,-.52,.165),2,.15),(0,0,0),(.03,.11,.009),.006),box(rot(p,(.05,-.5,.17),2,-.2),(0,0,0),(.026,.09,.009),.006))),(-.25,-.66,-.21),(.25,-.34,.22),.007),W1,0,tris=1900,ink=1,rough=.75)
    ids=[bone('scarf0',(.08,.07,-.13),0),bone('scarf1',(.14,.0,-.3),0),bone('scarf2',(.2,-.12,-.46),0)];BN[ids[1]]=(*BN[ids[1]][:2],ids[0]);BN[ids[2]]=(*BN[ids[2]][:2],ids[1])
    sc=lambda p:tor(rot(p,(0,.075,-.01),0,-.15),(0,0,0),.12,.048,1,(1,.95))-.007*np.sin(np.arctan2(p[...,0],p[...,2])*3+p[...,1]*70);add('scarf',mesh(sc,(-.24,-.03,-.22),(.24,.18,.21),.0085),W1,0,tris=1800,ink=1,rough=.8)
    def tailf(o,s):
        P=spline([(.05,.08,-.12),(.1+o,.05,-.2),(.15+o*2,-.03,-.32),(.2+o*2.6,-.16,-.44),(.25+o*3,-.36,-.5)],16)
        def f(p):
            d=np.full(p.shape[:-1],9.,np.float32);
            for j in range(15):
                t=j/15;w=.045+.045*t;a=P[j];b=P[j+1];u=(b-a)/ln(b-a);x=V(1,0,.25);x=x-u*(x@u);x/=ln(x);n=np.cross(u,x);q=p-a;y=q@u;d=np.minimum(d,ln(np.stack([np.maximum(np.abs(q@x)-w,0),np.maximum(np.abs(q@n+.012*np.sin((q@x)*45+s))-.004,0),np.maximum(np.maximum(-y,y-ln(b-a)),0)],-1))-.0065)
            return d
        return f
    def w(v):z=v[:,2];W=np.zeros((len(v),len(BN)));a=sm(-.12,-.2,z);b=sm(-.24,-.34,z);c=sm(-.38,-.5,z);W[:,0]=1-a;W[:,ids[0]]=a*(1-b);W[:,ids[1]]=a*b*(1-c);W[:,ids[2]]=a*b*c;return W
    a,b=tailf(.02,0),tailf(-.06,2);add('ends',mesh(lambda p:np.minimum(a(p),b(p)),(-.2,-.44,-.56),(.48,.18,-.08),.0085),lambda v:V(1,1,1)*(.7+.3*sm(-.4,.05,v[:,1]))[:,None],w,tris=2200,ink=1,rough=.8)
    d0=V(-.23,-.42,-.2);d1=V(.2,.2,-.21);u=(d1-d0)/ln(d1-d0);add('brush',mesh(lambda p:np.minimum(cap(p,d0,d1,.021),np.minimum(cap(p,d1,d1+u*.02,.021,.03),1)),(-.28,-.47,-.26),(.28,.28,-.15),.0075),(.5,.27,.16),0,tris=700,rough=.4);add('ferr',mesh(lambda p:np.minimum(smax(cap(p,d1-u*.03,d1+u*.05,.031),np.abs((p-d1)@u-.01)-.03,.006),smax(cap(p,d0,d0+u*.1,.026),np.abs((p-d0)@u-.03)-.03,.006)),(-.28,-.47,-.26),(.28,.28,-.15),.006),GOLD,0,tris=600,metal=1,rough=.2);add('tip',mesh(lambda p:lock(p,[d1+u*.03,d1+u*.08,d1+u*.15+V(.0,0,-.005),d1+u*.22+V(.02,.0,0)],.05,tip=.02),d1-.03,d1+V(.25,.28,.08),.007),W1,0,tris=500,ink=1,rough=.3)
    wr=lambda p,A,u,R,h:(lambda q:(lambda y:smax(np.abs(ln(q-y[...,None]*u)-R-.006*np.sin(y*170+np.arctan2(q[...,2],q[...,0])))-.01,np.abs(y)-h,.012))(q@u))(p-A)
    A=EL+(WR-EL)*.68;pair('wrap',mesh(lambda p:wr(p,A,AX,.094,.075),A-.16,A+.16,.0065),(.86,.84,.8),4,tris=1400,rough=.9);pants((.13,.115,.066),D,1.3,seed=6);A2=KN+(AN-KN)*.7;u2=(AN-KN)/ln(AN-KN);pair('swrap',mesh(lambda p:wr(p,A2,u2,.088,.11),A2-.17,A2+.17,.0065),(.86,.84,.8),10,tris=1700,rough=.9)
    hands(D2,tip=(.97,.80,.66));shoes(D2,(.2,.22,.32),W1,ai=1,li=1,lace=W1,chunk=.03)
def L_rider():
    def shell(p):d=ell(p,(0,.035,-.03),(.29,.285,.305));d=smin(d,ell(p,(0,-.13,.06),(.215,.13,.24)),.09);d=smin(d,ell(p,(0,-.1,-.12),(.235,.15,.2)),.08);return smax(d,-.235-p[...,1],.02)
    vis=lambda p:np.maximum(poly2(np.abs(p[...,0]),p[...,1],[(-.02,.105),(.12,.125),(.235,.12),(.285,.05),(.25,-.035),(.13,-.055),(.05,-.085),(-.02,-.085)]),-p[...,2]-.03)
    add('shell',hm(lambda p:smin(smax(shell(p),-np.maximum(vis(p),-shell(p)-.03),.012),smax(np.abs(vis(p))-.012,np.abs(shell(p))-.012,.008),.01),(-.32,-.26,-.36),(.32,.35,.33),.0085),WHITE,1,tris=3800,rough=.16)
    add('visor',hm(lambda p:smax(np.abs(shell(p)+.014)-.012,vis(p)-.004,.006),(-.31,-.12,-.08),(.31,.15,.33),.0075),(.07,.09,.17),1,tris=1500,rough=.03);add('glint',hm(lambda p:smax(np.abs(shell(p)+.0)-.0075,np.maximum(poly2(np.abs(p[...,0]),p[...,1],[(.06,.045),(.2,.085),(.225,.055),(.075,.01)]),-p[...,2]),.004),(-.25,-.02,.05),(.25,.11,.33),.006),CYAN,1,tris=500,glow=.75)
    st=lambda p:np.maximum(np.minimum(np.abs(p[...,0])-.032,np.abs(np.abs(p[...,0])-.068)-.011),np.where(p[...,2]>.1,.13-p[...,1],-.15-p[...,1]));add('stripe',hm(patch(shell,st,.002,.007),(-.1,-.2,-.38),(.1,.35,.3),.0075),W1,1,tris=1800,ink=1,rough=.15)
    fin=lambda p:(lambda m:smax(lock(m,[(.17,.2,.03),(.2,.31,-.03),(.21,.38,-.14),(.2,.41,-.27)],.062,tip=.05),-9*np.ones(p.shape[:-1]),.01))(mir(p));add('fin',hm(fin,(-.29,.1,-.32),(.29,.47,.12),.0085),W1,1,tris=1100,ink=1,rough=.15)
    chin=lambda p:np.minimum(smax(np.abs(shell(p)-.002)-.009,np.maximum(poly2(np.abs(p[...,0]),p[...,1],[(-.01,-.115),(.05,-.115),(.085,-.15),(.06,-.195),(-.01,-.195)]),-p[...,2]),.006),smax(ln((mir(p)-V(0,.03,-.02))[...,1:])-.052,np.abs(mir(p)[...,0]-.292)-.018,.012));add('chin',hm(chin,(-.33,-.23,-.1),(.33,.1,.34),.007),W1,1,tris=1200,ink=1,rough=.2);add('vent',hm(lambda p:union([smax(np.abs(shell(p)-.008)-.007,np.maximum(np.maximum(np.abs(p[...,1]+y)-.0065,np.abs(p[...,0])-.042),-p[...,2]),.003) for y in(.138,.158,.178)],.001),(-.06,-.2,.1),(.06,-.12,.34),.0055),(.08,.09,.15),1,tris=400)
    P=prof([(-.56,.2,.155),(-.48,.2,.155),(-.38,.185,.145),(-.12,.23,.168),(-.02,.208,.15),(.05,.14,.12),(.1,.115,.112),(.125,.112,.11)]);f=jacket(P,(.094,.096,.084),fo=.8,seed=13)
    def reg(p):m=mir(p);d,T,_=limb(m,SH,EL,WR);return np.minimum(np.maximum(np.maximum(m[...,0]-.08-.15*np.clip(p[...,1]+.25,0,.4),-p[...,2]),p[...,1]-.1),np.where(d<.17,(1.15-T)*.25,1.))
    coat2(f,reg,WHITE,W1,0,1,tris=(3000,4200),rough=.32);add('chest',mesh(patch(f,lambda p:np.maximum(mark(p[...,0],p[...,1],BOLT,0,-.16,.075),.02-p[...,2]),.002,.007,.004),(-.1,-.26,.05),(.1,-.06,.24),.0055),NAVY,0,tris=420,rough=.4)
    pd=lambda p:smax(np.abs(ell(mir(p),(.215,.0,0),(.112,.095,.115)))-.012,-.02-mir(p)[...,1]+.0*p[...,0],.012);add('pad',mesh(pd,(-.36,-.06,-.15),(.36,.13,.15),.008),WHITE,lambda v:(lambda W:W)(np.stack([np.full(len(v),.4) if i==0 else np.where((v[:,0]>0)==(i==2),.6,0) if i in(2,3) else np.zeros(len(v)) for i in range(len(BN))],1)),tris=1500,rough=.18);add('padl',mesh(patch(lambda p:ell(mir(p),(.215,.0,0),(.112,.095,.115)),lambda p:np.abs(p[...,2])-.02,.014,.006),(-.36,-.0,-.05),(.36,.14,.05),.0065),NAVY,lambda v:np.stack([np.full(len(v),.4) if i==0 else np.where((v[:,0]>0)==(i==2),.6,0) if i in(2,3) else np.zeros(len(v)) for i in range(len(BN))],1),tris=700)
    e=ell;pair('elbow',mesh(lambda p:smax(np.abs(ell(p,EL+V(.02,.01,-.02),(.085,.09,.095)))-.011,(p-EL)@V(-.7,-.7,.75)-.0,.012),EL-.14,EL+.14,.008),NAVY,armW,tris=700,rough=.3);belt=lambda p:band(p,-.52,.024,.205,.16,.013);add('belt',mesh(belt,(-.24,-.56,-.19),(.24,-.48,.19),.007),NAVY,0,tris=900,rough=.35);add('buck',mesh(lambda p:smax(ln((p-V(0,-.52,0))[...,:2])-.036,np.abs(p[...,2]-.172)-.014,.008),(-.05,-.57,.15),(.05,-.47,.2),.005),CYAN,0,tris=300,glow=.6)
    f=pants((.116,.098,.082),NAVY,.8,rough=.4);kp=lambda p:smax(np.abs(ell(mir(p),(.125,-.95,.03),(.088,.12,.105)))-.011,-p[...,2]+.045,.012);add('knee',mesh(kp,(-.24,-1.1,.0),(.24,-.8,.16),.008),WHITE,lambda v:np.stack([np.where((v[:,0]>0)==(i%2==0),.5,0) if i in(8,9,10,11) else np.zeros(len(v)) for i in range(len(BN))],1),tris=1000,rough=.18);side(f,W1,1,.02)
    bt=lambda p:smax(f(p)-.018,p[...,1]+1.1-.02*np.sin(p[...,2]*20),.012);add('boot',mesh(bt,(-.3,-1.42,-.2),(.3,-1.05,.2),.0085),W1,legW,tris=1800,ink=1,rough=.25);cuffs(NAVY,n=0,R=.074,rough=.35);hands(NAVY,rough=.35);shoes(W1,NAVY,WHITE,ui=1,chunk=.045,rough=.25,lace=NAVY)
def L_phantom():
    D,D2=(.14,.145,.23),(.095,.1,.165);op=lambda p:np.maximum(ell(p,(0,-.015,.24),(.2,.225,.25)),-p[...,2]-.05)
    def hd(p):
        a=np.arctan2(p[...,0],p[...,2]);d=ell(p,(0,.04,-.04),(.292,.295,.285));d=smin(d,ell(p,(0,-.15,-.03),(.24,.17,.22)),.09);m=mir(p);d=smin(d,lock(m,[(.13,.2,-.02),(.19,.32,-.04),(.23,.44,-.06),(.245,.5,-.05)],.095,tip=.08,pw=1.3),.045);d=d-.007*np.sin(p[...,1]*30+2*np.sin(a*2))*sm(.12,-.15,p[...,2]);d=smax(d,-op(p),.02);return d
    add('hood',hm(hd,(-.34,-.34,-.36),(.34,.56,.29),.0088),D,1,tris=4200,rough=.75);add('rim',hm(lambda p:smax(np.abs(op(p))-.02,np.abs(ell(p,(0,.0,-.03),(.29,.33,.275)))-.022,.016),(-.27,-.33,-.06),(.27,.3,.31),.0078),W1,1,tris=2200,ink=1,rough=.6);inn=lambda p:(lambda m:smax(lock(m,[(.17,.27,.04),(.205,.36,.005),(.23,.44,-.02)],.052,tip=.08,pw=1.3),.0-p[...,2]-.03,.01))(mir(p));add('inner',hm(inn,(-.31,.2,-.06),(.31,.5,.12),.007),W1,1,tris=600,ink=1)
    add('face',hm(lambda p:ell(p,(0,-.005,.0),(.232,.262,.225)),(-.25,-.28,-.02),(.25,.28,.25),.0085),(.03,.035,.06),1,tris=1500,metal=.5,rough=.08)
    f=jacket(prof([(-.56,.21,.16),(-.48,.205,.155),(-.38,.185,.145),(-.12,.23,.168),(-.02,.208,.15),(.05,.15,.125),(.09,.13,.12)]),(.1,.112,.096),fo=1.2,seed=15);coat(f,D,rough=.7)
    ids=[bone(f'cloak{i}',(math.sin(a)*.2,-.42,math.cos(a)*.17),0) for i,a in enumerate((.9,2.3,-2.3,-.9))]
    def cl(p):
        a=np.arctan2(p[...,0],p[...,2]);y=p[...,1];t=np.clip((-.4-y)/.42,0,1);R=.19+.17*t**.85;wv=.03*t*np.sin(a*8+.6);r=np.sqrt(p[...,0]**2+(p[...,2]/.82)**2);hemy=-.8+.045*np.sin(a*4+1)+.05*np.sin(a*9)*0
        d=np.abs(r-R-wv)*.85-.0095;d=smax(smax(d,hemy-y,.01),y+.4,.01);return smax(d,-(np.maximum(np.abs(p[...,0])-.02-.2*t,-p[...,2])),.012)
    def cw(v):
        a=np.arctan2(v[:,0],v[:,2]);t=sm(-.42,-.6,v[:,1]);W=np.zeros((len(v),len(BN)));W[:,0]=1-t;k=np.stack([np.exp(-(((a-c+math.pi)%(2*math.pi)-math.pi)/.7)**2) for c in(.9,2.3,-2.3,-.9)],1);k/=k.sum(1,keepdims=True);W[:,ids]=k*t[:,None];return W
    add('cloak',mesh(cl,(-.42,-.88,-.36),(.42,-.38,.36),.0095),D2,cw,tris=4200,rough=.8);add('chem',mesh(lambda p:smax(cl(p)-.004,p[...,1]-(-.775+.045*np.sin(np.arctan2(p[...,0],p[...,2])*4+1)),.006),(-.42,-.88,-.36),(.42,-.7,.36),.0085),W1,cw,tris=2200,ink=1,rough=.6)
    pw=lambda v:np.stack([np.full(len(v),.45) if i==0 else np.where((v[:,0]>0)==(i==2),.55,0) if i in(2,3) else np.zeros(len(v)) for i in range(len(BN))],1)
    pl=lambda p:union([smax(np.abs(ell(rot(mir(p),(.215+.03*i,.015-.045*i,0),2,-.35-.2*i),(0,0,0),(.12-.006*i,.09,.125-.006*i)))-.011,-rot(mir(p),(.215+.03*i,.015-.045*i,0),2,-.35-.2*i)[...,1]+.01,.01) for i in range(3)],.003);add('plate',mesh(pl,(-.42,-.15,-.15),(.42,.14,.15),.0078),STEEL,pw,tris=2600,metal=1,rough=.3);sp=lambda p:cap(mir(p),(.24,.09,0),(.32,.19,-.02),.025,.002);add('horn',mesh(sp,(-.36,.04,-.06),(.36,.21,.06),.006),GOLD,pw,tris=400,metal=1,rough=.2)
    nl=lambda p:np.maximum(np.minimum(np.abs(np.abs(p[...,0])-.125-.3*np.maximum(0,p[...,1]+.2))-.007,mark(p[...,0],p[...,1],BOLT,0,-.17,.07)),np.maximum(.02-p[...,2],np.abs(p[...,1]+.2)-.17));add('neon',mesh(patch(f,nl,.002,.007,.003),(-.22,-.4,.0),(.22,.0,.24),.0058),CYAN,0,tris=1000,glow=.7)
    cp=lambda p:band(p,-.41,.028,.2,.155,.014);add('belt',mesh(cp,(-.24,-.46,-.19),(.24,-.36,.19),.007),W1,0,tris=900,ink=1,rough=.4);sk=lambda p:np.minimum(smax(ln((p-V(0,-.41,.17))*V(1,1.1,1))-.038,-1*np.minimum(ln(mir(p)-V(.015,-.405,.205))-.012,9),.004),box(p,(0,-.445,.178),(.02,.018,.018),.006));add('skull',mesh(sk,(-.06,-.48,.12),(.06,-.36,.23),.0048),GOLD,0,tris=600,metal=1,rough=.25)
    pants((.106,.09,.07),D2,.9,rough=.7);cuffs(W1,1,R=.086,n=0,t=.014);A=AN;pair('gait',mesh(lambda p:ring(p,A+V(0,.13,0),V(0,1,0),.05,.08,.014,3,.004),A+V(-.13,.05,-.13),A+V(.13,.21,.13),.007),STEEL,10,tris=600,metal=1,rough=.3);hands(D2,tip=CYAN);shoes(D2,W1,CYAN,si=1,chunk=.045,rough=.3,lace=CYAN)
def L_mama():
    sk=(1,.80,.67);headskin(sk);HC=(.42,.17,.27);g=[]
    for x,y,X,Y,r in[(.06,.24,-.2,.09,.07),(.08,.23,-.12,.1,.06),(.09,.23,.15,.11,.06),(.1,.22,.22,.02,.055)]:c=math.sqrt(max(.01,1-(X/.265)**2));g.append(([(x,y,.06),((x+X)*.45,.215,.19),((x+2*X)/3,.165,.25*c+.005),(X,Y,.25*c)],r,dict(tip=.12)))
    for s in(-1,1):g.append(([(s*.2,.14,.09),(s*.252,.03,.11),(s*.245,-.1,.12),(s*.265,-.23,.13)],.036))
    for i in range(9):a=1.25+i/8*(2*math.pi-2.5);S,C=math.sin(a),math.cos(a);g.append(([(S*.24,-.1,C*.24-.02),(S*.27,.05,C*.26-.03),(S*.2,.2,C*.2-.05),(S*.05,.28,-.12)],.062,dict(tip=.5)))
    hair(g,scalp(.016,lambda p:np.where(p[...,2]>.03,.1-p[...,1],-.13-p[...,1])),ink=0,rgb=HC,tris=4600)
    ids=[bone('tail0',H+V(0,.26,-.17),1),bone('tail1',H+V(0,.22,-.42),1),bone('tail2',H+V(0,-.02,-.5),1)];BN[ids[1]]=(*BN[ids[1]][:2],ids[0]);BN[ids[2]]=(*BN[ids[2]][:2],ids[1]);T=[]
    for x,z,r in((0,0,.1),(-.06,.02,.065),(.06,.02,.065),(-.03,-.05,.06),(.035,-.05,.06),(0,.05,.06)):T.append(([(x*.3,.25,-.16),(x*.9,.36,-.28+z*.4),(x*1.3,.29,-.44+z),(x*1.5,.08,-.51+z),(x*1.4+.02,-.14,-.48+z*1.3),(x*2.2+.03,-.3-abs(x)*.6,-.42+z*1.6)],r,dict(tip=.05,pw=2.2,n=12)))
    def tw(v):q=v-H;W=np.zeros((len(v),len(BN)));a=sm(-.3,-.44,q[:,2]);b=sm(.12,-.1,q[:,1])*sm(-.3,-.36,q[:,2]);W[:,ids[0]]=1-a;W[:,ids[1]]=a*(1-b);W[:,ids[2]]=a*b;return W
    hair(T,None,ink=0,rgb=HC,tris=3600,lo=(-.25,-.45,-.66),hi=(.26,.5,-.08),name='tail',w=tw,ao=.45,res=.0085,groove=.003)
    c=V(0,.262,-.17);ax=V(0,.55,-.83);ax/=ln(ax);add('scrun',hm(lambda p:(lambda q:(lambda y,r:np.sqrt((r-.072)**2+y*y)-.032-.008*np.sin(np.arctan2(q[...,0],q@np.cross(ax,V(1,0,0)))*9))(q@ax,ln(q-(q@ax)[...,None]*ax)))(p-c),c-.14,c+.14,.0065),(1,.72,.12),1,tris=900,rough=.6)
    ear=lambda p:tor(rot(mir(p),(.262,-.13,.0),1,.6),(0,0,0),.036,.0085,0);add('ear',hm(ear,(-.32,-.19,-.06),(.32,-.07,.06),.0055),GOLD,1,tris=700,metal=1,rough=.15)
    st=lambda p:(lambda q:smax(mark(q[...,0],q[...,1],STAR,0,0,.044),np.abs(q[...,2])-.012,.008))(rot(rot(p,(.165,.165,.215),1,.62),(0,0,0),0,-.3));add('pin',hm(st,(.09,.09,.13),(.24,.24,.3),.005),GOLD,1,tris=300,metal=1,rough=.2)
    R=(.95,.25,.36);CR=(1,.95,.84);tee(WHITE);o=openw(.12,.06);P=prof([(-.36,.185,.142),(-.3,.2,.152),(-.12,.205,.158),(-.02,.185,.14),(.05,.125,.11),(.085,.1,.095)]);f=jacket(P,(.088,.086,.08),opn=o,seed=17)
    def sl(p):m=mir(p);return smax(f(p),(limb(m,SH,EL,WR)[1]-1.42)*.24,.012)
    coat(sl,R,rough=.55);zipper(sl,o,(.1,.12,.2),0,0,.01)
    A=EL+(WR-EL)*.42;pair('roll',mesh(lambda p:ring(p,A,AX,.03,.086,.018)-.003*np.sin((p@AX)*110),A-.14,A+.14,.007),(.8,.16,.28),4,tris=700,rough=.6);pair('arm',mesh(lambda p:smin(cap(p,EL,WR+AX*.02,.055,.036),1,.01),EL+V(-.08,-.26,-.09),EL+V(.27,.08,.1),.008),sk,4,tris=360,rough=.5,ao=.4)
    hands(sk);bod=lambda p:smin(barrel(p,SHIRT,.012),ell(p,(0,-.5,-.005),(.205,.14,.16)),.04)
    bib=lambda p:np.maximum(poly2(np.abs(p[...,0]),p[...,1],[(-.01,-.045),(.085,-.045),(.105,-.2),(.12,-.33),(-.01,-.33)]),-p[...,2]);apr=lambda p:smin(smax(np.abs(bod(p)-.03)-.008,bib(p),.008),9,.01)
    add('bib',mesh(apr,(-.15,-.36,.0),(.15,-.02,.24),.0075),CR,0,tris=1000,rough=.8);ib=[bone('apron',(0,-.36,.16),0)]
    def skirt(p):
        a=np.arctan2(p[...,0],p[...,2]);y=p[...,1];t=np.clip((-.34-y)/.42,0,1);r=np.sqrt(p[...,0]**2+(p[...,2]/.84)**2);R=.205+.095*t**.8+.013*t*np.sin(a*9);d=np.abs(r-R)*.88-.0085;return smax(smax(d,y+.335,.01),np.maximum(-.76+.07*np.abs(a)**2-y,np.abs(a)-1.35),.012)
    aw=lambda v:(lambda t:np.stack([1-t if i==0 else t if i==ib[0] else 0*t for i in range(len(BN))],1))(sm(-.38,-.62,v[:,1]))
    add('apron',mesh(skirt,(-.36,-.8,-.05),(.36,-.32,.32),.0085),CR,aw,tris=2200,rough=.8);add('frill',mesh(lambda p:(lambda a:smax(np.abs(np.sqrt(p[...,0]**2+(p[...,2]/.84)**2)-.297-.014*np.sin(a*26))*.85-.008,np.maximum(np.abs(p[...,1]-(-.765+.07*np.abs(a)**2))-.03,np.abs(a)-1.35),.01))(np.arctan2(p[...,0],p[...,2])),(-.38,-.84,-.05),(.38,-.55,.32),.0078),R,aw,tris=2600,rough=.75)
    pk=lambda p:np.maximum(np.maximum(np.abs(p[...,0])-.075,np.abs(p[...,1]+.52)-.05),-p[...,2]);add('pk',mesh(patch(skirt,pk,.012,.01),(-.1,-.6,.1),(.1,-.45,.33),.0065),(.13,.78,.72),aw,tris=600,rough=.75);add('heart',mesh(patch(apr,lambda p:np.maximum(mark(p[...,0],p[...,1],STAR,0,-.17,.06),-p[...,2]),.008,.007,.003),(-.08,-.25,.08),(.08,-.09,.26),.005),R,0,tris=420,rough=.6)
    ty=lambda p:np.minimum(band(p,-.345,.02,.215,.17,.013),np.minimum(ell(rot(mir(p),(.055,-.345,-.195),2,.35),(0,0,0),(.06,.032,.017)),box(rot(mir(p),(.03,-.45,-.195),2,.16),(0,0,0),(.017,.09,.008),.005)));add('tie',mesh(ty,(-.25,-.56,-.23),(.25,-.29,.21),.007),(.13,.15,.25),0,tris=1700,rough=.7);strap=lambda p:np.maximum(np.maximum(np.abs(np.abs(p[...,0])-.075+.12*np.maximum(0,p[...,1]))-.014,-.05-p[...,1]),-p[...,2]-.05);add('strap',mesh(patch(lambda p:np.minimum(f(p),barrel(p,SHIRT,.02)),strap,.006,.007),(-.12,-.07,-.09),(.12,.13,.22),.0065),CR,0,tris=700,rough=.8)
    f2=pants((.122,.1,.078),(.13,.155,.27),.8,end=1.8,seed=8);side(f2,R);shoes(R,WHITE,WHITE,chunk=.055,ai=0)
    X=AX;Z=np.cross(X,V(0,0,1));Z/=ln(Z);Y=np.cross(Z,X);O=WR+AX*.012;gr=O+X*.105-Y*.024;up=-Z      # にぎった手の中を通る棒
    s=V(-1,1,1);a,b=(gr-up*.1)*s,(gr+up*.36)*s;u=(b-a)/ln(b-a);bc=b+u*.05-Y*s*.0;fw=V(0,0,1);bowl=lambda p:smax(np.abs(ell(p,bc+fw*.02,(.088,.088,.088)))-.008,(p-bc-fw*.045)@fw,.008)
    lo=np.minimum(a,b)-.17;hi=np.maximum(a,b)+.17;add('ladle',mesh(lambda p:smin(smax(cap(p,a,b,.0105),((a+u*.16)-p)@u,.004),bowl(p),.012),lo,hi,.0068),STEEL,7,tris=1700,metal=1,rough=.14);add('grip',mesh(lambda p:np.minimum(cap(p,a,a+u*.17,.019),ln(p-a)-.024),lo,hi,.0068),R,7,tris=360,rough=.35)
