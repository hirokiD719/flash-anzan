# 遮蔽物・アイテムの箱・おやつワゴン・ゴール・ダンジョンのドア。ここの 1 はゲームの 1（m）。beast.py から読みこまれる

if ID in('c_box','c_shelf','c_drum','gift','wagon','goal','gate','door'):LESS=1
def woodc(c,ax=1,k=9):
    def f(v):o=[i for i in range(3) if i!=ax];n=np.sin(v[:,o[0]]*31+2.5*np.sin(v[:,ax]*k)+v[:,o[1]]*17)*.5+.5*np.sin(v[:,o[0]]*83+3*np.sin(v[:,ax]*k*.6));return V(*c)*(.88+.13*n)[:,None]
    return f
def flat(name,fd,P,cx,cy,s,z,rgb,ang=0,th=.006,**k):       # 正面にはる絵。z=面の位置
    C,S_=math.cos(ang),math.sin(ang);M(name,lambda p:smax((lambda x,y:mark(x*C+y*S_,-x*S_+y*C,P,0,0,s))(p[...,0]-cx,p[...,1]-cy),np.abs(fd(p)-z)-th,.003),(cx-s*1.15,cy-s*1.15,z-.05+(-.1 if fd is not Zf else 0)),(cx+s*1.15,cy+s*1.15,z+.05+(.1 if fd is not Zf else 0)),max(.0042,s*.05),rgb,0,500,**k)
Zf=lambda p:p[...,2]
def Z_c_box():             # つみ重ねた段ボール
    K=(.80,.56,.31);g=np.random.default_rng(3);tp=(.98,.86,.58)
    for n,(w,cy,a,c) in enumerate(((.475,-.3625,-.06,K),(.45,-1.0875,.1,(.74,.5,.27)))):
        L=lambda p:rot(p,(0,cy,0),1,a);bx=lambda p:box(L(p),(0,0,0),(w,.352,.3),.022)+.0035*np.sin(L(p)[...,1]*95)*0+.004*np.sin(p[...,0]*9+p[...,1]*7)
        M(f'box{n}',bx,(-.56,cy-.4,-.42),(.56,cy+.4,.42),.0145,lambda v,c=c,cy=cy:V(*c)*(.84+.16*sm(cy-.36,cy+.2,v[:,1]))[:,None],0,3000,rough=.75)
        tf=lambda p:(lambda q:smax(np.abs(bx(p)-.002)-.006,np.minimum(np.abs(q[...,0])-.075,9)+np.where(np.abs(q[...,1])<.18,.2,0)*0,.003))(L(p));M(f'tape{n}',tf,(-.16,cy-.4,-.42),(.16,cy+.4,.42),.0105,tp,0,1800,rough=.25)
        # 印刷の絵とシール
        for nm,P,x,y,s,c2 in ((('bolt',BOLT,.27,-.09,.13,NAVY),('star',STAR,-.28,.1,.12,(1,.35,.55))) if n==0 else (('star',STAR,.27,.02,.13,NAVY),('bolt',BOLT,-.28,-.08,.13,(.12,.75,.72)))):
            M(f'{nm}{n}',lambda p:(lambda q:smax(mark(q[...,0],q[...,1],P,x,y,s),np.abs(q[...,2]-.302)-.007,.003))(L(p)),(x-.2,cy+y-.17,.18),(x+.2,cy+y+.17,.42),.0068,c2,0,420,rough=.5)
        M(f'hole{n}',lambda p:(lambda q:np.minimum(cap(np.stack([np.abs(q[...,0]),q[...,1],q[...,2]],-1),(w-.0,.14,-.055),(w,.14,.055),.028),9))(L(p)),(-.56,cy+.08,-.18),(.56,cy+.2,.18),.012,(.25,.15,.08),0,300,rough=.9)
