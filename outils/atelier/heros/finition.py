"""allège les maillages, calcule l'occlusion, réunit les poids et écrit heros.bin (deux niveaux de détail)"""
import bpy,numpy as np,pickle,json,struct,sys,time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pickle.load(open('tmp/perso.pkl','rb'));A=json.load(open('tmp/atlas.json'));S=A['S'];t0=time.time()
tri=lambda F:F if F.shape[1]==3 else np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
GARDE=dict(pourpoint=.36,manche=.55,cape=.62,echarpe=.55,capuche=.60,chausse=.40,galon=.45,botte=.50,etoffe=.50,plaque_b=.42,mantelet=.62,boucle=.42,boucle_a=.5,brassard=.45,panAv=.55,panAr=.50,lame=.40,plaque=.8,corde=.45,corde2=.4,rivet=.45,sacoche=.35,rabat=.5,gaine=.4,revers=.5,ceinture=.55,ceinturon=.5,baudrier=.55,sangle=.5,ourlet=.6,noeud=.6,pan_etoffe=.6,manche_c=.5,semelle=.8)
def ratio(n):
    n=n.replace('_m','') if n.endswith('_m') else n
    for k in sorted(GARDE,key=len,reverse=True):
        if n.startswith(k): return GARDE[k]
    return 1.
def allege(p,r):
    F=tri(np.asarray(p['F']));V,U,W=p['V'],p['UV'],p['W']
    # normales lisses : points confondus réunis
    _,inv=np.unique(np.round(V,5),axis=0,return_inverse=True);inv=inv.ravel();n=inv.max()+1
    if r<1:
        Q=np.zeros((n,3));Q[inv]=V;Fq=inv[F];ok=(Fq[:,0]!=Fq[:,1])&(Fq[:,1]!=Fq[:,2])&(Fq[:,0]!=Fq[:,2]);Fq,Fo=Fq[ok],F[ok]
        bpy.ops.wm.read_factory_settings(use_empty=True);m=bpy.data.meshes.new('m');m.from_pydata(Q.tolist(),[],Fq.tolist());uv=m.uv_layers.new(name='u');m.update()
        if len(m.polygons)==len(Fq):
            uv.data.foreach_set('uv',U[Fo].reshape(-1).astype(np.float32));o=bpy.data.objects.new('o',m);bpy.context.scene.collection.objects.link(o);d=o.modifiers.new('d','DECIMATE');d.ratio=r;d.use_collapse_triangulate=True;d.delimit={'UV'};e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
            nv=np.empty(len(e.vertices)*3,np.float32);e.vertices.foreach_get('co',nv);nv=nv.reshape(-1,3).astype(float);nf=np.empty(len(e.polygons)*3,np.int32);e.polygons.foreach_get('vertices',nf);nf=nf.reshape(-1,3);nu=np.empty(len(e.uv_layers[0].data)*2,np.float32);e.uv_layers[0].data.foreach_get('uv',nu);nu=nu.reshape(-1,3,2)
            from scipy.spatial import cKDTree;_,k=cKDTree(V).query(nv);w=W[k];cle=np.concatenate([nf.reshape(-1,1).astype(float),np.round(nu.reshape(-1,2),4)],1);uq,i0,iv=np.unique(cle,axis=0,return_index=True,return_inverse=True);vi=uq[:,0].astype(int);V,W,U,F=nv[vi],w[vi],nu.reshape(-1,2)[i0],iv.reshape(-1,3);_,inv=np.unique(np.round(V,5),axis=0,return_inverse=True);inv=inv.ravel();n=inv.max()+1
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros((n,3))
    for i in range(3): np.add.at(N,inv[F[:,i]],fn)
    N=N[inv];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;return V,F,U,W,N
G=np.random.default_rng(1);R_=[]
for i in range(56): z=(i+.5)/56;a=i*2.399963;r=np.sqrt(1-z*z);R_.append((r*np.cos(a),r*np.sin(a),z))
R_=np.array(R_)
def niveau(mult):
    L=[]
    for p in P:
        r=ratio(p['nom'])*mult
        if mult<.5 and p['nom'].startswith(('rivet','boucle')) : 
            if p['nom'].startswith('rivet'): continue
        if mult<.5 and p['nom'].startswith(('tete','gant','doigts','oeil')): r=.35 if not p['nom'].startswith('oeil') else .3
        L.append((p,)+allege(p,min(1,r)))
    return L
def ecrit(L,arb):
    Vs,Fs,Us,Ws,Ns,Ms,Os=[],[],[],[],[],[],[];n=0
    for p,V,F,U,W,N in L:
        x,y,w,h=A['pos'][p['rect']];u=np.stack([(x+np.clip(U[:,0],0,1)*w)/S,(y+np.clip(U[:,1],0,1)*h)/S],1);Vs.append(V);Fs.append(F+n);Us.append(u);Ws.append(W);Ns.append(N);Ms.append(np.full(len(V),p['mat']));n+=len(V)
    V,F,U,W,N,M=[np.concatenate(q) for q in(Vs,Fs,Us,Ws,Ns,Ms)];O=np.zeros(len(V))
    for i in range(len(V)):
        z=N[i];x=np.cross(z,(0,1,0) if abs(z[1])<.9 else (1,0,0));x/=np.linalg.norm(x)+1e-9;y=np.cross(z,x);o=V[i]+z*.0035;s=0
        for d in R_[:: 1 if len(V)>30000 else 1]@np.stack([x,y,z]):
            q=arb.ray_cast(Vector(o),Vector(d),.32)
            s+=1 if q[0] is None else min(1,(q[3]/.32))**.8*.75
        O[i]=s/len(R_)
    O=np.clip(O*1.12,0,1);print('occlusion',round(time.time()-t0),O.mean().round(3),flush=True)
    I=np.argsort(-W,1)[:,:3];w=np.take_along_axis(W,I,1);w/=w.sum(1,keepdims=True);n=len(V);b=np.zeros((n,16),np.uint8) # normale 3+ao, uv 2x16, os 3+matière, poids 3+0
    b[:,:3]=(np.round(N*127).astype(np.int8)).view(np.uint8);b[:,3]=np.round(O*127).astype(np.int8).view(np.uint8);b[:,4:8]=np.round(U*65535).astype(np.uint16).view(np.uint8).reshape(-1,4);b[:,8:11]=I;b[:,11]=M;q=np.round(w*255);q[:,0]+=255-q.sum(1);b[:,12:15]=q
    pos=np.round(V*16000).astype(np.int16);F=ordre(F,n);return pos.tobytes()+(b''if n%2==0 else bytes(2))+b.tobytes()+F.astype(np.uint32).tobytes(),n,F.size
def ordre(F,n): return F
if __name__=='__main__':
    X=[]
    for p in P: X.append((p['V'],tri(np.asarray(p['F']))))
    v=np.concatenate([a for a,_ in X]);o=np.cumsum([0]+[len(a) for a,_ in X]);f=np.concatenate([b+k for (_,b),k in zip(X,o)]);arb=BVHTree.FromPolygons(v.tolist(),f.tolist())
    # le corps sous les vêtements ferme les trous
    out=[];tete=[]
    for m in(1.,.30):
        d,n,ni=ecrit(niveau(m),arb);tete.append(dict(n=n,ni=ni,o=sum(map(len,out))));out.append(d);print('niveau',m,'points',n,'triangles',ni//3,flush=True)
    h=json.dumps(tete).encode();h+=b' '*(-len(h)%4);open('tmp/heros.bin','wb').write(struct.pack('<II',len(h),1)+h+b''.join(out));import os;print(os.path.getsize('tmp/heros.bin'))
