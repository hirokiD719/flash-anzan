# 形づくりの道具。距離の式→面、仕上げ(間引き・影の焼きこみ・書き出し)=Blender
import bpy,gzip,time,json,struct,math
import numpy as np
from skimage.measure import marching_cubes
from scipy.interpolate import PchipInterpolator
T0=time.time();log=lambda *a:print(round(time.time()-T0,1),*a,flush=True)
V=lambda *a:np.array(a,np.float32)
ln=lambda p:np.sqrt((p*p).sum(-1))
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def ell(p,c,r):q=p-V(*c);k0=ln(q/V(*r));k1=ln(q/(V(*r)**2));return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,ra,rb=None):
    a,b=V(*a),V(*b);rb=ra if rb is None else rb;ba=b-a;h=np.clip(((p-a)@ba)/(ba@ba),0,1);return ln(p-a-h[...,None]*ba)-(ra+(rb-ra)*h)
def box(p,c,b,r=.01):q=np.abs(p-V(*c))-V(*b)+r;return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def tor(p,c,R,r,ax=1,sq=(1,1)):
    q=p-V(*c);o=[i for i in range(3) if i!=ax];return np.sqrt((np.sqrt((q[...,o[0]]/sq[0])**2+(q[...,o[1]]/sq[1])**2)-R)**2+q[...,ax]**2)-r
def mir(p):q=p.copy();q[...,0]=np.abs(q[...,0]);return q
def rot(p,c,ax,a):      # 部品を c のまわりに a だけ回した所から見る
    q=p-V(*c);i,j=[(1,2),(2,0),(0,1)][ax];C,S=math.cos(a),math.sin(a);o=q.copy();o[...,i]=q[...,i]*C+q[...,j]*S;o[...,j]=-q[...,i]*S+q[...,j]*C;return o
def poly2(x,y,pts):
    pts=np.array(pts,np.float32);d=np.full(x.shape,1e9,np.float32);s=np.ones(x.shape,np.float32);n=len(pts);j=n-1
    for i in range(n):
        ex,ey=pts[j]-pts[i];wx=x-pts[i,0];wy=y-pts[i,1];h=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);d=np.minimum(d,(wx-ex*h)**2+(wy-ey*h)**2)
        c1=y>=pts[i,1];c2=y<pts[j,1];c3=ex*wy>ey*wx;a=(c1&c2&c3)|(~c1&~c2&~c3);s=np.where(a,-s,s);j=i
    return s*np.sqrt(d)
BOLT=[(.25,1),(-.6,-.1),(-.05,-.1),(-.3,-1),(.6,.2),(.05,.2)]
STAR=[(math.cos(i*math.pi/5+math.pi/2)*(.47 if i%2 else 1),math.sin(i*math.pi/5+math.pi/2)*(.47 if i%2 else 1)) for i in range(10)]
mark=lambda x,y,P,cx,cy,s,k=1:poly2((x-cx)*k,y-cy,[(a*s,b*s) for a,b in P])
def spline(P,n):
    P=[V(*p) for p in P];P=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]];out=[];m=len(P)-3
    for k in range(n):
        t=k/(n-1)*m;i=min(int(t),m-1);t-=i;a,b,c,d=P[i:i+4];out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(out)
def lock(p,P,r,tip=.1,pw=1.6,flat=None,n=8):      # 髪の房。真ん中が太く、先がとがる
    pts=spline(P,n);m=r+.05;q=((p>pts.min(0)-m)&(p<pts.max(0)+m)).all(-1);d=np.full(p.shape[:-1],1.,np.float32)
    if not q.any():return d
    s=p[q];e=np.full(len(s),9.,np.float32);R=lambda t:r*(tip+(1-tip)*(1-t**pw))*(.75+.25*min(1,t*4))
    for j in range(n-1):e=np.minimum(e,cap(s,pts[j],pts[j+1],R(j/(n-1)),R((j+1)/(n-1))))
    d[q]=e;return d
def union(ds,k):
    d=ds[0]
    for e in ds[1:]:d=smin(d,e,k)
    return d
def mesh(f,lo,hi,res):
    ax=[np.arange(lo[i],hi[i]+res,res,dtype=np.float32) for i in range(3)];G=np.empty([len(a) for a in ax],np.float32)
    for i in range(0,len(ax[0]),24):X=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1);G[i:i+24]=f(X)
    v,t,_,_=marching_cubes(G,0,spacing=(res,)*3);return v+V(*lo),t[:,::-1]
def face_out(v,t):
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]];return t if (np.cross(b-a,c-a)*((a+b+c)/3)).sum()>0 else t[:,::-1]       # 体積の符号
parts=[]
def add(name,vt,rgb,bone,tris=None,ink=0,metal=0,rough=.6,glow=0,ao=1):
    v,t=vt;col=rgb if callable(rgb) else (lambda v,c=rgb:np.tile(V(*c),(len(v),1)))
    parts.append(dict(name=name,v=v,t=face_out(v,t),rgb=col,ink=ink,metal=metal,rough=rough,glow=glow,bone=bone,tris=tris,ao=ao))