def Z_c_shelf():           # 本だな
    H=1.95;WD=(.62,.34,.17);n=4;D=.19
    def f(p):
        x,y,z=p[...,0],p[...,1],p[...,2];d=box(p,(0,-H/2,0),(.5,H/2,D),.025);h=(H-.07)/n
        for i in range(n):d=smax(d,-box(p,(0,-.035-h*(i+.5),.06),(.445,h/2-.03,D),.012),.008)
        return d
    M('case',f,(-.54,-H-.03,-.23),(.54,.03,.23),.0135,woodc(WD),0,6500,rough=.35);M('crown',lambda p:box(p,(0,.0,0),(.53,.03,.215),.02),(-.57,-.05,-.25),(.57,.05,.25),.0135,woodc((.5,.26,.13),0),0,900,rough=.35)
    h=(H-.07)/n;C=[(.93,.3,.2),(.1,.66,.62),(1,.76,.18),(.96,.94,.88),(.25,.4,.82),(1,.4,.65)];g=np.random.default_rng(8);sets={i:[] for i in range(6)}
    for i in range(n):
        x=-.43;y0=-.035-h*(i+1)+.03
        while x<.4:
            if (i==1 and x>.02) or (i==2 and x<-.12):x+=.04;continue
            w=g.uniform(.05,.088);bh=(h-.07)*g.uniform(.66,.94);t=.0 if g.random()>.16 else -.14
            if x+w>.435 or (i==2 and False) or (i==1 and x+w>.03):x+=.05;continue
            sets[int(g.integers(6))].append((x+w/2,y0+bh/2+.004,.03,w/2-.003,bh/2,.125,t));x+=w+(.035 if t else .002)
    for k,L in sets.items():
        if not L:continue
        M(f'bk{k}',lambda p:np.minimum.reduce([box(rot(p,(x,y,z),2,t),(0,0,0),(a,b,c),.01) for x,y,z,a,b,c,t in L]),(-.46,-H,-.12),(.46,-.03,.18),.0105,C[k],0,260*len(L),rough=.45)
    al=[b for L in sets.values() for b in L];M('gilt',lambda p:np.minimum.reduce([box(rot(p,(x,y,z),2,t),(0,s*b*.62,c),(a*.86,.008,.006),.003) for x,y,z,a,b,c,t in al for s in(-1,1)]),(-.46,-H,.13),(.46,-.03,.18),.0075,GOLD,0,46*len(al),metal=1,rough=.25)
    y1=-.035-h*2+.03;M('trophy',lambda p:union([smax(np.sqrt(p[...,0]**2*0+(p[...,0]-.24)**2+(p[...,2]-.04)**2)-np.interp(p[...,1]-y1,[0,.04,.06,.16,.2,.26,.33],[.075,.075,.02,.025,.07,.095,.1]),np.maximum(y1-p[...,1],p[...,1]-y1-.33),.01),tor(np.stack([np.abs(p[...,0]-.24),p[...,1],p[...,2]],-1),(.1,y1+.26,.04),.045,.011,2)],.004),(.06,y1-.02,-.08),(.42,y1+.36,.16),.0095,GOLD,0,1300,metal=1,rough=.18);flat('tst',Zf,STAR,.24,y1+.25,.045,.142,WHITE,rough=.3)
    y2=-.035-h*3+.03;c=V(-.29,y2+.16,.05);M('duck',lambda p:smin(smin(ell(p,c+V(0,-.06,-.01),(.12,.095,.13)),cap(p,c+V(0,-.05,-.1),c+V(0,.0,-.17),.05,.015),.03),ell(p,c+V(0,.09,.03),(.082,.08,.082)),.02),(-.45,y2-.02,-.16),(-.13,y2+.36,.22),.0105,(1,.83,.12),0,900,rough=.18);M('beak',lambda p:ell(p,c+V(0,.075,.115),(.045,.018,.04)),(-.36,y2+.18,.1),(-.22,y2+.28,.23),.008,(1,.45,.08),0,200,rough=.2);M('shade',lambda p:(lambda q:smin(ell(q,(.036,.108,.098),(.034,.024,.022)),cap(q,(0,.112,.105),(.075,.112,.05),.007),.006))(mir(p-c)),(-.4,y2+.22,.05),(-.18,y2+.31,.19),.006,DARK,0,400,rough=.05)
