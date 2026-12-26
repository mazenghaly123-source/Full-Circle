from scene import *
P=A+'poly/'
def new(n):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED'); return m,t,b
def fabric(n,scan,tile,o,colour=None,rough=None,sheen=.0,bump=1.,rot=0.,tint=None,sat=1.,val=1.):
    """a scanned cloth laid on the pattern at its real size: tile is the scan's width in centimetres"""
    m,t,b=new(n); L=t.links; k=uv_scale(o)/tile; uv=t.nodes.new('ShaderNodeUVMap'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(k,k,k); mp.inputs['Rotation'].default_value=(0,0,math.radians(rot)); L.new(uv.outputs[0],mp.inputs['Vector'])
    def tex(sfx,nc): 
        f=next((P+f'{scan}_{sfx}.{e}' for e in('jpg','png') if os.path.exists(P+f'{scan}_{sfx}.{e}')),None)
        if not f: return None
        x=t.nodes.new('ShaderNodeTexImage'); x.image=img(f,nc); L.new(mp.outputs[0],x.inputs['Vector']); return x
    d=tex('Diffuse',False); hs=t.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=sat; hs.inputs['Value'].default_value=val; L.new(d.outputs[0],hs.inputs['Color']); L.new(hs.outputs[0],b.inputs['Base Color'])
    r=tex('Rough',True)
    if r and rough is None: L.new(r.outputs[0],b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value=rough or .85
    nm=tex('nor_gl',True)
    if nm: q=t.nodes.new('ShaderNodeNormalMap'); q.inputs['Strength'].default_value=bump; L.new(nm.outputs[0],q.inputs['Color']); L.new(q.outputs[0],b.inputs['Normal'])
    b.inputs['Specular IOR Level'].default_value=.25; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.4
    return m
def flat(n,col,rough=.6,metal=0.,spec=.4):
    m,t,b=new(n); b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Specular IOR Level'].default_value=spec; return m
def dress(o,m): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index',np.zeros(len(o.data.polygons),np.int32))
