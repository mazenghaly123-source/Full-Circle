# The photographed garments (27 Dec 2026)

Design your sample, Home's band and How it works' demo show ready-made garments, photographed from every side, not
shapes drawn in code. Mazen, 26 Dec: "the biggest thing that makes the site look AI-generated is the small details you
generate in code … look for alternatives made by hand". The hoodie and the zip hoodie are the exception: they are live 3D again, at his
word (27 Dec; `src/scripts/pages/sewn.ts`), and `hoodies.py` takes their stills and the sketch. This page says what they are, how to make them again or add
one, and whose work they are.

## What a garment is on the site

`public/studio/1/`:

| Folder | What | Made by |
|---|---|---|
| `spin/<garment>/00.webp` … `23.webp` | 24 photos, one every 15°, 1440×1728, grey. One sheet holds the light on the cloth, its outline, trims, shine, metal, a second cloth, where it wears pale and the clouds of a wash | `turn.py`, `pack.py` |
| `spin/<garment>/places.json` | Where each logo place and the label lie on each photo (a 7 × 4 grid of points), how far they face us and which points show | `turn.py <garment> 24 0` |
| `piece/<piece>.webp`, `-l.webp`, `-s.webp` | The piece cut out on its own: a card's, the stage's before it can turn, a pencil sketch (How it works) | `stills.py` |
| `pattern/<piece>.svg` | The garment's own cutting pattern, from the flat pieces it was sewn from | `pattern.py` |
| `logo/`, `label/` | The logos and labels, cut out of their photos, to lie on the cloth | `decals.py` |
| `pick/` | The small photo beside an option | `decals.py` |

`src/scripts/pages/turntable.ts` (WebGL 2, no library, about 4 KB) dyes a photo in the colour picked, wears it where denim
wears, lays the logo and the label along its folds, and turns it with a drag, a finger or the arrow keys. Without
WebGL the still stays. `src/data/builder.ts` says which garment, dye, trims and places a design has. A phone
fetches the photo it shows and two on each side, then the rest once it is turned; it keeps ten open.

The number in the path is the version: browsers keep these files for good (`public/_headers`), so changed photos
go in a new folder (`STUDIO` in `builder.ts`, and the scripts' paths).

## The pictures of fabrics and trims

`src/assets/photos/fabric-*.jpg` and `trim-*.jpg` were made in Canva (its image generator, in Mazen's account, the
design *Full Circle: fabric + trim photos*, https://canva.link/rm1uuw87m8taj5h), as close-ups on one dark canvas in one
light. They stand in for the factory's own: a real close-up takes the place of each by its file name
([placeholders.md](./placeholders.md)), then `decals.py` is run again for `pick/`.

## Making them

A cloud session's two cores take 2 to 4 minutes a garment (6–10 seconds a photo).

1. A working folder, `.studio/` in the repo (ignored by git) or the path in `STUDIO`: `obj/glb/<id>.glb` (Sketchfab),
   `mint/glb/<name>.glb` (Mint), `poly/<scan>_Diffuse.jpg` and `_Displacement.jpg` (Poly Haven, 2K: denim_fabric_04, denmin_fabric_02,
   jogging_melange, cotton_jersey, waffle_pique_cotton, stretch_poplin, terlenka, bi_stretch).
2. `pip install bpy opencv-python-headless scipy OpenEXR pillow numpy` (`bpy` is Blender as a Python module).
3. `python3 scripts/studio/prep.py`: the stitches and the wear beside them, for the two jeans and the denim jacket whose
   stitching is only printed on the model.
4. `python3 scripts/studio/turn.py <garment> 24 7`: the photos. `… 24 0`: only where the logos go, in seconds; `… 24 7 0,12`:
   only some photos.
5. `python3 scripts/studio/pack.py <garment>`, then `npx astro dev --port 4322` and `python3 scripts/studio/stills.py <piece>`.

A new garment is an entry in `garments.py`: its file, its height in centimetres, the cloth it wears (a scan at its real
size), what each part of the model is (cloth, trim, metal, button, thread, or dropped) and where its logos go, in
centimetres from its middle. `fit=1` keeps a wide one inside its photo on every side. Look at it at a few angles before the
whole turn, at full size, and at its logos front, side and back. Look for models made in CLO or Marvelous
Designer: they have a real pattern, real folds and real seams.

Denim is what gives a drawing away: smooth, it looks like velvet. Its indigo is a worn pair's own (a photo of one, by its light
and dark), it wears pale at the thighs, the seat, the creases of the hip and the top of every fold, and a seam only on
its ridges (`denim_fade` and the `fade` part of `cloth()`).

`tests/unit/sample.spec.ts` fails when an answer has no garment, a photo is missing, or a logo's place is hidden from the side it
is shown from.

## Whose they are

The makers are credited on Design your sample (*Model credits*, `src/data/credits.ts`), as CC BY 4.0 asks. All are on
https://sketchfab.com/3d-models/<id>.

| Garment | Model | Maker | Changed |
|---|---|---|---|
| Jeans: straight, slim, tapered, bootcut, flare, wide | `0ad985ca4f584b42bd2bfe4c009d4a46` | sivayuce | A known brand's pocket arcs, tab and patch taken off; the legs re-cut for each fit |
| Jeans: baggy | `5a9b5a0ce4944cad97fc9e2d6ddfc6a4` | artemlevandovskiy24 | Print taken off, stitching sewn again |
| Jeans: skinny | `35b2c9363cd441ba860c776be39b41bb` | artemlevandovskiy24 | The same |
| Denim jacket | `a685d590d0724ea4a27aeb2aaa851c89` | digitalfashionwear | New denim |
| The hoodie's pattern | `97611a53e3b846f69e0655b210f72b2f` | virtualpandora | Its flat pieces, laid out |
| T-shirt | `5a21282b2e454d1696547148f617d3d0` | Tabbuso | New cloth |
| Polo | `7133823ee1c5439ca6e0ad35f0670d9e` | albertoch | Print taken off |
| Tank top | `d6b2561de39f423f9c7a2e7944485beb` | Shift4cube | New cloth |
| Shirt | `ab5e592ccab34ed0ad2777f9b32c2e0f` | johnniemaneiro | New cloth |
| Shirt with two pockets, overshirt | `dcd980a74cd44a1dbde7f8ad4d5818db` | mohamad.sherif | New cloth |
| Sweatpants | `8939b47916ab4b2486a3fa2613eac54c` | ARizegroup | New cloth |
| Shorts | `0c8df5efed3d4bcf93ab2ca341cd34cb` | NairoDraw | New cloth |
| Tailored pants | `396c9131c4124e269ec0d44a40b33540` | shawn0172181 | New cloth |
| Cargo, four pockets | `50fd334123164e3eaeb95fffd88f166b` | assetfactory | New cloth |
| Puffer | `10bcdbce52954c61bf37846cc1d82ce7` | maxsbond.work | A known brand's badge taken off |
| The jacket's pattern | `7d95660645834760a0a638775e5fe4a7` | oluwaphemi | Its flat pieces, laid out |

Mint (https://mint.gg, CC0): the sweatshirt, the cargo with two pockets, and the work, coach, bomber, varsity
and windbreaker jackets. Poly Haven (https://polyhaven.com/textures/fabric, CC0): the cloth every garment wears.

The icons (`src/data/icons.ts`) are ready-made too: Hugeicons' free set (https://hugeicons.com, MIT) and one from Iconoir
(https://iconoir.com, MIT, © Luca Burgio), by way of Iconify, with one detail of each in Signal Red.