def Z_c_drum():            # ドラム缶
    H=1.67;T=(.1,.68,.66);R=lambda p:np.sqrt(p[...,0]**2+p[...,2]**2);A=lambda p:np.arctan2(p[...,0],p[...,2])
    def f(p):
        y=p[...,1];r=.292+.012*np.exp(-((y+.55)/.03)**2)+.012*np.exp(-((y+1.12)/.03)**2);d=smax((R(p)-r)*.95,np.abs(y+H/2)-H/2+.015,.02);d=smax(d,-smax(R(p)-.262,-.035-y,.01),.01);return d+.012*np.exp(-(((A(p)-.75)/.28)**2+((y+1.36)/.1)**2))
    M('can',f,(-.34,-H-.02,-.34),(.34,.02,.34),.0095,lambda v:V(*T)*(.8+.2*sm(-1.7,-.2,v[:,1]))[:,None],0,9000,rough=.2);M('band',lambda p:smax(np.abs(R(p)-.297)-.007,np.abs(p[...,1]+.835)-.2,.005),(-.34,-1.08,-.34),(.34,-.6,.34),.0095,WHITE,0,4200,rough=.25);M('line',lambda p:union([tor(p,(0,y,0),.297,.014) for y in(-.63,-1.04)],.001),(-.34,-1.08,-.34),(.34,-.6,.34),.0085,GOLD,0,3000,metal=1,rough=.22)
    M('rim',lambda p:union([tor(p,(0,y,0),.293,.019) for y in(-.02,-H+.02)],.001),(-.34,-H-.02,-.34),(.34,.02,.34),.0092,NAVY,0,2600,rough=.3)
    M('cap',lambda p:np.minimum(cyl(p,(.13,-.028,.05),1,.05,.02,.008),cyl(p,(-.14,-.028,-.08),1,.025,.018,.006)),(-.2,-.06,-.14),(.22,.0,.14),.0085,GOLD,0,500,metal=1,rough=.22)
    for nm,P,a,s,rgb in(('bolt',BOLT,0,.17,(1,.36,.5)),('st1',STAR,1.25,.11,NAVY),('st2',STAR,-1.25,.11,NAVY),('bolt2',BOLT,math.pi,.17,(1,.36,.5))):
        c=V(math.sin(a)*.3,-.835,math.cos(a)*.3);M(nm,lambda p:smax(np.abs(R(p)-.304)-.009,np.maximum(mark(((A(p)-a+math.pi)%(2*math.pi)-math.pi)*.3,p[...,1]+.835,P,0,0,s),R(p)*0),.003),c-V(s*1.3,s*1.2,s*1.3),c+V(s*1.3,s*1.2,s*1.3),.0062,rgb,0,900,rough=.25)
    dr=lambda p:union([cap(np.stack([(A(p)-a)*.3,p[...,1],R(p)-.293],-1),(0,-.02,0),(0,-.02-l,0),r*.8,r*1.15) for a,l,r in((-.9,.2,.02),(-.72,.34,.024),(-.55,.13,.018),(.55,.26,.022),(.4,.1,.018),(2.2,.3,.024),(2.4,.15,.02))]+[smax(np.abs(R(p)-.294)-.012,np.abs(p[...,1]+.02)-.03,.01)*0+9],.012)
    M('drip',dr,(-.34,-.42,-.34),(.34,.02,.34),.0095,(1,.36,.62),0,1500,rough=.06)
