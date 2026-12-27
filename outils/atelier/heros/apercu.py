"""aperçu Cycles : apercu(objets, sortie, vues, taille) ; objets = [(V,F,couleur,rugosité,métal[,cls])]"""
import bpy,numpy as np,math
from mathutils import Vector
def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(nom,V,F,lisse=True):
    m=bpy.data.meshes.new(nom);V=np.asarray(V,float);m.from_pydata([(x,-z,y) for x,y,z in V.tolist()],[],[list(map(int,f)) for f in F]);m.update()
    if lisse: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    o=bpy.data.objects.new(nom,m);bpy.context.scene.collection.objects.link(o);return o
def mat(nom,c,r=.7,me=0.):
    m=bpy.data.materials.new(nom);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=me;return m
VUES=dict(face=((0,1.0,0),0,.03,3.1,.62),trois=((0,1.05,0),.6,.05,3.1,.62),dos=((0,1.0,0),math.pi-.4,.08,3.1,.62),cote=((0,1.0,0),math.pi/2,.03,3.1,.62),tete=((0,1.63,.03),.45,.0,.95,.42),visage=((0,1.62,.03),0,.0,.95,.42),nuque=((0,1.6,0),math.pi-.5,.1,1.1,.5),buste=((0,1.36,0),.25,.03,1.9,.5),busteR=((0,1.36,0),-.5,.03,1.9,.5),mainL=((.655,1.06,0),.5,.1,.42,.45),mainR=((-.655,1.06,0),-.5,.1,.42,.45),paumeL=((.655,1.06,0),-1.2,-.2,.42,.45),ceinture=((0,1.0,0),.15,.02,1.3,.5),jambes=((0,.4,0),.4,.05,1.9,.5))
def rendu(sortie,vues,w=420,h=560,ech=20):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=ech;s.cycles.use_denoising=True;s.cycles.max_bounces=3;s.render.resolution_x=w;s.render.resolution_y=h;s.view_settings.view_transform='AgX';s.render.image_settings.file_format='PNG'
    try:s.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception:pass
    if not s.world:
        s.world=bpy.data.worlds.new('w');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.45,.5,.58,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.55
    if 'sol' not in bpy.data.lights:
        for n,e,rx,rz in(('sol',3.4,.9,.75),('contre',2.2,1.1,3.6)):
            l=bpy.data.lights.new(n,'SUN');l.energy=e;l.angle=.12;o=bpy.data.objects.new(n,l);o.rotation_euler=(rx,0,rz);s.collection.objects.link(o)
    c=bpy.data.objects.get('cam') or bpy.data.objects.new('cam',bpy.data.cameras.new('cam'))
    if c.name not in s.collection.objects: s.collection.objects.link(c)
    s.camera=c;from PIL import Image;L=[]
    for i,v in enumerate(vues):
        (x,y,z),az,el,d,f=VUES[v] if isinstance(v,str) else v;t=Vector((x,-z,y));p=t+Vector((math.sin(az)*math.cos(el)*d,-math.cos(az)*math.cos(el)*d,math.sin(el)*d))
        c.location=p;c.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler();c.data.angle=f;s.render.filepath=f'/tmp/v{i}.png';bpy.ops.render.render(write_still=True);L.append(Image.open(f'/tmp/v{i}.png').convert('RGB'))
    n=min(len(L),4);S=Image.new('RGB',(w*n,h*((len(L)+n-1)//n)))
    for i,a in enumerate(L):S.paste(a,((i%n)*w,(i//n)*h))
    S.save(sortie,quality=92)
