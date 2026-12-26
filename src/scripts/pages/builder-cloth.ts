// Design your sample: the hoodie as a sewn garment (26 Dec 2026, in place of the inflated drawing Mazen turned down).
// It is a real pattern (front, back, sleeves, hood, pocket, ribs), sewn and hung in a cloth simulation, one model for
// each fit (src/assets/models). A model holds points only, each with its place on the pattern in centimetres, how far
// it is from a seam and from its stitches, and how open to the light it is. Everything else is drawn here, on the
// pattern itself as the factory works: the knit and the rib, the seams and the stitches, the wash, the zip, the
// pockets, the lining and the logo.
import { isLight } from '../../data/builder';
import { paintLabel, paintLogo } from './builder-logo';
import type { Look } from './builder-3d';

type Three = typeof import('three');
type Part = { name: string; kind: string; attributes: Record<string, [Float32Array, number]>; index: Uint32Array };

/** The pattern pieces, as they are numbered in the models. */
const FRONT = 1, BACK = 2, SLEEVE = 3, FRONT_RIB = 7, BODY = [1, 2, 7, 8, 9, 11];
/** One centimetre of the pattern, in the model's units. */
const CM = 0.0243;
const EXPOSURE = 0.76;

/** A model file: gzip, then one byte plane at a time, each number as its step from the one before it. */
export async function unpack(bytes: ArrayBuffer): Promise<Part[]> {
  const b = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(b.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n)));
  let at = 4 + n;
  const plane = (count: number) => {
    const lo = b.subarray(at, at + count), hi = b.subarray(at + count, at + 2 * count), out = new Uint16Array(count);
    at += 2 * count;
    for (let i = 0, p = 0; i < count; i++) { const z = lo[i] | (hi[i] << 8); p = (p + ((z >>> 1) ^ -(z & 1))) & 65535; out[i] = p; }
    return out;
  };
  return head.meshes.map((m: { n: string; m: string; v: number; t: number; u?: number[] }) => {
    const N = m.v, get = (k: number) => Array.from({ length: k }, () => plane(N)), P = get(3), O = get(2), a: Part['attributes'] = {};
    const mix = (src: Uint16Array[], f: (v: number, k: number) => number): [Float32Array, number] => {
      const s = src.length, o = new Float32Array(N * s);
      for (let k = 0; k < s; k++) for (let i = 0; i < N; i++) o[i * s + k] = f(src[k][i], k);
      return [o, s];
    };
    a.position = mix(P, (v, k) => head.lo[k] + (v / 16383) * head.ext);
    // a normal is kept as a point on an octahedron
    const nor = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      let x = (O[0][i] / 1023) * 2 - 1, y = (O[1][i] / 1023) * 2 - 1;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1); }
      const l = Math.hypot(x, y, z) || 1;
      nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l;
    }
    a.normal = [nor, 3];
    if (m.u) { const u = m.u; a[m.m === 'label' ? 'uv' : 'aCm'] = mix(get(2), (v, k) => u[k] + (v / 16383) * u[2]); }
    if (m.m === 'cloth') {
      const R = [head.r.gd, head.r.sd, head.r.al, head.r.hw];
      a.aSeam = mix(get(4), (v, k) => R[k][0] + (v / R[k][2]) * (R[k][1] - R[k][0]));
      a.aInfo = mix(get(3), (v, k) => (k < 2 ? v / 255 : v));
    }
    const T = m.t * 3, lo = b.subarray(at, at + T), hi = b.subarray(at + T, at + 2 * T), index = new Uint32Array(T);
    at += 2 * T;
    for (let i = 0, top = 0; i < T; i++) { const d = lo[i] | (hi[i] << 8); index[i] = top - d; if (d === 0) top++; }
    return { name: m.n, kind: m.m, attributes: a, index };
  });
}

// ---- the fabric, as the light sees it ----
const TONE = `
uniform float uExp;
// true to the swatch: colours keep their hue until close to white (Khronos' neutral curve)
vec3 fcTone(vec3 c){ c *= uExp; float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x-6.25*x*x : .04; c -= o*.2; float p = max(c.r, max(c.g, c.b)); const float s = .76, d = .24; if (p < s) return c; float n = 1.-d*d/(p+d-s); c *= n/p; return mix(vec3(n), c, 1./(.15*(p-n)+1.)); }`;

const VERTEX = `#include <common>
attribute vec4 aSeam; attribute vec3 aInfo; attribute vec2 aCm; varying vec4 vSeam; varying vec3 vInfo; varying vec2 vCm; varying float vPiece;`;
const VERTEX_SET = `#include <begin_vertex>
vSeam = aSeam; vCm = aCm; vPiece = floor(aInfo.z/4.+.01); vInfo = vec3(aInfo.xy, aInfo.z-4.*vPiece);`;

