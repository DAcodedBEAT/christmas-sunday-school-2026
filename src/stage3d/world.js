import { canvasOf, channels } from "../art/raster.js";
import { WORLD } from "../backdrop.js";
import { createSnappedOutput } from "./render-target.js";

const THREE_MODULE = "../../vendor/three/three.module.js";
const BRIGHTEST = 255;
const CUTOUT_ALPHA = 0.5;
const BYTES_PER_PIXEL = 4;

function createWorld(THREE, { canvas, palette, onLost }) {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(WORLD.width, WORLD.height, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(
    new THREE.Color(...channels(palette.wall).map((channel) => channel / BRIGHTEST)),
  );
  canvas.addEventListener("webglcontextlost", onLost);

  const output = createSnappedOutput(THREE, { ...WORLD, palette });
  const camera = new THREE.OrthographicCamera(0, WORLD.width, 0, WORLD.height, -1, 1);
  const scene = new THREE.Scene();
  const card = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  const textures = new Map();
  const cards = [];

  function textureOf({ key, grid }) {
    if (!textures.has(key)) {
      const texture = new THREE.CanvasTexture(canvasOf(grid));
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;
      texture.flipY = false;
      textures.set(key, texture);
    }
    return textures.get(key);
  }

  function cardAt(index) {
    if (!cards[index]) {
      const material = new THREE.MeshBasicMaterial({
        transparent: true,
        alphaTest: CUTOUT_ALPHA,
        depthTest: false,
        side: THREE.DoubleSide,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.DstColorFactor,
        blendDst: THREE.OneFactor,
      });
      cards[index] = new THREE.Mesh(card, material);
      cards[index].renderOrder = index;
      scene.add(cards[index]);
    }
    return cards[index];
  }

  function place(item, index) {
    const mesh = cardAt(index);
    const { material } = mesh;
    if (material.map === null) material.needsUpdate = true;
    material.map = textureOf(item);
    material.blending = item.glow ? THREE.CustomBlending : THREE.NormalBlending;
    material.color.setScalar(item.glow ?? 1);
    mesh.scale.set(item.grid.width, item.grid.height, 1);
    mesh.position.set(item.left, item.top, 0);
    mesh.visible = true;
  }

  function render(items) {
    items.forEach(place);
    cards.slice(items.length).forEach((mesh) => (mesh.visible = false));
    renderer.setRenderTarget(output.target);
    renderer.render(scene, camera);
    output.show(renderer);
  }

  function unsnappedPixels() {
    const pixels = new Uint8Array(WORLD.width * WORLD.height * BYTES_PER_PIXEL);
    renderer.readRenderTargetPixels(output.target, 0, 0, WORLD.width, WORLD.height, pixels);
    return pixels;
  }

  function dispose() {
    canvas.removeEventListener("webglcontextlost", onLost);
    textures.forEach((texture) => texture.dispose());
    cards.forEach(({ material }) => material.dispose());
    card.dispose();
    output.dispose();
    renderer.dispose();
  }

  return { render, unsnappedPixels, dispose };
}

export async function loadWorld(parts) {
  return createWorld(await import(THREE_MODULE), parts);
}
