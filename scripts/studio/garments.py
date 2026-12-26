# The ready-made garments: what each part is, its cloth, and where a logo goes.
# Free models: Sketchfab's CC BY 4.0 (credited on the site) and Mint's CC0; the fabrics are Poly Haven's scans (CC0).
import numpy as np
from scipy.spatial import cKDTree
def T(): import turn; return turn
def raised(o,cm,r=2.2):
    """how far the cloth stands above what is round it, in centimetres: the top of a fold"""
    t=T(); P_=t.verts(o)/cm; N=np.empty(len(P_)*3,np.float32); o.data.vertices.foreach_get('normal',N); N=N.reshape(-1,3); _,v=np.unique(np.floor(P_/.45).astype(np.int64)@np.array([1,4001,16008001]),return_inverse=True); v=v.ravel(); w=np.bincount(v); C=np.stack([np.bincount(v,P_[:,i])/w for i in range(3)],1); M=np.stack([np.bincount(v,N[:,i]) for i in range(3)],1); M/=np.linalg.norm(M,axis=1,keepdims=True)+1e-9
    tr=cKDTree(C); d,j=tr.query(C,k=60,distance_upper_bound=r); ok=(j<len(C)); j=np.where(ok,j,0); ok&=np.einsum('ijk,ik->ij',M[j],M)>.25; n=ok.sum(1).clip(1); h=np.einsum('ik,ik->i',C-(C[j]*ok[...,None]).sum(1)/n[:,None],M); h=np.where(n>8,h,0); h=(h[j]*ok).sum(1)/n*.5+h*.5; return h[v]
def denim_fade(cl,thread,cm):
    """where denim wears pale: beside its seams, on the thighs, the knees and the seat, along the creases at the hip and the top of every fold"""
    t=T(); tr=cKDTree(np.concatenate([t.verts(o)[::7] for o in thread])) if thread else None
    top=max(t.verts(o)[:,2].max() for o in cl)/cm; bot=min(t.verts(o)[:,2].min() for o in cl)/cm; legs=top-bot>90
    for o in cl:
        P=t.verts(o); d=tr.query(P)[0]/cm if tr else np.full(len(P),9.); x,y,z=P.T/cm; g=lambda v,m,s: np.exp(-((v-m)/s)**2); ax=np.abs(x); front=y<0; h=top-z
        t.attr(o,'seam',np.exp(-(d/.55)**2)); fold=np.clip((raised(o,cm)-.03)/.2,0,1)
        if legs:
            f=np.where(front,.72*g(ax,9.5,5.2)*np.clip((h-22)/18,0,1)*np.clip((84-h)/34,0,1),.5*g(ax,9.5,6.5)*g(h,17,9))
            # the creases sitting leaves at the hip: a fan from the crotch
            cx,cz=ax-2.2,h-25.; rr=np.hypot(cx,cz); th=np.degrees(np.arctan2(-cz,cx)); wh=sum(a_*np.exp(-((th-m-1.5*np.sin(rr*.9+m)-2.4*np.sign(x)*np.cos(m*1.7))/w_)**2) for m,w_,a_ in((-9,3.2,.6),(5,3.,.8),(18,2.8,1.),(31,2.6,.8),(44,2.4,.5)))*np.clip((rr-4)/4,0,1)*np.clip((17-rr)/6,0,1)*front
            f=np.maximum(f,.44*wh)+.1*wh
        else: f=np.where(front,.4*g(ax,13,7)*g(top-z,30,15),.45*g(ax,0,16)*g(top-z,28,14))
        t.attr(o,'fade',np.clip(f+fold*(.2+.5*f),0,1))
