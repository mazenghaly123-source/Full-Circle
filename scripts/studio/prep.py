# stitches and the wear beside them, read from the models' own textures
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
W=os.environ.get('STUDIO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.studio'))+'/'; os.makedirs(W+'maps',exist_ok=True); os.chdir(W+'obj')
from glb import load; import numpy as np, cv2
def base(f,k):
    j,acc,img=load(f'glb/{f}.glb')
    for M in j['materials']:
        if k in M['name']: return np.asarray(img(M['pbrMetallicRoughness']['baseColorTexture']['index']).convert('RGB'),np.float32)/255
def save(n,m): cv2.imwrite(W+f'maps/{n}.png',(np.clip(m,0,1)*255).astype(np.uint8))
for f,n,lo,hi,boxes in (('pants58','baggy',.012,.05,[(.10,.505,.43,.70),(0,.66,.17,1.)]),('pants84','skinny',.008,.03,[(.155,.525,.44,.605),(0,.63,.26,.76),(.05,.60,.25,.72)])):
    a=base(f,'Denim'); v=(a[...,0]+a[...,2])/2-a[...,1]; m=np.clip((v-lo)/(hi-lo),0,1); h,w=m.shape
    # the print is left out
    big=cv2.morphologyEx((m>.4).astype(np.uint8),cv2.MORPH_OPEN,np.ones((4,4),np.uint8)); big=cv2.dilate(big,np.ones((9,9),np.uint8)); m[big>0]=0
    for x0,y0,x1,y1 in boxes: m[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]=0
    m=cv2.resize(m,(2048,2048),interpolation=cv2.INTER_CUBIC); save(n+'-stitch',m*1.2); b=cv2.GaussianBlur((m>.3).astype(np.float32),(0,0),10); save(n+'-wear',b/np.percentile(b[b>.02],92))
a=base('shirt38','Denim'); l=a.mean(-1); ok=l>.02; med=np.median(l[ok]); m=np.clip((l/med-1.35)/.5,0,1); er=cv2.erode(ok.astype(np.uint8),np.ones((3,3),np.uint8)); print('jacket',med,m.mean()); save('jacket-stitch',cv2.resize(m,(2048,2048),interpolation=cv2.INTER_CUBIC)); b=cv2.GaussianBlur((m>.3).astype(np.float32),(0,0),4); save('jacket-wear',cv2.resize(b/np.percentile(b[b>.02],90),(2048,2048)))
i=np.concatenate([cv2.resize(cv2.imread(W+f'maps/{n}.png'),(660,660)) for n in('baggy-stitch','baggy-wear','skinny-stitch','jacket-stitch')],1); cv2.imwrite(W+'maps.jpg',np.clip(i.astype(float)*1.6,0,255).astype(np.uint8))
# where a print covered the stitching, it is sewn again along the pattern's own edges
def edges(f,k,cm_per_unit,d0,box,size=2048,dash=(.55,.4)):
    j,acc,img=load(f'glb/{f}.glb'); m=np.zeros((size,size),np.uint8); s=[]
    for q in j['meshes']:
        for p in q['primitives']:
            if k not in j['materials'][p['material']]['name']: continue
            uv=acc(p['attributes']['TEXCOORD_0']); P=acc(p['attributes']['POSITION']); t=acc(p['indices']).reshape(-1,3); a=np.linalg.norm(P[t[:,0]]-P[t[:,1]],axis=1); b=np.linalg.norm(uv[t[:,0]]-uv[t[:,1]],axis=1); s.append(np.median(a[b>1e-6]/b[b>1e-6])); T=(uv[t]*size).round().astype(np.int32)
            for tr in T: cv2.fillConvexPoly(m,tr,1)
    cm=s[0]*cm_per_unit/size; d=cv2.distanceTransform(m,cv2.DIST_L2,5)*cm; o=np.zeros((size,size),np.float32)
    for c in cv2.findContours((d>d0).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)[0]:
        c=c[:,0].astype(float); 
        if len(c)<40: continue
        l=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]*cm; on=(l%(sum(dash)))<dash[0]
        for i in range(len(c)-1):
            if on[i]: cv2.line(o,tuple(int(v) for v in c[i]),tuple(int(v) for v in c[i+1]),1.,3,cv2.LINE_AA)
    r=np.zeros_like(o); x0,y0,x1,y1=[int(v*size) for v in box]; r[y0:y1,x0:x1]=o[y0:y1,x0:x1]; print(f,'cm per pixel',round(cm,4)); return r
