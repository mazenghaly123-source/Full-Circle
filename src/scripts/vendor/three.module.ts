// three.js for the Home hero's 3D mark (pages/hero-mark.ts) and the sewn hoodies
// (pages/sewn.ts), as only the parts they use: the build aliases
// `three` here (astro.config.mjs), so the mark and the two add-ons it loads (SVGLoader, RoomEnvironment) get
// the same 0.160.0 source modules as the full build, without the rest of the library (about a fifth of it,
// 30 KB compressed, the phone no longer downloads and compiles). Same code, so the mark renders identically.
// The chunk keeps the full build's name (three.module), which the tests stop to show the flat mark.
// A new three.js name used by the mark or an add-on must be added here (the build fails without it).
export { WebGLRenderer } from 'three/src/renderers/WebGLRenderer.js';
export { Scene } from 'three/src/scenes/Scene.js';
export { PerspectiveCamera } from 'three/src/cameras/PerspectiveCamera.js';
export { PMREMGenerator } from 'three/src/extras/PMREMGenerator.js';
export { Group } from 'three/src/objects/Group.js';
export { Mesh } from 'three/src/objects/Mesh.js';
export { BufferGeometry } from 'three/src/core/BufferGeometry.js';
export { BufferAttribute, Float32BufferAttribute } from 'three/src/core/BufferAttribute.js';
export { MeshPhysicalMaterial } from 'three/src/materials/MeshPhysicalMaterial.js';
export { MeshStandardMaterial } from 'three/src/materials/MeshStandardMaterial.js';
export { MeshBasicMaterial } from 'three/src/materials/MeshBasicMaterial.js';
export { AmbientLight } from 'three/src/lights/AmbientLight.js';
export { DirectionalLight } from 'three/src/lights/DirectionalLight.js';
export { PointLight } from 'three/src/lights/PointLight.js';
export { BoxGeometry } from 'three/src/geometries/BoxGeometry.js';
// the sewn hoodies (pages/sewn.ts, sewn-cloth.ts): the canvases they wear, their shadows, and the renderer's own light
// code they add to
export { CanvasTexture } from 'three/src/textures/CanvasTexture.js';
export { MeshDepthMaterial } from 'three/src/materials/MeshDepthMaterial.js';
export { ShaderChunk } from 'three/src/renderers/shaders/ShaderChunk.js';
export { Color } from 'three/src/math/Color.js';
export { Vector4 } from 'three/src/math/Vector4.js';
export { Shape } from 'three/src/extras/core/Shape.js';
export { ShapePath } from 'three/src/extras/core/ShapePath.js';
export { Path } from 'three/src/extras/core/Path.js';
export { ShapeUtils } from 'three/src/extras/ShapeUtils.js';
export { Loader } from 'three/src/loaders/Loader.js';
export { FileLoader } from 'three/src/loaders/FileLoader.js';
export { Box2 } from 'three/src/math/Box2.js';
export { Matrix3 } from 'three/src/math/Matrix3.js';
export { Vector2 } from 'three/src/math/Vector2.js';
export { Vector3 } from 'three/src/math/Vector3.js';
export { ACESFilmicToneMapping, BackSide, DoubleSide, PCFSoftShadowMap, RGBADepthPacking, SRGBColorSpace } from 'three/src/constants.js';