def Z_gift():              # アイテムの箱
    Yl=(1,.79,.06);Pk=(1,.3,.62);bx=lambda p:np.minimum(box(p,(0,-.02,0),(.205,.2,.205),.03),box(p,(0,.15,0),(.225,.055,.225),.025));M('box',bx,(-.26,-.26,-.26),(.26,.24,.26),.0092,lambda v:V(*Yl)*(.86+.14*sm(-.22,.1,v[:,1]))[:,None],0,4200,rough=.2)
    M('ribbon',lambda p:smax(np.abs(bx(p)-.002)-.007,np.minimum(np.abs(p[...,0]),np.abs(p[...,2]))-.042,.004),(-.26,-.26,-.26),(.26,.24,.26),.0085,Pk,0,4200,rough=.18)
    def bow(p):
        m=mir(p);d=ell(p,(0,.245,0),(.045,.04,.04));P=spline([(0,.24,0),(.07,.33,.0),(.17,.375,.0),(.21,.31,0),(.14,.25,0),(.02,.24,0)],20);k=V(1,1,.42);d=smin(d,union([cap(m*k,P[j]*k,P[j+1]*k,.02) for j in range(19)],.004),.02)
        return smin(d,lock(m*V(1,1,.55),[(.02,.24,.02),(.1,.235,.06),(.17,.225,.075),(.2,.2,.08)],.032,tip=.8,n=6),.012)
    M('bow',bow,(-.26,.17,-.12),(.26,.42,.22),.0085,Pk,0,3000,rough=.18)
    for i,a in enumerate((0,math.pi/2,math.pi,-math.pi/2)):M(f'star{i}',lambda p:(lambda q:smax(mark(q[...,0],q[...,1],STAR,0,-.045,.1),np.abs(q[...,2]-.212)-.012,.006))(rot(p,(0,0,0),1,a)),(-.24,-.17,-.24),(.24,.08,.24),.0082,W1,0,600,rough=.2)
    M('corner',lambda p:(lambda q:smax(np.abs(box(p,(0,-.02,0),(.205,.2,.205),.03)-.002)-.008,ln(q-V(.205,-.22,.205))-.07,.004))(np.stack([np.abs(p[...,0]),p[...,1],np.abs(p[...,2])],-1)),(-.23,-.24,-.23),(.23,-.13,.23),.0085,GOLD,0,1300,metal=1,rough=.2)
