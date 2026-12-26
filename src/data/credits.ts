// Who made the 3D garments behind Design your sample and How it works (docs/turntables.md says which is which, and what
// was changed). Sketchfab's are under CC BY 4.0, which asks for the maker's name, a link and a word on the changes; the
// jackets, the zip hoodie, the sweatshirt and one cargo are Mint's, and the fabrics they wear Poly Haven's, both CC0.
const model = (id: string) => `https://sketchfab.com/3d-models/${id}`;
export const LICENCE = 'https://creativecommons.org/licenses/by/4.0/';
export const MODEL_MAKERS: readonly [maker: string, ...models: string[]][] = [
  ['sivayuce', model('0ad985ca4f584b42bd2bfe4c009d4a46')],
  ['artemlevandovskiy24', model('5a9b5a0ce4944cad97fc9e2d6ddfc6a4'), model('35b2c9363cd441ba860c776be39b41bb')],
  ['digitalfashionwear', model('a685d590d0724ea4a27aeb2aaa851c89')],
  ['virtualpandora', model('97611a53e3b846f69e0655b210f72b2f')],
  ['Tabbuso', model('5a21282b2e454d1696547148f617d3d0')],
  ['albertoch', model('7133823ee1c5439ca6e0ad35f0670d9e')],
  ['Shift4cube', model('d6b2561de39f423f9c7a2e7944485beb')],
  ['johnniemaneiro', model('ab5e592ccab34ed0ad2777f9b32c2e0f')],
  ['mohamad.sherif', model('dcd980a74cd44a1dbde7f8ad4d5818db')],
  ['ARizegroup', model('8939b47916ab4b2486a3fa2613eac54c')],
  ['NairoDraw', model('0c8df5efed3d4bcf93ab2ca341cd34cb')],
  ['shawn0172181', model('396c9131c4124e269ec0d44a40b33540')],
  ['assetfactory', model('50fd334123164e3eaeb95fffd88f166b')],
  ['maxsbond.work', model('10bcdbce52954c61bf37846cc1d82ce7')],
  ['oluwaphemi', model('7d95660645834760a0a638775e5fe4a7')],
];
