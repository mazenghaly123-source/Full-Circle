# A ready-made garment on a turntable: python3 turn.py <id> [frames] [spp] [only i,j]
# Each photo is kept as its light, its shine, its wear and its parts, so the page can dye it.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from mats import *
from mathutils.bvhtree import BVHTree; from mathutils.kdtree import KDTree
from PIL import Image as PI
A_MAPS=A+'maps/'; W,H=720,864; FOV=24.; DIST=5.2; TALL=2.02; WIDE=1.62
def attr(o,n,v): a=o.data.attributes.get(n) or o.data.attributes.new(n,'FLOAT','POINT'); a.data.foreach_set('value',np.asarray(v,np.float32).ravel())
def tex_px(o,name=None):
    """the model's own colour, as pixels"""
    for m in o.data.materials:
        for x in m.node_tree.nodes:
            if x.type=='TEX_IMAGE' and x.image and any(l.to_socket.name=='Base Color' for l in x.outputs[0].links): i=x.image; p=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(p); return p.reshape(i.size[1],i.size[0],4)
def own(o):
    """the model's own images: colour, metal and roughness, relief"""
    r={}
    for m in o.data.materials:
        for x in m.node_tree.nodes:
            if x.type!='TEX_IMAGE' or not x.image: continue
            q=[x]; seen=set()
            while q:
                n=q.pop()
                for ou in n.outputs:
                    for l in ou.links:
                        if l.to_node.type=='BSDF_PRINCIPLED': r.setdefault({'Base Color':'base','Metallic':'mr','Roughness':'mr','Normal':'nor'}.get(l.to_socket.name,l.to_socket.name),x.image)
                        elif l.to_node.name not in seen: seen.add(l.to_node.name); q.append(l.to_node)
    return r
def faces_uv(o):
    me=o.data; n=len(me.loops); uv=np.empty(n*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); s=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_start',s); vi=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',vi); uv=uv.reshape(-1,2); P=verts(o); return uv[s],uv[s+1],uv[s+2],P[vi[s]],P[vi[s+1]],P[vi[s+2]]
def cut(o,keep):
    """drop faces"""
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b,geom=[b.faces[i] for i in np.where(~keep)[0]],context='FACES'); b.to_mesh(o.data); b.free()
class G:
    def __init__(s,name): s.m,s.t,s.b=new(name); s.L=s.t.links; s.aov={}
    def n(s,k,**p):
        x=s.t.nodes.new(k); [setattr(x,a,v) for a,v in p.items()]; return x
    def math(s,op,a,b=None,c=None,clamp=False):
        x=s.n('ShaderNodeMath',operation=op,use_clamp=clamp)
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,(int,float,np.floating,np.integer)): x.inputs[i].default_value=float(v)
            else: s.L.new(v,x.inputs[i])
        return x.outputs[0]
    def out(s,name,sock,kind='value'):
        a=s.n('ShaderNodeOutputAOV'); a.aov_name=name; s.L.new(sock,a.inputs[1 if kind=='value' else 0])