const COMMON = `
varying vec4 vSeam; varying vec3 vInfo; varying vec2 vCm; varying float vPiece;
uniform float uPocket, uTerry, uMelange, uLeak, uFuzz, uSheen, uFinish, uHood, uSplit, uSides, uTeeth;
uniform vec2 uZip; uniform vec3 uMetal, uLining; uniform sampler2D uLogo, uLogoUp; uniform vec4 uLogoBox, uLogoHow;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec2 vg(vec2 p){ const float e = .35; return vec2(vn(p+vec2(e,0))-vn(p-vec2(e,0)), vn(p+vec2(0,e))-vn(p-vec2(0,e)))/(2.*e); }
float cloud(vec2 p){ return vn(p)*.55 + vn(p*2.1+7.3)*.29 + vn(p*4.3+3.1)*.16; }
bool on(float piece){ return abs(vPiece-piece) < .5; }
float gAo, gStitch, gGroove, gRib, gTeeth, gPrint, gPx, gRow;
// a row of stitches drawn on the pattern: x across it, s along it, dir the way x grows
void sew(float x, float s, vec2 dir, inout vec2 g){
  float aa = max(gPx*.75,.012), f = fract(s/.40), al = smoothstep(.0,max(.10,gPx*2.),.5-abs(f-.5)-.07), row = 1.-smoothstep(.05-aa*.5,.05+aa,abs(x)), sg = sign(x);
  g += dir*sg*abs(x)*2.6*exp(-x*x/.030)*(1.-smoothstep(.1,.4,gPx)) - dir*sg*row*al*.9*clamp(abs(x)/.05,0.,1.)*(1.-smoothstep(.05,.16,gPx));
  gRow = max(gRow, row*al*min(1.,.16/gPx));
}`;

const COLOUR = `#include <color_fragment>
{
  // a split pocket stops short of the middle
  if (uSplit > 0. && on(8.) && abs(vCm.x) < uSplit) discard;
  gPx = max(length(dFdx(vCm)), length(dFdy(vCm)));             // centimetres under one pixel: detail finer than that fades out
  vec3 c = diffuseColor.rgb; bool lining = uHood > 1.5 && on(6.); if (lining) c = uLining;
  float m = vn(vCm*vec2(9.,3.2))*.6 + vn(vCm*vec2(21.,8.))*.4 - .5; c *= 1. + m*uMelange; c *= 1. + .10*(vn(vCm*.35)-.5);
  // the finish: the dye takes unevenly, wears along the seams, fades in clouds, or is bleached in patches
  if (uFinish > .5 && !lining) {
    vec2 p = vCm + vPiece*41.7; float worn = exp(-pow((vSeam.x-.32)/.28, 2.)); vec3 q = sqrt(c); const vec3 pale = vec3(.90,.88,.84);
    if (uFinish < 1.5) q *= 1. - .08*exp(-vSeam.x*vSeam.x/.5) + .12*(cloud(p*.11)-.5);
    else if (uFinish < 2.5) { q = mix(q, pale, .05+.09*cloud(p*.45)); q = mix(q, pale, worn*(.08+.16*vn(p*1.4))); }
    else if (uFinish < 3.5) { q = mix(q, pale, .10+.09*smoothstep(.34,.68,cloud(p*.09))); q = mix(q, pale, worn*(.10+.2*vn(p*1.1))); }
    else { float n = cloud(p*.24 + 2.4*vec2(cloud(p*.11), cloud(p*.11+9.))), crease = 1.-abs(2.*cloud(p*.42+n*2.6)-1.); q = mix(q, pale, .15 + .24*smoothstep(.42,.62,n) + .17*smoothstep(.90,.99,crease)*(1.-smoothstep(.3,.9,gPx))); }
    c = q*q;
  }
  // the zip down the middle: its teeth, and the tape beside them
  gTeeth = 0.;
  if (uZip.x > 0. && (on(1.) || on(7.))) {
    float x = abs(vCm.x), aa = max(gPx*.7,.02), in0 = 1.-smoothstep(uZip.x-aa, uZip.x+aa, x), f = fract(vCm.y/uZip.y + step(0.,vCm.x)*.5);
    float tooth = mix(smoothstep(.08,.24,f)*(1.-smoothstep(.76,.92,f)), .62, smoothstep(.3,.8,gPx/uZip.y));
    gTeeth = in0*tooth; c = mix(c*mix(.30, 1., smoothstep(uZip.x+.30-aa, uZip.x+.30+aa, x)), mix(vec3(.010), uMetal, tooth), in0);
  }
  // the logo, printed on its piece of the pattern
  { vec2 q = (vCm-uLogoBox.xy)/uLogoBox.zw; q.x *= uLogoHow.y; float here = on(uLogoHow.x) && max(abs(q.x), abs(q.y)) < .5 ? 1. : 0.;
    gPrint = here*smoothstep(.03,.3, texture2D(uLogoUp, q+.5).r); c = mix(c, texture2D(uLogo, q+.5).rgb*(1.+m*uMelange*.5), gPrint); }
  diffuseColor.rgb = c;
}`;

