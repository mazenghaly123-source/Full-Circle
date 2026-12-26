# The photos, packed for the site: every sheet as WebP, and the places of its logos.  pack.py [ids]
import sys,os,glob,shutil; from concurrent.futures import ThreadPoolExecutor; from PIL import Image
R=os.environ.get('STUDIO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../.studio'))+'/'+'spin/'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')+'/'+'public/studio/1/'
ids=sys.argv[1:] or sorted(d for d in os.listdir(R) if len(glob.glob(R+d+'/[0-9]*.png'))==24)
def one(a):
    f,t=a
    if not os.path.exists(t) or os.path.getmtime(t)<os.path.getmtime(f): Image.open(f).save(t,'WEBP',quality=82,method=5)
J=[]
for d in ids:
    os.makedirs(O+'spin/'+d,exist_ok=True)
    for f in sorted(glob.glob(R+d+'/[0-9]*.png')): J.append((f,O+f'spin/{d}/{os.path.basename(f)[:2]}.webp'))
    if os.path.exists(R+d+'/places.json'): shutil.copy(R+d+'/places.json',O+f'spin/{d}/places.json')
with ThreadPoolExecutor(2) as ex: list(ex.map(one,J))
for d in ids: print(d,len(glob.glob(O+f'spin/{d}/*.webp')),sum(os.path.getsize(x) for x in glob.glob(O+f'spin/{d}/*'))//1024,'KB')