def cloth(name,o,c,cls=(0,0,0)):
    """c: scan, tile (cm), cm (scene units in one centimetre), uv (the pattern's own layout), weave (how much of the scan's colour), bump, relief (the model's own), shade (the model's own colour as shading)"""
    g=G(name); t=g.t; L=g.L; I=own(o); scan=c['scan']; tile=c.get('tile',27.); cm=c['cm']; box=not c.get('uv')
    if box: co=g.n('ShaderNodeTexCoord'); mp=g.n('ShaderNodeMapping'); k=1/(tile*cm); mp.inputs['Scale'].default_value=(k,k,k); L.new(co.outputs['Object'],mp.inputs['Vector'])
    else: co=g.n('ShaderNodeUVMap'); mp=g.n('ShaderNodeMapping'); k=uv_scale(o)/cm/tile; mp.inputs['Scale'].default_value=(k,k,k); L.new(co.outputs[0],mp.inputs['Vector'])
    def scn(sfx):
        f=next((P+f'{scan}_{sfx}.{e}' for e in('jpg','png') if os.path.exists(P+f'{scan}_{sfx}.{e}')),None)
        if not f: return None
        x=g.n('ShaderNodeTexImage'); x.image=img(f,True); x.projection='BOX' if box else 'FLAT'; x.projection_blend=.25; L.new(mp.outputs[0],x.inputs['Vector']); return x
    # the weave's own light and dark, round one half
    d=scn('Diffuse'); bw=g.n('ShaderNodeRGBToBW'); L.new(d.outputs[0],bw.inputs[0]); px=np.asarray(PI.open(P+f'{scan}_Diffuse.jpg').convert('RGB').resize((256,256)),np.float32)/255; mean=float((px@np.array([.2126,.7152,.0722])).mean()); w=c.get('weave',.6)
    al=g.math('MULTIPLY',g.math('POWER',g.math('DIVIDE',bw.outputs[0],mean),w),.5)
    if I.get('base') and c.get('shade'):
        x=g.n('ShaderNodeTexImage'); x.image=I['base']; b2=g.n('ShaderNodeRGBToBW'); L.new(x.outputs[0],b2.inputs[0]); q=tex_px(o); u=faces_uv(o); a=(u[0]+u[1]+u[2])/3; h,wd=q.shape[:2]; v=q[np.clip((a[:,1]*h).astype(int),0,h-1),np.clip((a[:,0]*wd).astype(int),0,wd-1),:3]@np.array([.2126,.7152,.0722]); med=float(np.median(v)); print('own shade',name,round(med,3))
        al=g.math('MULTIPLY',al,g.math('MINIMUM',g.math('MAXIMUM',g.math('POWER',g.math('DIVIDE',b2.outputs[0],med),c['shade']),.55),1.35))
    if c.get('fade'):
        w_=g.n('ShaderNodeTexImage'); w_.image=img(P+'denmin_fabric_02_Diffuse.jpg',True); w_.projection='BOX' if box else 'FLAT'; w_.projection_blend=.25; mw=g.n('ShaderNodeMapping'); kw=(1/cm if box else uv_scale(o)/cm)/c.get('wash',24.); mw.inputs['Scale'].default_value=(kw,kw,kw); mw.inputs['Location'].default_value=(.37,.11,.23); L.new(co.outputs['Object'] if box else co.outputs[0],mw.inputs['Vector']); L.new(mw.outputs[0],w_.inputs['Vector'])
        wb=g.n('ShaderNodeRGBToBW'); L.new(w_.outputs[0],wb.inputs[0]); q_=np.asarray(PI.open(P+'denmin_fabric_02_Diffuse.jpg').convert('RGB').resize((256,256)),np.float32)/255; wv=g.math('MINIMUM',g.math('DIVIDE',wb.outputs[0],float((q_@np.array([.2126,.7152,.0722])).mean())),2.2); al=g.math('MULTIPLY',al,g.math('POWER',wv,c.get('slub',.34)))
    cc=g.n('ShaderNodeCombineColor'); [L.new(al,cc.inputs[i]) for i in range(3)]; L.new(cc.outputs[0],g.b.inputs['Base Color'])
    met=trim=sec=None
    def own_img(p,nc=True):
        x=g.n('ShaderNodeTexImage'); x.image=bpy.data.images.load(p,check_existing=True) if isinstance(p,str) else p
        if nc: x.image.colorspace_settings.name='Non-Color'
        return x
    if c.get('stitch'): trim=own_img(A_MAPS+c['stitch']+'-stitch.png').outputs[0]
    if c.get('masks'): met,trim,sec=c['masks'](g,I,cm,own_img)
    g.b.inputs['Roughness'].default_value=c.get('rough',.82); g.b.inputs['Specular IOR Level'].default_value=c.get('spec',.3); g.b.inputs['Sheen Weight'].default_value=c.get('sheen',.0); g.b.inputs['Sheen Roughness'].default_value=.45; g.b.inputs['Metallic'].default_value=0
    N=None
    if I.get('nor') and c.get('relief',1.): x=g.n('ShaderNodeTexImage'); x.image=I['nor']; x.image.colorspace_settings.name='Non-Color'; n=g.n('ShaderNodeNormalMap'); n.inputs['Strength'].default_value=c.get('relief',1.); L.new(x.outputs[0],n.inputs['Color']); N=n.outputs[0]
    h=scn('Displacement') or d; bp=g.n('ShaderNodeBump'); bp.inputs['Strength'].default_value=c.get('bump',.5); bp.inputs['Distance'].default_value=c.get('deep',.05)*cm; L.new(h.outputs[0],bp.inputs['Height']); 
    if N: L.new(N,bp.inputs['Normal'])
    L.new(bp.outputs[0],g.b.inputs['Normal'])
    if c.get('fade'):
        a=g.n('ShaderNodeAttribute',attribute_name='fade'); f=a.outputs['Fac']; b_=g.n('ShaderNodeAttribute',attribute_name='seam'); se=b_.outputs['Fac']; oc=g.n('ShaderNodeTexCoord')
        def nz(size,detail,rough=.6): n=g.n('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1/(size*cm); n.inputs['Detail'].default_value=detail; n.inputs['Roughness'].default_value=rough; L.new(oc.outputs['Object'],n.inputs['Vector']); return n.outputs[0]
        if c.get('stitch'): se=g.math('MAXIMUM',se,own_img(A_MAPS+c['stitch']+'-wear.png').outputs[0])
        # a seam puckers, and only its ridges wear pale
        rope=g.math('DIVIDE',g.math('SUBTRACT',nz(.75,1.),.40),.26,clamp=True); f=g.math('MAXIMUM',g.math('MULTIPLY',f,g.math('ADD',.45,nz(5.,5.,.7))),g.math('MULTIPLY',g.math('MULTIPLY',se,c.get('seam',.62)),g.math('ADD',.22,g.math('MULTIPLY',rope,.78))))
        # the indigo itself is a worn pair's: a photo of one, by its light and dark
        g.out('fade',g.math('ADD',g.math('MULTIPLY',f,g.math('ADD',.3,g.math('MULTIPLY',wv,.7))),g.math('MULTIPLY',g.math('SUBTRACT',wv,1.),c.get('mark',.16)),clamp=True))
    cl_=g.n('ShaderNodeTexNoise'); cl_.inputs['Scale'].default_value=1/(6.5*cm); cl_.inputs['Detail'].default_value=10.; cl_.inputs['Roughness'].default_value=.74; cl_.inputs['Distortion'].default_value=.35; oc2=g.n('ShaderNodeTexCoord'); L.new(oc2.outputs['Object'],cl_.inputs['Vector']); g.out('mott',g.math('DIVIDE',g.math('SUBTRACT',cl_.outputs[0],.25),.5,clamp=True))
    if met: L.new(met,g.b.inputs['Metallic']); mx=g.n('ShaderNodeMix',data_type='FLOAT'); L.new(met,mx.inputs[0]); mx.inputs[2].default_value=c.get('rough',.82); mx.inputs[3].default_value=.32; L.new(mx.outputs[0],g.b.inputs['Roughness']); ax=g.math('ADD',g.math('MULTIPLY',al,g.math('SUBTRACT',1.,met)),g.math('MULTIPLY',met,.9)); [L.new(ax,cc.inputs[i]) for i in range(3)]
    if met or trim or sec:
        mk=g.n('ShaderNodeCombineColor')
        for i,v in enumerate((met,trim,sec)):
            if v is not None: L.new(v,mk.inputs[i])
            else: mk.inputs[i].default_value=cls[i]
        g.out('mask',mk.outputs[0],'color')
    else: mk=g.n('ShaderNodeRGB'); mk.outputs[0].default_value=(*cls,1); g.out('mask',mk.outputs[0],'color')
    return g
def solid(name,cls,rough=.5,metal=0.,spec=.5,al=.5):
    g=G(name); g.b.inputs['Base Color'].default_value=(al if not metal else .9,)*3+(1,); g.b.inputs['Metallic'].default_value=metal; g.b.inputs['Roughness'].default_value=rough; g.b.inputs['Specular IOR Level'].default_value=spec; mk=g.n('ShaderNodeRGB'); mk.outputs[0].default_value=(*cls,1); g.out('mask',mk.outputs[0],'color'); return g.m
METAL,TRIM,SECOND=(1,0,0),(0,1,0),(0,0,1)
ZO=0.
def fit(P,edge=13):
    """what is nearer looks bigger: how much smaller and higher a piece must be to stay inside its photo on every side"""
    P=P[np.random.default_rng(1).permutation(len(P))[:40000]]; t=math.radians(88.7); fl=1/math.tan(math.radians(FOV/2)); s_,z=1.,0.
    for _ in range(8):
        E=[]
        for i in range(24):
            a=-2*math.pi*i/24; Q=P*s_; x=Q[:,0]*math.cos(a)-Q[:,1]*math.sin(a); y=Q[:,0]*math.sin(a)+Q[:,1]*math.cos(a)+DIST; v=Q[:,2]+z-.12; yc=y*math.cos(t)+v*math.sin(t); d=y*math.sin(t)-v*math.cos(t); X=W/2+fl*x/d*H/2; Y=H/2-fl*yc/d*H/2; E.append((X.min(),X.max(),Y.min(),Y.max()))
        E=np.array(E); x0,x1,y0,y1=E[:,0].min(),E[:,1].max(),E[:,2].min(),E[:,3].max(); z+=((y0+y1)/2-H/2)/(fl*H/2/DIST); s_*=min(1.,(H-2*edge)/(y1-y0),(W-2*edge)/(x1-x0))
    return s_,z
def setup(cid,c,frames,spp):
    clear(); obs=load(A+c['src']); bake(obs); obs=[o for o in bpy.context.scene.objects if o.type=='MESH']
    kind={}
    for o in obs:
        key=o.name+'|'+'|'.join(m.name for m in o.data.materials if m); k=next((k for s,k in c.get('parts',[]) if s in key),'cloth'); kind[o.name]=k
        if k=='drop': bpy.data.objects.remove(o)
    obs=[o for o in bpy.context.scene.objects if o.type=='MESH']
    if c.get('clean'): c['clean']({o.name:o for o in obs},kind); obs=[o for o in bpy.context.scene.objects if o.type=='MESH']
    lo,hi=bounds([o for o in obs if kind[o.name]=='cloth']); e=hi-lo; ce=(lo+hi)/2; k=min(TALL*c.get('fill',1.)/e[2],WIDE*c.get('fill',1.)/e[0]); global ZO; ZO=0.
    if c.get('fit'): s_,ZO=fit((np.concatenate([verts(o) for o in obs])-ce)*k); k*=s_; print('  fit',round(s_,3),round(ZO,3))
    M=Matrix.Translation((0,0,ZO))@Matrix.Scale(k,4)@Matrix.Translation(-Vector(ce.tolist()))
    if c.get('turn'): M=Matrix.Rotation(math.radians(c['turn']),4,'Z')@M
    piv=bpy.data.objects.new('piv',None); bpy.context.scene.collection.objects.link(piv)
    for o in obs: o.data.transform(M); o.parent=piv
    cm=TALL*c.get('fill',1.)/c['tall'] if TALL/e[2]<=WIDE/e[0] else k*e[2]/c['tall']; cm=k*e[2]/c['tall']; c['cm']=cm; print(cid,'size',e.round(2),'one cm',round(cm,4))
    cl=[o for o in obs if kind[o.name]=='cloth']
    if c.get('fade'): c['fade'](cl,[o for o in obs if kind[o.name]=='thread'],cm)
    mats={}
    for o in obs:
        k_=kind[o.name]
        if k_ in('cloth','second'):
            m=cloth('c_'+o.name,o,{**c,**c.get(k_,{})},SECOND if k_=='second' else (0,0,0)).m
        else:
            if k_ not in mats: mats[k_]={'metal':lambda: solid('metal',METAL,c.get('mrough',.32),1.),'trim':lambda: solid('trim',TRIM,.75,0,.3),'thread':lambda: solid('thread',TRIM if c.get('contrast') else (0,0,0),.7,0,.3,.56),'button':lambda: solid('button',TRIM,.25,0,.5)}[k_]()
            m=mats[k_]
        dress(o,m)
    s=studio(res=(W,H),spp=spp,fov=FOV,dist=DIST); s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.08; s.cycles.adaptive_min_samples=3; s.cycles.use_light_tree=False; s.cycles.sampling_pattern='TABULATED_SOBOL'; s.cycles.max_bounces=3; s.cycles.diffuse_bounces=2; s.cycles.glossy_bounces=1; rig=bpy.data.objects.new('rig',None); s.collection.objects.link(rig)
    # the camera and its lights walk round the piece: nothing in the piece moves, so it is built once
    for o in s.objects:
        if o.type in('CAMERA','LIGHT'): o.parent=rig
    return s,rig,obs,kind,cm
def compositor(s,out):
    vl=s.view_layers[0]; s.cycles.use_denoising=False; s.render.use_persistent_data=False
    for n,t in(('mask','COLOR'),('fade','VALUE'),('mott','VALUE')): v=vl.aovs.add(); v.name=n; v.type=t
    for p in('diffuse_direct','diffuse_indirect','diffuse_color','glossy_direct','glossy_indirect','glossy_color'): setattr(vl,'use_pass_'+p,True)
    vl.cycles.denoising_store_passes=True; g=bpy.data.node_groups.new('c','CompositorNodeTree'); s.compositing_node_group=g; L=g.links; O=g.nodes.new('CompositorNodeRLayers').outputs
    def vm(op,a,b): n=g.nodes.new('ShaderNodeVectorMath'); n.operation=op; L.new(a,n.inputs[0]); L.new(b,n.inputs[1]); return n.outputs[0]
    def dn(x): n=g.nodes.new('CompositorNodeDenoise'); L.new(x,n.inputs['Image']); L.new(O['Denoising Normal'],n.inputs['Normal']); n.inputs['Prefilter'].default_value='Fast'; n.inputs['Quality'].default_value='Balanced'; return n.outputs[0]
    D=vm('ADD',O['Diffuse Direct'],O['Diffuse Indirect']); S=vm('MULTIPLY',vm('ADD',O['Glossy Direct'],O['Glossy Indirect']),O['Glossy Color'])
    fo=g.nodes.new('CompositorNodeOutputFile'); fo.directory=out; fo.format.media_type='MULTI_LAYER_IMAGE'; fo.format.color_depth='16'
    for n,x in(('D',dn(D)),('S',dn(S)),('C',O['Diffuse Color']),('M',O['mask']),('A',O['Alpha']),('F',O['fade']),('N',O['mott'])): fo.file_output_items.new('FLOAT' if n in 'AFN' else 'RGBA',n); L.new(x,fo.inputs[n])
    return fo
def read(f):
    import OpenEXR
    r={}
    for p in OpenEXR.File(f).parts:
        for k,v in p.channels.items(): r[k.split('.')[0]]=np.asarray(v.pixels,np.float32)
    return r
def mosaic(q):
    """light, outline / trim, shine (half height) / metal, second cloth, wear, clouds (half size). Every plane but
    the outline holds the cloth's own value up to the edge and a little past it: the page cuts it out itself."""
    from scipy.ndimage import distance_transform_edt as edt
    lum=lambda a: a[...,:3].mean(-1) if a.ndim==3 else a
    A_=np.clip(lum(q['A']),0,1); ok=A_>.6; d,ix=edt(~ok,return_indices=True); a1=np.maximum(A_,.02); near=d<9
    st=lambda x: np.where(near,(x/a1)[ix[0],ix[1]],0)
    C=st(lum(q['C'])); D=st(lum(q['D']))*C/.5; S=st(lum(q['S'])); enc=lambda x,m: (np.clip(x/m,0,1)**(1/2.2)*255+.5).astype(np.uint8); lin=lambda x: (np.clip(x,0,1)*255+.5).astype(np.uint8); w2,h2=W//2,H//2
    half=lambda x,s: np.asarray(PI.fromarray(x).resize(s,PI.BOX)); g=np.zeros((H*2,W*2),np.uint8); M=[st(q['M'][...,i]) for i in range(3)]
    g[:H,:W]=enc(D,2.); g[:H,W:]=lin(A_); g[H:H+h2,:W]=half(lin(M[1]),(W,h2)); g[H:H+h2,W:]=half(enc(S,1.),(W,h2))
    for i,x in enumerate((M[0],M[2],st(lum(q['F'])),st(lum(q['N'])))): g[H+h2:,i*w2:(i+1)*w2]=half(lin(x),(w2,h2))
    return g
COLS,ROWS=7,4
def logo_grid(spec,cl,others,cm,frames,cam,s):
    """where a logo lies on the cloth, seen from every side it can be seen from: spec = (azimuth, x, height, width) in
    centimetres from the piece's middle. For each frame: how far it faces us, which of its points show, and where they are"""
    from bpy_extras.object_utils import world_to_camera_view as wcv
    tree=lambda o: BVHTree.FromPolygons([Vector(p) for p in verts(o).tolist()],[tuple(p.vertices) for p in o.data.polygons]); T=[tree(o) for o in cl]; cam0=cam.matrix_world.translation.copy(); out={}
    for n,(az,x,z,w,*r) in spec.items():
        a=math.radians(az); f=Vector((math.sin(a),-math.cos(a),0)); rt=Vector((math.cos(a),math.sin(a),0)); up=Vector((0,0,1)); rot=math.radians(r[0]) if r else 0; top=None
        if n in('Sleeve','Side leg'):
            # the middle of what is nearest from the side: the arm, or the leg
            X=np.arange(-24,24.1,.5); dd=[]
            for p in X: hh=[b.ray_cast(f*3+rt*(p*cm)+up*(z*cm+ZO),-f) for b in T]; dd.append(max([h[0].dot(f)/cm for h in hh if h[0] is not None],default=-99.))
            dd=np.array(dd); k=int(dd.argmax()); lo_=hi_=k
            while lo_>0 and dd[lo_-1]>dd[k]-5: lo_-=1
            while hi_<len(X)-1 and dd[hi_+1]>dd[k]-5: hi_+=1
            x=float(X[lo_]+X[hi_])/2+(x if n=='Sleeve' else 0); print('  ',n,'at',round(x,1),'width',X[hi_]-X[lo_])
        def uv(i,j,dx=0): u=(i/(COLS-1)-.5)*w*1.08; v=(.5-j/(ROWS-1))*w*.54; return x+dx+u*math.cos(rot)-v*math.sin(rot),z+u*math.sin(rot)+v*math.cos(rot)
        for dx in (0,1.2,-1.2,2.4,-2.4,4,-4,6,-6,9,-9) if n!='Label' else (0,):
            pts=[]
            for j in range(ROWS):
                for i in range(COLS):
                    p,q=uv(i,j,dx); best=None
                    for b in T:
                        h=b.ray_cast(f*3+rt*(p*cm)+up*(q*cm+ZO),-f)
                        if h[0] is not None and (best is None or h[3]<best[3]): best=h
                    pts.append(best)
            # on cloth, and not across a gap
            d=[p[0].dot(f) for p in pts if p]; good=sum(1 for q in d if q>max(d)-7*cm) if d else 0
            if top is None or good>top[0]+1: top=(good,dx,pts)
            if good==len(pts): break
        good,dx,pts=top
        if dx: print('  moved',n,dx,good)
        if not good: print('  no place for',n); continue
        # a point that falls through a hole takes its neighbour's depth
        have=[j for j,q in enumerate(pts) if q]
        for i,p in enumerate(pts):
            if p is None: j=min(have,key=lambda j: (j%COLS-i%COLS)**2+(j//COLS-i//COLS)**2); q=pts[j]; g,h=uv(i%COLS,i//COLS,dx); pts[i]=(rt*(g*cm)+up*(h*cm+ZO)+f*(q[0].dot(f)),q[1],0,0)
        P_=[p[0] for p in pts]; N_=[p[1]*(1 if p[1].dot(f)>0 else -1) for p in pts]; fr={}
        for i,k in enumerate(frames):
            R=Matrix.Rotation(math.radians(k),4,'Z'); C=R.inverted()@cam0; face=sum(nn.normalized().dot((C-p).normalized()) for p,nn in zip(P_,N_))/len(P_)
            if face<.1: continue
            q=[]; vis=''
            for p in P_:
                c_=wcv(s,cam,R@p); q+=[round(c_.x*W),round((1-c_.y)*H)]; d=(p-C); L=d.length; hid=False
                for b in T+others:
                    h=b.ray_cast(C,d/L)
                    if h[0] is not None and h[3]<L-1.4*cm: hid=True; break
                vis+='0' if hid else '1'
            if '1' in vis: fr[i]=[round(face,2),vis,*q]
        out[n]=fr
    return out
if __name__=='__main__':
    from garments import GARMENTS
    cid=sys.argv[1]; nf=int(sys.argv[2]) if len(sys.argv)>2 else 24; spp=int(sys.argv[3]) if len(sys.argv)>3 else 12; only=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None
    c=dict(GARMENTS[cid]); t0=time.time(); angles=[-360*i/nf for i in range(nf)]; s,rig,obs,kind,cm=setup(cid,c,angles,spp); D_=A+f'spin/{cid}/'; os.makedirs(D_,exist_ok=True); bpy.context.view_layer.update()
    if spp==0:
        # only the logos' places
        cl=[o for o in obs if kind[o.name] in('cloth','second')]; oth=[BVHTree.FromPolygons([Vector(p) for p in verts(o).tolist()],[tuple(p.vertices) for p in o.data.polygons]) for o in obs if kind[o.name] in('trim','metal') ]; J=dict(w=W,h=H,n=nf,c=COLS,r=ROWS,at=logo_grid(c.get('logos',{}),cl,[],cm,angles,s.camera,s)); json.dump(J,open(D_+'places.json','w'),separators=(',',':'))
        from bpy_extras.object_utils import world_to_camera_view as wcv
        P=np.concatenate([verts(o) for o in obs]); P=P[np.random.default_rng(1).permutation(len(P))[:60000]]; cam=s.camera; M=np.array(cam.matrix_world.inverted()); fl=1/math.tan(math.radians(FOV/2)); np.savez(D_+'pts.npz',P=P,M=M,fl=fl); print('PLACES',cid,{k:len(v) for k,v in J['at'].items()},os.path.getsize(D_+'places.json')//1024,'KB'); sys.exit()
    fo=compositor(s,D_); print(cid,'ready',round(time.time()-t0,1),flush=True)
    for i,a in enumerate(angles):
        if only is not None and i not in only: continue
        rig.rotation_euler=(0,0,math.radians(-a)); fo.file_name=f'f{i:02d}'; t=time.time(); bpy.ops.render.render(write_still=False); f=D_+f'f{i:02d}.exr'; t1=time.time(); PI.fromarray(mosaic(read(f)),'L').save(D_+f'{i:02d}.png'); os.remove(f); print('FRAME',cid,i,round(t1-t,1),round(time.time()-t1,1),flush=True)
    print('DONE',cid,round(time.time()-t0,1),flush=True)