def Z_wagon():             # おやつワゴン（右がすすむ向き、+Z が正面）
    CR=(1,.95,.85);CH=(.36,.18,.1);PK=(1,.46,.74)
    bd=lambda p:cut(smin(box(p,(0,0,0),(.575,.17,.33),.09),box(p,(0,-.12,0),(.5,.1,.27),.08),.05),np.abs(p[...,1]+.03)+0,.009,.01);M('body',bd,(-.62,-.26,-.38),(.62,.22,.38),.0155,W1,0,5200,ink=1,rough=.14)
    M('top',lambda p:box(p,(0,.19,0),(.62,.032,.37),.03),(-.66,.14,-.41),(.66,.24,.41),.014,woodc((.82,.5,.26),0,5),0,1500,rough=.3);M('trim',lambda p:smax(np.abs(box(p,(0,.158,0),(.6,.02,.35),.02))-.012,np.abs(p[...,1]-.158)-.014,.004),(-.64,.13,-.39),(.64,.19,.39),.0115,GOLD,0,1600,metal=1,rough=.2)
    for nm,P,x,s in(('st',STAR,0,.115),('b1',BOLT,-.36,.1),('b2',BOLT,.36,.1)):M(nm,lambda p:smax(np.abs(bd(p)-.002)-.008,np.maximum(mark(p[...,0],p[...,1],P,x,.05,s),.0-np.abs(p[...,2])+.2),.003),(x-.14,-.09,-.36),(x+.14,.18,.36),.0085,WHITE if P is STAR else GOLD,0,900,rough=.25)
    for i,(x,z) in enumerate([(a,b) for a in(-.38,.38) for b in(-.34,.34)]):
        w=bone(f'w{i}',(x,-.26,z));c=(x,-.26,z);M(f'tire{i}',lambda p:np.minimum(tor(p,c,.145,.034,2),9),(x-.2,-.46,z-.05),(x+.2,-.06,z+.05),.0125,NAVY,w,900,rough=.5)
        def sp(p):q=p-V(*c);a=np.arctan2(q[...,1],q[...,0]);r=np.sqrt(q[...,0]**2+q[...,1]**2);k=(np.mod(a+math.pi/5,2*math.pi/5)-math.pi/5);return np.minimum(np.minimum(cyl(p,c,2,.048,.04,.012),smax(np.abs(r*np.sin(k))-.013,np.maximum(np.maximum(r-.13,.03-r),np.abs(q[...,2])-.012),.005)),np.sqrt((r-.122)**2+(q[...,2]*.6)**2)-.014)
        M(f'rim{i}',sp,(x-.17,-.43,z-.05),(x+.17,-.09,z+.05),.0095,GOLD,w,900,metal=1,rough=.2)
    M('axle',lambda p:cap(mir(p),(.38,-.26,-.34),(.38,-.26,.34),.022),(-.42,-.3,-.38),(.42,-.22,.38),.0125,STEEL,0,400,**MET);M('pole',lambda p:(lambda q:cap(q,(.545,.2,.29),(.545,.98,.29),.021))(np.stack([np.abs(p[...,0]),p[...,1],np.abs(p[...,2])],-1)),(-.58,.17,-.33),(.58,1.02,.33),.0115,lambda v:np.where((np.mod(v[:,1]*9+np.arctan2(v[:,2]-.29*np.sign(v[:,2]),v[:,0]-.545*np.sign(v[:,0]))/math.pi/2,1)<.5)[:,None],V(*WHITE),V(*PK)),0,2600,rough=.2)
    zz=lambda p:np.abs(p[...,2]);X_=lambda p:p[...,0]
    def aw(p):       # 日よけ。ふちは波の形
        x=X_(p);z=zz(p);h=1.13-.42*(z/.47)**2*.45-.02;u=np.abs(np.mod(x+.104,.208)-.104);lo=np.where(z>.425,.045*np.sqrt(np.maximum(0,1-(u/.108)**2)),0);d=np.maximum(np.abs(p[...,1]-h)*.9-.018,np.maximum(np.abs(x)-.624,z-.45));e=np.maximum(np.maximum(np.abs(z-.445)-.014,np.abs(x)-.624),np.maximum(p[...,1]-(h+.01),(h-.075-lo)-p[...,1]));return smin(d,e,.012)
    for k in(0,1):M(f'awn{k}',lambda p:smax(aw(p),np.abs(np.mod(X_(p)+.624-.208*k,.416)-.104)-.1045,.003),(-.65,.76,-.48),(.65,1.17,.48),.0125,W1 if k==0 else CR,0,4200,ink=1-k,rough=.5)
    M('ball',lambda p:ell(mir(p),(.57,1.13,0),(.045,.045,.045)),(-.63,1.07,-.06),(.63,1.19,.06),.0125,GOLD,0,400,metal=1,rough=.2)
    r=lambda p,x,z:np.sqrt((p[...,0]-x)**2+(p[...,2]-z)**2);cx,cz=-.3,.02          # ケーキ
    M('cake',lambda p:np.minimum(cyl(p,(cx,.315,cz),1,.195,.085,.025),cyl(p,(cx,.47,cz),1,.135,.07,.02)),(-.52,.2,-.2),(-.08,.56,.24),.0115,CR,0,1700,rough=.5,ao=.25);ang=lambda p:np.arctan2(p[...,2]-cz,p[...,0]-cx)
    M('icing',lambda p:np.minimum(smax(np.abs(cyl(p,(cx,.315,cz),1,.195,.085,.025)-.006)-.014,.372-.026*np.sin(ang(p)*8)-p[...,1],.012),smax(np.abs(cyl(p,(cx,.47,cz),1,.135,.07,.02)-.006)-.014,.51-.022*np.sin(ang(p)*6+1)-p[...,1],.012)),(-.54,.3,-.22),(-.06,.58,.26),.0105,PK,0,2600,rough=.12);M('berry',lambda p:union([ell(p,(cx+math.cos(a)*q,y,cz+math.sin(a)*q),(.03,.034,.03)) for a,q,y in[(i*math.pi/3.5,.165,.425) for i in range(7)]]+[ell(p,(cx,.6,cz),(.05,.056,.05))],.001),(-.52,.38,-.2),(-.08,.67,.24),.0095,(.95,.1,.2),0,1300,rough=.1)
    dn=lambda p:tor(rot(p,(.0,.345,.17),0,-.35),(0,0,0),.085,.048,2);M('donut',dn,(-.16,.18,.05),(.16,.5,.3),.0105,(.86,.56,.28),0,1100,rough=.5);M('choco',lambda p:(lambda q:smax(np.abs(dn(p)-.004)-.011,.006*np.sin(np.arctan2(q[...,1],q[...,0])*7)-q[...,2]+.0,.01))(rot(p,(0,.345,.17),0,-.35)),(-.16,.18,.05),(.16,.5,.32),.0095,CH,0,1300,rough=.1)
    g=np.random.default_rng(4);A_=[(g.uniform(0,6.28),g.uniform(-.02,.02),g.uniform(0,3)) for _ in range(16)];sq=[]
    for a,o,t in A_:q=V(math.cos(a)*(.085+o),math.sin(a)*(.085+o),math.sqrt(max(.0001,.06**2-o*o)));C,S_=math.cos(-.35),math.sin(-.35);w=V(q[0],q[1]*C-q[2]*S_+.345,q[1]*S_+q[2]*C+.17);sq.append((w-V(math.cos(t),math.sin(t),0)*.011,w+V(math.cos(t),math.sin(t),0)*.011))
    for j,c in enumerate(((1,.85,.2),(.4,.95,.9))):M(f'spr{j}',lambda p:np.minimum.reduce([cap(p,a,b,.007) for a,b in sq[j::2]]),(-.16,.18,.05),(.16,.5,.33),.0062,c,0,300,rough=.3)
    M('stick',lambda p:np.minimum(cap(p,(-.02,.2,-.17),(-.02,.6,-.17),.012),cap(p,(.13,.2,-.2),(.16,.5,-.2),.012)),(-.05,.18,-.22),(.2,.62,-.14),.0095,WHITE,0,300,rough=.4)
    for x,y,z,R_,c in((-.02,.66,-.17,.115,(.35,.92,.75)),(.165,.53,-.2,.085,(1,.8,.2))):M('lolly',lambda p:ell(p,(x,y,z),(R_,R_,.035)),(x-R_-.02,y-R_-.02,z-.06),(x+R_+.02,y+R_+.02,z+.06),.0092,lambda v,x=x,y=y,c=c,R_=R_:(lambda q:np.where((np.mod(np.arctan2(v[:,1]-y,v[:,0]-x)/math.pi/2*2+q/R_*1.6,1)<.5)[:,None],V(*WHITE),V(*c)))(np.sqrt((v[:,0]-x)**2+(v[:,1]-y)**2)),0,1700,rough=.08)
    M('lamp',lambda p:ell(np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1),(.6,.02,0),(.035,.05,.05)),(-.66,-.05,-.07),(.66,.09,.07),.0115,(1,.95,.7),0,400,glow=.6)
