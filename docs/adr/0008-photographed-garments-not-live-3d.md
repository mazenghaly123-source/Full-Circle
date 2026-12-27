# Photographed garments, not live 3D

Design your sample turns a garment the visitor dyes and brands (Mazen, 26 Dec 2026). It is a ready-made model, photographed
from 24 sides ahead of time in Blender; the browser dyes the photos and lays the logo on them. There is no 3D
scene in the page.

## Why

- **Realism.** Real light, folds and cloth need path tracing and models of up to a million faces. A phone cannot draw
  that; it can show a photo of it. The two versions drawn live in code (inflated shapes, then a sewn hoodie)
  looked weak to Mazen, and the second took an hour for one garment.
- **Ready-made models.** People sell and share garments made in CLO, with a real pattern and real seams. Photographing them
  lets a new garment take minutes, whatever its file weighs.
- **Weight.** About 1 MB for all of a garment's sides, of which one 40 KB photo shows first. The models themselves are 5 to 60 MB each.
- **Every colour from one set.** A photo is kept as layers (light, outline, trims, shine, wear), so ten washes, eleven colours,
  eight metals and seven kinds of logo need no photo of their own.

## Consequences

- It turns in steps of 15°, round one axis: no zoom, no view from above.
- An option shows only if a layer or a garment holds it. The small ones (a pocket, a hem, a lining) go on the spec sheet
  without changing the picture, and the step says so.
- A new piece, cut or cloth is a new set of photos: `scripts/studio/`, [turntables.md](../turntables.md).
- The models' makers are credited on the page (CC BY 4.0).
- three.js stays for the hero's mark only.

**Amended the same day:** the hoodie and the zip hoodie went back to the sewn, live 3D (`src/scripts/pages/sewn.ts`): Mazen saw both and
preferred it. The rest stays photographed.
