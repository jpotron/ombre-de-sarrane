"""outils communs : géométrie, étoffe simulée par Blender, poids d'os"""
import numpy as np, bpy, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
C=np.load('tmp/corps.npz');CV,CF,CP=C['V'],C['F'],C['P']
BN=dict(hip=0,spi=1,che=2,nec=3,hea=4,clL=5,uaL=6,faL=7,haL=8,clR=9,uaR=10,faR=11,haR=12,thL=13,shL=14,foL=15,thR=16,shR=17,foR=18,ca1=19,ca2=20)
B2=lambda V:np.stack([V[...,0],-V[...,2],V[...,1]],-1)   # jeu -> Blender
J2=lambda V:np.stack([V[...,0],V[...,2],-V[...,1]],-1)
def lisse(a,b,x): x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def tri(F):
    F=np.asarray(F)
    return F if F.shape[1]==3 else np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
def arbre(*obj):
    v,f,n=[],[],0
    for V,F in obj: v.append(np.asarray(V,float));f.append(tri(F)+n);n+=len(V)
    return BVHTree.FromPolygons(np.concatenate(v).tolist(),np.concatenate(f).tolist())
def normales(V,F):
    F=tri(F);n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for i in range(3): np.add.at(N,F[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def grille(nu,nv,boucle=False): # faces d'une grille [nv][nu] ; boucle : u se referme
    F=[]
    for j in range(nv-1):
        for i in range(nu-(0 if boucle else 1)):
            a=j*nu+i;b=j*nu+(i+1)%nu;F.append([a,b,b+nu,a+nu])
    return np.array(F)
def poids_corps(P,arb=None,garde=None): # poids d'os du corps au point le plus proche
    arb=arb or arbre((CV,CF));T=tri(CF);W=np.zeros((len(P),21))
    for i,p in enumerate(P):
        q,n,f,d=arb.find_nearest(p);t=T[f];a,b,c=CV[t];q=np.array(q);v0,v1,v2=b-a,c-a,q-a;d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1;de=d00*d11-d01*d01+1e-18;v=(d11*d20-d01*d21)/de;w=(d00*d21-d01*d20)/de
        W[i]=CP[t].T@np.clip([1-v-w,v,w],0,1)
    if garde is not None:
        m=np.zeros(21);m[[BN[g] for g in garde]]=1;W*=m;v=W.sum(1)<.02
        if v.any(): # rien d'autorisé tout près : on prend le point du corps le plus proche parmi les os permis
            from scipy.spatial import cKDTree
            k=np.nonzero((CP*m).sum(1)>.5)[0];_,i=cKDTree(CV[k]).query(np.asarray(P)[v]);W[v]=CP[k[i]]*m
    return W/np.maximum(W.sum(1,keepdims=True),1e-9)
def lisse_mesh(V,F,n,k=.5,fixe=None):
    E=set()
    for f in F:
        for a,b in zip(f,np.roll(f,-1)): E.add((min(a,b),max(a,b)))
    E=np.array(list(E));V=V.copy();c=np.zeros(len(V));np.add.at(c,E[:,0],1);np.add.at(c,E[:,1],1)
    for _ in range(n):
        S=np.zeros_like(V);np.add.at(S,E[:,0],V[E[:,1]]);np.add.at(S,E[:,1],V[E[:,0]]);D=(S/np.maximum(c,1)[:,None]-V)*k
        if fixe is not None: D[fixe]=0
        V+=D
    return V
def etoffe(V,F,pin,colliders,images=60,ep=.004,raid=(15,15,5),flex=.5,masse=.3,retrait=0.,auto=False,cible=None,qual=6,amort=5,press=0.,vent=None,friction=8,cls=.004,grav=1.):
    """simule un tissu ; pin : 0 libre à 1 tenu ; cible : positions finales des points tenus (ils y vont pendant le premier tiers)"""
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.gravity=(0,0,-9.81*grav);sc.frame_start=1;sc.frame_end=images+1
    for i,(cv,cf) in enumerate(colliders):
        m=bpy.data.meshes.new('c');m.from_pydata(B2(np.asarray(cv)).tolist(),[],np.asarray(cf).tolist());m.update();o=bpy.data.objects.new('c',m);sc.collection.objects.link(o);o.modifiers.new('k','COLLISION');k=o.collision;k.thickness_outer=ep;k.thickness_inner=.02;k.cloth_friction=friction;k.use_culling=False
    m=bpy.data.meshes.new('t');m.from_pydata(B2(np.asarray(V)).tolist(),[],[list(map(int,f)) for f in F]);m.update();o=bpy.data.objects.new('t',m);sc.collection.objects.link(o)
    if cible is not None:
        o.shape_key_add(name='b');k=o.shape_key_add(name='c');T=B2(np.asarray(cible))
        for i in range(len(T)): k.data[i].co=T[i]
        k.value=0;k.keyframe_insert('value',frame=1);k.value=1;k.keyframe_insert('value',frame=max(2,images//3))
    g=o.vertex_groups.new(name='p');pin=np.asarray(pin,float)
    for i in np.nonzero(pin>0)[0]: g.add([int(i)],float(min(1,pin[i])),'REPLACE')
    c=o.modifiers.new('t','CLOTH');s=c.settings;s.quality=qual;s.mass=masse;s.tension_stiffness=raid[0];s.compression_stiffness=raid[1];s.shear_stiffness=raid[2];s.bending_stiffness=flex;s.tension_damping=s.compression_damping=s.shear_damping=amort;s.bending_damping=.5;s.air_damping=1.;s.vertex_group_mass='p';s.pin_stiffness=1.;s.shrink_min=retrait
    if press: s.use_pressure=True;s.uniform_pressure_force=press
    if cible is not None: s.use_dynamic_mesh=False
    q=c.collision_settings;q.use_collision=True;q.distance_min=ep;q.collision_quality=3;q.use_self_collision=auto;q.self_distance_min=cls;c.point_cache.frame_start=1;c.point_cache.frame_end=images+1
    if vent is not None:
        w=bpy.data.objects.new('w',None);sc.collection.objects.link(w);bpy.context.view_layer.objects.active=w;bpy.context.view_layer.update()
        w.rotation_euler=Vector((vent[0],-vent[2],vent[1])).to_track_quat('Z','Y').to_euler()
        with bpy.context.temp_override(object=w,active_object=w): bpy.ops.object.forcefield_toggle()
        w.field.type='WIND';w.field.strength=float(np.linalg.norm(vent))*100;w.field.noise=1.5;w.field.seed=3
    for f in range(1,images+2): sc.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();out=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',out);return J2(out.reshape(-1,3).astype(float))
