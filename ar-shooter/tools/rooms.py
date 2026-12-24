# ゲームの部屋5つ。Blenderの中に本物の部屋を建てて、まん中（目の位置）から6方向を写す
# 使い方: python rooms.py 部屋 解像度 サンプル数 出力フォルダ [写す面 0123ud]
import bpy,sys,math,random,time
from mathutils import Matrix,Vector
ID,RES,SPP,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4];FACES=sys.argv[5] if len(sys.argv)>5 else '0123ud'
PI=math.pi;F,C,R=-1.6,3.2,7.5;rnd=random.Random(7);T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;A=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));fr=Matrix()
def W(i):
    global fr;fr=Matrix.Rotation(i*PI/2,4,'Y')
def lin(c):
    if isinstance(c,int):c=[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]
    return [x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c]
mats={}
def M(c,rough=.45,metal=0,coat=0,emit=0,kind='',k=1.):
    key=(c,rough,metal,coat,emit,kind,k)
    if key in mats:return mats[key]
    m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree;N=nt.nodes;b=N['Principled BSDF'];L=nt.links.new;c0=lin(c);b.inputs['Base Color'].default_value=(*c0,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12
    if emit:b.inputs['Emission Color'].default_value=(*c0,1);b.inputs['Emission Strength'].default_value=emit
    def node(t,**kw):
        n=N.new(t)
        for a,v in kw.items():n.inputs[a.replace('_',' ')].default_value=v
        return n
    if kind:tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');L(tc.outputs['Object'],mp.inputs[0])
    if kind.startswith('wood'):
        s=[7,7,7];s['xyz'.index(kind[4])]=.7;mp.inputs['Scale'].default_value=[a*k for a in s];n=node('ShaderNodeTexNoise',Scale=2.2,Detail=6,Distortion=1.4);L(mp.outputs[0],n.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.7
        r.color_ramp.elements[0].color=(*[a*f for a,f in zip(c0,(.62,.55,.5))],1);r.color_ramp.elements[1].color=(*[min(1,a*1.18) for a in c0],1);L(n.outputs[0],r.inputs[0]);L(r.outputs[0],b.inputs['Base Color']);u=node('ShaderNodeBump',Strength=.12,Distance=.02);L(n.outputs[0],u.inputs['Height']);L(u.outputs[0],b.inputs['Normal'])
    if kind=='cloth':
        n=node('ShaderNodeTexNoise',Scale=60*k,Detail=2);L(mp.outputs[0],n.inputs['Vector']);u=node('ShaderNodeBump',Strength=.25,Distance=.01);L(n.outputs[0],u.inputs['Height']);L(u.outputs[0],b.inputs['Normal']);b.inputs['Sheen Weight'].default_value=.5;b.inputs['Sheen Tint'].default_value=(*[min(1,a*1.3+.1) for a in c0],1)
    if kind=='worn':
        n=node('ShaderNodeTexNoise',Scale=3*k,Detail=5);L(mp.outputs[0],n.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.35;r.color_ramp.elements[1].position=.65;r.color_ramp.elements[0].color=(*[a*.75 for a in c0],1);r.color_ramp.elements[1].color=(*[min(1,a*1.08) for a in c0],1);L(n.outputs[0],r.inputs[0]);L(r.outputs[0],b.inputs['Base Color'])
    mats[key]=m;return m
def grid(kind,a,b_,gap,w,h,rough=.35,off=0,coat=.3,ax='xz',mort=.02,bump=.4):          # タイル・板ばり
    m=bpy.data.materials.new('g');m.use_nodes=True;nt=m.node_tree;N=nt.nodes;L=nt.links.new;b=N['Principled BSDF'];b.inputs['Roughness'].default_value=rough;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.15
    tc=N.new('ShaderNodeTexCoord');sp=N.new('ShaderNodeSeparateXYZ');co=N.new('ShaderNodeCombineXYZ');L(tc.outputs['Object'],sp.inputs[0]);L(sp.outputs[ax[0].upper()],co.inputs[0]);L(sp.outputs[ax[1].upper()],co.inputs[1])
    if kind=='check':
        q=N.new('ShaderNodeTexChecker');q.inputs['Scale'].default_value=1/w;q.inputs['Color1'].default_value=(*lin(a),1);q.inputs['Color2'].default_value=(*lin(b_),1);L(co.outputs[0],q.inputs['Vector'])
    t=N.new('ShaderNodeTexBrick');t.offset=off;t.offset_frequency=2;t.squash=1
    for n,v in dict(Color1=(*lin(a),1),Color2=(*lin(b_),1),Mortar=(*lin(gap),1),Scale=1.,Bias=-.2 if kind!='tile' else -.55).items():t.inputs[n].default_value=v
    t.inputs['Mortar Size'].default_value=mort;t.inputs['Mortar Smooth'].default_value=.3;t.inputs['Brick Width'].default_value=w;t.inputs['Row Height'].default_value=h;L(co.outputs[0],t.inputs['Vector']);out=t.outputs['Color']
    if kind=='check':
        x=N.new('ShaderNodeMix');x.data_type='RGBA';L(t.outputs['Fac'],x.inputs[0]);L(q.outputs[0],x.inputs[6]);x.inputs[7].default_value=(*lin(gap),1);out=x.outputs[2]
    if kind=='plank':
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.8,9,1);L(co.outputs[0],mp.inputs[0]);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2;n.inputs['Detail'].default_value=6;n.inputs['Distortion'].default_value=1.5;L(mp.outputs[0],n.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.25;r.color_ramp.elements[1].position=.7;r.color_ramp.elements[0].color=(.6,.55,.5,1);r.color_ramp.elements[1].color=(1.1,1.1,1.1,1);L(n.outputs[0],r.inputs[0])
        x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L(out,x.inputs[6]);L(r.outputs[0],x.inputs[7]);out=x.outputs[2]
    L(out,b.inputs['Base Color']);u=N.new('ShaderNodeBump');u.invert=True;u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.02;L(t.outputs['Fac'],u.inputs['Height']);L(u.outputs[0],b.inputs['Normal']);return m
def put(vs,fs,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,bev=0,ang=40,sub=0,solid=0):
    me=bpy.data.meshes.new('x');me.from_pydata([tuple(v) for v in vs],[],fs);me.update();o=bpy.data.objects.new('x',me);sc.collection.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(ang))
    if solid:q=o.modifiers.new('s','SOLIDIFY');q.thickness=solid;q.offset=0
    if bev:
        q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=4;q.limit_method='ANGLE';q.angle_limit=.6;q=o.modifiers.new('w','WEIGHTED_NORMAL');q.keep_sharp=False
        me.set_sharp_from_angle(angle=PI)
    if sub:q=o.modifiers.new('u','SUBSURF');q.levels=q.render_levels=sub;me.set_sharp_from_angle(angle=PI)
    o.matrix_world=A@fr@Matrix.Translation((x,y,z))@Matrix.Rotation(rx,4,'X')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rz,4,'Z');return o
def wood(c,sx,sy,sz,rough=.4,coat=.2):return M(c,rough,0,coat,0,'wood'+'xyz'[max(range(3),key=lambda i:(sx,sy,sz)[i])])
def B(m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,r=None,sub=0):       # 角の丸い箱。m が ('w',色) なら木
    if isinstance(m,tuple):m=wood(m[1],sx,sy,sz,*m[2:])
    r=min(.035,min(sx,sy,sz)*.28) if r is None else min(r,min(sx,sy,sz)*.49);a,b,c=sx/2,sy/2,sz/2
    return put([(i*a,j*b,k*c) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,x,y,z,rx,ry,rz,bev=r)
def V(m,x,y,z,pts,rx=0,ry=0,rz=0,sx=1,sz=1,seg=56,arc=2*PI,ang=35,smooth=0):       # 回転体 [(半径,高さ)...]
    if smooth:
        q=[]
        for i in range(len(pts)-1):
            p=[pts[max(0,i-1)],pts[i],pts[i+1],pts[min(len(pts)-1,i+2)]]
            for j in range(smooth):
                t=j/smooth;q.append([max(0,.5*(2*p[1][d]+(p[2][d]-p[0][d])*t+(2*p[0][d]-5*p[1][d]+4*p[2][d]-p[3][d])*t*t+(3*p[1][d]-p[0][d]-3*p[2][d]+p[3][d])*t**3)) if d==0 else .5*(2*p[1][d]+(p[2][d]-p[0][d])*t+(2*p[0][d]-5*p[1][d]+4*p[2][d]-p[3][d])*t*t+(3*p[1][d]-p[0][d]-3*p[2][d]+p[3][d])*t**3) for d in(0,1)])
        pts=q+[pts[-1]]
    n=len(pts);vs=[(math.cos(k/seg*arc)*a*sx,h,math.sin(k/seg*arc)*a*sz) for k in range(seg) for a,h in pts];fs=[(k*n+i,k*n+i+1,(k+1)%seg*n+i+1,(k+1)%seg*n+i) for k in range(seg) for i in range(n-1)];return put(vs,fs,m,x,y,z,rx,ry,rz,ang=ang)
def Y(m,x,y,z,r1,h,r2=None,rx=0,ry=0,rz=0,r=None,**k):       # 円柱（r1:上 r2:下）
    r2=r1 if r2 is None else r2;r=min(.03,h*.25,r1*.3 or 1,r2*.3 or 1) if r is None else r;q=[(0,-h/2),(max(0,r2-r),-h/2),(r2-.3*r,-h/2+.3*r),(r2,-h/2+r),(r1,h/2-r),(r1-.3*r,h/2-.3*r),(max(0,r1-r),h/2),(0,h/2)];return V(m,x,y,z,q,rx,ry,rz,**k)
def S(m,x,y,z,a,b=None,c=None,rx=0,ry=0,rz=0,n=2.,seg=40):         # 球・ふくらんだ形（n を大きくすると四角に近づく）
    b=a if b is None else b;c=a if c is None else c;e=2/n;s=lambda v:math.copysign(abs(v)**e,v);vs,fs=[],[];h=seg//2
    for i in range(h+1):
        p=PI*i/h-PI/2
        for j in range(seg):t=2*PI*j/seg;vs.append((a*s(math.cos(p))*s(math.cos(t)),b*s(math.sin(p)),c*s(math.cos(p))*s(math.sin(t))))
    for i in range(h):
        for j in range(seg):fs.append((i*seg+j,(i+1)*seg+j,(i+1)*seg+(j+1)%seg,i*seg+(j+1)%seg))
    return put(vs,fs,m,x,y,z,rx,ry,rz,ang=180)
def O(m,x,y,z,r,t,rx=0,ry=0,rz=0,sx=1,sy=1,arc=2*PI,seg=64):           # 輪（XY の面）
    vs=[((r+t*math.cos(b))*math.cos(a)*sx,(r+t*math.cos(b))*math.sin(a)*sy,t*math.sin(b)) for a in[i/seg*arc for i in range(seg+(arc<6.2))] for b in[j/14*2*PI for j in range(14)]];n=len(vs)//14;return put(vs,[(i*14+j,(i+1)%n*14+j,(i+1)%n*14+(j+1)%14,i*14+(j+1)%14) for i in range(n if arc>6.2 else n-1) for j in range(14)],m,x,y,z,rx,ry,rz,ang=180)
def tube(m,P,r,x=0,y=0,z=0,res=10):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=5;c.use_fill_caps=True;s=c.splines.new('NURBS');s.points.add(len(P)-1)
    for p,q in zip(s.points,P):p.co=(*q,1)
    s.use_endpoint_u=True;s.order_u=min(4,len(P));s.resolution_u=res;o=bpy.data.objects.new('t',c);sc.collection.objects.link(o);c.materials.append(m);o.matrix_world=A@fr@Matrix.Translation((x,y,z));return o
STAR=[(math.cos(i*PI/5+PI/2)*(.5 if i%2 else 1),math.sin(i*PI/5+PI/2)*(.5 if i%2 else 1)) for i in range(10)];BOLT=[(.25,1),(-.6,-.1),(-.05,-.1),(-.3,-1),(.6,.2),(.05,.2)]
def E(m,P,x,y,z,s,t=.05,rx=0,ry=0,rz=0,r=.012,sx=1):            # 平らな絵に厚みをつける
    n=len(P);vs=[(a*s*sx,b*s,k*t/2) for k in(-1,1) for a,b in P];return put(vs,[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m,x,y,z,rx,ry,rz,bev=r)
def cloth(m,x0,x1,y0,y1,z,folds,d=.08,tie=None,n=160):         # カーテン
    vs,fs=[],[];q=30
    for j in range(q+1):
        v=j/q;y=y1+(y0-y1)*v
        for i in range(n+1):
            u=i/n;cx=(x0+x1)/2;k=1
            if tie is not None:g=math.exp(-((v-tie)/.16)**2);k=1-.55*g
            a=math.sin(u*folds*2*PI+.5*math.sin(u*9+v*2));vs.append((cx+(u-.5)*(x1-x0)*k,y,z+d*(.35+.65*v)*a*(1 if tie is None else 1-.3*g)))
    for j in range(q):
        for i in range(n):a=j*(n+1)+i;fs.append((a,a+1,a+n+2,a+n+1))
    return put(vs,fs,m,ang=180,solid=.02)
def pillow(m,x,y,z,w,h,t,rx=0,ry=0,rz=0):return S(m,x,y,z,w/2,h/2,t/2,rx,ry,rz,n=2.9)
def leaf(m,P,w,x=0,y=0,z=0):         # 葉。P=中心の線
    n=len(P);vs,fs=[],[]
    for i,p in enumerate(P):
        t=i/(n-1);q=w*math.sin(PI*min(1,t*.92+.06))**.8;d=Vector(P[min(n-1,i+1)])-Vector(P[max(0,i-1)]);s=d.cross(Vector((0,1,0)));s=s.normalized() if s.length>1e-4 else Vector((1,0,0));u=s.cross(d).normalized()
        for k in(-1,-.5,0,.5,1):vs.append(Vector(p)+s*q*k+u*abs(k)*q*.35)
    for i in range(n-1):
        for k in range(4):a=i*5+k;fs.append((a,a+1,a+6,a+5))
    return put(vs,fs,m,x,y,z,ang=180,solid=.008,sub=1)
def plant(x,z,s=1,pot=0xf4f0e6,y=F,c=0x3f9a4a):
    V(M(pot,.3,0,.4),x,y,z,[(0,0),(.2*s,0),(.23*s,.03*s),(.3*s,.46*s),(.33*s,.5*s),(.33*s,.56*s),(.29*s,.57*s),(.27*s,.48*s),(0,.47*s)]);V(M(0x4a3226,.9),x,y+.47*s,z,[(0,.03),(.28*s,.02)])
    for i in range(13):
        a=i*2.4;l=(.75+.5*rnd.random())*s;h=(1.1-.055*i)*s;P=[(0,0,0),(math.cos(a)*l*.18,h*.5,math.sin(a)*l*.18),(math.cos(a)*l*.45,h*.85,math.sin(a)*l*.45),(math.cos(a)*l*.75,h*.85,math.sin(a)*l*.75),(math.cos(a)*l,h*.6,math.sin(a)*l)];leaf(M(c if i%3 else 0x5cb85a,.35,0,.3),P,.13*s,x,y+.5*s,z)
def books(x0,x1,y,z,h,cols,d=.3,seed=0):
    q=random.Random(seed);x=x0
    while x<x1-.1:
        w=q.uniform(.07,.15);k=h*q.uniform(.68,.95);c=q.choice(cols)
        if q.random()<.1:x+=.12;continue
        t=-.13 if q.random()<.12 else 0;m=M(c,.5);B(m,x+w/2,y+k/2,z,w-.008,k,d,rz=t,r=.012)
        for v in(.18,.8):B(M(0xffe9b0,.4),x+w/2,y+k*v,z+d/2+.001,w*.9,.02,.006,r=.002) if t==0 else 0
        x+=w+(.05 if t else 0)
def frame(x,y,w,h,m,bg,P,fg,s,rz=0,z=-R+.06):
    B(m,x,y,z,w+.16,h+.16,.08,rz=rz);B(M(bg,.6),x,y,z+.035,w,h,.03,rz=rz,r=.004);E(M(fg,.45),P,x,y,z+.06,s,.03,rz=rz,r=.006)
def light(kind,x,y,z,e,c=(1,1,1),size=1.,to=None,cam=False,sy=None):
    l=bpy.data.lights.new('l',kind);l.energy=e;l.color=c
    if kind=='AREA':l.size=size;l.shape='RECTANGLE' if sy else 'DISK';l.size_y=sy or size
    elif kind=='SUN':l.angle=size
    else:l.shadow_soft_size=size
    o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);p=A@fr@Vector((x,y,z));o.location=p;o.visible_camera=cam;o.visible_glossy=kind!='AREA'
    if to:o.rotation_euler=((A@fr@Vector(to))-p).to_track_quat('-Z','Y').to_euler()
    return o
def wallbox(m,x0,x1,y0,y1,holes=()):          # 窓のあいたかべ
    xs=sorted({x0,x1,*[a for h in holes for a in h[:2]]});ys=sorted({y0,y1,*[a for h in holes for a in h[2:]]})
    for i in range(len(xs)-1):
        for j in range(len(ys)-1):
            c=((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2)
            if any(h[0]<c[0]<h[1] and h[2]<c[1]<h[3] for h in holes):continue
            a,b,p,q=xs[i],xs[i+1],ys[j],ys[j+1];put([(a,p,-R),(b,p,-R),(b,q,-R),(a,q,-R)],[(0,1,2,3)],m)
def shell(walls,floor,ceil,holes={},skirt=0xfff8ec,crown=True,sh=.22):
    global fr
    for i in range(4):
        W(i);wallbox(walls[i] if isinstance(walls,list) else walls,-R,R,F,C,holes.get(i,()))
        if skirt is not None:
            B(M(skirt,.35,0,.3),0,F+sh/2,-R+.03,2*R,sh,.08)
            if crown:V(M(skirt,.4),0,0,0,[(0,0),(0,0)]) if 0 else B(M(skirt,.4),0,C-.07,-R+.06,2*R,.16,.14,r=.05)
    W(0);put([(-R,F,-R),(R,F,-R),(R,F,R),(-R,F,R)],[(0,3,2,1)],floor);put([(-R,C,-R),(R,C,-R),(R,C,R),(-R,C,R)],[(0,1,2,3)],ceil)
def sky(top,low,e=1.,z=-R-6):          # 窓の外
    m=bpy.data.materials.new('sky');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links.new;N.clear();o=N.new('ShaderNodeOutputMaterial');em=N.new('ShaderNodeEmission');tc=N.new('ShaderNodeTexCoord');s=N.new('ShaderNodeSeparateXYZ');mr=N.new('ShaderNodeMapRange');r=N.new('ShaderNodeValToRGB');L(tc.outputs['Object'],s.inputs[0]);L(s.outputs[1],mr.inputs[0]);mr.inputs[1].default_value=-3;mr.inputs[2].default_value=6;L(mr.outputs[0],r.inputs[0]);r.color_ramp.elements[0].color=(*lin(low),1);r.color_ramp.elements[1].color=(*lin(top),1);L(r.outputs[0],em.inputs[0]);em.inputs[1].default_value=e;L(em.outputs[0],o.inputs[0]);q=put([(-14,-6,z),(14,-6,z),(14,9,z),(-14,9,z)],[(0,1,2,3)],m);q.visible_shadow=False;return q
def window(x,y,w,h,m,mul=1,cross=True):         # 木わく
    for s in(-1,1):B(m,x+s*(w/2+.05),y,-R+.02,.16,h+.26,.2);B(m,x,y+s*(h/2+.05),-R+.02,w+.27,.16,.212)
    B(m,x,y-h/2-.13,-R+.12,w+.3,.08,.24)
    for i in range(1,mul+1):B(m,x-w/2+w*i/(mul+1),y,-R-.02,.1,h,.09)
    if cross:B(m,x,y+h*.18,-R-.02,w,.07,.07)
def moon(x,y,z,r,c=0xfff2b8,e=2.2):S(M(c,.9,0,0,e),x,y,z,r)
def stars(n,x0,x1,y0,y1,z,c=0xfff2c0,e=5):
    for _ in range(n):E(M(c,.9,0,0,e),STAR,rnd.uniform(x0,x1),rnd.uniform(y0,y1),z,rnd.uniform(.03,.09),.01,r=0)
WHT,NAV,GOL,STE=0xfbf8f0,0x1f2440,0xffc22e,0xc9d3de
gold=lambda:M(GOL,.22,1);steel=lambda:M(0xdde4ec,.2,1);navy=lambda:M(NAV,.35,0,.3)
def door(c,x=0,w=1.5,h=2.95,win=None,sign=None,fc=WHT):
    fm=M(fc,.35,0,.4);[B(fm,x+s*(w/2+.1),F+h/2+.05,-R+.06,.2,h+.1,.2) for s in(-1,1)];B(fm,x,F+h+.1,-R+.06,w+.42,.2,.22);m=M(c,.3,0,.5);B(m,x,F+h/2,-R+.05,w,h,.12,r=.03)
    for y,q in((F+h*.27,.36),(F+h*.72,.4)):
        if win and y>F+h*.5:continue
        O_=B(M(c,.35,0,.4,k=1.01),x,y,-R+.12,w*.68,h*q,.05,r=.02);B(M(c,.45,k=1.02),x,y,-R+.145,w*.56,h*q-.2,.03,r=.012)
    Y(gold(),x+w*.38,F+h*.46,-R+.16,.09,.04,rx=PI/2);S(gold(),x+w*.38,F+h*.46,-R+.26,.085)
    if sign:E(gold(),sign,x,F+h*.72,-R+.2,.3,.06)
def rug(m1,m2,x,z,r,m3=None):
    V(m1,x,F,z,[(0,.05),(r-.06,.05),(r,.03),(r,0)],seg=96);V(m2,x,F,z,[(0,.056),(r*.82,.056),(r*.82,.04)],seg=96)
    if m3:V(m3,x,F,z,[(0,.062),(r*.45,.062),(r*.45,.04)],seg=96)
def sofa(x,z,w,m,m2,cu):
    B(m,x,F+.36,z,w,.36,1.25,r=.1);n=round(w/1.25);q=w/n
    for i in range(n):X=x-w/2+q*(i+.5);S(m2,X,F+.62,z+.08,q/2*.99,.17,.56,n=5);S(m,X,F+1.02,z-.42,q/2*.99,.46,.2,rx=-.14,n=4.5)
    for s in(-1,1):S(m,x+s*(w/2+.12),F+.55,z+.02,.2,.42,.68,n=4.5);[Y(wood(0x7a4a2c,.1,1,.1),x+s*(w/2-.1),F+.1,z+d,.05,.2,.035) for d in(-.45,.5)]
    for X,Y_,c,a in cu:pillow(M(c,.8,kind='cloth'),X,F+.98,z-.08,.62,.58,.26,rx=-.25,ry=a,rz=a*.4)
def R_living():
    wp=M(0xf3d3a4,.75,kind='cloth',k=.4);win=(-3.35,.35,-.15,2.25);shell(wp,grid('plank',0xc98a55,0xb87a48,0x7a4a2a,2.2,.28,.3,.4,.5,ax='xz',mort=.006),M(0xfffaf0,.8),{0:[win]})
    sky(0x4fb4f2,0xc9efff,2.4);W(0)
    for x,y,z,s in((-3.4,1.5,-12,1),(-.6,2.3,-12.5,.8),(1.6,1.2,-12.8,.9)):
        for a,b,r in((0,0,.6),(.6,-.1,.45),(-.6,-.12,.42),(1.05,-.22,.28),(-1.02,-.24,.26),(.25,.25,.42)):S(M(0xffffff,.9,0,0,1.6),x+a*s,y+b*s,z,r*s,r*s*.8,r*s*.5)
    for i in range(9):S(M([0x55b85a,0x3f9e55,0x74c860][i%3],.9,0,0,.5),-7+i*1.7,-2.6+.5*math.sin(i*2),-11.5+(i%2)*.4,1.4,1.5,1)
    window(-1.5,1.05,3.7,2.4,M(WHT,.35,0,.4));ct=M(0x14a08f,.8,kind='cloth');cloth(ct,-4.45,-3.05,F+.12,2.62,-R+.32,5,tie=.6);cloth(ct,.05,1.45,F+.12,2.62,-R+.32,5,tie=.6);tube(gold(),[(-4.7,2.68,-R+.32),(1.7,2.68,-R+.32)],.035);[S(gold(),x,2.68,-R+.32,.08) for x in(-4.72,1.72)];[O(gold(),x,.9-.0,-R+.32,.3,.03,rx=PI/2,sy=.5) for x in(-3.75,.75)]
    sofa(-1.5,-R+1.35,3.7,M(0x0f9c95,.75,kind='cloth'),M(0x18b0a4,.75,kind='cloth'),[(-2.9,0,0xffc42e,.25),(-2.45,0,0xff6a4a,-.1),(-.05,0,0xfff3dc,-.25)])
    rug(M(0xe8503a,.9,kind='cloth'),M(0xfbe6c4,.9,kind='cloth'),0,-3.4,2.5,M(0x18a79c,.9,kind='cloth'))
    # 低いテーブル・ゲーム機
    V(wood(0x9a5f38,1,.1,.1),-1.5,F,-4.55,[(0,.5),(.78,.5),(.82,.47),(.82,.43),(.78,.4),(0,.4)],seg=72);[Y(wood(0x7a4a2c,.1,1,.1),-1.5+.5*math.cos(a),F+.2,-4.55+.5*math.sin(a),.04,.42,.03) for a in(.7,2.3,3.9,5.5)];V(M(0xff6a4a,.25,0,.5),-1.75,F+.5,-4.5,[(0,.0),(.08,0),(.1,.02),(.1,.2),(.085,.2),(.08,.04)]);[B(M(c,.4),-1.3,F+.53+i*.055,-4.6,.42,.05,.3,ry=.3*i-.2,r=.01) for i,c in enumerate((0x3d62c8,0xffc42e,0xff5fa8))]
    V(M(NAV,.3,0,.3),2.35,F,-R+1,[(0,.06),(.3,.06),(.34,.03),(.34,0)]);tube(gold(),[(2.35,F+.05,-R+1),(2.35,F+2.3,-R+1)],.028);V(M(0xffe6b0,.8,0,0,1.8),2.35,F+2.2,-R+1,[(.44,0),(.26,.52)]);light('POINT',2.35,F+2.35,-R+1,45,(1,.78,.5),.15)
    frame(3.75,1.25,.95,1.2,M(NAV,.35,0,.4),0xff6a4a,STAR,0xfff3dc,.34);frame(5.2,1.0,.95,1.2,M(NAV,.35,0,.4),0x18a79c,BOLT,0xffd23a,.42);frame(4.5,-.15+.02,.7,.5,gold(),0xfff3dc,STAR,0x3d62c8,.17);frame(-5.7,1.2,1.1,1.5,gold(),0x3d62c8,BOLT,0xffffff,.5)
    B(('w',0xa9683c),4.5,F+.75,-R+.42,2.4,.09,.62);[B(('w',0x7a4a2c),4.5+s*1.05,F+.37,-R+.42+d,.08,.74,.08) for s in(-1,1) for d in(-.22,.22)];V(M(0xff5fa8,.2,0,.6),3.75,F+.8,-R+.42,[(0,0),(.12,0),(.18,.12),(.13,.3),(.08,.36),(.1,.42)],smooth=6);[leaf(M(0x5cb85a,.4),[(0,0,0),(math.cos(a)*.08,.25,math.sin(a)*.05),(math.cos(a)*.24,.42,math.sin(a)*.12)],.05,3.75,F+1.18,-R+.42) for a in(0,1.3,2.6,3.9,5.2)];B(M(NAV,.3,0,.4),5,F+.93,-R+.42,.7,.28,.3,r=.06);[Y(M(0x3a4060,.5),5+s*.2,F+.93,-R+.58,.1,.03,rx=PI/2) for s in(-1,1)]
    plant(-5.9,-R+1.1,1.25,0xffc42e)
    W(1);cols=[0xe8503a,0x18a79c,0xffc42e,0xf6f2e8,0x3d62c8,0xff5fa8]        # 本だな
    for k in(0,1):
        X=-1.15+k*2.35;[B(('w',0xa9683c),X+s*1.12,F+1.4,-R+.4,.09,2.8,.62) for s in(-1,1)];B(('w',0x8a5230),X,F+1.4,-R+.12,2.2,2.76,.05)
        for y in range(5):
            B(('w',0xa9683c),X,F+.08+y*.67,-R+.4,2.2,.075,.6)
            if y<4 and (k*4+y) not in(2,5):books(X-1.02,X+1.0,F+.12+y*.67,-R+.42,.58,cols,seed=k*9+y)
    S(M(0x3d8fe0,.2,0,.6),-1.6,F+1.74,-R+.42,.22);O(gold(),-1.6,F+1.74,-R+.42,.26,.015,ry=.5);Y(gold(),-1.6,F+1.47,-R+.42,.13,.04);V(M(0x18a79c,.2,0,.6),-.7,F+1.46,-R+.42,[(0,0),(.1,0),(.17,.12),(.1,.32),(.12,.36)],smooth=6);E(gold(),STAR,.85,F+1.02,-R+.45,.2,.07);B(navy(),.85,F+.82,-R+.45,.2,.06,.14);S(M(0xffd21a,.3,0,.4),1.7,F+.98,-R+.45,.16,.13,.19);S(M(0xffd21a,.3,0,.4),1.7,F+1.16,-R+.52,.11)
    plant(-4,-R+1,1.5,0x18a79c);plant(4.9,-R+.9,1.0,0xff6a4a);frame(-5.8,1.1,.9,1.2,M(NAV,.35,0,.4),0xffc42e,STAR,0xe8503a,.32);frame(4.8,1.3,1.1,.8,M(NAV,.35,0,.4),0xff5fa8,BOLT,0xffffff,.3)
    W(2);door(0xe8503a,sign=STAR);frame(-2.6,1.05,1,1.3,gold(),0xfff3dc,STAR,0x18a79c,.36);frame(3,1.2,1.3,.9,M(NAV,.35,0,.4),0x3d62c8,BOLT,0xffd23a,.36);B(('w',0xa9683c),-3.2,F+.45,-R+.45,2,.9,.7);[ (B(M(c,.4,0,.3),-3.65+i*.9,F+.45,-R+.82,.82,.7,.05),S(gold(),-3.65+i*.9,F+.6,-R+.87,.04)) for i,c in enumerate((0x18a79c,0xffc42e))];plant(3.6,-R+1,1.3,0xf4f0e6);S(M(0xffc42e,.4),-3.7,F+1.02,-R+.45,.12);tube(('w',0x7a4a2c) if 0 else M(0x7a4a2c,.4),[(1.75,F,-R+.4),(1.75,F+2,-R+.4)],.04);[tube(M(0x7a4a2c,.4),[(1.75,F+1.9,-R+.4),(1.75+a,F+1.95,-R+.45),(1.75+a*1.3,F+2.12,-R+.45)],.025) for a in(-.2,.2)];S(M(0xff6a4a,.8,kind='cloth'),1.6,F+1.35,-R+.5,.24,.6,.12,n=3)
    W(3);B(('w',0xa9683c),0,F+.36,-R+.5,3.9,.5,.8);[B(('w',0xc98a55),-1.28+i*1.28,F+.36,-R+.91,1.2,.4,.04) for i in range(3)];[Y(gold(),-1.28+i*1.28,F+.36,-R+.95,.04,.04,rx=PI/2) for i in range(3)];[Y(M(NAV,.4),s*1.7,F+.06,-R+.5+d,.05,.12) for s in(-1,1) for d in(-.25,.25)]       # テレビ
    B(M(0x15182a,.25,0,.5),0,F+1.5,-R+.42,2.9,1.65,.12,r=.05);B(M(0x2a5bd0,.15,0,.6,.55),0,F+1.52,-R+.49,2.72,1.47,.02,r=.01);E(M(0xffd23a,.3,0,0,1.5),BOLT,0,F+1.52,-R+.51,.45,.01,r=0);[E(M(0xff5fa8,.3,0,0,1.4),STAR,x,F+1.5+y,-R+.51,.14,.01,r=0) for x,y in((-.9,.3),(.95,-.25),(.8,.42),(-.8,-.35))];B(M(0x15182a,.3),0,F+.66,-R+.45,.8,.05,.4);[ (B(M(0x15182a,.4),s*1.75,F+1.15,-R+.45,.36,1.05,.36),Y(M(0x3a4060,.6),s*1.75,F+1.0,-R+.64,.13,.03,rx=PI/2),O(gold(),s*1.75,F+1.0,-R+.65,.13,.014),Y(M(0x3a4060,.6),s*1.75,F+1.4,-R+.64,.07,.03,rx=PI/2)) for s in(-1,1)];B(M(WHT,.3,0,.5),.85,F+.66,-R+.68,.42,.09,.3);[B(M(c,.3,0,.4),.7+i*.3,F+.64+0*i,-R+.98,.16,.05,.1,ry=.4) for i,c in enumerate((0xff5fa8,0x18a79c))]
    plant(-3.3,-R+1,1.35,0xff6a4a);S(M(0xffc42e,.85,kind='cloth'),3.6,F+.4,-R+1.5,.72,.42,.72,n=2.5);frame(3.7,1.2,1.1,1.4,gold(),0x18a79c,STAR,0xfff3dc,.4);frame(-4.9,1.3,1.1,.9,M(NAV,.35,0,.4),0xffc42e,BOLT,0xe8503a,.36)
    W(0);V(M(0xffffff,.5,0,0,.0),0,C,0,[(0,-.1),(.5,-.1),(.55,-.05),(.55,0)]);light('SUN',-3,6,-12,4.2,(1,.93,.8),.02,to=(.8,-1.6,-3));light('POINT',0,1.2,0,110,(1,.95,.9),.7);light('AREA',0,C-.15,0,450,(1,.95,.88),9,to=(0,F,0));light('AREA',-1.5,1,-R+.5,160,(.8,.92,1),3.4,to=(0,0,0),sy=2.2);return 1.0
def bear(x,y,z,s,c,sit=1):
    m=M(c,.95,kind='cloth',k=1.5);l=M(0xfff0d8,.95,kind='cloth',k=1.5);S(m,x,y+.42*s,z,.4*s,.44*s,.34*s);S(l,x,y+.4*s,z+.14*s,.27*s,.31*s,.24*s);S(m,x,y+1.0*s,z+.03*s,.36*s,.33*s,.32*s);S(l,x,y+.92*s,z+.3*s,.15*s,.12*s,.12*s);S(M(NAV,.2,0,.5),x,y+.98*s,z+.41*s,.055*s,.04*s,.03*s)
    for k in(-1,1):S(m,x+k*.26*s,y+1.28*s,z,.13*s,.13*s,.07*s);S(l,x+k*.26*s,y+1.28*s,z+.045*s,.08*s,.08*s,.045*s);S(M(NAV,.1,0,.6),x+k*.13*s,y+1.06*s,z+.32*s,.04*s);S(m,x+k*.4*s,y+.55*s,z+.12*s,.12*s,.26*s,.13*s,rz=k*.7,rx=-.5);S(m,x+k*.25*s,y+.12*s,z+.34*s,.15*s,.15*s,.26*s);S(l,x+k*.25*s,y+.14*s,z+.57*s,.1*s,.1*s,.04*s)
def R_kids():
    wp=M(0x7f86f0,.8);win=(-3.3,-.1,-.15,2.2);shell(wp,grid('plank',0xe0a05c,0xd29250,0x8a5228,2.2,.3,.32,.4,.4,mort=.006),M(0x4a50b8,.8),{0:[win]},skirt=0xfff4e0)
    pat=[M(0xffd76a,.7,0,0,.25),M(0x9aa2ff,.7),M(0xff9ad0,.7,0,0,.1)]
    for i in range(4):
        W(i)
        for a in range(12):
            for b in range(4):
                X_,Y_=-6.8+a*1.24+(b%2)*.6,-.6+b*.95
                if i==0 and -3.7<X_<.3 and -.5<Y_<2.5:continue
                E(pat[(a*2+b+i)%3],STAR,X_,Y_,-R+.012,(.13,.085,.1)[(a*2+b)%3],.016,rz=a*.7+b,r=.004)
    W(0);sky(0x141a58,0x4a4ac0,1.1);moon(-1.05,1.5,-R-5,.95,e=1.8);stars(26,-7,3,-.8,4.5,-R-5.6);window(-1.7,1.02,3.2,2.35,M(WHT,.35,0,.4))
    ct=M(0xff5a72,.8,kind='cloth');cloth(ct,-4.4,-3.1,-1.0,2.5,-R+.3,5,tie=.62);cloth(ct,-.3,1.0,-1.0,2.5,-R+.3,5,tie=.62);tube(gold(),[(-4.6,2.56,-R+.3),(1.2,2.56,-R+.3)],.035);[S(gold(),x,2.56,-R+.3,.085) for x in(-4.62,1.22)]
    cs=[0x4d8dff,0xffcf33,0xff5a6a,0x3fd9b0,0xff8fc0,WHT];B(('w',0xe0a05c),3.4,F+1.36,-R+.45,3.1,.1,.72);[B(('w',0xe0a05c),3.4+s*1.5,F+.68,-R+.45,.1,1.36,.7) for s in(-1,1)];B(('w',0xc98a50),3.4,F+.68,-R+.13,3,1.3,.05);B(('w',0xe0a05c),3.4,F+.1,-R+.45,3,.08,.68)
    for i in range(6):X,y=2.43+(i%3)*.97,F+.4+(i//3)*.6;B(M(cs[i],.35,0,.4),X,y,-R+.5,.9,.52,.62,r=.05);E(M(WHT if i<5 else 0xff5a6a,.4),STAR,X,y,-R+.83,.13,.03);
    bear(2.55,F+1.4,-R+.45,.88,0xd09050);V(M(WHT,.25,0,.6),4.25,F+1.62,-R+.45,[(0,0),(.17,0),(.27,.2),(.28,.55),(.2,.88),(.08,1.08),(0,1.14)],smooth=8);V(M(0xff5a6a,.25,0,.6),4.25,F+1.62,-R+.45,[(.21,.875),(.09,1.09),(0,1.16)],smooth=6);Y(M(0x7ad8ff,.1,0,.8),4.25,F+2.15,-R+.73,.11,.05,rx=PI/2);O(gold(),4.25,F+2.15,-R+.75,.12,.025);[B(M(0xff5a6a,.25,0,.6),4.25+math.cos(a)*.3,F+1.62,-R+.45+math.sin(a)*.3,.24,.42,.05,ry=-a,r=.02) for a in(.3,2.8,1.57)]
    def block(m,x,y,z,s,r=0,P=STAR):
        B(M(m,.35,0,.4),x,F+y+s/2,z,s,s,s,ry=r,r=.05);E(M(WHT,.4),P,x+math.sin(r)*(s/2+.005),F+y+s/2,z+math.cos(r)*(s/2+.005),s*.3,.03,ry=r)
    block(0x4d8dff,-5.4,0,-R+1.25,.62,.3);block(0xffcf33,-4.65,0,-R+1.1,.62,-.2,BOLT);block(0xff5a6a,-5.02,.62,-R+1.15,.62,.5);block(0x3fd9b0,1.3,0,-R+1.25,.5,.4);S(M(0xff8a2a,.3,0,.5),.45,F+.32,-R+1.5,.32);O(M(WHT,.4),.45,F+.32,-R+1.5,.315,.02,rx=.4,ry=.4)
    rug(M(0x3fd9b0,.9,kind='cloth'),M(0xfff0c8,.9,kind='cloth'),0,-3.4,2.5);E(M(0xff8fc0,.9,kind='cloth'),STAR,0,F+.07,-3.4,1.5,.03,rx=-PI/2,rz=PI,r=.01)
    W(1)                 # 2段ベッド
    for y in(.55,2.15):
        w=0x4d8dff if y<1 else 0xff8fc0;B(('w',0xe0a05c),0,F+y,-R+1,4.4,.22,1.75);S(M(WHT,.85,kind='cloth'),0,F+y+.24,-R+1,2.1,.16,.78,n=7);S(M(w,.85,kind='cloth'),.55,F+y+.33,-R+1.02,1.62,.17,.84,n=6);pillow(M(WHT,.85,kind='cloth'),-1.62,F+y+.48,-R+1,.72,.3,1.05,rz=.25);B(('w',0xe0a05c),.4,F+y+.5,-R+1.86,3.5,.1,.08);[E(M(0xffe27a,.7),STAR,.0+i*.75,F+y+.36,-R+1.875,.12,.02,r=.004) for i in range(3)]
    [B(('w',0xc98a50),x,F+1.55,-R+z,.17,3.1,.17) for x in(-2.2,2.2) for z in(.16,1.84)];[Y(M(0xffcf33,.3,0,.4),2.75,F+.4+i*.45,-R+1.8,.045,.7,rz=PI/2) for i in range(5)];[B(('w',0xc98a50),2.75+s*.36,F+1.35,-R+1.8,.1,2.7,.1) for s in(-1,1)];bear(-.2,F+2.42,-R+1.1,.6,0xf0c8a0)
    block(0xff5a6a,-4.1,0,-R+1.1,.85,.5);block(0x3fd9b0,-3.9,.85,-R+1.1,.55,.1,BOLT);S(M(0xffcf33,.3,0,.5),4.9,F+.45,-R+1.2,.45);[O(M(0xff5a6a,.3,0,.5),4.9,F+.45,-R+1.2,.44,.03,rx=a,ry=b) for a,b in((.4,.5),(1.7,.2))];frame(-5,1.3,1.1,1.5,M(NAV,.35,0,.4),0xff5a6a,BOLT,0xffe27a,.5);frame(5.0,1.3,1.2,1.2,M(NAV,.35,0,.4),0x3fd9b0,STAR,0xffffff,.42)
    W(2);door(0x3f7dff,sign=STAR)
    for x,c,P,r,f in((-3,0xff5a6a,BOLT,.06,0xffe27a),(-4.9,0x3fd9b0,STAR,-.05,NAV),(3.1,0xffcf33,BOLT,-.06,NAV)):frame(x,.95,1.2,1.6,M(WHT,.35,0,.4),c,P,f,.5,rz=r)
    V(M(0x3fd9b0,.35,0,.4),5,F,-R+1.1,[(0,0),(.42,0),(.46,.03),(.56,.9),(.6,.93),(.6,1),(.54,1),(.5,.8),(0,.8)]);[S(M(c,.3,0,.5),5+x,F+.98,-R+1.1+z,.24) for x,z,c in((-.25,0,0xff8fc0),(.22,.1,0xffcf33),(0,-.25,0x4d8dff),(.03,.28,0xff5a6a))];bear(-2.4,F,-R+1.0,1.15,0x8a6ae0);block(0xffcf33,3.2,0,-R+1,.6,.2)
    W(3);B(('w',0xe0a05c),-1.6,F+1.3,-R+.85,3.1,.12,1.45,);[B(('w',0xc98a50),-1.6+s*1.4,F+.62,-R+.85,.14,1.25,1.3) for s in(-1,1)];[(B(M(0xfff4e0,.35,0,.3),-.75,F+1.0-i*.4,-R+1.5,1.4,.36,.06),Y(gold(),-.75,F+1.0-i*.4,-R+1.56,.05,.05,rx=PI/2)) for i in range(2)]
    V(M(NAV,.3,0,.3),-2.6,F+1.36,-R+.6,[(0,.05),(.22,.05),(.24,0)]);tube(gold(),[(-2.6,F+1.4,-R+.6),(-2.65,F+1.9,-R+.45),(-2.6,F+2.35,-R+.6),(-2.45,F+2.32,-R+.85)],.025);V(M(0xff5a6a,.25,0,.5),-2.4,F+2.12,-R+.9,[(.3,0),(.14,.26),(.06,.32),(0,.32)],rx=.35);S(M(0xffe9a8,.5,0,0,14),-2.4,F+2.15,-R+.92,.1);light('POINT',-2.38,F+2.02,-R+1.0,28,(1,.8,.5),.1);books(-1.7,-.3,F+1.37,-R+.42,.62,cs,.42,3);B(M(0x4d8dff,.4),-1.55,F+1.38,-R+1.1,.5,.03,.36,ry=.2,r=.01);tube(M(0xffcf33,.4),[(-1.2,F+1.39,-R+1.1),(-1,F+1.39,-R+1.3)],.018)
    V(M(0xff5a6a,.3,0,.4),-1.6,F+.62,-R+2.1,[(0,.06),(.4,.06),(.44,.02),(.4,-.04),(0,-.04)]);Y(steel(),-1.6,F+.3,-R+2.1,.05,.6);V(navy(),-1.6,F,-R+2.1,[(0,.06),(.34,.04),(.36,0)])
    Y(M(0xff5a6a,.2,0,.6),3,F+.75,-R+1.2,.72,.7,rx=PI/2,r=.02);Y(M(WHT,.4),3,F+.75,-R+1.56,.66,.03,rx=PI/2);[O(gold(),3,F+.75,-R+1.2+z,.71,.045) for z in(-.35,.35)];E(M(NAV,.4),BOLT,3,F+.75,-R+1.59,.38,.02,r=.004)
    for s in(-1,1):Y(M(0x4d8dff,.2,0,.6),3+s*.5,F+1.72,-R+1.15,.33,.36,rx=.3);[O(gold(),3+s*.5,F+1.72+d*math.cos(.3),-R+1.15+d*math.sin(.3),.33,.02,rx=PI/2+.3) for d in(-.17,.17)];V(gold(),3+s*1.35,F+2.05,-R+.95,[(0,.09),(.1,.06),(.52,0),(.52,-.015),(.1,.04),(0,.05)],rx=.3,rz=s*.2);tube(steel(),[(3+s*1.35,F,-R+.95),(3+s*1.35,F+2.05,-R+.95)],.022)
    frame(-4.9,1.2,1.2,1.5,M(WHT,.35,0,.4),0x8a6ae0,STAR,0xffe27a,.45)
    for w in range(4):          # 三角の旗と豆電球
        W(w);tube(navy(),[(-R,C-.4,-R+.2),(-3.7,C-.75,-R+.2),(0,C-.4,-R+.2),(3.7,C-.75,-R+.2),(R,C-.4,-R+.2)],.012)
        for i in range(13):x=-6.6+i*1.1;y=C-.44-.16*abs(math.sin(x/R*PI))-.02;E(M([0xff5a6a,0xffcf33,0x3fd9b0,0x4d8dff,0xff8fc0][(i+w)%5],.8,kind='cloth'),[(-.6,0),(0,-1.25),(.6,0)],x,y,-R+.22,.36,.02,r=.004)
        for i in range(12):x=-6.05+i*1.1;S(M(0xffe29a,.5,0,0,9),x,C-.5-.16*abs(math.sin(x/R*PI)),-R+.27,.045)
    W(0);light('AREA',0,C-.15,0,250,(.78,.76,1),9,to=(0,F,0));light('AREA',-1.7,1,-R+.3,120,(.7,.76,1),3,to=(0,-1,0),sy=2.2);light('POINT',0,1.8,0,150,(1,.88,.72),.6);return 1.6
def R_kitchen():
    shell(grid('tile',0xf4f8f2,0x8fe0d2,0xb4c8c2,.42,.42,.15,0,.8,ax='xy',mort=.012),grid('check',0xf6ecd8,0x1f8f8a,0xd8cdb8,.72,.72,.2,0,.6,mort=.012),M(0xfafdfb,.8),{0:[(-4.4,-2.2,.45,1.95)]},skirt=0x1f8f8a)
    W(0);sky(0x0f2050,0x3a5ab8,1.1);moon(-2.4,1.9,-R-5,.6);stars(16,-7,0,-.5,4,-R-5.6);window(-3.3,1.2,2.1,1.4,M(WHT,.35,0,.4));teal=0x12a89c;tm=M(teal,.28,0,.6);top=M(0xfff6e4,.18,0,.8);RED,YEL,GRN=0xff4f42,0xffcf33,0x48b85a
    def unit(x,w):
        B(navy(),x,F+.07,-R+.74,w-.02,.14,1.32,r=.01);B(M(0x0d8a82,.4),x,F+.68,-R+.72,w-.02,1.12,1.36,r=.01);n=max(1,round(w/.9));q=w/n
        for i in range(n):X=x-w/2+q*(i+.5);B(tm,X,F+1.08,-R+1.42,q-.05,.24,.06,r=.02);B(tm,X,F+.56,-R+1.42,q-.05,.74,.06,r=.02);B(tm,X,F+.56,-R+1.45,q-.28,.52,.03,r=.014);[tube(gold(),[(X-.15,y,-R+1.45),(X-.15,y,-R+1.51),(X+.15,y,-R+1.51),(X+.15,y,-R+1.45)],.016) for y in(F+1.08,F+.86)]
        B(top,x,F+1.31,-R+.76,w+.06,.12,1.52,r=.04);B(top,x,F+1.45,-R+.05,w+.06,.2,.08,r=.02)
    def pan(x,y,r,m):Y(m,x,y,-R+.33,r,.12,r*.9,rx=PI/2);Y(M(0x20243a,.35),x,y,-R+.4,r*.86,.02,rx=PI/2);B(M(NAV,.4),x,y+r+.27,-R+.31,.09,.56,.05);O(gold(),x,y+r+.58,-R+.28,.05,.013)
    unit(0,9.2);B(M(0x20243a,.15,0,.8),0,F+1.385,-R+.86,2.4,.04,1.05)
    for s in(-1,1):
        X=s*.62;V(steel(),X,F+1.4,-R+.86,[(0,.03),(.12,.03),(.14,0)]);[tube(M(0x2c3250,.4),[(X+math.cos(a)*.1,F+1.48,-R+.86+math.sin(a)*.1),(X+math.cos(a)*.42,F+1.48,-R+.86+math.sin(a)*.42),(X+math.cos(a)*.44,F+1.4,-R+.86+math.sin(a)*.44)],.02) for a in(0,PI/2,PI,3*PI/2)]
        for i in range(18):a=i/18*2*PI;V(M(0x58c8ff,.5,0,0,9),X+math.cos(a)*.2,F+1.43,-R+.86+math.sin(a)*.2,[(0,-.01),(.022,.01),(.012,.05),(0,.08)],seg=8)
    V(M(RED,.15,0,.9),-.62,F+1.5,-R+.86,[(0,0),(.4,0),(.47,.05),(.49,.5),(.5,.54),(.46,.54)]);V(M(RED,.15,0,.9),-.62,F+2.05,-R+.86,[(.5,0),(.48,.05),(.3,.12),(0,.15)],smooth=5);S(gold(),-.62,F+2.27,-R+.86,.075);[O(gold(),-.62+s*.52,F+1.85,-R+.86,.1,.025,rx=PI/2) for s in(-1,1)];E(M(WHT,.4),STAR,-.62,F+1.77,-R+1.355,.15,.02,r=.004)
    V(M(YEL,.15,0,.9),.62,F+1.5,-R+.86,[(0,0),(.3,0),(.38,.08),(.36,.3),(.2,.46),(.1,.5),(0,.52)],smooth=6);tube(M(YEL,.15,0,.9),[(.92,F+1.62,-R+.95),(1.12,F+1.72,-R+1.0),(1.18,F+1.95,-R+1.02)],.05);tube(navy(),[(.32,F+1.85,-R+.86),(.35,F+2.25,-R+.86),(.89,F+2.25,-R+.86),(.92,F+1.85,-R+.86)],.03);S(navy(),.62,F+2.04,-R+.86,.05)
    vs=[(-1.35,1.05,-R),(1.35,1.05,-R),(1.35,1.05,-R+1.35),(-1.35,1.05,-R+1.35),(-.5,1.95,-R),(.5,1.95,-R),(.5,1.95,-R+.8),(-.5,1.95,-R+.8)];put(vs,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],M(teal,.2,0,.7),bev=.05);B(gold(),0,1.05,-R+.68,2.8,.14,1.42,r=.03);B(M(teal,.2,0,.7),0,2.6,-R+.4,1,1.4,.78);E(gold(),STAR,0,1.5,-R+1.12,.2,.05,rx=-.55);B(M(0xffdf9a,.5,0,0,7),0,.985,-R+.7,1.4,.03,.5);light('AREA',0,.95,-R+.7,40,(1,.8,.5),1.2,to=(0,-1,-R+.8))
    tube(steel(),[(1.75,2.2,-R+.2),(4.75,2.2,-R+.2)],.03);pan(2.25,1.2,.42,M(0x2c3250,.3,0,.4));pan(3.25,1.32,.33,M(RED,.15,0,.9));pan(4.15,1.24,.38,M(0xe08a4a,.2,1))
    for x,c in((2.5,GRN),(2.85,RED),(3.2,YEL)):V(M(c,.1,0,.9),x,F+1.37,-R+.45,[(0,0),(.11,0),(.125,.03),(.125,.38),(.05,.52),(.05,.62)]);Y(M(NAV,.4),x,F+2.02,-R+.45,.06,.08)
    B(('w',0xc98a50),-1.75,F+1.41,-R+.9,.95,.05,.65,ry=.15);S(M(RED,.2,0,.7),-1.95,F+1.53,-R+.85,.13,.12,.13);S(M(RED,.2,0,.7),-1.68,F+1.53,-R+.98,.12,.11,.12);[tube(M(0xff8a2a,.5),[(-1.65+i*.1,F+1.47,-R+.7),(-1.35+i*.1,F+1.47,-R+.8)],.04) for i in range(2)]
    B(steel(),-3.3,F+1.385,-R+.8,1.3,.03,.85);B(M(0x8a96a6,.25,1),-3.3,F+1.405,-R+.82,1.1,.02,.66);tube(steel(),[(-3.3,F+1.4,-R+.3),(-3.3,F+1.95,-R+.3),(-3.3,F+2.1,-R+.5),(-3.3,F+1.85,-R+.72)],.04);V(M(0xff8fc0,.2,0,.6),-4.25,F+1.37,-R+.6,[(0,0),(.12,0),(.13,.25),(.04,.3),(.04,.36)]);plant(4.35,-R+.6,.55,0xff8fc0,F+1.36);plant(6.0,-R+.9,1.4,YEL)
    W(1)               # 冷蔵庫と食器だな
    fw=M(0xf6fbff,.15,0,.9);B(fw,-3.1,F+1.75,-R+.75,2.05,3.4,1.4,r=.12);B(M(0x3a4060,.5),-3.1,F+2.2,-R+1.44,1.98,.025,.04,r=.005);[(B(steel(),-3.85,F+y,-R+1.55,.07,l,.07,r=.03),[B(steel(),-3.85,F+y+q*l*.42,-R+1.49,.06,.06,.14) for q in(-1,1)]) for y,l in((2.65,.6),(1.6,.9))];[E(M(c,.3,0,.5),P,-3.1+x,F+y,-R+1.47,.13,.04,rz=r) for x,y,c,P,r in((.3,2.95,RED,STAR,.2),(.7,2.6,YEL,BOLT,-.2),(.4,1.55,GRN,STAR,.4),(.75,1.2,0x4d8dff,STAR,0))];B(M(0xfff3c8,.8),-2.85,F+1.95,-R+1.46,.4,.45,.01,rz=.06,r=0);[B(M(NAV,.8),-2.85,F+2.05-i*.09,-R+1.468,.28,.02,.003,rz=.06,r=0) for i in range(3)]
    B(('w',0xc08048),2,F+1.65,-R+.1,4,3.3,.06);[B(('w',0xc08048),2+s*2,F+1.65,-R+.45,.12,3.3,.8) for s in(-1,1)];[B(('w',0xc08048),2,F+y,-R+.45,4,.1,.8) for y in(.05,1.1,1.85,2.55,3.3)];[(B(M(teal,.3,0,.5),2+(i-1)*1.3,F+.58,-R+.84,1.24,.92,.05),S(gold(),2+(i-1)*1.3+.45,F+.62,-R+.9,.045)) for i in range(3)]
    for y in range(3):
        for i in range(6):
            X=.42+i*.63;c=[WHT,YEL,teal,0xff8fc0][(i*3+y)%4]
            if (i+y)%4==3:V(M(c,.15,0,.7),X,F+1.15+y*.73,-R+.5,[(0,0),(.12,0),(.17,.06),(.18,.28),(.16,.28),(.15,.06),(0,.03)]);O(M(c,.15,0,.7),X+.2,F+1.3+y*.73,-R+.5,.07,.02)
            else:V(M(c,.15,0,.8),X,F+1.44+y*.73,-R+.32,[(0,0),(.16,.0),(.27,.05),(.285,.05),(.17,-.03),(0,-.03)],rx=PI/2-.2)
    W(2);door(RED);Y(M(0xb8f0ff,.05,0,.9,.6),0,F+2.15,-R+.13,.36,.04,rx=PI/2);O(gold(),0,F+2.15,-R+.15,.38,.05);unit(-4.5,3.6);unit(4.5,3.6)
    B(M(0x2c3250,.25,0,.6),-4.4,F+1.86,-R+.75,1.5,.92,.95,r=.08);B(M(0xffc060,.3,0,.5,2.2),-4.6,F+1.86,-R+1.23,.88,.6,.03);Y(steel(),-3.88,F+2.05,-R+1.25,.09,.06,rx=PI/2);Y(M(RED,.3),-3.88,F+1.75,-R+1.25,.07,.06,rx=PI/2);V(('w',0xc08048) if 0 else wood(0xc08048,1,.1,.1),4.5,F+1.37,-R+.8,[(0,0),(.35,0),(.55,.2),(.58,.3),(.54,.3),(.33,.06),(0,.05)]);[S(M(c,.2,0,.6),4.5+x,F+1.66,-R+.8+z,.17) for x,z,c in((-.25,0,RED),(.1,.18,YEL),(.22,-.12,GRN),(-.05,-.22,0xff8a2a))];S(M(0xff8a2a,.4),4.5,F+1.86,-R+.8,.17);frame(-2.1,1.2,.9,1.2,gold(),0xfff3dc,STAR,RED,.33);frame(2.2,1.3,.9,.9,gold(),0xffc42e,BOLT,NAV,.32);V(M(WHT,.15,0,.8),3.4,F+1.37,-R+.7,[(0,0),(.22,0),(.26,.1),(.24,.4),(.18,.46)],smooth=5)
    W(3)               # 食卓とネオン
    V(wood(0xc08048,1,.1,.1),0,F,-R+2,[(0,1.32),(1.5,1.32),(1.58,1.28),(1.58,1.23),(1.5,1.19),(0,1.19)],seg=96);V(navy(),0,F,-R+2,[(0,1.2),(.12,1.2),(.1,.3),(.5,.06),(.52,0)],smooth=5)
    for s in(-1,1):V(M(RED,.25,0,.6),s*2.15,F+.86,-R+2,[(0,.1),(.36,.1),(.44,.05),(.42,-.03),(0,-.03)]);O(gold(),s*2.15,F+.87,-R+2,.43,.025,rx=PI/2);Y(steel(),s*2.15,F+.42,-R+2,.05,.85);V(steel(),s*2.15,F,-R+2,[(0,.07),(.3,.03),(.32,0)])
    V(M(WHT,.1,0,.9),0,F+1.33,-R+2,[(0,.02),(.4,.03),(.55,.08),(.57,.07),(.42,0),(0,0)]);V(M(0xffd98a,.6),0,F+1.36,-R+2,[(0,.32),(.36,.32),(.4,.28),(.4,0)],arc=2*PI);V(M(0xff8fc0,.3,0,.5),0,F+1.68,-R+2,[(.41,-.06),(.42,.0),(.38,.05),(0,.06)],smooth=4);[S(M(RED,.2,0,.7),.27*math.cos(a),F+1.78,-R+2+.27*math.sin(a),.07) for a in[i*PI/3 for i in range(6)]]
    B(M(0x20243a,.4),0,1.4,-R+.1,3.7,1.45,.12,r=.06);ne=lambda c,e=9:M(c,.5,0,0,e);O(ne(0x40c8ff),-1,1.4,-R+.22,.45,.035);E(ne(0xffc040,4),STAR,-1,1.4,-R+.2,.27,.03);[tube(ne(c),[(-.25,1.8-i*.36,-R+.22),(-.25+l,1.8-i*.36,-R+.22)],.035) for i,(c,l) in enumerate(((0xff4f9e,1.7),(0x40c8ff,1.3),(0xffc040,1.5)))];light('AREA',0,1.4,-R+.4,30,(.9,.6,1),2.6,to=(0,0,0),sy=1)
    plant(-4.9,-R+1,1.35,teal);B(('w',0xc08048),4.7,F+.75,-R+.5,1.8,.08,.8);[B(('w',0xa06838),4.7+s*.8,F+.37,-R+.5+d,.08,.74,.08) for s in(-1,1) for d in(-.3,.3)];V(M(0x4d8dff,.15,0,.8),4.35,F+.8,-R+.5,[(0,0),(.2,0),(.26,.2),(.22,.5),(.12,.58),(.13,.64)],smooth=5);V(M(YEL,.15,0,.8),5.1,F+.8,-R+.5,[(0,0),(.17,0),(.2,.18),(.17,.38),(.1,.44)],smooth=5);frame(4.8,1.2,1,1.3,gold(),0x4d8dff,STAR,0xffffff,.36)
    W(0)
    for x,z in((-2.6,-3),(2.6,-3),(0,2.6)):tube(navy(),[(x,C,z),(x,C-.55,z)],.015);V(M(0xffcf33,.25,0,.6),x,C-.95,z,[(.4,0),(.36,.16),(.12,.36),(.05,.42),(0,.42)],smooth=4);S(M(0xffe9b8,.5,0,0,6),x,C-.9,z,.13);light('POINT',x,C-1.1,z,55,(1,.86,.62),.15)
    light('AREA',0,C-.12,0,340,(.95,.99,1),9,to=(0,F,0));light('POINT',0,1.2,0,90,(1,.96,.9),.7);return 1.05
def duckie(x,y,z,s,ry=0):
    ye=M(0xffd21a,.12,0,.9);c,q=math.cos(ry),math.sin(ry);P=lambda a,b,d:(x+(a*c+d*q)*s,y+b*s,z+(-a*q+d*c)*s)
    S(ye,*P(0,.26,-.02),.36*s,.27*s,.44*s,ry=ry);S(ye,*P(0,.36,-.42),.15*s,.12*s,.2*s,ry=ry,rx=.7);S(ye,*P(0,.68,.18),.25*s,.24*s,.25*s);S(M(0xff8a2a,.2,0,.6),*P(0,.63,.44),.13*s,.055*s,.12*s,ry=ry)
    for k in(-1,1):S(ye,*P(k*.34,.3,-.05),.07*s,.16*s,.25*s,ry=ry);S(M(0x15182a,.05,0,1),*P(k*.105,.74,.4),.095*s,.065*s,.03*s,ry=ry,n=3)
    B(M(0x15182a,.1,0,.8),*P(0,.76,.42),.16*s,.03*s,.03*s,ry=ry)
def R_bath():
    shell(grid('tile',0xf4fbff,0x86d2f8,0xa8cce0,.5,.5,.1,0,.9,ax='xy',mort=.014),grid('tile',0x4fa8e8,0x8fd8ff,0x2f78b8,.6,.6,.12,0,.9,mort=.016),M(0xe2f4ff,.7),{0:[(2.4,4.4,-.15,1.95)]} if 0 else {},skirt=0x18a8b8,sh=.3)
    for i in range(4):W(i);B(M(0x18a8b8,.12,0,.9),0,C-.62,-R+.03,2*R,.2,.06,r=.015);[E(M(WHT,.15,0,.8),STAR,-7+j*1,C-.62,-R+.07,.075,.02,r=.004) for j in range(15)]
    W(0);w=M(0xffffff,.08,0,1);foam=M(0xffffff,.55,0,0,.12);wat=M(0x38b8f8,.04,0,1);gd=gold()          # 泡のおふろ
    X,Z=-.6,-R+1.75;V(w,X,F,Z,[(0,.14),(.8,.14),(1.06,.24),(1.24,.6),(1.32,1.2),(1.4,1.33),(1.43,1.38),(1.4,1.43),(1.32,1.4),(1.22,1.2),(1.1,.6),(0,.4)],sx=1.85,sz=.95,seg=96,smooth=4);V(wat,X,F+1.24,Z,[(0,0),(1.24,0)],sx=1.85,sz=.95,seg=80);[(tube(gd,[(X+a*1.75,F+.35,Z+b*.6),(X+a*2.0,F+.2,Z+b*.72),(X+a*1.95,F+.05,Z+b*.75)],.06),S(gd,X+a*1.95,F+.08,Z+b*.75,.11)) for a in(-1,1) for b in(-1,1)]
    for i in range(120):a=i*2.4;q=math.sqrt(i/120)*1.02;r=.12+.17*rnd.random()*(1.2-q*.5);S(foam,X-.5+math.cos(a)*1.65*q,F+1.27+.28*(1-q)+.06*rnd.random(),Z+math.sin(a)*1.05*q,r,seg=18)
    for i in range(9):S(foam,X-1.9+i*.32+rnd.random()*.2,F+1.42-.1*rnd.random(),Z+1.28,.11+.08*rnd.random(),.16,.1,seg=18)
    duckie(X+1.55,F+1.24,Z+.25,.95,-.4);tube(gd,[(X+2.62,F+.3,Z-.75),(X+2.62,F+2.05,Z-.75),(X+2.4,F+2.25,Z-.65),(X+1.95,F+2.05,Z-.4)],.06);[ (Y(gd,X+2.62+s*.17,F+1.7,Z-.75,.03,.3,rz=PI/2),S(M(0xff6a9a if s>0 else 0x38b8f8,.15,0,.8),X+2.62+s*.34,F+1.7,Z-.75,.08)) for s in(-1,1)]
    tube(gd,[(-4.1,F+.9,-R+.3),(-4.1,2.2,-R+.3),(-4.05,2.65,-R+.5),(-3.6,2.65,-R+1.1),(-3.55,2.45,-R+1.15)],.05);V(gd,-3.55,2.2,-R+1.15,[(0,0),(.38,0),(.4,.03),(.2,.13),(.06,.24),(0,.24)]);[tube(M(0xb8ecff,.1,0,.6,.4),[(-3.55+math.cos(a)*r,2.2,-R+1.15+math.sin(a)*r),(-3.55+math.cos(a)*r*1.4,.6+.5*rnd.random(),-R+1.15+math.sin(a)*r*1.4)],.008) for r in(.1,.2,.3) for a in[i*2*PI/8+r*9 for i in range(8)]];[ (Y(gd,-4.1+s*.2,F+1.55,-R+.3,.03,.4,rz=PI/2),V(gd,-4.1+s*.4,F+1.55,-R+.3,[(0,0),(.09,0),(.09,.08),(0,.1)],rx=PI/2)) for s in(-1,1)]
    cur=M(0xff8fc0,.6,kind='cloth');cloth(cur,-6.3,-4.7,F+.3,2.5,-R+.9,6);tube(gd,[(-6.6,2.55,-R+.9),(-2.5,2.55,-R+.9)],.03);[E(M(WHT,.6),STAR,-5.5+x,y,-R+1.02,.13,.02) for x,y in((-.4,1.6),(.2,.9),(-.25,.1),(.35,1.9),(.3,-.4))]
    Y(M(0xf2fcff,.03,1),4,.95,-R+.06,.98,.03,rx=PI/2,seg=96);O(gd,4,.95,-R+.08,1.0,.07);[S(M(0xfff4d8,.4,0,0,5),4+math.cos(a)*1.22,.95+math.sin(a)*1.22,-R+.12,.075) for a in[i*PI/6 for i in range(12)]]        # 鏡と洗面台
    B(M(0x18a8b8,.15,0,.8),4,F+.52,-R+.62,2.5,1.0,1.1,r=.05);[(B(M(0x22c0d0,.15,0,.8),4+s*.6,F+.5,-R+1.18,1.1,.8,.05),S(gd,4+s*.15,F+.6,-R+1.24,.045)) for s in(-1,1)];B(w,4,F+1.08,-R+.64,2.7,.14,1.25,r=.06);V(w,4,F+1.14,-R+.68,[(0,.02),(.42,.05),(.52,.16),(.56,.16),(.5,0)],sx=1.2,sz=.85,smooth=3);tube(gd,[(4,F+1.15,-R+.2),(4,F+1.65,-R+.2),(4,F+1.7,-R+.42),(4,F+1.52,-R+.52)],.04);[V(M(c,.12,0,.9),x,F+1.15,-R+.45,[(0,0),(.09,0),(.1,.03),(.1,h),(.04,h+.06),(.04,h+.14)]) for x,c,h in((2.95,0xff8fc0,.36),(3.2,0xffd21a,.28),(4.95,0x38b8f8,.32))]
    rug(M(0xff8fc0,.95,kind='cloth'),M(0xffffff,.95,kind='cloth'),0,-3.5,1.9)
    W(1);wd=0xd09458                      # タオルだな
    for y in range(4):
        B(('w',wd),0,F+.12+y*.92,-R+.5,3.8,.1,.95)
        if y<3:
            for i in range(5):
                c=[0xff8fc0,WHT,0x2fc4d4,0xffd86a][(i+y*2)%4];m=M(c,.95,kind='cloth')
                if (i+y)%3==0:[S(m,-1.45+i*.72,F+.26+y*.92+j*.17,-R+.55,.32,.085,.36,n=5) for j in range(3)]
                else:[(Y(m,-1.45+i*.72+dx,F+dy+y*.92,-R+.55,.155,.74,rx=PI/2,r=.05),V(M(c,.95,kind='cloth',k=.9),-1.45+i*.72+dx,F+dy+y*.92,-R+.925,[(0,0),(.05,0),(.05,.012),(.09,.012),(.09,0)],rx=PI/2)) for dx,dy in((-.16,.33),(.16,.33),(0,.6))]
    [B(('w',wd),s*1.9,F+1.5,-R+.5,.12,3,.95) for s in(-1,1)];duckie(.7,F+2.93,-R+.5,.8,.2);duckie(-.8,F+2.93,-R+.5,.55,-.3)
    def tub(x,z,c,s=1):V(wood(c,.1,1,.1) if c==wd else M(c,.15,0,.8),x,F,z,[(0,.05),(.42*s,.05),(.46*s,0),(.6*s,.6*s),(.55*s,.6*s),(.44*s,.12),(0,.12)]);[O(gd,x,F+q*s,z,(.475+q*.23)*s,.02*s,rx=PI/2) for q in(.15,.45)]
    tub(4,-R+1.2,wd,1.1);V(wat,4,F+.5,-R+1.2,[(0,0),(.58,0)]);duckie(4,F+.45,-R+1.2,.6,-.5);tub(-3.9,-R+1.1,0xffd21a,1);S(M(0xff8fc0,.8,kind='worn'),-3.9,F+.6,-R+1.1,.35,.25,.3);frame(4.2,1.1,1,1.3,gd,0x2fc4d4,STAR,WHT,.36);frame(-4.2,1.1,1,1.3,gd,0xff8fc0,BOLT,WHT,.42)
    W(2);door(0x2fc4d4);B(M(0xd8f6ff,.05,0,1,.35),0,F+2.12,-R+.14,1.0,1.1,.04);E(gd,STAR,0,F+2.12,-R+.18,.28,.03);duckie(-3.4,F,-R+1.5,2.7,.2);duckie(3.2,F,-R+1.4,1.5,-.2);duckie(4.7,F,-R+1.5,1.0,-.4);[S(foam,-5+rnd.random()*2.6 if i<14 else 3+rnd.random()*2.6,F+.08,-R+1.6+rnd.random()*1.1,.12+.13*rnd.random(),seg=18) for i in range(30)]
    W(3)                                # 富士山のかべ絵（レリーフ）
    B(gd,0,.62,-R+.05,7,3.0,.1,r=.04);B(M(0xffc478,.5,0,.3),0,.62,-R+.09,6.8,2.8,.06,r=.01);Y(M(0xff5a42,.4,0,.4),1.9,1.35,-R+.14,.5,.05,rx=PI/2);E(M(0x2f62d8,.35,0,.6),[(-1.55,-.85),(-.9,-.35),(-.42,.42),(-.2,.72),(.2,.72),(.42,.42),(.9,-.35),(1.55,-.85)],-.5,.55,-R+.16,1.55,.08);E(M(WHT,.3,0,.6),[(-.42,.42),(-.2,.72),(.2,.72),(.42,.42),(.28,.3),(.17,.46),(.02,.26),(-.14,.46),(-.28,.28)],-.5,.56,-R+.2,1.56,.06);[S(M(0x1fa8d8 if j else 0x6fd8f8,.2,0,.8),-3+i*.75+(j*.37),-.62+(1-j)*.16,-R+.18+j*.05,.44,.3,.06) for j in(0,1) for i in range(9-j)];[S(M(WHT,.4),x+d,y,-R+.17,r,.12,.05) for x,y in((-2.6,1.5),(.9,.75)) for d,r in((-.25,.22),(0,.32),(.3,.2))]
    for s in(-1,1):tube(gd,[(s*1.8,F+.75,-R+.05),(s*1.8,F+.75,-R+.3),(s*1.8,F+.6,-R+.35)],.05);Y(M(0xff5a6a if s>0 else 0x38b8f8,.15,0,.8),s*1.8,F+.88,-R+.22,.08,.06);V(wood(wd,1,.1,.1),s*1.8,F,-R+1.0,[(0,.36),(.36,.36),(.4,.32),(.36,0),(.3,0),(.3,.28),(0,.28)]);tub(s*1.8+.85,-R+.75,0xffd21a if s>0 else 0xff8fc0,.6)
    plant(-5,-R+1,1.3,0xffffff);plant(5.3,-R+1,1.1,0xff8fc0)
    W(0);light('AREA',0,C-.12,0,470,(.93,.98,1),9,to=(0,F,0));light('AREA',0,1.5,0,60,(1,.9,.85),2,to=(0,0,-7));[(V(gd,x,C,z,[(0,-.12),(.42,-.1),(.45,0)]),S(M(0xfffaea,.4,0,0,3),x,C-.12,z,.36,.2,.36)) for x,z in((-3,-3),(3,-3),(-3,3),(3,3))];return .95
def R_attic():
    wd,dk=0x9a6448,0x5c3630;shell(grid('plank',0x8f5f80,0x7d5072,0x3a2038,2.6,.36,.55,.4,.1,ax='xy',mort=.012,bump=.9),grid('plank',0xa8734e,0x94623f,0x4a2a1c,2.6,.34,.4,.4,.3,mort=.012,bump=.9),grid('plank',0x6a4462,0x5c3a56,0x2c1628,2.6,.36,.6,.4,.1,mort=.012),{0:[(-1.3,1.3,.05,2.65)]},skirt=0x5c3630,crown=False)
    INK=M(0xff3f98,.06,0,1);gd=gold();box=lambda:M(0xd2a068,.75,kind='worn');tape=M(0xf6dfae,.35,0,.4)
    def carton(x,y,z,s,r=0,op=0,P=STAR):
        h=s*.8;B(box(),x,F+y+h/2,z,s,h,s,ry=r,r=.015);B(tape,x,F+y+h/2,z,s*.16,h+.012,s+.012,ry=r,r=.004);c,q=math.cos(r),math.sin(r);E(M(NAV,.7),P,x+q*(s/2+.004)+c*s*.28,F+y+h*.4,z+c*(s/2+.004)-q*s*.28,s*.13,.004,ry=r,r=0)
        if op:[B(box(),x+k*(s*.68)*c,F+y+h+.1*s,z-k*s*.68*q,s*.5,.02,s,ry=r,rz=k*.45,r=.005) for k in(-1,1)]
    def drip(x,w,l,z=-R+.35):
        g=random.Random(int(x*10)+99);[S(INK,x+(i-3)*w*.26,C-.04,z,w*.27,.2+.1*g.random(),.42) for i in range(7)]
        for i in range(7):q=l*(.3+.7*g.random());X=x+(i-3)*w*.24;r=w*(.055+.03*g.random());V(INK,X,C-.1-q,z+.08*g.random(),[(0,-r*1.5),(r*1.1,-r*.9),(r*1.35,0),(r*.9,r*2.2),(r*.7,q*.55),(r*1.1,q*.85),(r*2.6,q+.05)],smooth=5,seg=24)
    def puddle(x,z,r):V(INK,x,F,z,[(0,.035),(r*.8,.033),(r*.97,.022),(r,.002)],seg=64,smooth=3);[V(INK,x+math.cos(a)*r*1.25,F,z+math.sin(a)*r*1.2,[(0,.03),(r*.16,.02),(r*.2,0)],seg=24,smooth=3) for a in(.4,2.2,4.4)]
    W(0);sky(0x2a1a68,0xb04ab0,1.2);moon(.5,2.0,-R-5,1.35,0xffd8f0,1.9);stars(30,-5,5,-1,5,-R-5.8,0xffe8ff)       # 丸窓
    n=64;ring=[];vs,fs=[],[]
    for i in range(n):
        a=i/n*2*PI;c,s=math.cos(a),math.sin(a);k=1.6/max(abs(c),abs(s));vs+= [(c*1.28,1.35+s*1.28,-R+.012),(c*k,1.35+s*k,-R+.012)]
    for i in range(n):j=(i+1)%n;fs.append((2*i,2*i+1,2*j+1,2*j))
    put(vs,fs,grid('plank',0x8f5f80,0x7d5072,0x3a2038,2.6,.36,.55,.4,.1,ax='xy',mort=.012,bump=.9));O(M(dk,.4,0,.3),0,1.35,-R+.06,1.33,.13);O(gd,0,1.35,-R+.16,1.22,.03);[B(('w',dk),0,1.35,-R+.03,.09 if k else 2.6,2.6 if k else .09,.09) for k in(0,1)];O(M(dk,.4),0,1.35,-R+.03,.6,.04)
    V(M(0xb82a52,.9,kind='cloth'),0,F,-R+1.9,[(0,.24),(1.75,.24),(1.85,.2),(1.85,0)],seg=96);O(gd,0,F+.12,-R+1.9,1.86,.045,rx=PI/2,seg=128);V(M(0xb82a52,.9,kind='cloth'),0,F,-R+1.9,[(0,.12),(2.35,.12),(2.45,.08),(2.45,0)],seg=96)         # 玉座
    B(gd,0,F+.62,-R+1.25,1.6,.72,1.15,r=.08);S(M(0xd02a5a,.7,kind='cloth'),0,F+1.03,-R+1.3,.68,.14,.52,n=4);B(gd,0,F+1.85,-R+.72,1.6,1.9,.24,r=.1);S(M(0xd02a5a,.7,kind='cloth'),0,F+1.85,-R+.84,.6,.78,.1,n=5);[S(gd,x,F+1.85+y,-R+.95,.03) for x in(-.3,0,.3) for y in(-.45,0,.45)];E(gd,[(-1,0),(-1.05,.75),(-.5,.35),(0,1),(.5,.35),(1.05,.75),(1,0)],0,F+2.75,-R+.72,.62,.16,r=.03);[S(INK,x,F+2.75+y,-R+.74,.075) for x,y in((-.65,.5),(0,.66),(.65,.5))];[(S(gd,s*.78,F+1.35,-R+1.35,.12,.11,.5,n=3),S(INK,s*.78,F+1.4,-R+1.85,.14),B(gd,s*.78,F+1.15,-R+1.6,.13,.4,.13)) for s in(-1,1)]
    carton(-3.4,0,-R+1.2,1.3,.2);carton(-4.95,0,-R+1.1,1.5,-.15,P=BOLT);carton(-4.15,1.2,-R+1.1,1,.4,1);carton(3.6,0,-R+1.2,1.4,-.3,1);bear(3.6,F+.95,-R+1.15,.6,0x8a5ac8);drip(-3.2,1.7,1.5);drip(3.5,2.0,1.9);puddle(2.6,-4.4,.6);puddle(-2.7,-3.6,.45);carton(5.3,0,-R+1.0,1.1,.2);[ (tube(gd,[(s*2.35,F,-R+1.3),(s*2.35,F+1.5,-R+1.3)],.04),V(gd,s*2.35,F+1.5,-R+1.3,[(0,0),(.16,.03),(.2,.1)]),Y(M(0xfff0d8,.5,0,.2),s*2.35,F+1.72,-R+1.3,.085,.36),V(M(0xffb040,.5,0,0,18),s*2.35,F+1.92,-R+1.3,[(0,0),(.04,.05),(.02,.14),(0,.2)],smooth=4,seg=16),light('POINT',s*2.35,F+2.1,-R+1.4,22,(1,.6,.3),.08)) for s in(-1,1)]
    W(1);cw=0x7a4030                   # 古時計・鏡
    B(('w',cw),-1.6,F+.35,-R+.5,1.25,.7,.8);B(('w',cw),-1.6,F+1.5,-R+.5,.95,1.7,.62);B(('w',cw),-1.6,F+2.75,-R+.5,1.2,1.05,.76);E(M(cw,.4),[(-1,0),(-.9,.3),(0,.75),(.9,.3),(1,0)],-1.6,F+3.26,-R+.5,.66,.76);Y(M(0xfff4dc,.3,0,.6),-1.6,F+2.75,-R+.89,.42,.03,rx=PI/2);O(gd,-1.6,F+2.75,-R+.91,.43,.045);[B(M(NAV,.4),-1.6+math.sin(i*PI/6)*.34,F+2.75+math.cos(i*PI/6)*.34,-R+.91,.02,.07,.01,rz=-i*PI/6,r=0) for i in range(12)];B(M(NAV,.4),-1.6,F+2.87,-R+.93,.035,.26,.012,r=0);B(M(NAV,.4),-1.52,F+2.79,-R+.93,.2,.04,.012,rz=.4,r=0);B(M(0x2a1830,.2,0,.8),-1.6,F+1.5,-R+.82,.62,1.35,.03);tube(gd,[(-1.6,F+2.1,-R+.86),(-1.52,F+1.2,-R+.86)],.016);V(gd,-1.52,F+1.12,-R+.86,[(0,.03),(.15,.02),(.17,0),(0,-.01)],rx=PI/2);O(gd,-1.6,F+1.5,-R+.83,.5,.02,sx=.64,sy=1.36)
    Y(M(0xe8d8ff,.04,1),1.8,F+1.55,-R+.5,1,.03,rx=PI/2-.14,sx=.82,sz=1.35,seg=96);O(gd,1.8,F+1.55,-R+.52,1.0,.1,rx=-.14,sx=.84,sy=1.36);E(gd,STAR,1.8,F+3.0,-R+.35,.25,.08);carton(4.2,0,-R+1.2,1.4,.3);carton(4.3,1.12,-R+1.2,.95,-.2);drip(.4,1.8,1.5);drip(5.6,1.4,1.2);carton(-4.2,0,-R+1.1,1.2,.1);S(M(0xb82a52,.9,kind='cloth'),-5.6,F+.5,-R+1.1,.6,.52,.6,n=2.6)
    W(2);door(0x7a4030,w=1.7,h=2.85,sign=STAR,fc=0x4a2a28);[B(M(0x3a2028,.5,.6),0,F+y,-R+.17,1.6,.12,.05) for y in(.35,1.45,2.6)];carton(3,0,-R+1.2,1.5,.1,P=BOLT);carton(3.1,1.2,-R+1.2,1.1,-.3,1);carton(-3.4,0,-R+1.2,1.3,-.3);carton(4.7,0,-R+1.1,1.2,.2);drip(-4.6,1.7,1.8);puddle(-3.6,-4.6,.5);V(M(0x2fb8b0,.2,0,.7),-5.2,F,-R+1.1,[(0,0),(.3,0),(.45,.4),(.35,.95),(.2,1.1),(.26,1.2)],smooth=5);[tube(M(0x8a5a30,.5),[(-5.2,F+1.0,-R+1.1),(-5.2+a,F+2,-R+1.1+b)],.02) for a,b in((-.2,.1),(.15,.05),(.05,-.2))]
    W(3);gr=M(0xd8344a,.1,0,1)                # ギター・トランク・レコード
    G=[(0,-.95),(.42,-.9),(.62,-.55),(.52,-.18),(.38,.05),(.44,.35),(.34,.62),(.1,.7),(-.1,.7),(-.34,.62),(-.44,.35),(-.38,.05),(-.52,-.18),(-.62,-.55),(-.42,-.9)];E(gr,G,-2.7,F+1.05,-R+.72,1,.24,rx=-.12,r=.06);O(M(0xfff4dc,.4),-2.7,F+1.1,-R+.84,.2,.03,rx=-.12);Y(M(0x20142a,.5),-2.7,F+1.1,-R+.835,.18,.03,rx=PI/2-.12);B(('w',dk),-2.7,F+2.25,-R+.63,.15,1.75,.08,rx=-.12);B(M(NAV,.3,0,.6),-2.7,F+3.25,-R+.5,.3,.42,.08,rx=-.12);[tube(steel(),[(-2.7+i*.022,F+.65,-R+.9),(-2.7+i*.022,F+3.1,-R+.57)],.004) for i in(-2,-1,0,1,2)];[S(gd,-2.7+s*.19,F+3.13+j*.12,-R+.52,.035) for s in(-1,1) for j in range(3)];B(gd,-2.7,F+.65,-R+.88,.34,.06,.05,rx=-.12)
    B(M(0x1fa8a0,.35,0,.4),1,F+.5,-R+1,2.4,.98,1.2,r=.07);V(M(0x1fa8a0,.35,0,.4),1,F+.95,-R+1,[(0,-1.18),(.55,-1.18),(.59,-1.14),(.59,1.14),(.55,1.18),(0,1.18)],rz=PI/2,sx=.6,sz=1);[(B(gd,1+s*.75,F+.5,-R+1,.16,1.0,1.23,r=.015),V(gd,1+s*.75,F+.95,-R+1,[(.61,-.08),(.61,.08),(.57,.08),(.57,-.08)],rz=PI/2,sx=.61)) for s in(-1,1)];B(gd,1,F+.92,-R+1.63,.3,.34,.07);Y(M(NAV,.4),1,F+.9,-R+1.67,.045,.02,rx=PI/2)
    for x,y,z,c,t in((.55,F+1.62,-R+.55,0xff5aa8,.25),(2.75,F+.62,-R+.9,0xffc833,.3)):Y(M(0x15101e,.15,0,.7),x,y+.02,z,.62,.02,rx=PI/2-t,seg=80);[O(M(0x3a3048,.2),x,y+.02,z+.012,r,.006,rx=-t) for r in(.3,.4,.5)];Y(M(c,.4),x,y+.02,z+.012,.19,.02,rx=PI/2-t)
    carton(4.2,0,-R+1.2,1.5,-.2,P=BOLT);carton(4.3,1.2,-R+1.1,1,.3,1);drip(2.6,1.9,1.7);drip(-5.3,1.6,1.4);puddle(2.4,-4.2,.5);carton(-4.9,0,-R+1.1,1.2,.25)
    for w in range(4):W(w);[B(('w',dk),x,(C+F)/2,-R+.12,.3,C-F,.26) for x in(-6.3,-2.25,2.25,6.3) if not(w==0 and abs(x)<3)];B(('w',dk),0,C-.1,-R+.2,15,.28,.36)
    W(0);[B(('w',dk),0,C-.16,z,15,.3,.32) for z in(-3.2,0,3.2)]
    for x,z in((-2.4,-3.2),(2.6,0),(-2.4,3.2)):tube(navy(),[(x,C,z),(x,C-.75,z)],.012);Y(navy(),x,C-.78,z,.05,.1);S(M(0xffd08a,.4,0,0,10),x,C-.92,z,.11,.13,.11);light('POINT',x,C-1.05,z,48,(1,.72,.45),.12)
    light('AREA',0,C-.4,0,190,(.92,.8,1),8,to=(0,F,0));light('SPOT',2.2,6.2,-R-5,2600,(1,.72,1),.3,to=(-.4,F,-3.0)).data.spot_size=.6;light('AREA',0,1.35,-R+.35,90,(1,.7,1),2.2,to=(0,-.6,0));return 2.0
expo=globals()['R_'+ID]()
W(0);w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.8,1);w.node_tree.nodes['Background'].inputs[1].default_value=.12
sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=SPP;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03;cy.max_bounces=6;cy.diffuse_bounces=3;cy.glossy_bounces=3;cy.sample_clamp_indirect=6;cy.caustics_reflective=cy.caustics_refractive=False;sc.render.use_persistent_data=True
sc.view_settings.view_transform='Khronos PBR Neutral';sc.view_settings.exposure=math.log2(expo);sc.render.resolution_x=sc.render.resolution_y=RES;sc.render.image_settings.file_format='PNG'
cam=bpy.data.cameras.new('c');cam.angle=PI/2;cam.clip_start=.02;o=bpy.data.objects.new('c',cam);sc.collection.objects.link(o);sc.camera=o
print(ID,'objects',len(bpy.data.objects),round(time.time()-T0,1),flush=True)
for f in FACES:
    m={'u':Matrix.Rotation(PI/2,4,'X'),'d':Matrix.Rotation(-PI/2,4,'X')}.get(f) or Matrix.Rotation(int(f)*PI/2,4,'Y');o.matrix_world=A@m;sc.render.filepath=f'{OUT}/{ID}-{f}.png';bpy.ops.render.render(write_still=True);print(ID,f,round(time.time()-T0,1),flush=True)
