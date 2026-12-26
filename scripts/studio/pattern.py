# The real cutting pattern of a garment, from its own flat pieces: pattern.py  -> public/studio/1/pattern/*.svg
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from glb import load; import numpy as np, cv2
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')+'/'+'public/studio/1/pattern/'; os.makedirs(O,exist_ok=True); os.chdir(os.environ.get('STUDIO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.studio'))+'/'+'obj')
S={'jeans':('pants29',('pants_FRONT','beltthing')),'hoodie':('hoodie5',('Knit_Fleece','Rib_wide')),'tee':('tee2',('',)),'jacket':('jacket89',('',)),'shirt':('shirt64',('FABRIC_2',))}
Z=2400; show=[]
for key,(f,mats) in S.items():
    j,acc,img=load(f'glb/{f}.glb'); T=[]; k=[]
    for m in j['meshes']:
        for p in m['primitives']:
            n=j['materials'][p['material']]['name'] if 'material' in p else ''
            if not any(x in n for x in mats) or 'TEXCOORD_0' not in p['attributes']: continue
            uv=acc(p['attributes']['TEXCOORD_0']); P=acc(p['attributes']['POSITION']); t=acc(p['indices']).reshape(-1,3); T.append(uv[t]); a=np.linalg.norm(P[t[:,0]]-P[t[:,1]],axis=1); b=np.linalg.norm(uv[t[:,0]]-uv[t[:,1]],axis=1); k.append(np.median(a[b>1e-6]/b[b>1e-6]))
    T=np.concatenate(T); lo,hi=T.reshape(-1,2).min(0),T.reshape(-1,2).max(0); s=(Z-80)/max(hi-lo); T=(T-lo)*s+40; w,h=[int(v) for v in ((hi-lo)*s+80)]; m=np.zeros((h,w),np.uint8)
    for t in np.round(T).astype(np.int32): cv2.fillConvexPoly(m,t,1)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); C=[c for c in cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(c)>Z*Z*.0006]; print(key,f,(w,h),len(C),'pieces; scale',np.round(k,3))
    # the pieces worth showing
    tall=max(cv2.boundingRect(c)[3] for c in C)
    C=sorted(C,key=cv2.contourArea,reverse=True)[:{'jeans':12,'hoodie':10,'tee':7,'jacket':12,'shirt':10}[key]]; big=cv2.contourArea(C[0]); C=[c for c in C if cv2.contourArea(c)>big*.012 and min(cv2.minAreaRect(c)[1])>tall*.018]
    # laid out on the table: shelves, tallest first
    B=[cv2.boundingRect(c) for c in C]; gap=tall*.05
    if key=='jeans': pos=[(b[0],b[1]) for b in B]; WW,HH=w,h
    else:
        o_=sorted(range(len(C)),key=lambda i: -B[i][3]); area=sum(b[2]*b[3] for b in B); best=None
        for W_ in np.linspace(max(b[2] for b in B)*1.02,area**.5*1.9,40):
            x=y=0; row=0; pos=[None]*len(C); mx=0
            for i in o_:
                if x and x+B[i][2]>W_: x=0; y+=row+gap; row=0
                pos[i]=(x,y); x+=B[i][2]+gap; row=max(row,B[i][3]); mx=max(mx,x-gap)
            H_=y+row; q=max(mx,H_)
            if best is None or q<best[0]: best=(q,pos,mx,H_)
        _,pos,WW,HH=best
    f_=360/max(WW,HH); ox,oy=(400-WW*f_)/2,(400-HH*f_)/2; body=''; lines=''
    for c,b,p in zip(C,B,pos):
        q=cv2.approxPolyDP(c,1.6,True)[:,0].astype(float); e=((q-[b[0],b[1]]+p)*f_+[ox,oy]).round(1); body+='M'+'L'.join(f'{x:g} {y:g}' for x,y in e)+'Z'
        # the stitching line, inside the seam allowance, and the grain
        one=np.zeros((b[3]+8,b[2]+8),np.uint8); cv2.drawContours(one,[c-[b[0]-4,b[1]-4]],-1,1,-1); d=cv2.distanceTransform(one,cv2.DIST_L2,5); al=max(7/f_*.62,6)
        for z in cv2.findContours((d>al).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
            if len(z)<60: continue
            z=cv2.approxPolyDP(z,1.6,True)[:,0].astype(float); g=((z-4+p)*f_+[ox,oy]).round(1); lines+='M'+'L'.join(f'{x:g} {y:g}' for x,y in g)+'Z'
        if b[3]*f_>70 and b[2]*f_>24:
            yy,xx=np.unravel_index(np.argmax(d),d.shape); X=(xx-4+p[0])*f_+ox; Y=(yy-4+p[1])*f_+oy; L=min(34,b[3]*f_*.22); body+=f'M{X:.1f} {Y-L:.1f}V{Y+L:.1f}M{X-3:.1f} {Y-L+5:.1f}L{X:.1f} {Y-L:.1f}L{X+3:.1f} {Y-L+5:.1f}M{X-3:.1f} {Y+L-5:.1f}L{X:.1f} {Y+L:.1f}L{X+3:.1f} {Y+L-5:.1f}'
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" fill="none" stroke="#e8e2d8" stroke-linejoin="round" stroke-linecap="round"><path stroke-width="1.5" d="{body}"/><path stroke-width=".8" stroke-dasharray="4 3" opacity=".55" d="{lines}"/></svg>'
    open(O+key+'.svg','w').write(svg); print('  ',len(C),'pieces kept',len(svg)//1024,'KB')
