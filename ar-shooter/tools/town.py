# ストーリーモードの場所。Blenderで建てて、光を1枚の絵（ライトマップ）に焼きつけ、形と一緒に書き出す
# 使い方: python town.py 場所(house|town|water|school|park|attic|box) 絵の大きさ サンプル数 出力フォルダ フォント.ttf
# 色は頂点に、光だけを絵にする。ゲームでは 色×光。白黒の街に色がもどるのは、色を灰色とまぜて作る（world.js）
import sys,os,json,struct,gzip
ID,RES,SPP,OUT,FONT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rooms.py'),encoding='utf8').read();full=src;src=src[:src.index('def shell(')]+full[full.index('def bear('):full.index('def R_kids(')]
src=src.replace('ID,RES,SPP,OUT=','_=').replace("F,C,R=-1.6,3.2,7.5","F,C,R=0.,3.2,7.5").replace('q.segments=4','q.segments=BS').replace('seg=56','seg=16').replace('seg=40','seg=14').replace('seg=64','seg=22').replace('range(14)','range(6)').replace('j/14*2*PI','j/6*2*PI').replace('//14','//6').replace('i*14+','i*6+').replace('%n*14+','%n*6+').replace('(j+1)%14','(j+1)%6').replace('c.bevel_resolution=5','c.bevel_resolution=1').replace('res=10','res=4')
sys.argv=['x','x','1','1','x'];BS=1;exec(src)
import numpy as np
# ---- 材質：色・光る強さ・模様の番号(0:なし 1:石だたみ 2:板 3:れんが 4:水 5:しっくい) ----
INFO={};PAT={'pave':1,'wood':2,'brick':3,'water':4,'wall':5}
def M(c,rough=.6,metal=0,coat=0,emit=0,kind='',k=1.):
    key=('m',c,emit,kind[:4]=='wood' and 'wood' or kind)
    if key in mats:return mats[key]
    m=bpy.data.materials.new('m%d'%len(mats));m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];c0=lin(c);b.inputs['Base Color'].default_value=(*c0,1);b.inputs['Roughness'].default_value=.8
    if emit:b.inputs['Emission Color'].default_value=(*c0,1);b.inputs['Emission Strength'].default_value=emit
    INFO[m.name]=(c0,emit,PAT.get(key[3],0));mats[key]=m;return m
SOL=[];MARK={}
def at(x,z,ry=0):
    global fr;fr=Matrix.Translation((x,0,z))@Matrix.Rotation(ry,4,'Y');globals()['ang0']=ry
ang0=0
def solid(x,z,w,d,top=9,ry=0,low=0):          # 通れない箱（場所の中の向き）。top: 高さ
    p=fr@Vector((x,0,z));SOL.append([round(p.x,2),round(p.z,2),round(w/2,2),round(d/2,2),round(ang0+ry,3),round(top,2),round(low,2)])
def mark(n,x,z,ry=0):p=fr@Vector((x,0,z));MARK[n]=[round(p.x,2),round(p.z,2),round(ang0+ry,2)]
FNT=bpy.data.fonts.load(FONT)
def T(txt,x,y,z,s,m,ry=0,rz=0,d=.03,rx=0):
    c=bpy.data.curves.new('t','FONT');c.body=txt;c.font=FNT;c.size=s;c.extrude=d;c.align_x='CENTER';c.align_y='CENTER';c.resolution_u=2;c.materials.append(m);o=bpy.data.objects.new('t',c);sc.collection.objects.link(o)
    o.matrix_world=A@fr@Matrix.Translation((x,y,z))@Matrix.Rotation(rx,4,'X')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rz,4,'Z');return o
def P(m,x,y,z,sx,sy,sz,**k):return B(m,x,y,z,sx,sy,sz,r=0,**k)
def lamp(x,y,z,e,c=(1,.75,.45),s=.15):return light('POINT',x,y,z,e,c,s)
STL=0xaab4c8;NV,CR,GLD,IR=0x1b2442,0xfff4dc,0xffc22e,0x35405e
def text2(t,x,y,z,s,c,emit=0,bg=NV):T(t,x,y,z+.02,s,M(bg,d=0) if 0 else M(c,emit=emit))
def win(x,y,z,w,h,on=1,fc=CR,c=0xffd68a):
    P(M(c if on else 0x3d5a8c,emit=(1.6 if on else .12)),x,y,z,w,h,.04);B(M(fc),x,y+h/2+.05,z+.04,w+.22,.1,.14);B(M(fc),x,y-h/2-.06,z+.08,w+.3,.12,.24)
    for s in(-1,1):B(M(fc),x+s*(w/2+.04),y,z+.04,.09,h,.12)
    P(M(fc),x,y,z+.04,.05,h,.05);P(M(fc),x,y+h*.12,z+.04,w,.05,.05)
def awn(x,y,z,w,d,c1,c2,n=9):          # しましまの日よけ
    k=w/n
    for i in range(n):
        m=M(c1 if i%2==0 else c2);X=x-w/2+k*(i+.5);put([(-k/2,.0,0),(k/2,0,0),(k/2,-.55,d),(-k/2,-.55,d)],[(0,1,2,3)],m,X,y,z,solid=.05);V(m,X,y-.55,z+d,[(0,-.02),(k/2,-.02),(k/2,.02),(0,.02)],rx=PI/2,seg=12,sz=.5)
    [tube(M(IR),[(x+s*w*.47,y-.75,z),(x+s*w*.47,y-.5,z+d*.9)],.025) for s in(-1,1)]
def shutter(x,y,z,w,h,c):[B(M(c),x,y-h/2+(i+.5)*h/12,z,w,h/12*.86,.07,r=.02) for i in range(12)]
def crate(x,z,c,cols,y=0,ry=0,s=1):
    global fr;q=fr;fr=fr@Matrix.Translation((x,y,z))@Matrix.Rotation(ry,4,'Y');w,h,d=.8*s,.34*s,.55*s;[P(M(c,kind='wood'),0,h*(i+.5)/2,k*d/2,w,h*.4,.04) for i in(0,1) for k in(-1,1)];[P(M(c,kind='wood'),k*w/2,h*(i+.5)/2,0,.04,h*.4,d) for i in(0,1) for k in(-1,1)];P(M(c,kind='wood'),0,.04,0,w,.04,d)
    for i in range(4):
        for j in range(3):S(M(cols[(i+j)%len(cols)]),-w*.36+i*w*.24,h*.86+.02*((i*7+j*3)%3),-d*.3+j*d*.3,.1*s,seg=10)
    fr=q
# ---- 商店 ----  正面は +z。w:はば h:高さ
def shop(w,h,c,name,a1,a2,kind,up=(1,0,1),sub=0x6a4a86,sc_=.62,open_=1):
    d=5.;P(M(c,kind='wall'),0,h/2+1.62,-d/2,w,h-3.24,d);solid(0,-d/2,w,d)
    for s in(-1,1):B(M(sub),s*(w/2-.2),1.65,-.02,.42,3.3,.5);B(M(CR),s*(w/2-.2),3.32,0,.52,.16,.6)
    B(M(sub),0,h+.1,-.05,w+.2,.34,.7);B(M(CR),0,h-.12,.04,w+.06,.12,.6);P(M(sub),0,h+.02,-d/2,w,.1,d)
    B(M(CR),0,3.42,.02,w,.12,.34)
    # 看板
    B(M(NV),0,3.95,.16,w*.88,1.0,.2,r=.08);B(M(a1),0,3.95,.12,w*.92,1.12,.16,r=.1);T(name,0,3.95,.27,sc_*1.42,M(CR,emit=2.2))
    for s in(-1,1):tube(M(IR),[(s*w*.3,4.62,.1),(s*w*.3,4.8,.4),(s*w*.3,4.62,.62)],.02);V(M(IR),s*w*.3,4.5,.62,[(.14,-.02),(.05,.14),(0,.15)]);S(M(0xffe2a0,emit=9),s*w*.3,4.5,.62,.07,seg=8);light('SPOT',s*w*.3,4.45,.66,55,(1,.8,.55),.05,to=(s*w*.3,3.7,.2)).data.spot_size=1.9
    n=len(up)
    for i,on in enumerate(up):win((i-(n-1)/2)*w/n,5.65,.0,w/n*.5,1.2,on,CR)
    if not open_:shutter(0,1.55,-.1,w-.8,3.1,0x8d93a8);T('本日休業',0,1.7,-.03,.34,M(NV));return
    # 中：床と奥のかべ、ガラスまど
    P(M(0xffe3b0,emit=.35),0,1.6,-2.3,w-.7,3.2,.1);P(M(0xb8824e,kind='wood'),0,.05,-1.1,w-.7,.1,2.3);P(M(CR,emit=.2),0,3.2,-1.1,w-.7,.08,2.3);lamp(-w*.2,2.8,-1.0,60);lamp(w*.2,2.8,-1.0,60)
    awn(0,3.28,.12,w-.3,1.15,a1,a2,max(7,int(w*1.6))|1);x0=-w*.13
    B(M(sub,kind='wood'),x0-.1,.42,-.12,w*.66,.84,.3);B(M(CR),x0-.1,.88,-.06,w*.68,.09,.46)
    for i in range(4):P(M(CR),x0-.1-w*.33+i*w*.22,2.05,-.1,.07,2.3,.08)
    P(M(CR),x0-.1,2.55,-.1,w*.66,.06,.08);X=w*.36
    B(M(a1),X,1.25,-.28,1.05,2.5,.09);P(M(0xffdf9a,emit=1.3),X,1.6,-.23,.66,1.2,.03);S(M(GLD),X-.38,1.15,-.18,.06,seg=8);B(M(0x4a3b52),X,.03,.4,1.2,.06,.7);T('OPEN',X,1.55,-.2,.2,M(a1),d=.01)
    G=dict(bread=lambda:[S(M(0xd98f3e),x0-1.6+i*.42,1.08+.02*(i%2),-.42,.19,.12,.15,seg=10) for i in range(8)]+[B(M(0xe9b061),x0-1.2+i*.8,1.55,-.7,.34,.22,.5,r=.09) for i in range(4)],
      disc=lambda:[(Y(M(0x17131f),x0-1.5+i*.75,1.35,-.5,.32,.025,rx=PI/2-.15,seg=20),Y(M((0xff5aa8,0xffc833,0x3fd0c9,0xff7a3c)[i%4]),x0-1.5+i*.75,1.35,-.48,.11,.03,rx=PI/2-.15)) for i in range(5)]+[B(M(NV),x0+.9,2.0,-.9,.7,1.0,.4),O(M(GLD),x0+.9,2.2,-.68,.2,.03),O(M(GLD),x0+.9,1.75,-.68,.12,.03)],
      book=lambda:[books(x0-1.8,x0+1.5,.92+j*.72,-.6-j*.3,.62,(0xe4574c,0x3aa6a0,0xffc23d,0x5668c9,0xf2f0e4,0xc65b9c),.3,j) for j in(0,1,2)],
      shoe=lambda:[(S(M(cc),x0-1.4+i*.72,1.06+(i%2)*.3,-.5,.24,.12,.12,seg=10),S(M(CR),x0-1.5+i*.72,1.0+(i%2)*.3,-.5,.32,.05,.14,seg=10),P(M(CR),x0-1.4+i*.72,.95+(i%2)*.15,-.5,.5,.03+(i%2)*.3,.3)) for i,cc in enumerate((0xff5a3c,0x3fb0ff,0xffc833,0x7ad05a,0xff6ab0))],
      clock=lambda:[(Y(M(cc),x0-1.4+i*.75,1.6+.35*(i%2),-.6,.3,.1,rx=PI/2,seg=18),Y(M(CR,emit=.5),x0-1.4+i*.75,1.6+.35*(i%2),-.54,.24,.04,rx=PI/2,seg=18),P(M(NV),x0-1.4+i*.75,1.68+.35*(i%2),-.5,.03,.18,.02),P(M(NV),x0-1.34+i*.75,1.6+.35*(i%2),-.5,.13,.03,.02)) for i,cc in enumerate((0xe4574c,GLD,0x3aa6a0,0xb58bff,0xff8a4c))],
      flower=lambda:[(V(M(0xc8643c),x0-1.6+i*.5,.93,-.5,[(0,0),(.12,0),(.17,.26),(0,.24)],seg=10),[S(M((0xff5a8a,0xffd23a,0xffffff,0xb06bff,0xff8a3c)[(i+j)%5]),x0-1.6+i*.5+.12*math.cos(j*1.3),1.38+.06*(j%3),-.5+.12*math.sin(j*1.3),.085,seg=8) for j in range(5)],S(M(0x3f9a4a),x0-1.6+i*.5,1.26,-.5,.17,.12,.17,seg=8)) for i in range(7)],
      game=lambda:[(B(M(cc),x0-1.3+i*1.05,1.3,-.8,.72,1.7,.6),P(M(sc2,emit=2.),x0-1.3+i*1.05,1.75,-.49,.52,.42,.03),B(M(NV),x0-1.3+i*1.05,1.32,-.42,.66,.1,.3),S(M(0xff3c5a),x0-1.4+i*1.05,1.45,-.38,.05,seg=8)) for i,(cc,sc2) in enumerate(((0xff5aa8,0x7af0ff),(0x3f7bff,0xfff07a),(0xffb52e,0x9dff8a)))],
      duck=lambda:[(S(M(0xffd52e),x0-1.4+i*.8,1.1,-.5,.22,.17,.2,seg=12),S(M(0xffd52e),x0-1.4+i*.8,1.36,-.44,.14,seg=12),S(M(0xff8a2c),x0-1.4+i*.8,1.34,-.3,.07,.03,.06,seg=8)) for i in range(5)],
      wash=lambda:[(B(M(CR),x0-1.3+i*1.0,1.4,-.9,.86,1.0,.6),O(M(0x9fb2c8),x0-1.3+i,1.4,-.58,.27,.05),Y(M(0x6fc9ff,emit=.5),x0-1.3+i,1.4,-.59,.25,.03,rx=PI/2)) for i in range(3)],
      fruit=lambda:[crate(x0-1.2+i*.95,-.5,0xb57a44,cc,.9) for i,cc in enumerate(((0xff4a3c,),(0xff9a2c,0xffb84a),(0x8ad04a,)))])
    G[kind]()
def post(x,z,h=3.7):          # 街灯
    V(M(IR),x,0,z,[(0,0),(.2,0),(.2,.12),(.1,.3),(.06,.5),(.05,h),(0,h)],seg=8);O(M(IR),x,h-.25,z,.2,.025);B(M(IR),x,h+.02,z,.42,.08,.42);V(M(0xffe7a8,emit=7),x,h+.05,z,[(0,0),(.12,0),(.19,.42),(0,.42)],seg=8);V(M(IR),x,h+.46,z,[(.27,0),(.1,.2),(0,.3)],seg=8);lamp(x,h-.15,z,330);solid(x,z,.36,.36,3.6)
def bench(x,z,ry=0):
    global fr;q=fr;fr=fr@Matrix.Translation((x,0,z))@Matrix.Rotation(ry,4,'Y');[P(M(0xc98548,kind='wood'),0,.46,-.16+i*.16,1.7,.05,.13) for i in range(3)];[P(M(0xc98548,kind='wood'),0,.68+i*.17,-.27-.03*i,1.7,.13,.05) for i in(0,1)];[B(M(IR),s*.7,.3,-.05,.07,.6,.5) for s in(-1,1)];fr=q;solid(x,z,1.7,.55,.9,ry)
def vend(x,z,ry=0,c=0xff4a5a):         # 自動はんばい機
    global fr;q=fr;fr=fr@Matrix.Translation((x,0,z))@Matrix.Rotation(ry,4,'Y');B(M(c),0,.97,0,1.05,1.9,.75);P(M(0xeaf8ff,emit=1.6),0,1.28,.37,.86,.95,.03);[V(M((0xff5a3c,0x3fb0ff,0xffc833,0x5ad07a,0xff6ab0)[(i+j)%5]),-.33+i*.165,.95+j*.3,.4,[(0,0),(.055,0),(.055,.2),(0,.2)],seg=8) for i in range(5) for j in range(3)];B(M(NV),0,.42,.37,.7,.22,.05);T('INK',0,.66,.385,.16,M(CR,emit=1),d=.01);light('AREA',0,1.25,.5,22,(.85,.95,1),.8,to=(0,.9,3));fr=q;solid(x,z,1.05,.75,1.9,ry)
def planter(x,z,w=1.3,c=0xb8654a):
    B(M(c),x,.24,z,w,.48,.5,r=.05);n=int(w/.2)
    for i in range(n):S(M((0x3f9a4a,0x58b352)[i%2]),x-w/2+.12+i*.2,.56,z+.06*(-1)**i,.16,.18,.17,seg=8);S(M((0xff5a8a,0xffd23a,0xffffff,0xb06bff)[i%4]),x-w/2+.12+i*.2,.76,z+.1,.06,seg=6)
    solid(x,z,w,.5,.8)
def boxes(x,z,s=.7,ry=0,n=1):
    global fr;q=fr;fr=fr@Matrix.Translation((x,0,z))@Matrix.Rotation(ry,4,'Y')
    for i in range(n):B(M(0xd29a58),.04*i,s*(i+.5)*.98,0,s*(1-.1*i),s*.96,s*(1-.1*i),ry=.25*i,r=.02);P(M(0xf6e2ae),.04*i,s*(i+.5)*.98,0,s*.14,s*.97,s*(1-.1*i)+.01,ry=.25*i)
    fr=q;solid(x,z,s,s,s*n,ry)
def bulbs(x0,x1,y,z,n=9,dz=0):          # 通りにわたした電球
    pt=[(x0+(x1-x0)*i/n,y-1.1*math.sin(PI*i/n),z+dz*i/n) for i in range(n+1)];tube(M(NV),pt,.012)
    for i in range(1,n):a=pt[i];S(M((0xffc65a,0xff7ab0,0x7ad8ff,0xb6ec5a)[i%4],emit=6),a[0],a[1]-.1,a[2],.075,.1,.075,seg=8)
    lamp((x0+x1)/2,y-1.4,z+dz/2,70,(1,.78,.6),.8)
def ground(x0,x1,z0,z1,c,kind='pave',y=0,n=4):
    nx,nz=max(1,int((x1-x0)/n)),max(1,int((z1-z0)/n));vs=[(x0+(x1-x0)*i/nx,y,z0+(z1-z0)*j/nz) for j in range(nz+1) for i in range(nx+1)];put(vs,[(j*(nx+1)+i,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1,j*(nx+1)+i+1) for j in range(nz) for i in range(nx)],M(c,kind=kind))
# ==== 街 ====
def Z_town():
    W0=4.2;ground(-W0+.9,W0-.9,-22,27,0xc9a98c);[ground(s*W0-(.9 if s>0 else 0),s*W0+(.9 if s<0 else 0),-22,27,0xe6d6c4,y=.0) for s in(-1,1)]
    ground(-12,-W0,-3.2,.2,0xb8a08e);ground(W0,13,-13.4,-9.8,0xb8a08e);ground(-13,13,-46,-22,0xd8b898);ground(-20,-12,-8,5,0x7fbf6a,'')
    L=[(23,6,7.2,0xf2b866,'パンの木',0xe4574c,CR,'bread',(1,1,0)),(16.6,6.4,8.2,0x7e8fd8,'レコード堂',0x5b3fb8,0xffc23d,'disc',(0,1,1),.56),(10,6.4,7.0,0xe88a7a,'本のもり',0x2f8f7f,CR,'book',(1,0,1)),(3.7,6,7.8,0xf0d27a,'花いちりん',0xff6a9a,CR,'flower',(0,1,0),.56),(-6.4,6,7.4,0x6fc0b8,'アヒル商店',0xff9a2c,0xfff0b0,'duck',(1,0,1),.56),(-12.6,6.2,8.4,0xb88ad8,'ゲームパレス',0x3f55d8,0xff6ab0,'game',(0,0,1),.5),(-18.8,6,7.0,0xd8a07a,'せんたく屋',0x3fa0e0,CR,'wash',(1,1,0),.54)]
    for z,w,h,c,n,a1,a2,k,u,*s in L:at(-W0,z-0.0,PI/2);shop(w,h,c,n,a1,a2,k,u,sc_=s[0] if s else .66);mark('d_'+k,0,1.3)
    Rr=[(23,6,7.6,0x8fc8e8,'やおまる',0x4aa04a,CR,'fruit',(1,0,1)),(16.8,6.2,7.0,0xf2a0b0,'くつの音',0xff7a3c,CR,'shoe',(0,1,1),.62),(10.4,6.4,8.3,0xe8c890,'時計どう',0x7a4a2a,GLD,'clock',(1,1,0),.62),(4,6,7.2,0x9a90d0,'カメラのひとみ',0x555a78,CR,'x',(0,0,0),.46),(-2.2,6.2,7.8,0xf0a870,'おもちゃ館',0xe83a5a,GLD,'game',(1,0,1),.56),(-7.4,4.2,6.6,0x8ad0a8,'薬',0x2f9f6a,CR,'wash',(1,),.7),(-16.8,6.4,7.6,0xe0b0d8,'きっさ ゆめ',0x8a4a3a,CR,'bread',(1,1,1),.56),(-21.2,2.2,6.8,0xf0d090,'占',0x6a3fb0,GLD,'x',(1,),.6)]
    for z,w,h,c,n,a1,a2,k,u,*s in Rr:at(W0,z,-PI/2);shop(w,h,c,n,a1,a2,k,u,sc_=s[0] if s else .66,open_=k!='x');mark('e_%d'%z,0,1.3)
    # 自分の家（通りの始まり）
    at(0,27.2,PI);B(M(0xf6e6c8,kind='wall'),0,2.9,-2.5,9,5.8,5);solid(0,-2.5,9,5);put([(-4.9,0,0),(4.9,0,0),(0,3.1,0),(-4.9,0,-5.4),(4.9,0,-5.4),(0,3.1,-5.4)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],M(0xe4574c),0,5.75,.35);B(M(0x5b3fb8),0,1.2,.04,1.2,2.4,.1);S(M(GLD),.42,1.15,.13,.06,seg=8);P(M(0xffdf9a,emit=1.4),0,1.75,.1,.5,.5,.03);B(M(0xe4574c),0,2.75,.45,2.1,.14,1.0);B(M(0xcfc4b4),0,.06,.6,2,.12,1.2);[win(s*2.7,1.7,0,1.3,1.2,s<0) for s in(-1,1)];[win(s*2,4.4,0,1.2,1.1,s>0) for s in(-1,1)];S(M(0xffe2a0,emit=8),.95,2.3,.2,.1,seg=8);lamp(.95,2.2,.5,60);planter(-2.7,.4,1.8);planter(2.7,.4,1.8);mark('home',0,1.6);B(M(0xff4a3c),-1.5,1.1,.5,.34,.26,.42);Y(M(IR),-1.5,.5,.5,.04,1)
    # 通りの小物
    at(0,0)
    for z in(25,17,9,1,-7.5,-15.5):post(-3.55 if int(z)%2 else 3.55,z)
    for z in(19.8,13.2,6.6,-9,-18):bulbs(-W0,W0,5.9,z,9,1.2)
    vend(-3.75,6.85,PI/2);vend(3.75,-5.0,-PI/2,0x3f7bff);bench(3.7,20,-PI/2);bench(-3.7,13.3,PI/2);bench(-3.7,-9.6,PI/2);planter(3.72,13.6,.5);boxes(3.6,7.2,.75,.2,2);boxes(2.9,7.0,.5,.6);boxes(-3.6,-15.8,.7,.3,2);crate(3.45,24.6,0xb57a44,(0xff4a3c,),0);crate(3.45,23.7,0xb57a44,(0xff9a2c,),0);crate(3.45,21.6,0xb57a44,(0x8ad04a,),0);solid(3.5,23.4,.8,3.6,.5)
    for z,c in((14.8,0xff5aa8),(-4,0xffc833)):V(M(0xff7a3c),1.2*(1 if z>0 else -1),0,z,[(.24,0),(.24,.04),(.13,.05),(.03,.62),(0,.62)],seg=10);V(M(CR),1.2*(1 if z>0 else -1),.22,z,[(.112,0),(.085,.16)],seg=10)
    Y(M(0x59627e),0,.012,-1.5,.55,.03,seg=20);O(M(IR),0,.03,-1.5,.44,.02,rx=PI/2)
    # 西の路地 → 小さな公園
    for z,h in((.35,6.4),(-3.35,6)):P(M(0x9a8478,kind='brick'),-10.4,h/2,z,3.4,h,.3);solid(-8.4,z,8,.3)
    S(M(0xff8a3c,emit=5),-9.6,2.5,.1,.1,seg=8);lamp(-9.6,2.4,-.3,70);boxes(-7.6,-.35,.6,.1);[P(M(0x8a6a4a,kind='wood'),-20,.55,-7.5+i*.62,.09,1.1,.5) for i in range(21)];[P(M(0x8a6a4a,kind='wood'),-19.7+i*.62,.55,z,.5,1.1,.09) for i in range(13) for z in(-8,5)];solid(-20,-1.5,.3,13,1.4);solid(-16,-8,8,.3,1.4);solid(-16,5,8,.3,1.4);solid(-12,3,.3,5.2);solid(-12,-5.8,.3,4.6);P(M(0x9a8478,kind='brick'),-12,2.2,3.0,.3,4.4,5.2);P(M(0x9a8478,kind='brick'),-12,2.2,-5.8,.3,4.4,4.6)
    V(M(0x7a5236,kind='wood'),-17.2,0,-4.6,[(.42,0),(.26,.5),(.22,2.2),(.3,2.8),(0,2.8)],seg=10);[S(M((0xff9ac0,0xffb4d2)[i%2]),-17.2+a,3.5+b,-4.6+e,r,seg=22) for i,(a,b,e,r) in enumerate(((0,.5,0,1.25),(-1.1,0,.3,.95),(1.05,.05,-.2,1.0),(.2,0,1.0,.9),(-.2,.1,-1.0,.9)))];solid(-17.2,-4.6,.8,.8,3);bench(-14.2,-6.9);post(-13,4,3.2);post(-19,-1,3.2)
    [tube(M(0xe4574c),[(-17.5+s,0,2.6-.7),(-17.5+s,2.3,2.6),(-17.5+s,0,2.6+.7)],.05) for s in(-1.4,1.4)];tube(M(0xe4574c),[(-18.9,2.3,2.6),(-16.1,2.3,2.6)],.05);[(tube(M(IR),[(-17.5+x+d,2.3,2.6),(-17.5+x+d,.55,2.6)],.012),P(M(0xffc23d),-17.5+x,.52,2.6,.5,.05,.24)) for x in(-.65,.65) for d in(-.2,.2)];solid(-17.5,2.6,3,.5,.8);mark('park',-15.6,-2)
    # 東の路地 → 水路の入口
    for z,h in((-9.6,6),(-13.6,6.4)):P(M(0x86788c,kind='brick'),8.8,h/2,z,9,h,.3);solid(8.8,z,9,.3)
    P(M(0x86788c,kind='brick'),13.1,3,-11.6,.3,6,4.2);solid(13.1,-11.6,.3,4.2);lamp(11.9,2.7,-10.1,90,(.5,1,.9));S(M(0x7affea,emit=6),11.9,2.8,-9.85,.11,seg=8);V(M(0x6f7890),11.4,0,-11.6,[(1.05,0),(1.05,.34),(.86,.34),(.86,.02)],seg=20,ang=20);Y(M(0x05070f),11.4,.05,-11.6,.86,.02,seg=20);[tube(M(GLD),[(12.15,0,-11.6+s*.24),(12.15,1.1,-11.6+s*.24),(11.7,1.1,-11.6+s*.24),(11.7,.2,-11.6+s*.24)],.035) for s in(-1,1)];solid(11.75,-11.6,1.7,2.0,.35);T('水路',12.92,2.2,-11.6,.6,M(CR,emit=1.6),ry=-PI/2);mark('water',9.6,-11.6);boxes(6.4,-13.0,.7,.2,2);boxes(7.2,-10.2,.6,.5)
    # 広場と時計塔
    for s in(-1,1):P(M((0x8a9ad8,0xe0a088)[s>0],kind='wall'),s*8.6,3.6,-21.9,8.6,7.2,.4);solid(s*8.6,-21.9,8.6,.5);[win(s*8.6+x,y,-22.15,1,1.1,(x+y)%2>.8) for x in(-2.6,0,2.6) for y in(1.9,4.9)]
    for s in(-1,1):
        for i,(z,h,c) in enumerate(((-25.55,7.4,0xd88a9a),(-32,8.6,0x7ab0c8),(-38,7,0xe8c078),(-44.5,8.8,0x9a8ad0))):
            P(M(c,kind='wall'),s*14.6,h/2,z,4,h,5.9);solid(s*14.6,z,4,6);B(M(0x5a4a78),s*14.4,h+.1,z,4.4,.3,6.1);at(s*12.6,z,-s*PI/2);[win(x,y,0,1,1.15,(i+x+y)%3>1) for x in(-1.6,1.6) for y in(2,5)];awn(0,3.45,.05,4.4,.8,(0xe4574c,0x2f8f7f,0x5b3fb8,0xff8a3c)[i],CR,9) if i%2==0 else 0;at(0,0)
    ST=0xb9b2c8;at(0,-34);[V(M((0x9fb2c8,0xc8d6e4)[i%2]),0,0,0,q,seg=20,ang=25) for i,q in enumerate(([(2.5,0),(2.5,.5),(2.2,.55),(2.2,.12),(0,.12)],[(.3,.1),(.3,1.1),(1.1,1.25),(1.15,1.4),(.2,1.32),(.16,2.1),(.55,2.2),(.55,2.3),(0,2.35)]))];Y(M(0x4ac8f0,kind='water',emit=.25),0,.4,0,2.2,.03,seg=20);solid(0,0,4.4,4.4,.6,PI/8);lamp(0,2.9,0,120,(.6,.85,1));at(0,0);mark('plaza',0,-28.5)
    at(0,-47);B(M(ST,kind='brick'),0,8,-2,7,16,5);B(M(0x8a7aa8),0,16.2,-2,7.8,.6,5.8);B(M(ST,kind='wall'),0,18.6,-2,5.4,4.4,4.4);Y(M(CR,emit=1.5),0,18.7,.25,1.7,.12,rx=PI/2,seg=28);O(M(GLD),0,18.7,.32,1.75,.13);P(M(NV),0,19.25,.36,.14,1.2,.05);P(M(NV),.4,18.7,.36,.9,.12,.05);[P(M(NV),math.sin(i*PI/6)*1.42,18.7+math.cos(i*PI/6)*1.42,.34,.08,.22,.04,rz=-i*PI/6) for i in range(12)];V(M(0x5b3fb8),0,20.8,-2,[(3.9,0),(1.6,2.6),(.3,5.4),(0,5.6)],seg=4,ry=PI/4,ang=20);S(M(GLD),0,26.6,-2,.35,seg=10);[win(x,y,.52,.9,1.6,(x+y)%2>1) for x in(-1.8,0,1.8) for y in(7,11.4)];B(M(0x4a3050),0,1.9,.5,3,3.8,.3,r=.3);B(M(0x7a4a2a,kind='wood'),0,1.7,.62,2.4,3.3,.16);[B(M(GLD),s*.2,1.6,.74,.07,.6,.07) for s in(-1,1)];B(M(CR),0,4.1,.6,3.8,.3,.7);solid(0,-2,7,5.6);[ (P(M(ST,kind='brick'),s*8.6,2.6,-1,10.2,5.2,.5),solid(s*8.6,-1,10.2,.5),B(M(0x8a7aa8),s*8.6,5.3,-1,10.3,.3,.8)) for s in(-1,1)];light('SPOT',0,6,9,1500,(.8,.7,1),.6,to=(0,15,0)).data.spot_size=.9;mark('tower',0,3)
    at(0,0);[post(s*8.5,z) for s in(-1,1) for z in(-25,-41)];bench(-6.5,-34,PI/2);bench(6.5,-34,-PI/2);[planter(s*5,-23,2) for s in(-1,1)];vend(-11.9,-29,PI/2,0xffb52e);[bulbs(-12,0,7.2,z,13,-3) or bulbs(0,12,7.2,z-3,13,3) for z in(-27,-39)]
    light('SUN',0,30,0,.35,(.55,.62,1),.3,to=(6,0,-14));return (.30,.32,.66,.3)
# ==== 自分の家 ====
def wallx(x0,x1,z,h,c,holes=(),t=.2,kind='wall'):       # x方向のかべ。holes: (x0,x1,高さ)
    x=x0
    for a,b,y in sorted(holes)+[(x1,x1,0)]:
        if a>x+.01:P(M(c,kind=kind),(x+a)/2,h/2,z,a-x,h,t);solid((x+a)/2,z,a-x,t,h);B(M(CR),(x+a)/2,.09,z,a-x,.18,t+.06)
        if b>a:P(M(c,kind=kind),(a+b)/2,(h+y)/2,z,b-a,h-y,t);[B(M(CR),q,y/2,z,.12,y,t+.1) for q in(a,b)];B(M(CR),(a+b)/2,y+.03,z,b-a+.2,.14,t+.1)
        x=b
def wallz(z0,z1,x,h,c,holes=(),t=.2,kind='wall'):
    global fr;q=fr;a0=globals()['ang0'];fr=fr@Matrix.Translation((x,0,0))@Matrix.Rotation(-PI/2,4,'Y');globals()['ang0']=a0-PI/2;wallx(z0,z1,0,h,c,holes,t,kind);fr=q;globals()['ang0']=a0
def Z_house():
    H=2.9;ground(-3,3,-3,3,0xc98f56,'wood',n=2);ground(-1.1,6.4,-6,-3,0xb87a48,'wood',n=2);ground(6.4,9.6,-6,-3,0xd8c8b4,'pave',n=2)
    for a in((-3,3,-3,3),(-1.1,9.6,-6,-3)):ground(a[0],a[1],a[2],a[3],0xf4ead8,'',H,3)
    c=0x8fb0f0;wallx(-3,3,-3,H,c,[(-.1,.9,2.15)]);wallx(-3,3,3,H,c);wallz(-3,3,-3,H,c);wallz(-3,3,3,H,c);k=0xf0d0a0;wallx(-1.1,9.6,-6,H,k,[(3.6,4.6,2.15)]);wallx(3,9.6,-3,H,k);wallz(-6,-3,-1.1,H,k);wallz(-6,-3,9.6,H,k)
    # 子ども部屋
    B(M(0xa8683a,kind='wood'),-1.95,.28,1.6,1.7,.36,2.5);S(M(0xfff6ea),-1.95,.52,1.6,.8,.2,1.18,n=3.4,seg=18);S(M(0xff7a4a),-1.95,.62,1.25,.86,.22,.85,n=3,seg=18);S(M(CR),-1.95,.8,2.4,.5,.16,.28,n=3);B(M(0xa8683a,kind='wood'),-1.95,.75,2.86,1.8,1.3,.12);solid(-1.95,1.6,1.8,2.6,.75);mark('bed',-.55,1.7)
    B(M(0xd89a5a,kind='wood'),2.3,.74,1.6,1.0,.07,1.7);[P(M(0xa8683a,kind='wood'),2.3+a*.42,.36,1.6+b*.75,.07,.72,.07) for a in(-1,1) for b in(-1,1)];solid(2.35,1.6,1.1,1.8,.8);books(1.9,2.7,.78,2.2,.3,(0xe4574c,0x3aa6a0,0xffc23d,0x5668c9),.22);V(M(0x3f55d8),2.45,.78,1.0,[(.15,0),(.15,.03),(.03,.05),(.025,.4),(0,.4)]);V(M(0xffc23d,emit=2.5),2.3,1.12,1.0,[(.2,0),(.1,.2),(0,.2)]);lamp(2.2,1.1,1.0,16);B(M(0xff5a5a),1.55,.46,1.6,.5,.08,.5);Y(M(IR),1.55,.22,1.6,.04,.4);solid(1.55,1.6,.5,.5,.6)
    Y(M(0xffd23a),0,.012,.3,1.25,.02,seg=28);Y(M(0xff7ab0),0,.02,.3,.85,.02,seg=28);E(M(CR),STAR,0,.035,.3,.55,.01,rx=-PI/2);B(M(0xe83a5a),-2.3,.36,-2.3,1.1,.72,.75);E(M(GLD),STAR,-2.3,.38,-1.9,.2,.04);B(M(0xffc23d),-2.3,.76,-2.3,1.2,.1,.85);solid(-2.3,-2.3,1.2,.85,.8);mark('box',-1.5,-1.5)
    B(M(0xf6f0e4),2.45,1.0,-2.3,.9,2.0,1.1);[S(M(GLD),2.02,1.1+s*.0,-2.3+s*.12,.04,seg=8) for s in(-1,1)];solid(2.45,-2.3,.9,1.2,2);win(0,1.65,2.92,1.5,1.2,0,CR,0x3d5a8c) if 0 else 0
    at(0,0,PI);P(M(0x2a3f86,emit=.5),0,1.7,-2.89,1.5,1.2,.03);S(M(0xfff2b8,emit=3),.35,1.95,-2.87,.2,.2,.03);[P(M(CR),x,1.7,-2.86,.08,1.3,.08) for x in(-.76,0,.76)];[P(M(CR),0,y,-2.86,1.6,.08,.08) for y in(1.1,1.7,2.3)];[S(M(0xff8a5a),s*1.05,1.6,-2.8,.22,.85,.1,n=2.6) for s in(-1,1)];light('AREA',0,1.8,-2.7,40,(.6,.75,1),1.2,to=(0,0,2));at(0,0)
    for x,y,cc,Pq in((1.4,1.75,0x5b3fb8,BOLT),(2.2,1.6,0xff6a9a,STAR)):P(M(cc),x,y,-2.88,.6,.8,.02);E(M(GLD),Pq,x,y,-2.86,.22,.02)
    P(M(CR),-2.88,1.9,-.6,.03,1.1,1.5);[E(M(cc),STAR,-2.85,1.9+a,-.6+b,.2,.02,ry=PI/2) for a,b,cc in((.2,-.4,0xff5a5a),(-.2,.1,0x3fb0ff),(.2,.45,0x5ad07a))]
    S(M(0xffe2a0,emit=2.5),0,H-.25,.2,.25,.16,.25);lamp(0,H-.6,.2,34);[B(M(cc),-1.1+i*.33,.12,-1.0+.2*(i%2),.24,.24,.24,ry=i,r=.03) for i,cc in enumerate((0xff5a5a,0xffc23d,0x3fb0ff))]
    # ろうか・玄関
    for x in(1.2,6.0):S(M(0xffd890,emit=3),x,H-.18,-4.5,.16,.12,.16);lamp(x,H-.5,-4.5,32)
    B(M(0x9a5a34,kind='wood'),4.1,1.05,-6.02,.98,2.1,.08);S(M(GLD),4.45,1.05,-5.93,.05,seg=8);solid(4.1,-6,1,.2);T('ママ',4.1,1.6,-5.95,.24,M(0xff5a8a));mark('mama',4.1,-5.2)
    B(M(0xc98548,kind='wood'),1.9,.42,-5.7,1.3,.84,.42);solid(1.9,-5.72,1.3,.45,.9);plant(2.3,-5.7,.35,y=.84);P(M(CR),1.6,1.6,-5.88,.6,.45,.03);E(M(0xff7a4a),STAR,1.6,1.6,-5.86,.14,.02);[P(M(cc),6.4+i*.55,1.6,-3.12,.4,.5,.03) for i,cc in enumerate((0x3fb0ff,0xff8a4a))]
    B(M(0x5b3fb8),9.52,1.1,-4.5,.12,2.2,1.15);P(M(0xffdf9a,emit=.8),9.44,1.6,-4.5,.03,.5,.5);S(M(GLD),9.42,1.05,-4.1,.06,seg=8);B(M(0xc98548,kind='wood'),7.9,.5,-5.72,1.3,1,.4);solid(7.9,-5.72,1.3,.45,1);[S(M(cc),7.6+i*.3,1.07,-5.7,.11,.07,.17,seg=8) for i,cc in enumerate((0xff5a3c,0x3fb0ff,0xffc833))];ground(8.6,9.4,-5.1,-3.9,0x4a8a5a,'',.012,2);mark('exit',8.7,-4.5)
    return (.25,.28,.5,.35)
# ==== 地下水路 ====
BR=0x7d7f9e
def hall(x0,x1,z0,z1,h,c,ex=(),side=0):        # 部屋。ex: 出口 (n/s/e/w, 中心, はば, 高さ)
    q={'n':[],'s':[],'e':[],'w':[]};[q[a].append((b-w/2,b+w/2,y)) for a,b,w,y in ex]
    ground(x0,x1,z0,z1,0x8d8ba4,'pave',n=3);ground(x0,x1,z0,z1,0x55577a,'brick',h,3);side or (wallx(x0,x1,z0,h,c,q['n'],.4,'brick'),wallx(x0,x1,z1,h,c,q['s'],.4,'brick'));wallz(z0,z1,x0,h,c,q['w'],.4,'brick');wallz(z0,z1,x1,h,c,q['e'],.4,'brick')
def pipes(x,z0,z1,y,c,r=.14):
    n=max(1,int((z1-z0)/2.4));Y(M(c),x,y,(z0+z1)/2,r,z1-z0,rx=PI/2,seg=10,r=0);[Y(M(IR),x,y,z0+(z1-z0)*(i+.5)/n,r*1.3,.14,rx=PI/2,seg=10) for i in range(n)]
def bulk(x,y,z,c=0x7affea,e=60):
    e*=2.6
    k=dict([(0xffb54a,(1,.7,.35)),(0x7affea,(.45,1,.9)),(0xff6ab0,(1,.45,.75)),(0xa77bff,(.7,.5,1)),(0x7ad8ff,(.5,.8,1))])[c];S(M(c,emit=6),x,y,z,.13,.17,.13,seg=8);O(M(IR),x,y,z,.18,.025,rx=PI/2,seg=12);lamp(x,y-.25,z,e,k)
def drain(x0,x1,z0,z1,c=0xff5fa8):P(M(0x3a3c58),(x0+x1)/2,.0,(z0+z1)/2,x1-x0+.24,.1,z1-z0);ground(x0,x1,z0,z1,c,'water',.06,3)
def Z_water():
    hall(-3,3,-3,3,4,BR,[('n',0,2.8,3)]);V(M(0x59627e),0,3.6,1.6,[(.8,0),(.8,.5)],seg=14);[tube(M(GLD),[(s*.26,0,2.7),(s*.26,3.9,2.7)],.04) for s in(-1,1)];[tube(M(GLD),[(-.26,.4+i*.4,2.7),(.26,.4+i*.4,2.7)],.03) for i in range(9)];bulk(0,3.3,-.4,0xffb54a,80);boxes(-2.2,-2.0,.7,.3,2);boxes(2.2,1.8,.8,.2);mark('start',0,1.4);mark('up',0,2.1);solid(0,2.75,.8,.3,3.9)
    hall(-1.8,1.8,-15,-3,3.2,BR,[('n',0,2.8,3),('s',0,2.8,3)],1);drain(.9,1.6,-15,-3);pipes(-1.5,-15,-3,2.7,0x3aa6a0);pipes(-1.5,-15,-3,2.3,0xe4574c,.09);bulk(0,2.9,-6);bulk(0,2.9,-12,0xff6ab0)
    hall(-6,6,-27,-15,4.6,0x7486a8,[('s',0,2.8,3),('n',0,2.8,3),('w',-21,1.4,1.0)]);[ (Y(M(0x9a9cbc),a*4.4,2.3,-21+b*4.4,.42,4.6,seg=10,r=0),solid(a*4.4,-21+b*4.4,.8,.8)) for a in(-1,1) for b in(-1,1)];drain(-5.6,5.6,-26.6,-25.9,0x3fd0ff) if 0 else 0;[bulk(a*2.6,4.1,-21+b*2.6,cc,70) for a,b,cc in((-1,-1,0x7affea),(1,1,0xffb54a),(1,-1,0xa77bff),(-1,1,0x7ad8ff))];pipes(5.6,-27,-15,3.9,0xffb52e);pipes(-5.6,-27,-15,3.9,0x3f7bff);boxes(4.8,-16.2,.9,.2,2);boxes(-5,-25.8,.8,.4);mark('b1',0,-20)
    hall(-12,-6.4,-23.5,-18.5,3,0xa87a9a,[('e',-21,1.4,1.0)]);bulk(-9.4,2.6,-21,0xff6ab0,60);boxes(-11.2,-19.4,.9,.1,2);boxes(-11.3,-22.6,.8,.5);mark('secret',-10.4,-21);S(M(0x8a5ac8),-8,.3,-22.8,.3,seg=10);O(M(GLD),-6.95,.6,-21,.0001,.0001) if 0 else 0
    hall(-1.8,1.8,-39,-27,3.2,BR,[('n',0,2.8,3),('s',0,2.8,3)],1);drain(-1.6,-.9,-39,-27,0x3fd0ff);pipes(1.5,-39,-27,2.7,0xff7a3c);pipes(1.5,-39,-27,2.3,0xb6ec1b,.09);bulk(0,2.9,-30,0x7ad8ff);bulk(0,2.9,-36,0xffb54a)
    hall(-5.5,5.5,-50,-39,4.8,0x9a86b0,[('s',0,2.8,3),('n',0,2.8,3)]);[bulk(a*3,4.3,-44.5+b*3,cc,80) for a,b,cc in((-1,-1,0xff6ab0),(1,1,0x7affea),(1,-1,0xffb54a),(-1,1,0xa77bff))];mark('b2',0,-43.4);boxes(4.6,-40.2,.9,.3,2);[ (B(M(NV),x,1.15,z,1.1,2.3,.8,ry=r),O(M(GLD),x+.42*math.sin(r),1.5,z+.42*math.cos(r),.36,.05,rx=0) if r==0 else 0,solid(x,z,1.1,.8,2.3,r)) for x,z,r in((-4.4,-49.2,0),(4.4,-49.2,0))]
    hall(-1.8,1.8,-56,-50,3.2,BR,[('n',0,2.8,3),('s',0,2.8,3)],1);bulk(0,2.9,-53,0xff6ab0);bench(-1.3,-53,PI/2);mark('rest',0,-52.4)
    hall(-9,9,-74,-56,7,0x6a5a9a,[('s',0,2.8,3)]);mark('boss',0,-62.5)
    for s in(-1,1):
        for y,r in((1.2,.85),(3.2,.6)):at(s*5.6,-72.6);B(M(NV),0,y+(.3 if y>2 else 0),0,2.4,2.2 if y<2 else 1.7,1.3,r=.08);O(M((0xff5aa8,0x3fd0c9)[s>0],emit=1.5),0,y+(.3 if y>2 else 0),.68,r,.06);Y(M(0x2a2a40),0,y+(.3 if y>2 else 0),.66,r*.9,.06,rx=PI/2);S(M(GLD),0,y+(.3 if y>2 else 0),.7,r*.35,r*.35,.12,seg=12);at(0,0)
        solid(s*5.6,-72.6,2.4,1.4,4.2);[bulk(s*5.5,5.6,z,cc,150) for z,cc in((-59,0xa77bff),(-65,0xff6ab0),(-71,0x7affea))];pipes(s*8.6,-74,-56,5.8,(0xff5aa8,0x3fd0c9)[s>0],.2)
    B(M(0x5b3fb8),0,.6,-72.2,5,1.2,1.6,r=.08);solid(0,-72.2,5,1.7,1.4);P(M(NV),0,1.24,-72.2,4.4,.08,1.3);[ (Y(M(0x17131f),x,1.31,-72.2,.52,.05,seg=22),Y(M(c),x,1.35,-72.2,.18,.04),) for x,c in((-1.3,0xff5aa8),(1.3,0xffc833))];E(M(GLD,emit=1.2),STAR,0,.62,-71.36,.42,.06);[P(M((0xff5aa8,0xffc833,0x3fd0c9,0xb6ec1b)[i%4],emit=1.5),-.5+i*.2,1.32,-72.1,.12,.05,.4) for i in range(6)]
    for i in range(6):
        for j in range(6):
            if (i+j)%2==0:P(M((0xff5aa8,0x3fd0c9,0xffc833,0xa77bff)[(i*2+j)%4],emit=.7),-3.75+i*1.5,.012,-68.6+j*1.5,1.4,.02,1.4)
    T('DJ',0,5.4,-73.7,2.0,M(0xff6ab0,emit=2.5),d=.1);return (.3,.34,.55,.45)
# ==== 夜の学校 ====
def sign(t,x,z,y=3.0,c=0x2f6f9f):B(M(c),x,y,z,1.7,.42,.08);T(t,x,y,z+.05,.3,M(CR,emit=1.4),d=.01)
def desk(x,z,ry=0,c=0xd8a868):
    global fr;q=fr;fr=fr@Matrix.Translation((x,0,z))@Matrix.Rotation(ry,4,'Y');P(M(c,kind='wood'),0,.7,0,.78,.06,.52);P(M(0x9aa4b8),0,.57,.0,.66,.14,.42);[P(M(IR),a*.33,.35,b*.2,.04,.7,.04) for a in(-1,1) for b in(-1,1)];P(M(c,kind='wood'),0,.42,.55,.42,.05,.4);P(M(c,kind='wood'),0,.76,.75,.42,.26,.05);[P(M(IR),a*.18,.38 if b>.6 else .21,b,.035,.76 if b>.6 else .42,.035) for a in(-1,1) for b in(.4,.74)];fr=q;solid(x,z+.2,.8,.95,.8,ry)
def board(x,y,z,w,t,s=.36,c=0x2c5a4a):B(M(0xa8683a),x,y,z,w+.2,1.5,.08);P(M(c),x,y,z+.03,w,1.32,.06);B(M(0xa8683a),x,y-.8,z+.12,w,.07,.2);[T(q,x,y+.3-i*.5,z+.07,s,M(CR,emit=.3),d=.005) for i,q in enumerate(t)];[P(M(cc),x-w*.3+i*.2,y-.74,z+.13,.12,.04,.04) for i,cc in enumerate((CR,0xffc833,0xff6a9a))]
def shelf(x,z,w,ry=0,h=2.3,seed=0):          # 両側から見える本だな
    global fr;q=fr;fr=fr@Matrix.Translation((x,0,z))@Matrix.Rotation(ry,4,'Y');W1=M(0x9a5f34,kind='wood');[P(W1,s*w/2,h/2,0,.08,h,.62) for s in(-1,1)];P(W1,0,h/2,0,w,h,.06);[P(W1,0,.08+i*(h-.1)/3,0,w,.06,.6) for i in range(4)];cc=(0xe4574c,0x3aa6a0,0xffc23d,0x5668c9,0xf2f0e4,0xc65b9c,0x58b352)
    r=random.Random(seed)
    for i in range(3):
        for s in(-1,1):
            u=-w/2+.1
            while u<w/2-.2:
                a=r.uniform(.07,.13);k=r.uniform(.42,.6)
                if r.random()>.1:P(M(r.choice(cc)),u+a/2,.11+i*(h-.1)/3+k/2,s*.17,a*.9,k,.22)
                u+=a
    fr=q;solid(x,z,w,.66,h,ry)
def note(x,y,z,c,ry=0,s=.4):P(M(c),x,y,z,s if not ry else .03,s*1.2,.03 if not ry else s);S(M(0xff4a5a),x,y+s*.5,z,.035,seg=6)
def bust(x,z,y=0,s=1.):V(M(0xf2efe8),x,y,z,[(.2*s,0),(.2*s,.06*s),(.12*s,.1*s),(.12*s,.2*s),(.3*s,.34*s),(.27*s,.48*s),(.11*s,.56*s),(.1*s,.66*s)],seg=14);S(M(0xf2efe8),x,y+.85*s,z,.19*s,.24*s,.21*s,seg=14);S(M(0xf2efe8),x,y+.82*s,z+.21*s,.035*s,.06*s,.05*s,seg=6);S(M(0xe6e2d8),x,y+1.0*s,z-.04*s,.22*s,.15*s,.2*s,seg=12)
def easel(x,z,ry,cols,k=0):
    global fr;q=fr;fr=fr@Matrix.Translation((x,0,z))@Matrix.Rotation(ry,4,'Y');[tube(M(0xb87a48),[(s*.45,0,.1),(s*.08,1.9,-.05)],.03) for s in(-1,1)];tube(M(0xb87a48),[(0,0,-.6),(0,1.7,-.08)],.03);P(M(0xb87a48),0,.72,.12,1,.05,.12);P(M(CR),0,1.25,.06,1.0,1.0,.05);[S(M(c),-.3+.3*(i%3),1.0+.28*(i//2)+.05*k,.09,.13+.03*(i%2),.1,.015,seg=10) for i,c in enumerate(cols)];fr=q;solid(x,z,1,.7,1.9,ry)
def Z_school():
    H=3.5;C1,C2=0xf4e2b8,0xbfe0d0;WD='wood'
    # 校庭
    ground(-16,16,6,26,0xe0bd8c,'');ground(-16,16,26,29,0x9a94a8,'pave');[ground(s*16-(3.2 if s>0 else 0),s*16+(3.2 if s<0 else 0),6,26,0x7fbf6a,'',.012) for s in(-1,1)]
    O(M(CR),0,.0,16.5,5.6,.05,rx=PI/2,sx=1.35,seg=40);O(M(CR),0,.0,16.5,4.4,.05,rx=PI/2,sx=1.4,seg=40)
    for s in(-1,1):P(M(0xc8a890,kind='brick'),s*9.4,.9,26,13.2,1.8,.35);solid(s*9.4,26,13.2,.4,1.8);B(M(0xb08a78,kind='brick'),s*2.6,1.4,26,.8,2.8,.8);solid(s*2.6,26,.8,.8,2.8);S(M(0xffe7a8,emit=6),s*2.6,3.02,26,.24,seg=12);lamp(s*2.6,3.2,25.4,190);P(M(0xc8a890,kind='brick'),s*16.1,.9,16,.35,1.8,20);solid(s*16.1,16,.4,20.4,1.8);[tube(M(IR),[(s*16.1,1.8,6+i*2.5),(s*16.1,3.4,6+i*2.5)],.035) for i in range(9)];[tube(M(IR),[(s*16.1,y,6),(s*16.1,y,26)],.02) for y in(2.4,3.3)]
    solid(0,28.6,34,.4,3);solid(-3.2,27.4,.3,2.6,3);solid(3.2,27.4,.3,2.6,3);T('いろは小学校',2.6,1.5,26.43,.11,M(CR)) if 0 else 0;B(M(NV),0,3.5,26,5.6,.7,.16);T('いろは小学校',0,3.5,25.88,.52,M(CR,emit=1.6),ry=PI);tube(M(IR),[(-2.6,2.7,26),(-2.6,3.5,26)],.04);tube(M(IR),[(2.6,2.7,26),(2.6,3.5,26)],.04);mark('gate',0,24.2)
    V(M(0x7a5236,kind=WD),12.8,0,20,[(.42,0),(.26,.5),(.22,2.2),(.3,2.8),(0,2.8)],seg=10);solid(12.8,20,.8,.8,3);[S(M((0x4a9a52,0x5fb05a)[i%2]),12.8+a,3.7+b,20+e,r,seg=18) for i,(a,b,e,r) in enumerate(((0,.5,0,1.3),(-1.1,0,.3,.9),(1.1,.1,-.3,1.),(.2,.2,1.1,.9)))]
    for i,h in enumerate((1.1,1.5,1.9)):[tube(M((0x4d8dff,0xffc833,0xff5a6a)[i]),[(-14.6,0,12+i*1.7+a),(-14.6,h,12+i*1.7+a)],.05) for a in(0,1.5)];tube(M(STL),[(-14.6,h,12+i*1.7),(-14.6,h,13.5+i*1.7)],.03)
    solid(-14.6,14.4,.3,5,1.9)
    B(M(0xb0b8c8),-6.5,.3,9.2,2.4,.6,1.5);solid(-6.5,9.2,2.4,1.5,.6);P(M(0xb0b8c8),-5.0,.15,9.2,.6,.3,.9)
    # 銅像：本を読みながら走る人
    B(M(0x8a8698,kind='brick'),7.2,.45,10,1.2,.9,1.2);solid(7.2,10,1.3,1.3,2.6);BZ=M(0x5f8f7a);S(BZ,7.2,2.3,10,.2,.22,.2,seg=12);V(BZ,7.2,1.45,10,[(.2,0),(.25,.3),(.2,.6),(0,.66)],seg=10);[tube(BZ,p,.075) for p in([(7.1,1.5,10),(6.95,1.2,10.2),(7.0,.92,10.05)],[(7.3,1.5,10),(7.45,1.25,9.8),(7.6,1.1,9.55)],[(7.0,1.98,10.05),(6.95,1.75,10.3),(7.1,1.85,10.42)],[(7.4,1.98,10.05),(7.45,1.75,10.3),(7.3,1.85,10.42)])];B(M(0x7aa88a),7.2,1.95,10.48,.42,.04,.28,rx=.5);T('はしる',7.2,.5,10.62,.24,M(GLD));mark('statue',7.2,11.2)
    [planter(s*(3.4+i*2.6),6.9,2.2,0xb8654a) for s in(-1,1) for i in(0,1,2)];[post(s*9,15) for s in(-1,1)]
    # 校舎の正面
    wallx(-22,22,6,7.6,C1,[(-1.4,1.4,3)],.4);B(M(0x6a5a9a),0,7.75,6,44.6,.4,.9);B(M(0x6a5a9a),0,3.75,6.5,5,.24,1.6);[tube(M(IR),[(s*2.2,0,7.1),(s*2.2,3.7,7.1)],.08) for s in(-1,1)];[solid(s*2.2,7.1,.2,.2,3) for s in(-1,1)]
    for i in range(6):
        for s in(-1,1):win(s*(4.4+i*2.1),1.95,6.22,1.4,1.3,0) if i%3!=2 else 0;win(s*(4.4+i*2.1),5.5,6.22,1.5,1.3,(i*3+s)%7==0)
    Y(M(CR,emit=1.6),0,5.7,6.3,.95,.12,rx=PI/2,seg=26);O(M(GLD),0,5.7,6.36,1.0,.1);P(M(NV),0,5.98,6.4,.08,.62,.04);P(M(NV),.2,5.7,6.4,.44,.08,.04);lamp(0,3.3,7.3,130)
    # げた箱
    ground(-4,4,-2,6,0xb0a8c0,'pave');ground(-4,4,-2,6,0xf4ead8,'',H,3);wallz(-2,6,-4,H,C1);wallz(-2,6,4,H,C1)
    for s in(-1,1):
        for z in(.2,3.2):
            P(M(0xc98548,kind=WD),s*2.9,.85,z,.5,1.7,2.2);solid(s*2.9,z,.55,2.2,1.7)
            for i in range(5):
                for j in range(4):P(M(0x6a4326),s*2.64,.28+j*.4,z-.86+i*.43,.03,.32,.36);S(M((0xff5a5a,0x3fb0ff,0xffc833,CR)[(i*3+j)%4]),s*2.62,.17+j*.4,z-.86+i*.43,.07,.06,.13,seg=8) if (i+j*2)%3 else 0
    ground(-1.3,1.3,3.6,5.4,0x4a8a5a,'',.012,2);S(M(0xffe2b0,emit=4),0,H-.12,2,.3,.1,.3,seg=12);lamp(0,H-.5,2,85);mark('entrance',0,2.4)
    # ろうか
    ground(-22,22,-6,-2,0xd8b078,WD,n=3);ground(-22,22,-6,-2,0xf4ead8,'',H,3);[wallx(a,b,-2,H,C2) for a,b in((-22,-4),(4,22))];wallz(-6,-2,-22,H,C2);wallz(-6,-2,22,H,C2)
    wallx(-22,22,-6,H,C2,[(-17.5,-15.5,2.6),(-7,-5,2.6),(-1.4,1.4,2.8),(5,7,2.6),(15.5,17.5,2.6)])
    for x,t,c in((-16.5,'音楽室',0xb04a8a),(-6,'1年1組',0x2f6f9f),(0,'美術室',0x5b3fb8),(6,'理科室',0x2f8f7f),(16.5,'図書室',0xb8743a)):sign(t,x,-5.84,3.05,c)
    for i in range(5):
        for s in(-1,1):at(0,0,PI);win(s*(5.6+i*3.5),1.95,2.12,1.6,1.3,0,CR,0xffffff);at(0,0);light('AREA',s*(5.6+i*3.5),2.1,-2.2,16,(.55,.7,1),1.2,to=(s*(5.6+i*3.5),0,-5))
    for i,x in enumerate((-19,-11,-3.4,3.4,11,19)):S(M(0xffe2b0,emit=4),x,H-.1,-4,.28,.09,.28,seg=12);lamp(x,H-.5,-4,75,((1,.8,.55),(.7,.75,1))[i%2])
    for x in(-12.6,2.6,12.4):Y(M(0xe83a3a),x,.45,-5.7,.13,.62,seg=12);tube(M(NV),[(x,.8,-5.7),(x+.12,.85,-5.66),(x+.16,.5,-5.62)],.025);P(M(0xe83a3a,emit=.4),x,1.5,-5.88,.32,.32,.03)
    for x in(-9.8,10):B(M(0xc98548),x,1.8,-5.88,2.2,1.1,.06);[note(x-.8+i*.42,1.8+.12*(-1)**i,-5.83,cc,s=.34) for i,cc in enumerate((CR,0xffd23a,0x7ad8ff,0xff9ac0,0xb6ec5a))]
    B(M(0xd0d8e0),-19.5,.8,-2.45,3.4,.3,.6);[tube(M(STL),[(-20.7+i*.8,.95,-2.2),(-20.7+i*.8,1.2,-2.3),(-20.7+i*.8,1.15,-2.5)],.025) for i in range(4)];solid(-19.5,-2.4,3.4,.6,1);bench(18.5,-2.5,PI);mark('hall',0,-4)
    # 部屋のかべ・床・天井
    for a,b,c,k in((-22,-11,0xc98f56,0xd8b8e0),(-11,-1.6,0xd8a868,0xf0dca8),(1.6,11,0xb8c0c8,0xb0d8e0),(11,22,0xa86a40,0xe8c898)):
        ground(a,b,-16,-6,c,'pave' if a==1.6 else WD,n=3);ground(a,b,-16,-6,0xf4ead8,'',H,3);wallx(a,b,-16,H,k);[lamp(a+(b-a)*q,H-.5,-11,66,(1,.82,.62)) for q in(.27,.73)];[S(M(0xffe2b0,emit=4),a+(b-a)*q,H-.1,-11,.28,.09,.28,seg=12) for q in(.27,.73)]
    for x in(-22,-11,-1.6,1.6,11,22):wallz(-16,-6.1,x,H,(0xd8b8e0,0xf0dca8,C2,C2,0xb0d8e0,0xe8c898)[(-22,-11,-1.6,1.6,11,22).index(x)],t=.3)
    # 音楽室
    BK=M(0x17131f);B(BK,-19.3,.95,-14,1.7,.35,1.5,r=.05);S(BK,-19.3,.95,-14.7,.85,.17,.8,n=3,seg=16);B(BK,-19.3,.82,-12.98,1.6,.12,.4);P(M(CR),-19.3,.9,-12.95,1.44,.05,.28);[P(BK,-19.93+i*.14,.94,-13.0,.06,.04,.17) for i in range(10) if i%7 not in(2,6)];tube(BK,[(-18.6,1.1,-14.6),(-18.7,1.9,-14.2)],.02);P(BK,-19.9,1.7,-14.4,.05,1.3,1.5,rz=.75);[tube(BK,[(-19.3+a,0,-14+b),(-19.3+a,.8,-14+b)],.05) for a,b in((-.7,.6),(.7,.6),(0,-1))];B(M(0xb83a4a),-19.3,.46,-12.2,.9,.12,.4);solid(-19.3,-14.1,1.8,2.4,1.1);mark('piano',-19.3,-12.3)
    for i in range(4):
        x=-15.9+i*1.55;c=(0x8a4a5a,0x4a5a8a,0x5a7a4a,0x8a6a3a)[i];B(M(GLD),x,2.35,-15.86,1.15,1.4,.08);P(M(c),x,2.35,-15.81,.95,1.2,.03);S(M(0xf0c8a0),x,2.45,-15.79,.24,.3,.04,seg=14);S(M((0xf2efe8,0x5a4030,0xd8d0c0,0x2a2430)[i]),x,2.68,-15.8,(.36,.32,.34,.3)[i],.2,.05,seg=12);[S(M((0xf2efe8,0x5a4030,0xd8d0c0,0x2a2430)[i]),x+s*.27,2.42,-15.8,.1,.26,.04,seg=10) for s in(-1,1)];B(M(NV),x,1.95,-15.79,.6,.36,.03);S(M(CR),x,2.08,-15.77,.13,.1,.03,seg=8)
    [ (B(M(0x3f7bff),x,.45,z,.5,.08,.5),tube(M(STL),[(x,.0,z),(x,.4,z)],.04),B(M(0x3f7bff),x,.85,z+.24,.5,.5,.06),solid(x,z,.55,.55,1.05)) for x in(-17.8,-15.9,-14) for z in(-11.6,-9.6)]
    Y(M(0xe83a5a),-12.4,.5,-8.0,.42,.45,rx=PI/2,seg=20);O(M(GLD),-12.4,.5,-7.75,.42,.04);[Y(M(0xe83a5a),-12.4+s*.45,.95,-8,.2,.26,seg=14) for s in(-1,1)];Y(M(GLD),-11.8,1.4,-8.2,.3,.02,seg=16);solid(-12.4,-8,1.4,1.1,1.2);board(-16.5,1.9,-6.35,0.01,()) if 0 else 0
    # 教室
    board(-6.3,1.9,-15.85,5,('ろうかは はしらない','日直：だれもいない'),.4);[desk(-9+i*1.75,-13+j*1.9) for i in range(4) for j in range(3)];B(M(0xa8683a),-9.9,.55,-15.0,1.2,1.1,.6);solid(-9.9,-15,1.2,.6,1.1);[note(-10.82,1.9+.0*i,-13+i*.9,cc,1) for i,cc in enumerate((CR,0xffd23a,0x7ad8ff,0xff9ac0,0xb6ec5a,CR))];mark('class',-6.3,-14.4)
    # 理科室
    [ (B(M(0x4a5468),x,.45,z,2.2,.9,1.1),B(M(0x2a3448),x,.93,z,2.4,.08,1.25),solid(x,z,2.4,1.25,.97),[V(M(cc,emit=.5),x-.7+k*.45,.97,z,[(0,0),(.12,0),(.12,.05),(.035,.2),(.035,.3),(0,.3)],seg=10) for k,cc in enumerate((0x7affea,0xff7ab0,0xb6ec5a))]) for x,z in((4,-9.4),(8.6,-9.4),(4,-12),(8.6,-12))]
    B(M(0x4a5468),6.2,.5,-14.6,5.2,1.0,.9);B(M(0x2a3448),6.2,1.03,-14.6,5.4,.08,1.05);solid(6.2,-14.6,5.4,1.05,1.07);board(6.2,2.25,-15.85,5,('まぜると ちがう色',),.44,0x2a4a6a)
    X=10.2;Z=-8;B(M(0x6a4a86),X,.12,Z,.7,.24,.7);SK,RD=M(0xf0c8a0),M(0xe8606a);[tube(q,[(X,.24,Z+s*.13),(X,1.05,Z+s*.11)],.085) for s,q in((1,SK),(-1,RD))];V(SK,X,1.0,Z,[(.2,0),(.17,.2),(.26,.5),(.12,.64),(0,.66)],seg=12);S(RD,X-.09,1.35,Z-.1,.15,.24,.14,seg=10);S(M(0xffb0b8),X-.2,1.42,Z,.06,.09,.07,seg=8);S(M(0xffc833),X-.18,1.18,Z,.07,.05,.1,seg=8);S(SK,X,1.85,Z,.2,.24,.19,seg=14);S(RD,X-.02,1.86,Z-.06,.19,.22,.15,seg=12);[ (S(M(0xffffff,emit=.6),X-.17,1.88,Z+s*.08,.05,seg=8),S(BK,X-.215,1.88,Z+s*.08,.022,seg=6)) for s in(-1,1)];[tube(q,[(X,1.58,Z+s*.24),(X-.06,1.25,Z+s*.34),(X-.1,.98,Z+s*.3)],.06) for s,q in((1,SK),(-1,RD))];solid(X,Z,.7,.8,2.1);mark('doctor',9.2,-8);mark('lab',6.2,-13.4)
    # 図書室
    [shelf(x,z,w,PI/2,2.3,k) for k,(x,z,w) in enumerate(((13.3,-12.6,4),(15.4,-11.4,3.6),(17.6,-13.2,4),(19.7,-11.4,3.6)))];[shelf(a,-15.6,2.4,0,2.3,9+k) for k,a in enumerate((12.6,15.4,19.6))];B(M(0xb87a48,kind=WD),13.2,.5,-7.6,2.2,1,.7);B(M(0xd89a5a),13.2,1.03,-7.6,2.4,.08,.85);solid(13.2,-7.6,2.4,.85,1.07);[P(M(cc),12.6+.03*i,1.1+i*.07,-7.6,.4,.06,.3,ry=.2*i) for i,cc in enumerate((0xe4574c,0x3aa6a0,0xffc23d))];V(M(0x3f9a6a,emit=2),14,1.36,-7.6,[(.2,0),(.12,.14),(0,.14)]);tube(M(GLD),[(14,1.07,-7.6),(14,1.4,-7.6)],.02);lamp(14,1.7,-7.4,14);mark('desk',13.2,-8.7);mark('library',18.6,-9)
    # 美術室へのろうか
    ground(-1.6,1.6,-20,-6,0xd8b078,WD,n=2.8);ground(-1.6,1.6,-20,-6,0xf4ead8,'',H,2.8);[wallz(-20,-16,s*1.6,H,C2,t=.3) for s in(-1,1)];[ (S(M(0xffd890,emit=3),0,H-.1,z,.2,.08,.2,seg=10),lamp(0,H-.5,z,38,(.85,.65,1))) for z in(-9.5,-16)]
    [ (B(M(GLD),s*1.4,1.85,z,.06,.8,.62),P(M(cc),s*1.36,1.85,z,.03,.66,.5),S(M(c2),s*1.34,1.85,z,.02,.2,.16,seg=10)) for s,z,cc,c2 in((-1,-8.6,0x7ad8ff,0xff5a5a),(1,-10.4,0xffd23a,0x3f7bff),(-1,-12.2,0xff9ac0,0x3f9a4a),(1,-14,0xb6ec5a,0xb06bff),(-1,-17.8,CR,0xff8a3c))];mark('door',0,-18.6)
    # 美術室
    AH=6.;ground(-8,8,-36,-20,0xb8825a,WD,n=3);ground(-8,8,-36,-20,0x5a4a78,'',AH,3);K=0xd0c0f0;wallx(-8,8,-20,AH,K,[(-1.4,1.4,2.8)],.3);wallx(-8,8,-36,AH,K);wallz(-36,-20,-8,AH,K);wallz(-36,-20,8,AH,K)
    for s in(-1,1):P(M(0x5a78d8,emit=1.2),s*4.6,3.4,-35.88,3,3.6,.03);[P(M(CR),s*4.6+q,3.4,-35.83,.1,3.8,.1) for q in(-1.5,-.5,.5,1.5)];[P(M(CR),s*4.6,y,-35.83,3.1,.1,.1) for y in(1.6,3.4,5.2)];light('AREA',s*4.6,3.4,-35.5,150,(.55,.68,1),3,to=(s*2,0,-28))
    [ (S(M(0xffe2b0,emit=5),a*4,AH-.5,z,.34,.2,.34,seg=12),tube(M(NV),[(a*4,AH,z),(a*4,AH-.4,z)],.02),lamp(a*4,AH-1,z,170,cc)) for a,z,cc in((-1,-24,(1,.8,.55)),(1,-24,(1,.6,.75)),(-1,-30.5,(.75,.65,1)),(1,-30.5,(1,.8,.55)))]
    [easel(x,z,r,cc,i) for i,(x,z,r,cc) in enumerate(((-6.4,-23.6,.9,(0xff5a5a,0xffc833,0x3fb0ff,0x5ad07a)),(-6.6,-27,1.2,(0xb06bff,0xff9ac0,0xffd23a)),(6.4,-23.6,-.9,(0x3fb0ff,0x3f9a4a,0xffc833,0xff8a3c)),(6.6,-27,-1.2,(0xff5fa8,0x7affea,0xb6ec1b))))]
    for s in(-1,1):B(M(0xa8683a,kind=WD),s*7.3,.5,-32,1,1,3.4);solid(s*7.3,-32,1,3.4,1);[bust(s*7.3,-33.2+i*1.2,1.0,.72) for i in range(3)]
    [S(M(cc),x,.0,z,r,.012,r*.8,seg=14) for x,z,r,cc in((-3,-23,.7,0xff5fa8),(2.6,-25.6,.9,0x3fd0ff),(-2.2,-29.6,.8,0xffd23a),(3.6,-30.8,.6,0xb6ec1b),(.4,-32.6,.5,0xff8a3c),(-4.6,-26.2,.4,0x7a5cff),(1.2,-22.4,.35,0xb6ec1b))]
    [tube(M(0xb87a48),[(s*.55,0,-34.4),(s*.1,2.1,-34.6)],.04) for s in(-1,1)];P(M(0xb87a48),0,.85,-34.35,1.3,.06,.16);solid(0,-34.6,1.3,.7,2);mark('picture',0,-33.4);mark('art',0,-27.6)
    light('SUN',0,30,0,.4,(.55,.62,1),.3,to=(6,0,-14));return (.30,.33,.62,.34)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'park.py'),encoding='utf8').read());exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'box.py'),encoding='utf8').read());sky_=globals()['Z_'+ID]();at(0,0);BLK=time.time()-T0
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(*sky_[:3],1);w.node_tree.nodes['Background'].inputs[1].default_value=sky_[3]
# ---- まとめて、展開して、焼く ----
for o in list(sc.collection.objects):
    if o.type in('CURVE','FONT','MESH'):o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.ops.object.convert(target='MESH');bpy.ops.object.join();ob=bpy.context.view_layer.objects.active;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);me=ob.data
