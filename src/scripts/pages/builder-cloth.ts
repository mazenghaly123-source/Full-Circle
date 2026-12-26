// Design your sample: the cloth of the sewn garments (26 Dec 2026, in place of the inflated drawings Mazen turned down).
// Each is a real pattern, sewn and hung in a cloth simulation, one model for each fit that needs its own
// (src/assets/models). A model holds points only, each with its place on the pattern in centimetres, how far it is
// from a seam and from its stitches, and how open to the light it is. Everything else is drawn here, on the pattern
// itself as the factory works: the knit, the twill and the rib, the seams and the stitches, the wash, the logo. The
// hoodies (builder-hoodie.ts) draw their own zip, pockets and lining too; the other pieces (builder-sewn.ts, PAINTED
// in the shaders) wear what is painted from their flat.
import { paintLabel, paintLogo } from './builder-paint';
import type { Look } from './builder-3d';

export type Three = typeof import('three');
/** What a model says of itself beside its points: a centimetre in its own units, where its pieces are on the flat drawing
 *  (`back`: the ones on the back view) and, for trousers, the heights of the waist, the crotch and the hem. */
export type Head = { cm?: number; map?: Record<string, number[][]>; back?: number[]; legs?: [waist: number, crotch: number, hem: number] };
export type Part = { name: string; kind: string; attributes: Record<string, [Float32Array, number]>; index: Uint32Array };

const EXPOSURE = 0.76;

