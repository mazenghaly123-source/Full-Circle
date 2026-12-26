# The logos and labels, cut out of their photos, to lie on the garment; and the little pictures of the builder's options
from PIL import Image,ImageFilter; import numpy as np, cv2, os, re, glob
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')+'/'+'src/assets/photos/'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')+'/'+'public/studio/1/'; S=os.environ.get('STUDIO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.studio'))+'/'+'canva/src/'; slug=lambda n: re.sub('[^a-z]+','-',n.lower())
ss=lambda x,a,b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def save(rgb,a,path,w,q=86): im=Image.fromarray(np.dstack([np.clip(rgb,0,255),np.clip(a*255,0,255)]).astype(np.uint8),'RGBA'); im=im.resize((w,max(1,round(w*im.height/im.width))),Image.LANCZOS); im.save(path,'WEBP',quality=q,method=6); return im
def clean(a,least=400):
    n,l,st,_=cv2.connectedComponentsWithStats((a>.35).astype(np.uint8),connectivity=8); keep=np.isin(l,[i for i in range(1,n) if st[i,4]>least]); keep=cv2.dilate(keep.astype(np.uint8),np.ones((9,9),np.uint8)); return a*keep
show=[]
for n in ('Embroidery','Screen print','Puff print','DTF print','Heat transfer','Applique','Chenille'):
    i=np.asarray(Image.open(S+f'logo-{slug(n)}.jpg').convert('RGB').resize((2000,1333),Image.LANCZOS),np.float32); L=i@np.array([.299,.587,.114]); mx=i.max(-1); mn=i.min(-1); g=cv2.GaussianBlur
    if n in('Embroidery','Screen print','Puff print','Heat transfer'): a=ss(g(L,(0,0),1.2),92,140)
    elif n=='DTF print': a=ss(g(mx-mn*.6,(0,0),1.6),62,96)
    elif n=='Applique': a=ss(g(mx,(0,0),1.4),104,140)
    else: a=np.maximum(ss(g(L,(0,0),2),88,126),ss(g(i[...,2]-i[...,0],(0,0),2),22,40)); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    if n!='Chenille': a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    a=clean(a,2500); y,x=np.nonzero(a>.5); m=26; x0,x1,y0,y1=max(0,x.min()-m),min(i.shape[1],x.max()+m),max(0,y.min()-m),min(i.shape[0],y.max()+m); i=i[y0:y1,x0:x1]; a=a[y0:y1,x0:x1]
    # what stands off the cloth throws a little shadow on it
    sh={'Puff print':.55,'Chenille':.6,'Applique':.45,'Embroidery':.38}.get(n,0)
    rgb=i
    if sh: s=g(np.roll(a,(9,7),(0,1)),(0,0),7)*sh; o=a+s*(1-a); rgb=i*(a/np.maximum(o,1e-4))[...,None]; a=o
    im=save(rgb,a,O+f'logo/{slug(n)}.webp',560); show.append((n,im)); print(n,im.size,os.path.getsize(O+f'logo/{slug(n)}.webp')//1024,'KB')
# the brand's labels
def rrect(w,h,b,r): m=np.zeros((h,w),np.float32); x0,y0,x1,y1=b; cv2.rectangle(m,(x0+r,y0),(x1-r,y1),1,-1); cv2.rectangle(m,(x0,y0+r),(x1,y1-r),1,-1); [cv2.circle(m,c,r,1,-1,cv2.LINE_AA) for c in((x0+r,y0+r),(x1-r,y0+r),(x0+r,y1-r),(x1-r,y1-r))]; return cv2.GaussianBlur(m,(0,0),1.2)
for n in ('Woven label','Printed label','Heat transfer','Rubber patch','Leather patch','Embroidered patch'):
    i=np.asarray(Image.open(P+f'trim-label-{slug(n)}.jpg').convert('RGB').resize((720,720),Image.LANCZOS),np.float32); L=i@np.array([.299,.587,.114]); mx=i.max(-1); mn=i.min(-1); g=cv2.GaussianBlur
    if n=='Rubber patch': 
        a=rrect(720,720,(38,219,680,500),62)
    elif n=='Heat transfer': a=clean(ss(g(L,(0,0),1.),86,130),200)
    else:
        a=ss(g(np.maximum(L,mx-mn),(0,0),2),62,88); a=clean(cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)),6000); f=(a>.5).astype(np.uint8); ct,_=cv2.findContours(f,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=np.zeros_like(f); cv2.drawContours(m,ct,-1,1,-1); a=np.maximum(a,g(cv2.erode(m,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.))
    y,x=np.nonzero(a>.5); m=6; x0,x1,y0,y1=max(0,x.min()-m),min(720,x.max()+m),max(0,y.min()-m),min(720,y.max()+m); im=save(i[y0:y1,x0:x1],a[y0:y1,x0:x1],O+f'label/{slug(n)}.webp',300); show.append((n,im)); print(n,im.size,os.path.getsize(O+f'label/{slug(n)}.webp')//1024,'KB')
o=Image.new('RGB',(1500,900),(120,90,70))
for k,(n,im) in enumerate(show): t=im.copy(); t.thumbnail((360,200)); o.paste(t,(k%4*370+8,k//4*220+8),t)
o.save(S+'../look-decals.jpg',quality=90)
# the options' little pictures
for f in glob.glob(P+'fabric-*.jpg')+glob.glob(P+'trim-*.jpg'):
    i=Image.open(f).convert('RGB'); n=os.path.basename(f)[:-4]; w,h=i.size
    if 'trim-logo' in n: i=i.resize((330,220),Image.LANCZOS)
    else: s=min(w,h); y0=(h-s)//2 if h<=w else int((h-s)*.42); i=i.crop(((w-s)//2,y0,(w-s)//2+s,y0+s)).resize((240,240),Image.LANCZOS)
    i.save(O+f'pick/{n}.webp','WEBP',quality=78,method=6)
print(len(os.listdir(O+'pick')),sum(os.path.getsize(O+'pick/'+x) for x in os.listdir(O+'pick'))//1024,'KB')