LEG={'Left thigh':(0,9.5,14,9.5),'Side leg':(78,0,-6,6.5),'Hem':(0,10.5,-46,7),'Back pocket':(180,9.3,40.6,7.2),'Label':(180,11.3,51.4,7.6)}
SHORT={'Left thigh':(0,10,-4,9),'Side leg':(78,0,-6,6.5),'Hem':(0,11,-17,7),'Back pocket':(180,10,8,8),'Label':(180,0,19,5.5)}
TOP={'Left chest':(0,9.5,13,9.5),'Centre chest':(0,0,11,27),'Back':(180,0,10,30),'Sleeve':(76,0,6,7.),'Hem':(0,14,-26,7),'Label':(0,0,30,5.5)}
def lab(d,*at): return {**d,'Label':at}
def off(d,**k): return {n:tuple(v[:1])+tuple(a+b for a,b in zip(v[1:],k.get(n.split()[0].lower(),(0,0,0)))) for n,v in d.items()}
def ramp(g,v,lo,hi): return g.math('DIVIDE',g.math('SUBTRACT',v,lo),hi-lo,clamp=True)
def bw(g,x): n=g.n('ShaderNodeRGBToBW'); g.L.new(x.outputs[0],n.inputs[0]); return n.outputs[0]
def mint(trim=None,second=None,top=None):
    """a model with one image of its colours and one of its metal"""
    def f(g,I,cm,own_img):
        sp=g.n('ShaderNodeSeparateColor'); g.L.new(own_img(I['mr']).outputs[0],sp.inputs[0]); met=ramp(g,sp.outputs[2],.35,.6); b=own_img(I['base'],False); oc=g.n('ShaderNodeTexCoord'); xyz=g.n('ShaderNodeSeparateXYZ'); g.L.new(oc.outputs['Object'],xyz.inputs[0]); at=[g.math('DIVIDE',xyz.outputs[i],cm) for i in range(3)]
        if top is not None: met=g.math('MULTIPLY',met,g.math('LESS_THAN',at[2],top))
        return met,(trim(g,b,at,met) if trim else None),(second(g,b,at,met) if second else None)
    return f
def neck_off(lum,z0,r=13.):
    """a model shown on a dummy: its white neck is taken away"""
    def f(N,kind):
        t=T()
        for o in N.values():
            q=t.tex_px(o); u=t.faces_uv(o); a=(u[0]+u[1]+u[2])/3; c=(u[3]+u[4]+u[5])/3; h,w=q.shape[:2]; l=q[np.clip((a[:,1]*h).astype(int),0,h-1),np.clip((a[:,0]*w).astype(int),0,w-1),:3]; P=t.verts(o); top=P[:,2].max(); H=top-P[:,2].min(); zz=(c[:,2]-P[:,2].min())/H; mid=(P[:,1].min()+P[:,1].max())/2; bad=(l.min(1)>lum)&(zz>z0)&(np.hypot(c[:,0],c[:,1]-mid)<r/75*H); print('  neck',bad.sum()); t.cut(o,~bad)
    return f
def dummy_off(rule):
    """a model shown on a dummy: its white neck is taken away; rule(x, y, height 0-1, brightness) says which faces"""
    def f(N,kind):
        t=T()
        for o in N.values():
            q=t.tex_px(o); u=t.faces_uv(o); a=(u[0]+u[1]+u[2])/3; c=(u[3]+u[4]+u[5])/3; h,w=q.shape[:2]; l=q[np.clip((a[:,1]*h).astype(int),0,h-1),np.clip((a[:,0]*w).astype(int),0,w-1),:3].min(1); P=t.verts(o); H=P[:,2].max()-P[:,2].min(); bad=rule(c[:,0],c[:,1],(c[:,2]-P[:,2].min())/H,l); print('  neck',bad.sum()); t.cut(o,~bad)
    return f
