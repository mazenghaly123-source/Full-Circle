# One garment on a turntable, photographed: a ready-made model, real fabric scans, a soft studio
import bpy, sys, math, os, time, json
import numpy as np
from mathutils import Vector, Matrix
# the working folder: obj/glb and mint/glb (the models), poly (the fabric scans), maps (prep.py), spin (the photos)
A=os.environ.get('STUDIO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.studio'))+'/'
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def load(path):
    bpy.ops.import_scene.gltf(filepath=path); return [o for o in bpy.context.scene.objects if o.type=='MESH']
def bake(obs):
    """apply every transform, drop the parents"""
    for o in obs: m=o.matrix_world.copy(); o.parent=None; o.data=o.data.copy(); o.data.transform(m); o.matrix_world=Matrix()
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH': bpy.data.objects.remove(o)
def bounds(obs):
    P=np.concatenate([verts(o) for o in obs]); return P.min(0),P.max(0)
def verts(o): a=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def setv(o,P): o.data.vertices.foreach_set('co',np.asarray(P,np.float32).ravel()); o.data.update()
def uv_scale(o):
    """centimetres of cloth in one unit of the pattern's UV"""
    me=o.data; n=len(me.loops); uv=np.empty(n*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); vi=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',vi); P=verts(o)[vi]; s=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_start',s); a=np.linalg.norm(P[s]-P[s+1],axis=1); b=np.linalg.norm(uv[s]-uv[s+1],axis=1); k=b>1e-6; return float(np.median(a[k]/b[k]))
def img(p,nc=False):
    i=bpy.data.images.load(p,check_existing=True); 
    if nc: i.colorspace_settings.name='Non-Color'
    return i
def studio(res=(900,1000),spp=48,fov=24.,dist=5.2,tall=2.0):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.transmission_bounces=2; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x,s.render.resolution_y=res; s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='VERTICAL'; cam.data.angle=math.radians(fov); cam.location=(0,-dist,.12); cam.rotation_euler=(math.radians(90-1.3),0,0)
    def area(n,loc,size,power,col=(1,1,1),to=(0,0,0)):
        l=bpy.data.lights.new(n,'AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=power; l.color=col; o=bpy.data.objects.new(n,l); s.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
    area('key',(-2.6,-2.6,2.4),(1.5,2.2),190,(1,.97,.93)); area('fill',(3.0,-2.6,.6),(2.4,2.6),46,(.95,.97,1)); area('rimL',(-2.2,2.6,1.6),(.7,2.6),110); area('rimR',(2.6,2.2,1.4),(.7,2.6),120); area('top',(0,.2,3.2),(2.2,1.6),50)
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.5,.52,1); w.node_tree.nodes['Background'].inputs[1].default_value=.12
    return s
