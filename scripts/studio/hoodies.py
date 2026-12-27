# The hoodies' stills, taken from the live 3D the page shows (src/scripts/pages/sewn.ts), and the hoodie's pencil sketch.
# Needs `npx astro dev --port 4322`:  python3 scripts/studio/hoodies.py
import base64, io, os
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(__file__), '../../public/studio/1/piece/')
STILL = """async([k,ov,brand])=>{const {piece}=await import('/src/scripts/pages/piece.ts'),b=await import('/src/data/builder.ts');
const p=b.PIECES.find(x=>x.key===k),c=document.createElement('canvas');c.width=1440;c.height=1728;const t=piece(c);
const u=await t.still(b.clothOf(p,{...b.firstOf(p),...ov},b.shownIn(p),brand),15);t.dispose();return u}"""
SKETCH = """async()=>{const {turntable}=await import('/src/scripts/pages/turntable.ts'),c=document.createElement('canvas');c.width=960;c.height=1152;
const t=turntable(c),u=await t.still({spin:'hoodie-sheet',colour:'#808080',sketch:true},15);t.dispose();return u}"""
opened = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    g = b.new_page(); sheet = {}
    def route(r):
        if any(x in r.request.url for x in ('supabase.co', 'challenges.cloudflare', 'googletagmanager')): r.abort()
        elif 'hoodie-sheet' in r.request.url: r.fulfill(body=sheet['b'], content_type='image/webp')
        else: r.continue_()
    g.route('**/*', route); g.goto('http://127.0.0.1:4322/design-your-sample'); g.wait_for_timeout(1500)
    for k in ('hoodie', 'ziphoodie'):
        i = opened(g.evaluate(STILL, [k, {}, False])); i.resize((640, 768), Image.LANCZOS).save(OUT + k + '-l.webp', 'WEBP', quality=84, method=6)
        # a card's is cropped to the piece, as the other cards are
        x0, y0, x1, y1 = i.getchannel('A').getbbox(); w = max((x1 - x0) * 1.06, (y1 - y0) * 1.06 / 1.2); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        i.crop((round(cx - w / 2), round(cy - w * .6), round(cx + w / 2), round(cy + w * .6))).resize((240, 288), Image.LANCZOS).save(OUT + k + '.webp', 'WEBP', quality=84, method=6)
        if k == 'hoodie': whole = i
    bare = opened(g.evaluate(STILL, ['hoodie', {'cord': 'No cord'}, False]))
    # the same layers a photographed piece has (pack.py): the light, the outline and the trims
    a, c = (np.asarray(x.resize((720, 864), Image.LANCZOS)).astype(np.float32) / 255 for x in (whole, bare))
    lum = lambda x: (x[..., :3] ** 2.2) @ np.array([.2126, .7152, .0722], np.float32)
    L = lum(c); L = np.clip(L / np.percentile(L[c[..., 3] > .9], 80) * 1.0 / 2, 0, 1) ** (1 / 2.2)
    cord = np.clip((np.abs(a[..., :3] - c[..., :3]).max(2) - .12) * 6, 0, 1)
    S = np.zeros((1728, 1440), np.uint8); S[:864, :720] = L * 255; S[:864, 720:] = c[..., 3] * 255
    S[864:1296, :720] = np.asarray(Image.fromarray((cord * 255).astype(np.uint8)).resize((720, 432), Image.LANCZOS))
    f = io.BytesIO(); Image.fromarray(S).convert('RGB').save(f, 'WEBP', quality=95); sheet['b'] = f.getvalue()
    opened(g.evaluate(SKETCH)).resize((640, 768), Image.LANCZOS).save(OUT + 'hoodie-s.webp', 'WEBP', quality=76, method=6)
    b.close()