const NORMAL = `
{
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), N = normal; vec2 s0 = dFdx(vCm), s1 = dFdy(vCm);
  vec3 a1 = cross(q1, N), a0 = cross(N, q0); vec3 T = a1*s0.x + a0*s1.x, B = a1*s0.y + a0*s1.y; float dt = max(dot(T,T), dot(B,B)); dt = dt == 0. ? 0. : inversesqrt(dt); T *= dt; B *= dt;
  float px = gPx, kind = vInfo.z, rib = 1.-smoothstep(.3,.7,abs(kind-1.)), braid = step(2.5,kind), inside = smoothstep(1.4,1.8,kind)*(1.-braid);
  if (on(6.) && abs(uHood-1.) > .5) inside = 0.;                // a lined hood shows its lining's face
  vec2 g = vec2(0.); gRow = 0.; float ax = abs(vCm.x), sx = sign(vCm.x), shade = 1.;
  // the face: columns of small loops, and the soft unevenness of fleece
  float kn = 1.-smoothstep(.35,.9, px/.15); vec2 w = vCm/vec2(.15,.105); float side = sin(6.28318*w.x);
  g += kn*(1.-rib)*(1.-inside)*(1.+.5*uTerry)*vec2(.30*cos(6.28318*w.x), .14*sin(6.28318*w.y + 2.2*side));
  g += (1.-rib)*(.05*vg(vCm*1.7) + .09*vg(vCm*6.1)*(1.-smoothstep(.06,.2,px)));
  g += inside*.5*vg(vCm*vec2(7.,5.))*(1.-smoothstep(.05,.16,px));
  // the rib: rounded columns
  float rp = .46, rx = fract(vCm.x/rp)-.5, rf = 1.-smoothstep(.45,1.1, px/rp*2.); float prof = sin(6.28318*rx); g.x += rib*rf*1.15*prof*(.55+.45*abs(prof)); g += rib*.05*vg(vCm*vec2(3.,1.2));
  // the cord: a round braid
  { float bf = 1.-smoothstep(.35,1., px/.13); vec2 a = vec2(vCm.x/.314+vCm.y/.42, vCm.x/.314-vCm.y/.42); float wv = step(.5, fract(floor(a.x)*.5+floor(a.y)*.5)); vec2 fa = fract(a)-.5; vec2 gb = wv > .5 ? vec2(1.,1.)*sin(6.28318*fa.x) : vec2(1.,-1.)*sin(6.28318*fa.y); g = mix(g, .55*bf*gb + .05*vg(vCm*9.), braid); }
  gRib = rib*rf*(.5+.5*cos(6.28318*rx));
  // a double hood is stitched round its opening
  if (uHood < .5 && (on(5.) || on(6.))) sew(vCm.x-2.4, vCm.y, vec2(1.,0.), g);
  // the zip: round teeth, then the two fronts folded back from it and stitched down
  if (uZip.x > 0. && (on(1.) || on(7.))) {
    float in0 = 1.-smoothstep(uZip.x-.02, uZip.x+.02, ax), e = ax-uZip.x-.38, near = 1.-smoothstep(.3,.8,px/uZip.y);
    g = mix(g, vec2(-sx*.9*ax/uZip.x, .7*near*cos(6.28318*(vCm.y/uZip.y + step(0.,vCm.x)*.5))), in0);
    g.x += sx*1.2*exp(-e*e/.012)*min(1.,.2/px); sew(ax-uZip.x-1.05, vCm.y, vec2(sx,0.), g); shade *= 1.-.55*(1.-in0)*smoothstep(.12,-.06,e);
  }
  // a split pocket's two edges, and the body seen between them
  if (uSplit > 0. && on(8.)) { float e = ax-uSplit; g.x += sx*.9*exp(-e*e/.02); sew(e-.6, vCm.y, vec2(sx,0.), g); }
  // side pockets: a slit near the side seam, stitched beside it and tacked at both ends
  if (uSides < 0. && on(1.)) {
    vec2 a = vec2(27.2, uSides+27.), u = normalize(vec2(-3.4,-15.5)), q = vec2(ax, vCm.y)-a, n = vec2(u.y,-u.x); float s = dot(q,u), d = dot(q,n), in1 = smoothstep(-.1,.1,s)*(1.-smoothstep(15.8,16.,s));
    vec2 dir = vec2(n.x*sx, n.y); shade *= 1.-.85*in1*exp(-d*d/max(.012, px*px*.5)); g += dir*in1*(1.1*exp(-pow((d-.16)/.12,2.)) - .3*exp(-pow((d+.2)/.2,2.)));
    if (in1 > 0.) sew(d-.65, s, dir, g);
    float tack = min(abs(s), abs(s-15.9)); if (tack < .3 && abs(d-.3) < .75) { gRow = max(gRow, .9*(1.-smoothstep(.16,.24,tack))); g += vec2(u.x*sx,u.y)*.6*sin(d*42.)*(1.-smoothstep(.04,.12,px)); }
  }
  // the logo's height: printed flat, or raised off the fabric
  { vec2 q = (vCm-uLogoBox.xy)/uLogoBox.zw, e = vec2(1.5/1024.,1.5/512.); q.x *= uLogoHow.y; vec2 v = q+.5; float here = on(uLogoHow.x) && max(abs(q.x), abs(q.y)) < .49 ? 1. : 0.;
    vec2 up = vec2((texture2D(uLogoUp, v+vec2(e.x,0.)).r-texture2D(uLogoUp, v-vec2(e.x,0.)).r)*uLogoHow.y/(2.*e.x*uLogoBox.z), (texture2D(uLogoUp, v+vec2(0.,e.y)).r-texture2D(uLogoUp, v-vec2(0.,e.y)).r)/(2.*e.y*uLogoBox.w))*uLogoHow.z;
    g = g*(1.-gPrint*(uLogoHow.z > .05 ? .9 : .55)) + here*clamp(up, -1.5, 1.5); }
  vec3 n = N - g.x*T - g.y*B;
  // seams and stitches, measured from the sewn line: x from the seam, y from the stitch row, z along it, w half the gap of a twin needle
  float dd = dot(q0, a1), sg = sign(dd); vec3 gd = (a1*dFdx(vSeam.x) + a0*dFdy(vSeam.x))*sg, gs = (a1*dFdx(vSeam.y) + a0*dFdy(vSeam.y))*sg; gd /= length(gd)+1e-9; gs /= length(gs)+1e-9;
  float d = vSeam.x, wd = max(.07, px*.8); gGroove = exp(-(d*d)/(wd*wd*1.6))*min(1., .11/px*1.2+.25); n -= gd*(.75*smoothstep(.34,.05,d)*(1.-smoothstep(.12,.4,px)));
  float x = abs(vSeam.y)-vSeam.w, aa = max(px*.75,.012), hw = .05; float f = fract(vSeam.z/.40), al = smoothstep(.0,max(.10,px*2.),.5-abs(f-.5)-.07); float row = (1.-smoothstep(hw-aa*.5, hw+aa, abs(x)))*step(vSeam.y, 3.)*(1.-inside); gStitch = max(row*al*min(1., .16/px), gRow);
  float sgx = sign(vSeam.y)*sign(x), near = exp(-x*x/.030)*step(vSeam.y,3.); n += gs*sgx*near*abs(x)*2.6*(1.-smoothstep(.1,.4,px)); n += gs*sgx*row*al*.9*clamp(abs(x)/hw,0.,1.)*(1.-smoothstep(.05,.16,px));
  normal = normalize(n);
  gAo = mix(vInfo.y, vInfo.x, uPocket); if (uSplit > 0. && on(1.)) gAo = mix(vInfo.y, gAo, smoothstep(uSplit-.2, uSplit+.5, ax));
  gAo *= shade;
}`;