def mirror(m,h):
    x0,y0,x1,y1=[int(v*h) for v in(.815,.525,.905,.625)]; c2=int(2*.7428*h); m[y0:y1,c2-x1:c2-x0]=m[y0:y1,x0:x1][:,::-1]; return m
for f,n,box in (('pants58','baggy',(.05,.505,.45,.71)),('pants84','skinny',(.05,.50,.47,.67))):
    m=cv2.imread(W+f'maps/{n}-stitch.png',0).astype(np.float32)/255; h=m.shape[0]; x0,y0,x1,y1=[int(v*h) for v in box]; m[y0:y1,x0:x1]=0; m=np.maximum(m,edges(f,'Denim',1.,.55,box)); m=mirror(m,h) if n=='skinny' else m; save(n+'-stitch',m); b=cv2.GaussianBlur((m>.3).astype(np.float32),(0,0),10); save(n+'-wear',b/np.percentile(b[b>.02],92))
i=np.concatenate([cv2.resize(cv2.imread(W+f'maps/{n}.png'),(900,900),interpolation=cv2.INTER_AREA) for n in('baggy-stitch','skinny-stitch')],1); cv2.imwrite(W+'maps.jpg',np.clip(i.astype(float)*2.5,0,255).astype(np.uint8))

# the maker's stitches are drawn big, like a toy's: each is sewn again as fine thread, 3 to the centimetre
def fine(n,cm2048,size=4096):
    m=cv2.imread(W+f'maps/{n}-stitch.png',0); k=size/2048; cm=cm2048/k; c,l,st,ce=cv2.connectedComponentsWithStats((m>70).astype(np.uint8),connectivity=8); C=[];Tn=[]
    ys,xs=np.nonzero(l); lab=l[ys,xs]; o=np.argsort(lab,kind='stable'); ys,xs,lab=ys[o],xs[o],lab[o]; b=np.r_[0,np.nonzero(np.diff(lab))[0]+1,len(lab)]
    for i in range(len(b)-1):
        p=np.stack([xs[b[i]:b[i+1]],ys[b[i]:b[i+1]]],1).astype(float)
        if len(p)<4: continue
        q=p-p.mean(0); w,v=np.linalg.eigh(q.T@q/len(q)); L=np.sqrt(w[1]*12); 
        # a joined run is cut into pieces
        if L>16:
            t=q@v[:,1]; e=np.linspace(t.min(),t.max(),int(L/8)+1)
            for a,z in zip(e[:-1],e[1:]):
                s_=p[(t>=a)&(t<=z)]
                if len(s_)>1: C.append(s_.mean(0)); Tn.append(v[:,1])
        else: C.append(p.mean(0)); Tn.append(v[:,1])
    C=np.array(C); from scipy.spatial import cKDTree; tr=cKDTree(C); d,j=tr.query(C,k=7); o=np.zeros((size,size),np.float32); done=set()
    for i in range(len(C)):
        # its neighbour each way along the row
        best={1:None,-1:None}
        for dd,jj in zip(d[i][1:],j[i][1:]):
            if dd>30 or dd<1: continue
            u=(C[jj]-C[i])/dd; 
            for sg in(1,-1):
                if (u@Tn[i])*sg>(.72 if dd<14 else .94) and best[sg] is None: best[sg]=jj
        for jj in best.values():
            if jj is None or (min(i,jj),max(i,jj)) in done: continue
            done.add((min(i,jj),max(i,jj))); a,z=C[i]*k,C[jj]*k; L=np.linalg.norm(z-a)*cm; nn=max(1,round(L/.36))
            for r in range(nn): p0=a+(z-a)*(r+.14)/nn; p1=a+(z-a)*(r+.86)/nn; cv2.line(o,tuple(np.round(p0*16).astype(int).tolist()),tuple(np.round(p1*16).astype(int).tolist()),1.,2,cv2.LINE_AA,4)
    save(n+'-stitch',o); b_=cv2.GaussianBlur(cv2.resize((o>.3).astype(np.float32),(2048,2048),interpolation=cv2.INTER_AREA),(0,0),5.5); save(n+'-wear',b_/np.percentile(b_[b_>.02],92)); print(n,len(C),len(done))
