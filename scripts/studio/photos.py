# The fabrics, washes and trims, cut out of the pictures made in Canva (docs/turntables.md), one file each in src/assets/photos.
from PIL import Image,ImageEnhance,ImageFilter; import os
Image.MAX_IMAGE_PIXELS=None; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')+'/'+'src/assets/photos/'; S=os.environ.get('STUDIO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.studio'))+'/'+'canva/src/'
slug=lambda n: __import__('re').sub('[^a-z]+','-',n.lower())
def sat(i,k): return ImageEnhance.Color(i).enhance(k)
def out(i,n,q=88): i.convert('RGB').save(O+n+'.jpg',quality=q,subsampling=0,optimize=False,progressive=True); return n
made=[]
for n,k,b in (('Rigid denim',.95,1),('Stretch denim',.72,1),('Heavyweight fleece',1,1),('French terry',.9,1),('Jersey',.95,1),('Heavy jersey',1,1.05),('Pique',.72,1),('Cotton twill',.78,1),('Cotton poplin',.6,1),('Linen',.88,1),('Nylon',.62,.92),('Leather',.9,1)):
    i=Image.open(S+f'fabric-{slug(n)}.jpg').convert('RGB'); i=ImageEnhance.Brightness(sat(i,k)).enhance(b).resize((800,600),Image.LANCZOS); made.append(out(i,'fabric-'+slug(n),86))
def cells(f,scale,C,w,h,pre,names,size,fix=None):
    a=Image.open(S+f+'.jpg').convert('RGB')
    if fix: a=fix(a,scale)
    for n,(x,y,*z) in zip(names,C):
        k=z[0] if z else 1; ww,hh=w*k,h*k; b=[x-ww/2,y-hh/2,x+ww/2,y+hh/2]; dx=max(0,-b[0])+min(0,a.width/scale-b[2]); dy=max(0,-b[1])+min(0,a.height/scale-b[3]); b=[b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy]; made.append(out(a.crop([round(v*scale) for v in b]).resize(size,Image.LANCZOS),pre+slug(n)))
cells('washes',5,[(140,148),(321,148),(500,148),(679,148),(859,148),(140,338),(321,338),(500,338),(679,338),(859,338)],186,186,'fabric-',['Raw','Dark rinse','Stone wash','Vintage wash','Light wash','Bleach wash','Acid wash','Washed black','Black','Ecru'],(480,480))
cells('dyes',6,[(71.5,127),(199.5,127),(327,127)],134,134,'fabric-',['Plain dye','Garment dye','Pigment dye'],(480,480))
cells('knit',4,[(278,325),(722,325)],420,420,'fabric-knit-',['Vintage wash','Acid wash'],(480,480))
cells('buttons',2.5,[(297,277),(733,277),(1175,277),(1615,277),(297,660),(733,660),(1175,660),(1615,660)],376,376,'trim-metal-',['Silver','Matte silver','Gunmetal','Black','Brass','Antique brass','Copper','Gold'],(480,480))
cells('zips',4,[(148,322),(376,322),(599,322),(845,340)],232,290,'trim-zip-',['Metal zip','Coil zip','Chunky zip','Two-way zip'],(480,600))
cells('cords2',6,[(125,190),(200,190),(273,190)],80,100,'trim-cord-',['Flat cord','Round cord','Waxed cord'],(480,600))
def no_string(a,s):
    # the neck print's picture reaches the hang tag below it: plain jersey from above takes its place
    v=lambda *t: [int(x*s) for x in t]; src=a.crop(v(500,14,745,96)); m=Image.new('L',src.size,0); m.paste(255,(0,int(9*s),src.width,src.height)); a.paste(src,v(500,186),m.filter(ImageFilter.GaussianBlur(3*s))); return a
cells('labels',5,[(613.5,143)],240,240,'trim-label-',['Heat transfer'],(480,480),no_string)
cells('labels',5,[(145,140),(380,137),(859,139),(146,344),(386,339),(634,322)],240,240,'trim-label-',['Woven label','Printed label','Rubber patch','Leather patch','Embroidered patch','Hang tag'],(480,480))
for n,box in (('Embroidery',None),('Screen print',(.13,.16,.87,.90)),('Puff print',None),('DTF print',None),('Heat transfer',None),('Applique',None),('Chenille',None)):
    i=Image.open(S+f'logo-{slug(n)}.jpg').convert('RGB')
    if box: i=i.crop([int(box[0]*i.width),int(box[1]*i.height),int(box[2]*i.width),int(box[3]*i.height)])
    made.append(out(i.resize((720,480),Image.LANCZOS),'trim-logo-'+slug(n)))
print(len(made)); W=250; o=Image.new('RGB',(W*10,W*6),(17,17,15))
for k,n in enumerate(made): i=Image.open(O+n+'.jpg'); i.thumbnail((W-8,W-8)); o.paste(i,(k%10*W+4,k//10*W+4))
o.save(S+'../look.jpg',quality=88); print(sum(os.path.getsize(O+n+'.jpg') for n in made)//1024,'KB')