const SHADOW = `#include <shadowmap_pars_fragment>
// the key light is a big soft one: sixteen looks at its shadow map, spread over about a centimetre and turned from pixel to pixel
float fcShadow(sampler2D m, vec2 size, float bias, float radius, vec4 c){
  vec3 p = c.xyz/c.w; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1.) return 1.;
  vec3 dx = dFdx(p), dy = dFdy(p); float det = dx.x*dy.y-dx.y*dy.x; vec2 slope = abs(det) < 1e-9 ? vec2(0.) : vec2(dy.y*dx.z-dx.y*dy.z, dx.x*dy.z-dy.x*dx.z)/det; slope = clamp(slope, -1.6, 1.6);
  float a = 6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0.; vec2 d = vec2(cos(a), sin(a)); const mat2 turn = mat2(-.7373688, .6754903, -.6754903, -.7373688);
  for (int i = 0; i < 16; i++) { vec2 o = d*sqrt((float(i)+.5)/16.)*.0078; s += step(p.z+bias+dot(o, slope)-.0006, unpackRGBAToDepth(texture2D(m, p.xy+o))); d = turn*d; }
  return s/16.;
}`;

const LIGHT = `#include <lights_fragment_end>
{
  float ao = gAo, k = 1.-.38*gGroove - .20*(1.-gRib)*(1.-smoothstep(.3,.7,abs(vInfo.z-1.)));
  float fz = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.);
  reflectedLight.indirectDiffuse *= ao*ao*(.35+.65*ao)*k*(1.+fz*1.2); reflectedLight.directDiffuse *= mix(1., ao, .55)*k*(1.+fz*.4);
  // fibres standing off the surface catch light at the edges, whatever the dye
  vec3 lit = (reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb, vec3(.004)); reflectedLight.indirectDiffuse += lit*uFuzz*(1.-.5*uTerry)*(.25+.75*fz)*(1.-.5*step(2.5,vInfo.z))*(1.-max(gPrint, gTeeth));
  float shine = mix(mix(uSheen, .5, gPrint), 1., gTeeth*uTeeth); reflectedLight.directSpecular *= ao*shine; reflectedLight.indirectSpecular *= ao*ao*shine;
  vec3 th = reflectedLight.directDiffuse+reflectedLight.indirectDiffuse; reflectedLight.directDiffuse += th*.26*gStitch;
}`;