while me.uv_layers:me.uv_layers.remove(me.uv_layers[0])
me.uv_layers.new(name='l');print(ID,'tris',sum(len(p.vertices)-2 for p in me.polygons),'solids',len(SOL),round(time.time()-T0,1),flush=True)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0009 if RES>1500 else .0016,area_weight=0,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT');print('uv',round(time.time()-T0,1),flush=True)
img=bpy.data.images.new('b',RES,RES,float_buffer=True,alpha=True);img.generated_color=(0,0,0,0)
for m in me.materials:
    n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;n.select=True;m.node_tree.nodes.active=n
sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=SPP;cy.max_bounces=4;cy.diffuse_bounces=3;cy.sample_clamp_indirect=4;cy.sample_clamp_direct=30;cy.use_denoising=False;cy.use_adaptive_sampling=False
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3,use_clear=True);print('bake',round(time.time()-T0,1),flush=True)
px=np.empty(RES*RES*4,np.float32);img.pixels.foreach_get(px);px=px.reshape(RES,RES,4);np.save(f'{OUT}/{ID}.npy',px.astype(np.float16))
# ---- 形を書き出す ----
me.calc_loop_triangles();nl=len(me.loops);co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);co=np.stack([co[:,0],co[:,2],-co[:,1]],1);vi=np.empty(nl,np.int32);me.loops.foreach_get('vertex_index',vi);uv=np.empty(nl*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
tl=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('loops',tl);mi=np.empty(len(me.loop_triangles),np.int32);me.loop_triangles.foreach_get('material_index',mi);mi=np.repeat(mi,3);cen=(co.min(0)+co.max(0))/2;sz=float(np.abs(co-cen).max())
tab=np.array([[*(255*np.clip(np.array(INFO[m.name][0]),0,1)**(1/2.2)),INFO[m.name][2]*16+min(15,round(INFO[m.name][1]*2))] for m in me.materials])
V_=np.concatenate([np.round((co[vi[tl]]-cen)/sz*32767),np.round(np.clip(uv[tl],0,1)*65535),np.round(tab[mi])],1).astype(np.int32);u,ix=np.unique(V_,axis=0,return_inverse=True);ix=ix.reshape(-1)
h=json.dumps(dict(n=len(u),i=len(ix),c=[round(float(a),3) for a in cen],s=round(sz,4),solids=SOL,marks=MARK),separators=(',',':')).encode();h+=b' '*(-(len(h)+4)%4)
raw=struct.pack('<I',len(h))+h+ix.astype('<u4').tobytes()+u[:,:3].astype('<i2').tobytes()+(b'\0\0' if len(u)%2 else b'')+u[:,3:5].astype('<u2').tobytes()+u[:,5:9].astype('u1').tobytes()
open(f'{OUT}/{ID}.bin','wb').write(gzip.compress(raw,9));print(ID,'verts',len(u),'bin',os.path.getsize(f'{OUT}/{ID}.bin'),round(time.time()-T0,1),flush=True)