def level_off(z0,sx,y0,y1):
    """a dummy's neck cut off straight, at a height, inside the collar only"""
    def f(N,kind):
        import bpy,bmesh; t=T()
        for o in N.values():
            P=t.verts(o); lo,H=P[:,2].min(),P[:,2].max()-P[:,2].min(); z=lo+z0*H; b=bmesh.new(); b.from_mesh(o.data); inside=lambda f_: (lambda c: abs(c.x)<sx and y0<c.y<y1)(f_.calc_center_median()); F=[f_ for f_ in b.faces if inside(f_) and max(v.co.z for v in f_.verts)>z]; g_=list({v for f_ in F for v in f_.verts})+list({e for f_ in F for e in f_.edges})+F
            bmesh.ops.bisect_plane(b,geom=g_,plane_co=(0,0,z),plane_no=(0,0,1)); kill=[f_ for f_ in b.faces if f_.calc_center_median().z>z+1e-5 and (inside(f_) or f_.calc_center_median().z>lo+.97*H)]; print('  neck',len(kill)); bmesh.ops.delete(b,geom=kill,context='FACES'); b.to_mesh(o.data); b.free()
    return f
def badge_off(at,r):
    """a maker's round badge pressed into the cloth: the cloth under it is drawn level again, in its shape and in its relief"""
    def f(N,kind):
        import cv2; t=T(); at_=np.array(at)
        for o in N.values():
            P=t.verts(o); d=np.hypot(P[:,0]-at_[0],P[:,2]-at_[2]); same=np.abs(P[:,1]-at_[1])<r*1.4; ring=same&(d>r*1.02)&(d<r*1.45); hole=same&(d<=r*1.02)
            if hole.sum()<4 or ring.sum()<12: continue
            q=lambda p: np.stack([np.ones(len(p)),p[:,0]-at_[0],p[:,2]-at_[2],(p[:,0]-at_[0])**2,(p[:,2]-at_[2])**2,(p[:,0]-at_[0])*(p[:,2]-at_[2])],1); k=np.linalg.lstsq(q(P[ring]),P[ring][:,1],rcond=None)[0]; y=q(P[hole])@k; w=np.clip((r*1.02-d[hole])/(r*.16),0,1); P[hole,1]=P[hole,1]*(1-w)+y*w; t.setv(o,P); an=o.data.attributes.get('custom_normal'); an and o.data.attributes.remove(an); o.data.shade_smooth(); print('  level',o.name,int(hole.sum()),bool(an))
            u=t.faces_uv(o); c=(u[3]+u[4]+u[5])/3; near=(np.hypot(c[:,0]-at_[0],c[:,2]-at_[2])<r*1.05)&(np.abs(c[:,1]-at_[1])<r*1.4); I=t.own(o).get('nor')
            if not I or not near.any(): continue
            I.colorspace_settings.name='Non-Color'; w_,h=I.size; p=np.empty(w_*h*4,np.float32); I.pixels.foreach_get(p); p=p.reshape(h,w_,4); m=np.zeros((h,w_),np.uint8)
            for tr in np.stack([u[0],u[1],u[2]],1)[near]: cv2.fillConvexPoly(m,np.round(tr*[w_,h]).astype(np.int32),1)
            k_=cv2.GaussianBlur(cv2.dilate(m,np.ones((5,5),np.uint8)).astype(np.float32),(0,0),5)[...,None]; p[...,:3]=p[...,:3]*(1-k_)+np.array([.5,.5,1.],np.float32)*k_; I.pixels.foreach_set(p.ravel()); I.update(); I.pack()
    return f