/** A model file: gzip, then one byte plane at a time, each number as its step from the one before it. */
export async function unpack(bytes: ArrayBuffer): Promise<{ head: Head; parts: Part[] }> {
  const b = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(b.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n)));
  let at = 4 + n;
  const plane = (count: number) => {
    const lo = b.subarray(at, at + count), hi = b.subarray(at + count, at + 2 * count), out = new Uint16Array(count);
    at += 2 * count;
    for (let i = 0, p = 0; i < count; i++) { const z = lo[i] | (hi[i] << 8); p = (p + ((z >>> 1) ^ -(z & 1))) & 65535; out[i] = p; }
    return out;
  };
  const parts = head.meshes.map((m: { n: string; m: string; v: number; t: number; u?: number[] }) => {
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
  return { head, parts };
}

// ---- the fabric, as the light sees it ----
const TONE = `
uniform float uExp;
// true to the swatch: colours keep their hue until close to white (Khronos' neutral curve)
vec3 fcTone(vec3 c){ c *= uExp; float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x-6.25*x*x : .04; c -= o*.2; float p = max(c.r, max(c.g, c.b)); const float s = .76, d = .24; if (p < s) return c; float n = 1.-d*d/(p+d-s); c *= n/p; return mix(vec3(n), c, 1./(.15*(p-n)+1.)); }`;

const VERTEX = `#include <common>
attribute vec4 aSeam; attribute vec3 aInfo; attribute vec2 aCm; varying vec4 vSeam; varying vec3 vInfo; varying vec2 vCm; varying float vPiece;
#ifdef PAINTED
attribute vec2 aFlat; varying vec2 vFlat;
#endif`;
const VERTEX_SET = `#include <begin_vertex>
vSeam = aSeam; vCm = aCm; vPiece = floor(aInfo.z/4.+.01); vInfo = vec3(aInfo.xy, aInfo.z-4.*vPiece);
#ifdef PAINTED
vFlat = aFlat;
#endif`;

const COMMON = `
varying vec4 vSeam; varying vec3 vInfo; varying vec2 vCm; varying float vPiece;
uniform float uPocket, uTerry, uMelange, uLeak, uFuzz, uSheen, uFinish, uTeeth; uniform sampler2D uLogo, uLogoUp; uniform vec4 uLogoBox, uLogoHow;
#ifdef PAINTED
varying vec2 vFlat; uniform sampler2D uPaint, uUp; uniform vec3 uBase, uThread, uPale; uniform float uWeave, uFade, uLegs, uSewn, uTall;
#else
uniform float uHood, uSplit, uSides; uniform vec2 uZip; uniform vec3 uMetal, uLining;
#endif
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec2 vg(vec2 p){ const float e = .35; return vec2(vn(p+vec2(e,0))-vn(p-vec2(e,0)), vn(p+vec2(0,e))-vn(p-vec2(0,e)))/(2.*e); }
float cloud(vec2 p){ return vn(p)*.55 + vn(p*2.1+7.3)*.29 + vn(p*4.3+3.1)*.16; }
bool on(float piece){ return abs(vPiece-piece) < .5; }
float gAo, gStitch, gGroove, gRib, gTeeth, gPrint, gPx, gRow;
// the face of the fabric: which way its surface leans, on the pattern
vec2 weave(float kind, float terry, float px){
  vec2 p = vCm; float fine = 1.-smoothstep(.06,.2,px);
  if (kind < .5) { vec2 w = p/vec2(.15,.105); return (1.-smoothstep(.35,.9,px/.15))*(1.+.5*terry)*vec2(.30*cos(6.28318*w.x), .14*sin(6.28318*w.y + 2.2*sin(6.28318*w.x))) + .05*vg(p*1.7) + .09*vg(p*6.1)*fine; }   // a knit: columns of small loops, and the soft unevenness of fleece
  if (kind < 2.5) { float a = 6.28318*(p.x*.86+p.y*.5)/.13; return (1.-smoothstep(.35,.95,px/.13))*.24*vec2(.86,.5)*cos(a) + .07*vg(p*1.2) + .13*vg(p*vec2(6.,1.4))*(1.-smoothstep(.08,.3,px)); }   // denim and twill: fine diagonals
  if (kind < 4.5) { vec2 w = p/.085; return (1.-smoothstep(.3,.9,px/.085))*.14*cos(6.28318*w) + .05*vg(p*1.4) + (kind > 3.5 ? .20*vg(p*vec2(1.1,8.)) + .20*vg(p*vec2(8.,1.1)) : vec2(0.))*(1.-smoothstep(.08,.3,px)); }   // poplin, and linen with its thick and thin yarns
  if (kind < 5.5) return .16*vg(p*.8) + .10*vg(p*2.6);                      // nylon: a light crinkle
  if (kind < 6.5) return .10*vg(p*1.1) + .34*vg(p*4.6)*(1.-smoothstep(.08,.26,px));   // leather: its grain
  vec2 w = p/.21; return (1.-smoothstep(.3,.9,px/.21))*.42*vec2(cos(6.28318*w.x)*sin(6.28318*w.y), sin(6.28318*w.x)*cos(6.28318*w.y)) + .05*vg(p*1.7);   // pique: small cells
}
// a row of stitches drawn on the pattern: x across it, s along it, dir the way x grows
void sew(float x, float s, vec2 dir, inout vec2 g){
  float aa = max(gPx*.75,.012), f = fract(s/.40), al = smoothstep(.0,max(.10,gPx*2.),.5-abs(f-.5)-.07), row = 1.-smoothstep(.05-aa*.5,.05+aa,abs(x)), sg = sign(x);
  g += dir*sg*abs(x)*2.6*exp(-x*x/.030)*(1.-smoothstep(.1,.4,gPx)) - dir*sg*row*al*.9*clamp(abs(x)/.05,0.,1.)*(1.-smoothstep(.05,.16,gPx));
  gRow = max(gRow, row*al*min(1.,.16/gPx));
}`;

const COLOUR = `#include <color_fragment>
{
#ifndef PAINTED
  // a split pocket stops short of the middle
  if (uSplit > 0. && on(8.) && abs(vCm.x) < uSplit) discard;
#endif
  gPx = max(length(dFdx(vCm)), length(dFdy(vCm)));             // centimetres under one pixel: detail finer than that fades out
  gTeeth = 0.; vec3 c = diffuseColor.rgb; float m = vn(vCm*vec2(9.,3.2))*.6 + vn(vCm*vec2(21.,8.))*.4 - .5; bool plainDye = uFinish < .5;
#ifdef PAINTED
  { vec2 p = vCm + vPiece*41.7; bool in1 = abs(vInfo.z-2.) < .5;
    if (uWeave > .5 && uWeave < 1.5) {
      // denim: slubs down the warp and a few across, worn pale where a leg bends, sits and rubs, and along its seams
      vec3 q = sqrt(c); q *= 1. + ((vn(vec2(p.x*7.,p.y*.42))*.6+vn(vec2(p.x*17.,p.y*1.1))*.4-.5)*.34 + (vn(vec2(p.x*.55,p.y*8.))-.5)*.14)*(1.15-.85*q.r);
      float worn = exp(-pow((vSeam.x-.3)/.24, 2.)), f = 0.;
      if (uLegs > .5 && !in1) {
        float x = vCm.x, y = vCm.y/uTall; bool fr = vPiece < 2.5;
        if (fr) { f = exp(-pow((x-9.8)/6.4, 2.))*smoothstep(-86.,-50.,y)*(1.-smoothstep(-30.,-12.,y));
          // whiskers: soft creases that run out from the fly
          vec2 w = vec2(x+3., y+20.); float a = atan(w.y, w.x), r = length(w), l = .5+.5*sin(a*19. + 3.2*vn(vec2(a*3.+5.*vPiece, r*.12))); f += .42*l*l*smoothstep(5.,11.,r)*(1.-smoothstep(12.,25.,r))*(1.-smoothstep(.25,.8,abs(a-.02))); }
        else { f = .8*exp(-pow((x-13.)/7.5, 2.)-pow((y+17.)/9.5, 2.)) + .35*exp(-pow((x-9.)/7., 2.))*smoothstep(-104.,-80.,y)*(1.-smoothstep(-72.,-62.,y));
          f += .30*smoothstep(.40,.8, vn(vec2(x*.26+y*.12, y*.36)))*exp(-pow((y+61.)/7., 2.)); }
      }
      q = mix(q, uPale, uFade*(.16 + .46*f + .34*worn*(.35+.65*vn(p*1.3)) + .16*(cloud(p*.09)-.4))); if (in1) q = mix(q, uPale, .38);
      c = q*q;
    } else c *= 1. + m*uMelange + .10*(vn(vCm*.35)-.5) + (uWeave > 3.5 && uWeave < 4.5 ? (vn(vec2(p.x*1.1,p.y*13.))+vn(vec2(p.x*13.,p.y*1.1))-1.)*.22 : 0.);
  }
#else
  bool lining = uHood > 1.5 && on(6.); if (lining) { c = uLining; plainDye = true; }
  c *= 1. + m*uMelange; c *= 1. + .10*(vn(vCm*.35)-.5);
#endif
  // the finish: the dye takes unevenly, wears along the seams, fades in clouds, or is bleached in patches
  if (!plainDye) {
    vec2 p = vCm + vPiece*41.7; float worn = exp(-pow((vSeam.x-.32)/.28, 2.)); vec3 q = sqrt(c); const vec3 pale = vec3(.90,.88,.84);
    if (uFinish < 1.5) q *= 1. - .08*exp(-vSeam.x*vSeam.x/.5) + .12*(cloud(p*.11)-.5);
    else if (uFinish < 2.5) { q = mix(q, pale, .05+.09*cloud(p*.45)); q = mix(q, pale, worn*(.08+.16*vn(p*1.4))); }
    else if (uFinish < 3.5) { q = mix(q, pale, .10+.09*smoothstep(.34,.68,cloud(p*.09))); q = mix(q, pale, worn*(.10+.2*vn(p*1.1))); }
    else { float n = cloud(p*.24 + 2.4*vec2(cloud(p*.11), cloud(p*.11+9.))), crease = 1.-abs(2.*cloud(p*.42+n*2.6)-1.); q = mix(q, pale, .15 + .24*smoothstep(.42,.62,n) + .17*smoothstep(.90,.99,crease)*(1.-smoothstep(.3,.9,gPx))); }
    c = q*q;
  }
#ifdef PAINTED
  // what is drawn on the piece, as the difference it makes to its plain colour
  if (vFlat.x > 0.) { vec3 up = texture2D(uUp, vFlat).rgb; gTeeth = smoothstep(.25,.6, up.r-up.b); c = max(c + texture2D(uPaint, vFlat).rgb - uBase, vec3(.0015)); }
#else
  // the zip down the middle: its teeth, and the tape beside them
  if (uZip.x > 0. && (on(1.) || on(7.))) {
    float x = abs(vCm.x), aa = max(gPx*.7,.02), in0 = 1.-smoothstep(uZip.x-aa, uZip.x+aa, x), f = fract(vCm.y/uZip.y + step(0.,vCm.x)*.5);
    float tooth = mix(smoothstep(.08,.24,f)*(1.-smoothstep(.76,.92,f)), .62, smoothstep(.3,.8,gPx/uZip.y));
    gTeeth = in0*tooth; c = mix(c*mix(.30, 1., smoothstep(uZip.x+.30-aa, uZip.x+.30+aa, x)), mix(vec3(.010), uMetal, tooth), in0);
  }
#endif
  // the logo, printed on its piece of the pattern
  { vec2 q = (vCm-uLogoBox.xy)/uLogoBox.zw; q.x *= uLogoHow.y; float here = on(uLogoHow.x) && max(abs(q.x), abs(q.y)) < .5 && vInfo.z < 1.5 ? 1. : 0.;
    gPrint = here*smoothstep(.03,.3, texture2D(uLogoUp, q+.5).r); c = mix(c, texture2D(uLogo, q+.5).rgb*(1.+m*uMelange*.5), gPrint); }
  diffuseColor.rgb = c;
}`;

const NORMAL = `
{
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), N = normal; vec2 s0 = dFdx(vCm), s1 = dFdy(vCm);
  vec3 a1 = cross(q1, N), a0 = cross(N, q0); vec3 T = a1*s0.x + a0*s1.x, B = a1*s0.y + a0*s1.y; float dt = max(dot(T,T), dot(B,B)); dt = dt == 0. ? 0. : inversesqrt(dt); T *= dt; B *= dt;
  float px = gPx, kind = vInfo.z, rib = 1.-smoothstep(.3,.7,abs(kind-1.)), braid = step(2.5,kind), inside = smoothstep(1.4,1.8,kind)*(1.-braid);
  vec2 g = vec2(0.); gRow = 0.; float ax = abs(vCm.x), sx = sign(vCm.x), shade = 1.;
#ifdef PAINTED
  g += (1.-rib)*weave(uWeave, uTerry, px); if (uWeave < .5) g += inside*.5*vg(vCm*vec2(7.,5.))*(1.-smoothstep(.05,.16,px));
  // a woven seam puckers a little on both sides
  if (uWeave > .5 && inside < .5) g += .5*exp(-vSeam.x*vSeam.x/1.6)*vg(vCm*1.15+vPiece*9.) + .25*exp(-vSeam.x*vSeam.x/.5)*vg(vCm*2.6);
#else
  if (on(6.) && abs(uHood-1.) > .5) inside = 0.;                // a lined hood shows its lining's face
  g += (1.-rib)*(1.-inside)*weave(0., uTerry, px); g += inside*(.05*vg(vCm*1.7) + .09*vg(vCm*6.1)*(1.-smoothstep(.06,.2,px)) + .5*vg(vCm*vec2(7.,5.))*(1.-smoothstep(.05,.16,px)));
#endif
  // the rib: rounded columns
  float rp = .46, rx = fract(vCm.x/rp)-.5, rf = 1.-smoothstep(.45,1.1, px/rp*2.); float prof = sin(6.28318*rx); g.x += rib*rf*1.15*prof*(.55+.45*abs(prof)); g += rib*.05*vg(vCm*vec2(3.,1.2));
  // the cord: a round braid
  { float bf = 1.-smoothstep(.35,1., px/.13); vec2 a = vec2(vCm.x/.314+vCm.y/.42, vCm.x/.314-vCm.y/.42); float wv = step(.5, fract(floor(a.x)*.5+floor(a.y)*.5)); vec2 fa = fract(a)-.5; vec2 gb = wv > .5 ? vec2(1.,1.)*sin(6.28318*fa.x) : vec2(1.,-1.)*sin(6.28318*fa.y); g = mix(g, .55*bf*gb + .05*vg(vCm*9.), braid); }
  gRib = rib*rf*(.5+.5*cos(6.28318*rx));
#ifndef PAINTED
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
#endif
  // the logo's height: printed flat, or raised off the fabric
  { vec2 q = (vCm-uLogoBox.xy)/uLogoBox.zw, e = vec2(1.5/1024.,1.5/512.); q.x *= uLogoHow.y; vec2 v = q+.5; float here = on(uLogoHow.x) && max(abs(q.x), abs(q.y)) < .49 && vInfo.z < 1.5 ? 1. : 0.;
    vec2 up = vec2((texture2D(uLogoUp, v+vec2(e.x,0.)).r-texture2D(uLogoUp, v-vec2(e.x,0.)).r)*uLogoHow.y/(2.*e.x*uLogoBox.z), (texture2D(uLogoUp, v+vec2(0.,e.y)).r-texture2D(uLogoUp, v-vec2(0.,e.y)).r)/(2.*e.y*uLogoBox.w))*uLogoHow.z;
    g = g*(1.-gPrint*(uLogoHow.z > .05 ? .9 : .55)) + here*clamp(up, -1.5, 1.5); }
  vec3 n = N - g.x*T - g.y*B;
  // seams and stitches, measured from the sewn line: x from the seam, y from the stitch row, z along it, w half the gap of a twin needle
  float dd = dot(q0, a1), sg = sign(dd); vec3 gd = (a1*dFdx(vSeam.x) + a0*dFdy(vSeam.x))*sg, gs = (a1*dFdx(vSeam.y) + a0*dFdy(vSeam.y))*sg; gd /= length(gd)+1e-9; gs /= length(gs)+1e-9;
  float d = vSeam.x, wd = max(.07, px*.8); gGroove = exp(-(d*d)/(wd*wd*1.6))*min(1., .11/px*1.2+.25); n -= gd*(.75*smoothstep(.34,.05,d)*(1.-smoothstep(.12,.4,px)));
  float x = abs(vSeam.y)-vSeam.w, aa = max(px*.75,.012), hw = .05; float f = fract(vSeam.z/.40), al = smoothstep(.0,max(.10,px*2.),.5-abs(f-.5)-.07); float row = (1.-smoothstep(hw-aa*.5, hw+aa, abs(x)))*step(vSeam.y, 3.)*(1.-inside); gStitch = max(row*al*min(1., .16/px), gRow);
  float sgx = sign(vSeam.y)*sign(x), near = exp(-x*x/.030)*step(vSeam.y,3.); n += gs*sgx*near*abs(x)*2.6*(1.-smoothstep(.1,.4,px)); n += gs*sgx*row*al*.9*clamp(abs(x)/hw,0.,1.)*(1.-smoothstep(.05,.16,px));
  gAo = mix(vInfo.y, vInfo.x, uPocket);
#ifdef PAINTED
  // what is drawn stands off the cloth, or is sunk into it
  { float here = step(1e-4, vFlat.x), h0 = texture2D(uUp, vFlat).r, hx = texture2D(uUp, vFlat+dFdx(vFlat)).r-h0, hy = texture2D(uUp, vFlat+dFdy(vFlat)).r-h0;
    n -= here*uSewn*sg*(hx*a1 + hy*a0)/max(abs(dd), 1e-9); shade *= 1.-here*.55*smoothstep(.42,.12,h0); }
#else
  if (uSplit > 0. && on(1.)) gAo = mix(vInfo.y, gAo, smoothstep(uSplit-.2, uSplit+.5, ax));
#endif
  normal = normalize(n); gAo *= shade;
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
#ifdef PAINTED
  // the thread's own colour
  { vec3 t = mix(vec3(1.), uThread/max(diffuseColor.rgb, vec3(.004)), .85*gStitch*step(0., uThread.r)); reflectedLight.directDiffuse *= t; reflectedLight.indirectDiffuse *= t; }
#endif
  vec3 th = reflectedLight.directDiffuse+reflectedLight.indirectDiffuse; reflectedLight.directDiffuse += th*.26*gStitch;
}`;

// ---- what every sewn garment is put together with ----
/** How high a logo stands off the fabric, in centimetres, and how matt it is. */
const MADE: Record<string, [height: number, rough: number]> = {
  Embroidery: [0.1, 0.62], 'Screen print': [0.012, 0.8], 'Puff print': [0.2, 0.74], 'DTF print': [0.02, 0.5], 'Heat transfer': [0.02, 0.42], Applique: [0.12, 0.88], Chenille: [0.26, 0.95],
};
/** Where a logo goes: the piece, its place on the pattern and its width in centimetres, how wide the flat draws it, and
 *  -1 where the piece was cut from its other side, so that what is printed on it reads the right way. */
export type Place = { piece: number; x: number; y: number; w: number; units: number; way: 1 | -1 };
/** The finishes in the shaders' order, from a plain dye. */
const FINISHES = ['Plain dye', 'Garment dye', 'Pigment dye', 'Vintage wash', 'Acid wash'];

export type Garment = { group: InstanceType<Three['Group']>; dress(l: Look): void; dispose(): void };
export type Mesh = InstanceType<Three['Mesh']>;
/** A part of the model, with its points as the model has them: a fit made from another one starts from there. */
export type Sewn = { mesh: Mesh; pos: Float32Array; nor: Float32Array; cm?: Float32Array; info?: Float32Array };

export function fabricOf(THREE: Three, face: string) {
  const colour = (hex = '#ffffff') => new THREE.Color(hex);
  const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texture = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const logoC = canvas(1024, 512), upC = canvas(1024, 512), labelC = canvas(512, 246), logoT = texture(logoC, true), upT = texture(upC, false), labelT = texture(labelC, true);

  const U = {
    uPocket: { value: 1 }, uTerry: { value: 0 }, uMelange: { value: 0.12 }, uLeak: { value: 3.2 }, uFuzz: { value: 0.012 }, uSheen: { value: 0.35 }, uExp: { value: EXPOSURE },
    uFinish: { value: 0 }, uTeeth: { value: 0 }, uLogo: { value: logoT }, uLogoUp: { value: upT },
    uLogoBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uLogoHow: { value: new THREE.Vector4(-1, 1, 0, 1) },
  };
  type Uniforms = Record<string, { value: unknown }>;
  type Options = ConstructorParameters<Three['MeshStandardMaterial']>[0];
  const std = (o: Options) => { const m = new THREE.MeshStandardMaterial(o); m.shadowSide = THREE.DoubleSide; return m; };
  /** The cloth itself, with the garment's own answers; `painted` for one that wears its flat. */
  const cloth = (o: Options, u: Uniforms, painted = false) => {
    const m = std(o); if (painted) m.defines = { ...m.defines, PAINTED: 1 };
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
    m.customProgramCacheKey = () => (painted ? 'fc-painted' : 'fc-cloth');
    return m;
  };
  /** Metal, plastic and labels: three's own material, in the same tones. */
  const plain = (o: Options) => {
    const m = std(o);
    m.onBeforeCompile = (s) => {
      s.uniforms.uExp = { value: EXPOSURE };
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${TONE}`).replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = fcTone(gl_FragColor.rgb);');
    };
    m.customProgramCacheKey = () => 'fc-plain';
    return m;
  };
  type Material = ReturnType<typeof std>;
  const metal = plain({ metalness: 0.9, roughness: 0.34, envMapIntensity: 0.8 });
  const label = plain({ roughness: 0.85, envMapIntensity: 0.3, transparent: true, map: labelT });

  /** The model's parts as meshes, in one group. */
  function assemble(parts: Part[], materialOf: (p: Part) => Material) {
    const group = new THREE.Group(), by = new Map<string, Mesh>(), base: Sewn[] = [];
    for (const p of parts) {
      const g = new THREE.BufferGeometry();
      for (const [k, [d, s]] of Object.entries(p.attributes)) g.setAttribute(k, new THREE.BufferAttribute(k === 'position' || k === 'normal' ? d.slice() : d, s));
      g.setIndex(new THREE.BufferAttribute(p.index, 1));
      const m = new THREE.Mesh(g, materialOf(p));
      m.name = p.name; m.receiveShadow = true; m.castShadow = p.kind !== 'label'; m.frustumCulled = false;
      by.set(p.name, m); group.add(m);
      base.push({ mesh: m, pos: p.attributes.position[0], nor: p.attributes.normal[0], cm: p.attributes.aCm?.[0], info: p.attributes.aInfo?.[0] });
    }
    group.scale.setScalar(1.01);
    return { group, by, base };
  }

  let painted = '', labelled = '';
  return {
    THREE, U, colour, canvas, texture, cloth, plain, metal, label, assemble,
    /** The dye, its finish and its fabric. */
    dye(m: Material, l: Look) {
      m.color.set(l.colour);
      // the light on its fibres keeps a black piece off the dark stage; on a colour it would wash the dye out
      const { r, g, b } = m.color, black = Math.min(1, Math.max(0, (0.022 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) / 0.009));
      U.uFuzz.value = 0.004 + 0.008 * black; U.uSheen.value = 0.17 + 0.18 * black; U.uExp.value = EXPOSURE * (1 + 0.4 * black);
      U.uTerry.value = l.weave === 'terry' ? 1 : 0; U.uFinish.value = Math.max(0, FINISHES.indexOf(l.picks.finish));
      metal.color.set(l.front.metal);
    },
    /** Paints the logo and puts it on its piece; with no place, takes it off. */
    brand(l: Look, light: boolean, at?: Place) {
      if (!at || !l.picks.logo || l.picks.logo === 'No logo') { U.uLogoHow.value.x = -1; return; }
      const how = l.picks.logo, [height, rough] = MADE[how] ?? MADE['Screen print'];
      U.uLogoBox.value.set(at.x, at.y, at.w * 1.08, at.w * 0.54); U.uLogoHow.value.set(at.piece, at.way, height, rough);
      const key = `${how}|${at.units}|${l.colour}`; if (key === painted) return; painted = key;
      for (const [c, grey] of [[logoC, false], [upC, true]] as const) {
        const x = c.getContext('2d')!, s = 1024 / (at.units * 1.08);
        x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = grey ? '#000' : l.colour; x.fillRect(0, 0, 1024, 512);
        x.setTransform(s, 0, 0, s, 512, 256); paintLogo(x, face, { x: 0, y: 0, w: at.units, how }, grey, light);
      }
      logoT.needsUpdate = upT.needsUpdate = true;
    },
    tag(kind: string, light: boolean) {
      const key = `${kind}|${light}`; if (key === labelled) return; labelled = key;
      paintLabel(labelC.getContext('2d')!, kind, light); labelT.needsUpdate = true;
    },
    dispose() { for (const x of [logoT, upT, labelT, metal, label]) x.dispose(); },
  };
}
export type Fabric = ReturnType<typeof fabricOf>;