/** Where the logo goes: the piece, its place on the pattern and its width in centimetres. The hem's is up from the hem. */
const PLACES: Record<string, { piece: number; x: number; y: number; w: number; units: number; up?: boolean }> = {
  'Left chest': { piece: FRONT, x: 12.5, y: -20.5, w: 11, units: 20 }, 'Centre chest': { piece: FRONT, x: 0, y: -27, w: 29, units: 58 },
  Back: { piece: BACK, x: 0, y: -24, w: 32, units: 64 }, Sleeve: { piece: SLEEVE, x: -4.5, y: -23, w: 9, units: 13 }, Hem: { piece: FRONT, x: 23.2, y: 5.5, w: 7.6, units: 14, up: true },
};
/** How high a logo stands off the fabric, in centimetres, and how matt it is. */
const MADE: Record<string, [height: number, rough: number]> = {
  Embroidery: [0.1, 0.62], 'Screen print': [0.012, 0.8], 'Puff print': [0.2, 0.74], 'DTF print': [0.02, 0.5], 'Heat transfer': [0.02, 0.42], Applique: [0.12, 0.88], Chenille: [0.26, 0.95],
};
const FINISHES = ['Plain dye', 'Garment dye', 'Pigment dye', 'Vintage wash', 'Acid wash'], HOODS = ['Double hood', 'Single hood', 'Contrast lining'];
/** A zip's teeth: half their width and their pitch in centimetres, and whether they are metal. */
const ZIPS: Record<string, [half: number, pitch: number, metal: number]> = { 'Metal zip': [0.3, 0.3, 1], 'Coil zip': [0.24, 0.2, 0.25], 'Chunky zip': [0.42, 0.46, 0.35], 'Two-way zip': [0.3, 0.3, 1] };

export type Garment = Awaited<ReturnType<typeof sewnGarment>>;