def arcs_off(N,kind):
    """the pocket's double arc is a known brand's mark: it is unpicked"""
    import bpy,bmesh; t=T(); import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc
    for n,o in N.items():
        if kind[n]!='thread': continue
        P=t.verts(o); e=np.empty(len(o.data.edges)*2,np.int32); o.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2); _,c=cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(P),len(P))),directed=False); k=c.max()+1; w=np.bincount(c); m=np.stack([np.bincount(c,P[:,i])/w for i in range(3)],1); lo=np.full((k,3),1e9); hi=-lo; np.minimum.at(lo,c,P); np.maximum.at(hi,c,P); s=hi-lo
        bad=(m[:,1]>5)&(m[:,2]>103.8)&(m[:,2]<106.3)&(((m[:,0]>-13.1)&(m[:,0]<-3.6))|((m[:,0]>4.9)&(m[:,0]<13.85)))&((s[:,0]>s[:,2]*.75)|((m[:,0]>-12.8)&(m[:,0]<-5.2))|((m[:,0]>6.8)&(m[:,0]<13.4)))
        kv=~bad[c]; s_=np.empty(len(o.data.polygons),np.int32); o.data.polygons.foreach_get('loop_start',s_); vi=np.empty(len(o.data.loops),np.int32); o.data.loops.foreach_get('vertex_index',vi); t.cut(o,kv[vi[s_]]); print('  unpicked',n,int(bad.sum()))
def legs(profile,rise=27.):
    """the same jeans in another leg: each leg made wider or narrower down its length, from its inside seam out"""
    def f(N,kind):
        t=T(); cl=[o for n,o in N.items() if kind[n] in('cloth','second')]; P=np.concatenate([t.verts(o) for o in cl]); top,bot=P[:,2].max(),P[:,2].min(); k=(top-bot)/108.; zb=np.linspace(bot,top,72); dz=zb[1]-zb[0]; h=lambda z: (top-z)/k; tb={}
        for sg in(1,-1):
            Q=P[P[:,0]*sg>0]; xi=[];cy=[]
            for z in zb: q=Q[np.abs(Q[:,2]-z)<dz]; xi.append(np.min(q[:,0]*sg) if len(q) else np.nan); cy.append((q[:,1].min()+q[:,1].max())/2 if len(q) else np.nan)
            xi,cy=[np.interp(zb,zb[~np.isnan(v)],np.array(v)[~np.isnan(v)]) for v in(xi,cy)]; xi=np.convolve(np.pad(xi,3,'edge'),np.ones(7)/7,'valid'); cy=np.convolve(np.pad(cy,3,'edge'),np.ones(7)/7,'valid'); tb[sg]=(xi,cy)
        hh,ss=zip(*profile)
        for o in N.values():
            P=t.verts(o); s=np.interp(h(P[:,2]),hh,ss); w=np.clip((h(P[:,2])-rise*.45)/(rise*.55),0,1); s=1+(s-1)*w*w*(3-2*w)
            for sg in(1,-1): m=P[:,0]*sg>0; xi=np.interp(P[m,2],zb,tb[sg][0]); cy=np.interp(P[m,2],zb,tb[sg][1]); P[m,0]=sg*(xi+(P[m,0]*sg-xi)*s[m]); P[m,1]=cy+(P[m,1]-cy)*(1+(s[m]-1)*.8)
            t.setv(o,P); an=o.data.attributes.get('custom_normal'); an and o.data.attributes.remove(an); o.data.shade_smooth()
    return f
def seq(*F):
    def f(N,kind):
        import bpy
        for g_ in F: g_({n:o for n,o in N.items() if o.name in bpy.data.objects},kind)
    return f