def flip(vt):return vt[0]*V(-1,1,1),vt[1][:,::-1]
def finish(OUT,BN,aod=.25,blend=None):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;objs=[];nb=len(BN)
    B=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],-1);un=lambda b:np.stack([b[:,0],b[:,2],-b[:,1]],-1)
    for P in parts:
        me=bpy.data.meshes.new(P['name']);me.from_pydata(B(P['v']).tolist(),[],P['t'].tolist());me.update();o=bpy.data.objects.new(P['name'],me);sc.collection.objects.link(o);objs.append(o);bpy.context.view_layer.objects.active=o
        if P['tris']:
            m=o.modifiers.new('s','SMOOTH');m.factor=.5;m.iterations=1;n=len(P['t'])
            if n>P['tris']:m=o.modifiers.new('d','DECIMATE');m.ratio=P['tris']/n
            dg=bpy.context.evaluated_depsgraph_get();new=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=new
        for f in o.data.polygons:f.use_smooth=True
    VV,NN,TT,CC,MM,WW,off=[],[],[],[],[],[],0
    for o,P in zip(objs,parts):
        me=o.data;n=len(me.vertices);co=np.empty(n*3,np.float32);me.vertices.foreach_get('co',co);v=un(co.reshape(-1,3)).astype(np.float32);no=np.empty(n*3,np.float32);me.vertices.foreach_get('normal',no)
        me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t);P['n']=n
        w=P['bone']; w=w(v) if callable(w) else np.eye(nb)[np.full(n,w)]
        ink=P['ink'](v) if callable(P['ink']) else np.full(n,P['ink'])
        VV.append(v);NN.append(un(no.reshape(-1,3)));TT.append(t.reshape(-1,3)+off);CC.append(np.c_[P['rgb'](v),ink]);MM.append(np.tile([P['metal'],P['rough'],P['glow'],P['ao']],(n,1)));WW.append(w);off+=n
    for o in objs:
        o.select_set(True);me=o.data;a=me.color_attributes.new('ao','FLOAT_COLOR','POINT');me.color_attributes.active_color=a;mt=bpy.data.materials.new('m');me.materials.clear();me.materials.append(mt)
    bpy.context.view_layer.objects.active=objs[0]
    sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=48;w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=aod
    sc.render.bake.target='VERTEX_COLORS';bpy.ops.object.bake(type='AO');AO=[]
    for o in objs:a=o.data.color_attributes['ao'];x=np.empty(len(a.data)*4,np.float32);a.data.foreach_get('color',x);AO.append(x.reshape(-1,4)[:,0])
    AO=np.concatenate(AO);T=np.concatenate(TT)
    for _ in range(2):
        s=AO.copy();c=np.ones(len(AO))
        for a,b in((0,1),(1,2),(2,0)):np.add.at(s,T[:,a],AO[T[:,b]]);np.add.at(c,T[:,a],1)
        AO=s/c
    MM=np.concatenate(MM);MM[:,3]=np.clip(1-(1-AO)*MM[:,3],0,1);V_=np.concatenate(VV);N_=np.concatenate(NN);C=np.concatenate(CC);W=np.concatenate(WW)
    if W.shape[1]<4:W=np.c_[W,np.zeros((len(W),4-W.shape[1]))]
    top=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,top,1);w/=w.sum(1,keepdims=True);wi=np.round(w*255).astype(int);wi[:,0]+=255-wi.sum(1)
    Rm=float(np.abs(V_).max());u8=lambda a:np.clip(np.round(a*255),0,255).astype(np.uint8);assert len(V_)<65536
    buf=[np.round(V_/Rm*32767).astype('<i2').tobytes(),np.round(np.c_[N_,0*N_[:,:1]]*127).astype(np.int8).tobytes(),u8(C).tobytes(),u8(MM).tobytes(),top.astype(np.uint8).tobytes(),wi.astype(np.uint8).tobytes(),T.astype('<u2').tobytes()]
    head=json.dumps(dict(n=len(V_),i=T.size,scale=Rm,bones=[[a,[round(float(x),4) for x in p],q] for a,p,q in BN])).encode();head+=b' '*(-len(head)%4)
    if len(V_)*6%4:buf[0]+=b'\0\0'
    open(OUT,'wb').write(gzip.compress(struct.pack('<I',len(head))+head+b''.join(buf),9,mtime=0));log(OUT,'verts',len(V_),'tris',len(T),{P['name']:P['n'] for P in parts if P['n']>900})
    if blend:bpy.ops.wm.save_as_mainfile(filepath=blend)