fine('baggy',.0887); fine('skinny',.0889)
# the fronts, where a print hid the stitching: sewn again along the panels' own edges, twice at the pocket's mouth
def fronts(f,n,cm2048,size=4096):
    j,acc,img=load(f'glb/{f}.glb'); m=np.zeros((size,size),np.uint8); cm=cm2048/2; o=cv2.imread(W+f'maps/{n}-stitch.png',0).astype(np.float32)/255
    for q in j['meshes']:
        for p in q['primitives']:
            if 'Denim' not in j['materials'][p['material']]['name']: continue
            uv=acc(p['attributes']['TEXCOORD_0']); T=np.round(uv[acc(p['indices']).reshape(-1,3)]*size).astype(np.int32)
            for t in T: cv2.fillConvexPoly(m,t,1)
    _,l=cv2.connectedComponents(m); part=lambda x,y: (l==l[int(y*size),int(x*size)]).astype(np.uint8); x0,y0,x1,y1=[int(v*size) for v in (.05,.497,.48,.752)]; o[y0:y1,x0:x1]=0
    def sew(piece,d,where):
        for c in cv2.findContours((cv2.distanceTransform(piece,cv2.DIST_L2,5)*cm>d).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
            c=c[:,0].astype(float); c=np.stack([np.convolve(np.r_[c[-12:,i],c[:,i],c[:12,i]],np.ones(25)/25,'valid') for i in (0,1)],1); e=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]*cm
            at=lambda v: np.array([np.interp(v,e,c[:,0]),np.interp(v,e,c[:,1])])
            for k in range(int(e[-1]/.36)):
                a,z=at(k*.36),at(k*.36+.26)
                if where(*(a/size)): cv2.line(o,tuple(np.round(a*16).astype(int).tolist()),tuple(np.round(z*16).astype(int).tolist()),1.,2,cv2.LINE_AA,4)
    L,R=part(.18,.4),part(.35,.4)
    for q,side in ((L,lambda x: x<.2),(R,lambda x: x>.335)): sew(q,.6,lambda x,y: .497<y<.6235); sew(q,1.2,lambda x,y: side(x) and .553<y<.6235)
    sew(part(.216,.7),.5,lambda x,y: True)
    cv2.imwrite(W+f'maps/{n}-stitch.png',(o*255).astype(np.uint8)); b_=cv2.GaussianBlur(cv2.resize((o>.3).astype(np.float32),(2048,2048),interpolation=cv2.INTER_AREA),(0,0),5.5); save(n+'-wear',b_/np.percentile(b_[b_>.02],92))
fronts('pants58','baggy',.0887); fronts('pants84','skinny',.0889)
a=base('shirt38','Denim'); l=a.mean(-1); m=np.clip((l/.157-1.2)/.5,0,1); sc=2048/m.shape[0]; b=cv2.GaussianBlur((m>.08).astype(np.float32),(0,0),7/sc); save('jacket-wear',cv2.resize(b/np.percentile(b[b>.02],90),(2048,2048)))
i=np.concatenate([cv2.imread(W+f'maps/{n}.png')[2100:2900,2300:3300] for n in('baggy-stitch','skinny-stitch')],1); cv2.imwrite(W+'maps.jpg',i)