D4=dict(uv=True,scan='denim_fabric_04',tile=27.3,weave=1.7,bump=.7,deep=.06,spec=.2,rough=.85,contrast=True,fade=denim_fade)
FLEECE=dict(scan='jogging_melange',tile=27.3,weave=.5,bump=.35,deep=.05,spec=.18,rough=.92,sheen=.12)
JERSEY=dict(scan='cotton_jersey',tile=26.4,weave=.5,bump=.3,deep=.03,spec=.2,rough=.88,sheen=.05)
PIQUE=dict(scan='waffle_pique_cotton',tile=14.,weave=.5,bump=.35,deep=.03,spec=.2,rough=.88)
POPLIN=dict(scan='stretch_poplin',tile=29.,weave=.6,bump=.25,deep=.02,spec=.28,rough=.8)
TWILL=dict(scan='terlenka',tile=26.6,weave=.8,bump=.4,deep=.04,spec=.25,rough=.82)
NYLON=dict(scan='bi_stretch',tile=26.4,weave=.3,bump=.25,deep=.02,spec=.5,rough=.42)
S,M='obj/glb/','mint/glb/'
L29=dict(D4,src=S+'pants29.glb',tall=108.,relief=0,parts=[('label','drop'),('Material2557','drop'),('Material2441','thread'),('BTN','metal')])
GARMENTS={
 'jeans-straight': dict(L29,clean=arcs_off,logos=LEG),
 'jeans-slim': dict(L29,clean=seq(arcs_off,legs([(15,1),(30,.95),(58,.86),(108,.8)])),logos=off(LEG,left=(-.6,0,-.6),hem=(-1,0,-1))),
 'jeans-tapered': dict(L29,clean=seq(arcs_off,legs([(20,1),(34,1.08),(60,.96),(108,.72)])),logos=off(LEG,hem=(-1.5,0,-1.2))),
 'jeans-bootcut': dict(L29,clean=seq(arcs_off,legs([(20,1),(40,.96),(60,.92),(82,1.06),(108,1.3)])),logos=off(LEG,hem=(1,0,1))),
 'jeans-flare': dict(L29,fit=1,clean=seq(arcs_off,legs([(20,1),(40,.95),(58,.92),(76,1.12),(108,1.72)])),logos=off(LEG,hem=(3,0,2))),
 'jeans-wide': dict(L29,fit=1,clean=seq(arcs_off,legs([(20,1),(34,1.16),(60,1.38),(108,1.52)])),logos=off(LEG,left=(1,0,1),hem=(3,0,2))),
 'jeans-baggy': dict(D4,src=S+'pants58.glb',tall=113.5,relief=.8,stitch='baggy',parts=[('Material6799','metal')],logos=off(lab(LEG,180,11,54.2,7.6),left=(1,0,0),back=(.5,2.2,0))),
 'jeans-skinny': dict(D4,src=S+'pants84.glb',tall=106.5,relief=.8,stitch='skinny',parts=[('Material6799','metal')],logos=off(lab(LEG,180,10,50.7,7.),left=(-1,0,-1))),
 'denimjacket': dict(D4,src=S+'shirt38.glb',tall=68.6,relief=.6,stitch='jacket',parts=[('Material1041664','metal')],logos=off(lab(TOP,0,-2.4,28.2,5.),left=(-.6,-1,-2))),
 'hoodie': dict(FLEECE,fit=1,src=S+'hoodie5.glb',tall=101.,relief=0,parts=[('Rib_wide','second'),('Material125269','drop'),('BTN','metal'),('Material25014','metal'),('Holes','metal'),('Straps','trim')],logos=off(lab(TOP,0,0,25.4,5.),left=(0,-10,0),centre=(0,-14,-1),back=(0,-11,0),sleeve=(0,-8,0),hem=(-4,-21.8,-.5))),
 'ziphoodie': dict(FLEECE,fit=1,src=M+'zip-up-hoodie.glb',tall=74.,relief=1.,clean=dummy_off(lambda x,y,z,l: (l>.5)&(z>.8)&(y>-.205)|(z>.975)),masks=mint(trim=lambda g,b,at,m: g.math('MULTIPLY',ramp(g,bw(g,b),.25,.5),g.math('SUBTRACT',1.,m))),logos=off(lab(TOP,0,.4,31.6,5.),left=(3.6,-1,-1.2),back=(0,-7,0))),
 'sweatshirt': dict(FLEECE,src=M+'crewneck-sweatshirt.glb',tall=68.,relief=1.,shade=1.,logos=off(lab(TOP,0,0,31.3,4.8),centre=(0,-3,0))),
 'tee': dict(JERSEY,src=S+'tee2.glb',tall=72.,relief=0,logos=off(lab(TOP,0,0,33.7,4.4),sleeve=(0,8.5,-.6))),
 'polo': dict(PIQUE,src=S+'tee102.glb',tall=73.,relief=.3,parts=[('PT_FABRIC','drop'),('Material519893','button'),('Material2','thread')],logos=off(lab(TOP,0,0,31.2,5.2),sleeve=(0,8.5,-.6))),
 'tank': dict(JERSEY,fit=1,src=S+'tee28.glb',tall=70.,relief=0,logos=off(lab(TOP,0,-1.6,26.8,4.4),centre=(0,-4,-2),left=(0,-4,-1),back=(0,-2,-2))),
 'shirt': dict(POPLIN,src=S+'shirt30.glb',tall=78.,relief=0,parts=[('Material6','button')],logos=lab(TOP,0,.3,36.6,4.6)),
 'shirt-pockets': dict(POPLIN,fit=1,src=S+'shirt64.glb',tall=76.,relief=.8,parts=[('Material3985','button')],logos=lab(TOP,0,-.9,33.8,4.4)),
 'sweatpants': dict(FLEECE,src=S+'pants10.glb',tall=98.,relief=1.,logos=off(lab(LEG,180,0,46.6,5.5),back=(0,-7,0),hem=(0,9,0))),
 'shorts': dict(FLEECE,src=S+'shorts71.glb',tall=44.,relief=.6,shade=.7,parts=[('LACET','trim'),('BOUTON','metal'),('Material.001','metal')],logos=off(SHORT,back=(.8,-2.6,-1))),
 'trousers': dict(TWILL,src=S+'pants22.glb',tall=104.,relief=0,parts=[('Material3839','button'),('Material3835','cloth'),('Default','cloth'),('Material3847','cloth'),('Material','thread')],logos=lab(LEG,180,0,49.6,5.5)),
 'cargo-four': dict(TWILL,fit=1,src=S+'pants16.glb',tall=106.,relief=1.,shade=.8,parts=[('Torus','metal')],logos=off(lab(LEG,180,0,50.6,5.5),hem=(0,8.5,0),side=(0,7.5,0))),
 'cargo-two': dict(TWILL,src=M+'black-cargo-pants.glb',tall=106.,relief=1.,shade=.6,masks=mint(),logos=lab(LEG,180,0,50.6,5.5)),
 'jacket-varsity': dict(TWILL,src=M+'varsity-letterman-jacket.glb',tall=70.,relief=1.,masks=mint(top=30.,second=lambda g,b,at,m: g.math('MULTIPLY',ramp(g,bw(g,b),.3,.5),g.math('SUBTRACT',1.,m))),clean=level_off(.944,.17,-.15,.21),logos=off(TOP,hem=(0,5.5,0))),
 'jacket-bomber': dict(NYLON,src=M+'mens-casual-jacket.glb',tall=70.,relief=1.,masks=mint(),logos=lab(TOP,0,0,32.2,4.8)),
 'jacket-windbreaker': dict(NYLON,src=M+'windbreaker-jacket.glb',tall=74.,relief=1.,masks=mint(),logos=off(lab(TOP,0,0,34.4,4.),hem=(-2,6,0))),
 'jacket-coach': dict(NYLON,fit=1,src=M+'blue-denim-jacket.glb',tall=68.,relief=.8,shade=.3,masks=mint(),logos=off(TOP,hem=(-3,4.5,0),left=(0,6.4,-.5))),
 'jacket-puffer': dict(NYLON,fit=1,src=S+'jacket30.glb',tall=76.,relief=1.,clean=badge_off((.1159,-.143,.699),.062),logos=lab(TOP,0,0,34.6,4.4)),
 'jacket-work': dict(TWILL,fit=1,src=M+'blue-denim-jacket.glb',tall=68.,relief=1.,shade=.5,masks=mint(),logos=off(TOP,hem=(-3,4.5,0),left=(0,6.4,-.5))),
}