export async function sewnGarment(THREE: Three, bytes: ArrayBuffer, face: string) {
  const parts = await unpack(bytes);
  type Mesh = InstanceType<Three['Mesh']>;
  const colour = (hex = '#ffffff') => new THREE.Color(hex);

  const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texture = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const logoC = canvas(1024, 512), upC = canvas(1024, 512), labelC = canvas(512, 246);
  const logoT = texture(logoC, true), upT = texture(upC, false), labelT = texture(labelC, true);

  const U = {
    uPocket: { value: 1 }, uTerry: { value: 0 }, uMelange: { value: 0.12 }, uLeak: { value: 3.2 }, uFuzz: { value: 0.012 }, uSheen: { value: 0.35 }, uExp: { value: EXPOSURE },
    uFinish: { value: 0 }, uHood: { value: 0 }, uSplit: { value: 0 }, uSides: { value: 0 }, uZip: { value: new THREE.Vector2() }, uTeeth: { value: 0 },
    uMetal: { value: colour() }, uLining: { value: colour() }, uLogo: { value: logoT }, uLogoUp: { value: upT },
    uLogoBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uLogoHow: { value: new THREE.Vector4(-1, 1, 0, 1) },
  };
  const std = (o: ConstructorParameters<Three['MeshStandardMaterial']>[0]) => { const m = new THREE.MeshStandardMaterial(o); m.shadowSide = THREE.DoubleSide; return m; };
  type Material = ReturnType<typeof std>;
  const cloth = (m: Material, u: typeof U) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', VERTEX).replace('#include <begin_vertex>', VERTEX_SET);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${COMMON}${TONE}`).replace('#include <shadowmap_pars_fragment>', SHADOW)
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/(getShadow\([^;]*;\s*#endif)/g, (t: string) => t.replace(/#endif$/, '#else\n directLight.color *= pow(gAo, uLeak);\n#endif')).replace('getShadow( directionalShadowMap', 'fcShadow( directionalShadowMap'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, uLogoHow.w, gPrint), .34, gTeeth*uTeeth);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .7, gTeeth*uTeeth);')
        .replace('#include <normal_fragment_maps>', NORMAL).replace('#include <color_fragment>', COLOUR).replace('#include <lights_fragment_end>', LIGHT)
        .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = fcTone(gl_FragColor.rgb);');
    };
    m.customProgramCacheKey = () => 'fc-cloth';
    return m;
  };
  const plain = (m: Material) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uExp = { value: EXPOSURE };
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${TONE}`).replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = fcTone(gl_FragColor.rgb);');
    };
    m.customProgramCacheKey = () => 'fc-plain';
    return m;
  };
  // the cord is drawn by the same hand as the cloth, with none of the garment's own answers
  const cordU = { ...U, uPocket: { value: 1 }, uTerry: { value: 0 }, uMelange: { value: 0.05 }, uLeak: { value: 1 }, uFuzz: { value: 0 }, uSheen: { value: 0.35 }, uExp: { value: EXPOSURE }, uFinish: { value: 0 }, uHood: { value: 1 }, uSplit: { value: 0 }, uSides: { value: 0 }, uZip: { value: new THREE.Vector2() } };
  const mats = {
    cloth: cloth(std({ roughness: 0.92, envMapIntensity: 0.55 }), U),
    cord: cloth(std({ roughness: 0.8, envMapIntensity: 0.5 }), cordU),
    metal: plain(std({ metalness: 0.9, roughness: 0.34, envMapIntensity: 0.8 })),
    tips: plain(std({ metalness: 0.9, roughness: 0.34, envMapIntensity: 0.8 })),
    // the label sits inside the hood, out of the light
    label: plain(std({ color: 0x9c9890, roughness: 0.85, envMapIntensity: 0.2, transparent: true, map: labelT })),
  };

  const group = new THREE.Group(), by = new Map<string, Mesh>();
  /** Every mesh as the model has it, so a fit made from another one starts from there. */
  const base: { mesh: Mesh; pos: Float32Array; nor: Float32Array; cm?: Float32Array; info?: Float32Array }[] = [];
  for (const p of parts) {
    const g = new THREE.BufferGeometry(), N = p.attributes.position[0].length / 3;
    if (p.kind === 'cord') { p.attributes.aSeam = [new Float32Array(N * 4).fill(9), 4]; p.attributes.aInfo = [new Float32Array(N * 3).map((_, i) => (i % 3 === 2 ? 3 : 1)), 3]; }
    for (const [k, [d, s]] of Object.entries(p.attributes)) g.setAttribute(k, new THREE.BufferAttribute(k === 'position' || k === 'normal' ? d.slice() : d, s));
    g.setIndex(new THREE.BufferAttribute(p.index, 1));
    const m = new THREE.Mesh(g, p.kind === 'cloth' ? mats.cloth : p.kind === 'cord' ? mats.cord : p.kind === 'label' ? mats.label : p.name.includes('aglets') ? mats.tips : mats.metal);
    m.name = p.name; m.receiveShadow = true; m.castShadow = p.kind !== 'label'; m.frustumCulled = false;
    by.set(p.name, m); group.add(m);
    base.push({ mesh: m, pos: p.attributes.position[0], nor: p.attributes.normal[0], cm: p.attributes.aCm?.[0], info: p.attributes.aInfo?.[0] });
  }
  group.scale.setScalar(1.01);
  // a split pocket's shadow is split too
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (s) => {
    s.uniforms.uSplit = U.uSplit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCm; varying float vAcross;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAcross = aCm.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSplit; varying float vAcross;').replace('void main() {', 'void main() {\nif (abs(vAcross) < uSplit) discard;');
  };
  by.get('pocket')!.customDepthMaterial = depth;

  const front = base.find((b) => b.mesh.name === 'cloth')!, across = front.cm!, about = front.info!;
  const pieceOf = (i: number, info: Float32Array) => Math.floor(info[i * 3 + 2] / 4);
  /** The bottom of the front, where the rib is sewn on, in pattern centimetres. */
  let foot = 0; for (let i = 0; i < across.length / 2; i++) if (pieceOf(i, about) === FRONT) foot = Math.min(foot, across[i * 2 + 1]);

  // ---- what is made here: the knots of the cord, and the zip's sliders ----
  const knotG = knot(THREE), knots = [0, 1].map(() => { const m = new THREE.Mesh(knotG, mats.cord); m.castShadow = m.receiveShadow = true; group.add(m); return m; });
  const boxG = new THREE.BoxGeometry(1, 1, 1), sliders = [0, 1].map(() => {
    const s = new THREE.Group(), add = (w: number, h: number, d: number, x: number, y: number, z: number, tilt = 0) => { const m = new THREE.Mesh(boxG, mats.metal); m.scale.set(w * CM, h * CM, d * CM); m.position.set(x * CM, y * CM, z * CM); m.rotation.x = tilt; m.castShadow = m.receiveShadow = true; s.add(m); };
    add(1.05, 0.85, 0.42, 0, 0.2, 0.2); add(0.8, 0.5, 0.42, 0, -0.42, 0.2); add(0.28, 0.9, 0.2, 0, 0, 0.5); add(0.62, 2.1, 0.13, 0, -1.25, 0.58, -0.06);
    group.add(s); return s;
  });
  /** A point of the front (or of its rib), by its place on the pattern, and the way the cloth faces there. */
  function onFront(x: number, y: number, near = 1.5) {
    const p = front.mesh.geometry.attributes.position.array, n = front.mesh.geometry.attributes.normal.array, at = new THREE.Vector3(), way = new THREE.Vector3(); let sum = 0;
    for (let i = 0; i < across.length / 2; i++) {
      const d = (across[i * 2] - x) ** 2 + (across[i * 2 + 1] - y) ** 2; if (d > 6 / near) continue;
      const piece = pieceOf(i, about); if (piece !== FRONT && !(piece === FRONT_RIB && n[i * 3 + 2] > 0)) continue;
      const w = Math.exp(-d * near); sum += w; at.x += p[i * 3] * w; at.y += p[i * 3 + 1] * w; at.z += p[i * 3 + 2] * w; way.x += n[i * 3] * w; way.y += n[i * 3 + 1] * w; way.z += n[i * 3 + 2] * w;
    }
    return { at: at.multiplyScalar(1 / (sum || 1)), way: way.normalize(), found: sum > 0 };
  }

  // ---- the fit ----
  let shape = '', fitted = '';
  /** Slim is the regular pattern taken in; cropped is its body cut 10 cm shorter, between the armhole and the rib. */
  function fitTo(fit: string, split: number) {
    if (fitted === `${fit}${split}`) return;
    fitted = `${fit}${split}`; shape = fit;
    const CUT = 10 * CM, TOP = -24, long = (TOP - foot) * CM, squash = 1 - CUT / long, soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (const { mesh, pos, nor, cm, info } of base) {
      const P = mesh.geometry.attributes.position, Q = mesh.geometry.attributes.normal, p = P.array as Float32Array, q = Q.array as Float32Array, sewn = !!info && !!cm && mesh.material === mats.cloth;
      for (let i = 0; i < pos.length / 3; i++) {
        let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = nor[i * 3], b = nor[i * 3 + 1], c = nor[i * 3 + 2];
        if (shape === 'Slim') { const f = 0.93 + 0.07 * soft(0.58, 0.8, y); x *= f; z *= f; a /= f; c /= f; }
        else if (shape === 'Cropped') {
          // the body by its place on the pattern; the cords, which hang in front of it, by their height
          const body = sewn ? BODY.includes(pieceOf(i, info)) : true, s = !body ? 0 : Math.min(1, Math.max(0, sewn ? ((TOP - cm[i * 2 + 1]) * CM) / long : (0.19 - y) / long));
          y += CUT * s; if (s > 0 && s < 1) b /= squash;
        }
        const l = Math.hypot(a, b, c) || 1;
        p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; q[i * 3] = a / l; q[i * 3 + 1] = b / l; q[i * 3 + 2] = c / l;
      }
      // a split pocket is sewn down along the middle, where a whole one stands off the body
      if (split && mesh.name === 'pocket') for (let i = 0; i < pos.length / 3; i++) {
        const x = cm![i * 2], open = Math.abs(x) - split, down = 1 - soft(0.3, 5, open); if (!down) continue;
        const { at, way, found } = onFront(x, cm![i * 2 + 1], 0.6); if (!found) continue;
        way.multiplyScalar(0.16 * CM); at.add(way);
        [at.x, at.y, at.z].forEach((v, k) => { p[i * 3 + k] += (v - p[i * 3 + k]) * down; });
      }
      P.needsUpdate = Q.needsUpdate = true;
    }
    // it turns about its own middle
    const lo = [9, 9, 9], hi = [-9, -9, -9], p = front.mesh.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); }
    const c = lo.map((v, k) => (v + hi[k]) / 2), put = (o: { position: { set(x: number, y: number, z: number): unknown } }, x = 0, y = 0, z = 0) => o.position.set(x - c[0], y - c[1], z - c[2]);
    for (const m of by.values()) put(m);
    // the knots, at the ends of the cords
    const cord = by.get('cord_round')!.geometry.attributes.position.array;
    knots.forEach((k, n) => {
      let low = 9; const at = [0, 0, 0]; let sum = 0;
      for (let i = 0; i < cord.length; i += 3) if (cord[i] > 0 === !!n) low = Math.min(low, cord[i + 1]);
      for (let i = 0; i < cord.length; i += 3) if (cord[i] > 0 === !!n && cord[i + 1] < low + 0.8 * CM) { at[0] += cord[i]; at[1] += cord[i + 1]; at[2] += cord[i + 2]; sum++; }
      put(k, at[0] / sum, at[1] / sum + 0.5 * CM, at[2] / sum); k.rotation.set(0.3, n ? 0.5 : -0.4, n ? 0.25 : -0.2);
    });
    // the sliders, at the top of the zip and at its foot
    sliders.forEach((s, n) => {
      const y = n ? foot - 5.4 : -10.6, { at, way } = onFront(0, y), down = onFront(0, y - 1.4).at.sub(onFront(0, y + 1.4).at).normalize();
      put(s, at.x, at.y, at.z);
      s.rotation.set(Math.atan2(-down.z, -down.y), Math.atan2(way.x, way.z), 0, 'YXZ'); if (n) s.scale.set(1, -1, 1);
    });
  }

  let painted = '', labelled = '';
  /** Paints the logo on its canvases and puts it on its piece. */
  function brand(l: Look, light: boolean) {
    const how = l.picks.logo, at = l.picks.logo && l.picks.logo !== 'No logo' ? PLACES[l.picks.place] : undefined;
    if (!at) { U.uLogoHow.value.x = -1; return; }
    const { w } = at, h = w / 2, [height, rough] = MADE[how] ?? MADE['Screen print'];
    U.uLogoBox.value.set(at.x, at.up ? foot + at.y : at.y, w * 1.08, h * 1.08);
    // the back is cut from the same side as the front, so what is printed on it is turned round
    U.uLogoHow.value.set(at.piece, at.piece === BACK ? -1 : 1, height, rough);
    const key = `${how}|${l.picks.place}|${l.colour}`; if (key === painted) return; painted = key;
    for (const [c, grey] of [[logoC, false], [upC, true]] as const) {
      const x = c.getContext('2d')!, s = 1024 / (at.units * 1.08);
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = grey ? '#000' : l.colour; x.fillRect(0, 0, 1024, 512);
      x.setTransform(s, 0, 0, s, 512, 256); paintLogo(x, face, { x: 0, y: 0, w: at.units, how }, grey, light);
    }
    logoT.needsUpdate = upT.needsUpdate = true;
  }

  return {
    group,
    dress(l: Look) {
      const p = l.picks, light = isLight(l.colour), pocket = p.pocket, zip = ZIPS[p.zip];
      mats.cloth.color.set(l.colour);
      // the light on its fibres keeps a black piece off the dark stage; on a colour it would wash the dye out
      const { r, g, b } = mats.cloth.color, black = Math.min(1, Math.max(0, (0.022 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) / 0.009));
      U.uFuzz.value = 0.004 + 0.008 * black; U.uSheen.value = 0.17 + 0.18 * black; U.uExp.value = EXPOSURE * (1 + 0.4 * black);
      mats.metal.color.set(l.front.metal); U.uMetal.value.set(l.front.metal);
      U.uTerry.value = l.weave === 'terry' ? 1 : 0; U.uFinish.value = Math.max(0, FINISHES.indexOf(p.finish)); U.uHood.value = Math.max(0, HOODS.indexOf(p.hood));
      U.uLining.value.set(light ? '#1d1d1b' : '#e3dccf');
      const kangaroo = pocket === 'Kangaroo pocket' || pocket === 'Split pocket';
      U.uPocket.value = kangaroo ? 1 : 0; U.uSplit.value = pocket === 'Split pocket' ? (zip ? 2.4 : 1.5) : 0; fitTo(p.fit, U.uSplit.value); U.uSides.value = pocket === 'Side pockets' ? foot : 0;
      by.get('pocket')!.visible = kangaroo;
      U.uZip.value.set(zip?.[0] ?? 0, zip?.[1] ?? 1); U.uTeeth.value = zip?.[2] ?? 0;
      sliders[0].visible = !!zip; sliders[1].visible = p.zip === 'Two-way zip';
      // the cord and its tips
      const cord = p.cord === 'Flat cord' ? 'flat' : p.cord && p.cord !== 'No cord' ? 'round' : '', waxed = p.cord === 'Waxed cord', knotted = p.tips === 'Knotted';
      mats.cord.color.set(light ? '#6b675e' : '#e3dccf'); mats.cord.roughness = waxed ? 0.42 : 0.8;
      by.get('metal_eyelets')!.visible = !!cord;
      for (const [n, m] of by) if (/^(cord|metal_aglets)_/.test(n)) m.visible = !!cord && n.endsWith(cord) && !(n.startsWith('metal') && (knotted || !p.tips));
      for (const k of knots) k.visible = !!cord && knotted;
      const plastic = p.tips === 'Plastic tips'; mats.tips.color.set(plastic ? '#8b867b' : l.front.metal); mats.tips.metalness = plastic ? 0 : 0.9;
      brand(l, light);
      const label = `${p.label}|${light}`; if (label !== labelled) { labelled = label; paintLabel(labelC.getContext('2d')!, p.label, light); labelT.needsUpdate = true; }
    },
    dispose() {
      for (const m of by.values()) m.geometry.dispose();
      knotG.dispose(); boxG.dispose(); depth.dispose();
      for (const m of Object.values(mats)) m.dispose();
      for (const t of [logoT, upT, labelT]) t.dispose();
    },
  };
}

/** A cord tied on itself: a tube along a trefoil, with the cord's own braid. */
function knot(THREE: Three) {
  const R = 0.2 * CM * 1.15, r = 0.3 * CM, LONG = 72, ROUND = 8, pos: number[] = [], nor: number[] = [], cm: number[] = [], index: number[] = [];
  const at = (t: number) => new THREE.Vector3((2 + Math.cos(3 * t)) * Math.cos(2 * t), (2 + Math.cos(3 * t)) * Math.sin(2 * t) * 0.92, Math.sin(3 * t) * 1.2).multiplyScalar(R);
  for (let i = 0; i <= LONG; i++) {
    const t = (i / LONG) * Math.PI * 2, c = at(t), along = at(t + 0.01).sub(at(t - 0.01)).normalize(), out = c.clone().sub(along.clone().multiplyScalar(c.dot(along))).normalize(), up = along.clone().cross(out);
    for (let j = 0; j <= ROUND; j++) {
      const a = (j / ROUND) * Math.PI * 2, n = out.clone().multiplyScalar(Math.cos(a)).add(up.clone().multiplyScalar(Math.sin(a)));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); cm.push((j / ROUND) * 1.8, (i / LONG) * 9);
      if (i < LONG && j < ROUND) { const k = i * (ROUND + 1) + j; index.push(k, k + 1, k + ROUND + 1, k + 1, k + ROUND + 2, k + ROUND + 1); }
    }
  }
  const g = new THREE.BufferGeometry(), n = pos.length / 3, set = (k: string, d: ArrayLike<number>, s: number) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(d), s));
  set('position', pos, 3); set('normal', nor, 3); set('aCm', cm, 2); set('aSeam', new Float32Array(n * 4).fill(9), 4); set('aInfo', new Float32Array(n * 3).map((_, i) => (i % 3 === 2 ? 3 : 1)), 3);
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  return g;
}
