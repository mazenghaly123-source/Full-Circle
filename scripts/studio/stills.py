# Each piece cut out on its own (small and large, and the demo's as a pencil sketch), taken by the page's own viewer:
# stills.py [keys]   with `npx astro dev --port 4322` running
import sys,base64,io,os; from playwright.sync_api import sync_playwright; from PIL import Image
SK={'jeans':'denim','hoodie':'fleece','tee':'jersey','jacket':'twill','shirt':'twill'}
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/studio/1/piece/'); os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']); g=b.new_page()
    g.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in ('supabase.co','challenges.cloudflare','googletagmanager')) else r.continue_()); g.goto('http://127.0.0.1:4322/privacy'); g.wait_for_timeout(1500)
    keys=sys.argv[1:] or g.evaluate("async()=>{const b=await import('/src/data/builder.ts');return b.PIECES.map(p=>p.key)}")
    for k in keys:
        try: d=g.evaluate("""async(k)=>{const {turntable}=await import('/src/scripts/pages/turntable.ts'),b=await import('/src/data/builder.ts');const p=b.PIECES.find(x=>x.key===k),c=document.createElement('canvas');c.width=960;c.height=1152;const t=turntable(c);await t.still(b.clothOf(p,b.firstOf(p),b.shownIn(p),false),15);const u=c.toDataURL('image/png');t.dispose();return u}""",k)
        except Exception as e: print(k,'-',str(e)[:120]); continue
        i=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA')
        for s,w,q in(('-l',640,82),('',240,82)): i.resize((w,round(w*1.2)),Image.LANCZOS).save(O+k+s+'.webp','WEBP',quality=q,method=6)
        if k in SK:
            d=g.evaluate("""async([k,f])=>{const {turntable}=await import('/src/scripts/pages/turntable.ts'),b=await import('/src/data/builder.ts');const c=document.createElement('canvas');c.width=960;c.height=1152;const t=turntable(c);await t.still(b.demoCloth(k,f,false,true),15);const u=c.toDataURL('image/png');t.dispose();return u}""",[k,SK[k]]); i=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA'); i.resize((640,768),Image.LANCZOS).save(O+k+'-s.webp','WEBP',quality=76,method=6)
        print(k,os.path.getsize(O+k+'.webp')//1024,os.path.getsize(O+k+'-l.webp')//1024,'KB')
    b.close()