def Z_goal():              # ゴールの門
    m=lambda p:mir(p);M('post',lambda p:smin(cap(m(p),(.62,-.62,0),(.62,.92,0),.062),cyl(m(p),(.62,-.62,0),1,.13,.05,.03),.04),(-.8,-.72,-.17),(.8,1.02,.17),.0195,W1,0,2600,ink=1,rough=.16);M('ring',lambda p:union([tor(m(p),(.62,y,0),.066,.022) for y in(-.4,.0,.62)],.001),(-.74,-.46,-.12),(.74,.68,.12),.0135,GOLD,0,1800,metal=1,rough=.2)
    f=lambda p:box(p,(0,.95,0),(.76,.165,.085),.06);M('beam',f,(-.82,.74,-.14),(.82,1.16,.14),.0165,W1,0,2600,ink=1,rough=.16);M('white',lambda p:box(p,(0,.95,0),(.6,.105,.095),.012),(-.64,.82,-.12),(.64,1.08,.12),.0135,WHITE,0,700,rough=.3)
    M('check',lambda p:np.minimum.reduce([smax(np.maximum(np.abs(np.mod(p[...,0]+.6-.1*j,.2)-.05)-.049,np.abs(p[...,0])-.595),np.maximum(np.abs(p[...,1]-.899-.102*j)-.049,np.abs(p[...,2])-.1),.004) for j in(0,1)]),(-.62,.82,-.12),(.62,1.08,.12),.0095,NAVY,0,1800,rough=.3)
    M('star',lambda p:smax(mark(p[...,0],p[...,1],STAR,0,1.3,.24),np.abs(p[...,2])-.05,.035),(-.28,1.02,-.08),(.28,1.58,.08),.0135,W1,0,1600,ink=1,glow=.6);M('bulb',lambda p:ell(m(p),(.62,1.16,0),(.075,.075,.075)),(-.72,1.06,-.1),(.72,1.26,.1),.0155,W1,0,700,ink=1,glow=.6);M('bcap',lambda p:cyl(m(p),(.62,1.1,0),1,.06,.025,.01),(-.7,1.06,-.08),(.7,1.14,.08),.0125,GOLD,0,500,metal=1,rough=.2)
def Z_gate():              # とちゅうの関門
    m=lambda p:np.stack([p[...,0],p[...,1],np.abs(p[...,2])],-1);M('post',lambda p:smin(cap(m(p),(0,-.18,.36),(0,.4,.36),.042),cyl(m(p),(0,-.18,.36),1,.09,.03,.02),.03),(-.12,-.24,-.48),(.12,.46,.48),.0145,W1,0,1500,ink=1,rough=.16);M('ring',lambda p:union([tor(m(p),(0,y,.36),.045,.017) for y in(-.02,.36)],.001),(-.08,-.06,-.44),(.08,.4,.44),.0115,GOLD,0,900,metal=1,rough=.2);M('bulb',lambda p:ell(m(p),(0,.5,.36),(.085,.095,.085)),(-.1,.39,-.47),(.1,.61,.47),.0135,W1,0,900,ink=1,glow=.6)
def Z_door():              # 行き先のドア。絵はゲームの側で重ねる
    fr=lambda p:smax(box(p,(0,.03,0),(.69,1.1,.12),.05),-box(p,(0,-.09,0),(.535,1.03,.4),.02),.02);M('frame',fr,(-.74,-1.12,-.17),(.74,1.18,.17),.0165,NAVY,0,5000,rough=.25);M('edge',lambda p:smax(np.abs(box(p,(0,-.09,0),(.555,1.05,.4),.03))-.013,np.abs(p[...,2]-.115)-.014,.005),(-.62,-1.1,.08),(.62,1.02,.15),.0112,GOLD,0,2600,metal=1,rough=.2)
    M('sill',lambda p:box(p,(0,-1.06,.02),(.72,.045,.17),.025),(-.76,-1.13,-.18),(.76,-1.0,.22),.0145,GOLD,0,900,metal=1,rough=.3);M('star',lambda p:smax(mark(p[...,0],p[...,1],STAR,0,1.08,.17),np.abs(p[...,2]-.13)-.035,.025),(-.21,.87,.07),(.21,1.29,.19),.0115,GOLD,0,1100,metal=1,rough=.18);M('lampc',lambda p:np.minimum(cyl(mir(p),(.61,.62,.14),2,.06,.03,.012),9),(-.7,.54,.1),(.7,.7,.19),.0115,GOLD,0,600,metal=1,rough=.2);M('lamp',lambda p:ell(mir(p),(.61,.62,.175),(.045,.045,.04)),(-.68,.55,.12),(.68,.69,.23),.0105,W1,0,600,ink=1,glow=.62)
    M('back',lambda p:box(p,(0,-.05,-.1),(.54,1.0,.012),.004),(-.57,-1.08,-.13),(.57,.98,-.07),.0165,(.02,.025,.05),0,300,rough=1);b=bone('leaf',(-.53,0,0))
    def lf(p):d=box(p,(0,-.055,0),(.525,.96,.042),.02);o=box(p,(0,-.055,.05),(.43,.86,.02),.02);return smax(d,-smax(np.abs(box(p,(0,-.055,0),(.445,.875,.4),.05))-.016,.03-p[...,2],.006),.008)
    M('leaf',lf,(-.56,-1.05,-.07),(.56,.94,.07),.0145,lambda v:np.ones((len(v),3))*(.8+.2*sm(-1,.8,v[:,1]))[:,None],b,5200,ink=1,rough=.14);M('knob',lambda p:np.minimum(ell(p,(.44,-.12,.105),(.055,.055,.05)),cyl(p,(.44,-.12,.05),2,.045,.02,.008)),(.36,-.2,.02),(.52,-.04,.17),.0095,GOLD,b,700,metal=1,rough=.18);M('hinge',lambda p:union([cap(p,(-.51,y-.07,.05),(-.51,y+.07,.05),.022) for y in(.6,-.68)],.001),(-.55,-.8,.01),(-.47,.72,.09),.0095,GOLD,b,500,metal=1,rough=.2)
