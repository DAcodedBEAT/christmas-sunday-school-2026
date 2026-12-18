import { BAYER_CELLS, BAYER_ORDER } from "../art/bayer.js";
import { channels } from "../art/raster.js";

const BRIGHTEST = 255;
const FULL_VIEW = 2;

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

function fragmentShader(colorCount) {
  const ranks = BAYER_CELLS * BAYER_CELLS;
  return `
    uniform sampler2D frame;
    uniform vec3 palette[${colorCount}];
    uniform float bayer[${ranks}];
    varying vec2 vUv;
    void main() {
      vec3 seen = texture2D(frame, vUv).rgb;
      vec3 nearest = palette[0];
      vec3 second = palette[0];
      float nearestGap = 1e9;
      float secondGap = 1e9;
      for (int index = 0; index < ${colorCount}; index += 1) {
        float gap = distance(seen, palette[index]);
        if (gap < nearestGap) {
          secondGap = nearestGap;
          second = nearest;
          nearestGap = gap;
          nearest = palette[index];
        } else if (gap < secondGap) {
          secondGap = gap;
          second = palette[index];
        }
      }
      ivec2 cell = ivec2(mod(gl_FragCoord.xy, ${BAYER_CELLS}.0));
      float threshold = (bayer[cell.y * ${BAYER_CELLS} + cell.x] + 0.5) / ${ranks}.0;
      float pull = nearestGap / (nearestGap + secondGap + 1e-6);
      gl_FragColor = vec4(pull > threshold ? second : nearest, 1.0);
    }
  `;
}

function shades(THREE, palette) {
  return Object.values(palette).map((hex) =>
    new THREE.Vector3(...channels(hex)).divideScalar(BRIGHTEST),
  );
}

export function createSnappedOutput(THREE, { width, height, palette }) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: false,
  });
  const colors = shades(THREE, palette);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      frame: { value: target.texture },
      palette: { value: colors },
      bayer: { value: BAYER_ORDER },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: fragmentShader(colors.length),
    depthTest: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(FULL_VIEW, FULL_VIEW), material);
  const scene = new THREE.Scene().add(quad);
  const camera = new THREE.Camera();

  function show(renderer) {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }

  function dispose() {
    target.dispose();
    material.dispose();
    quad.geometry.dispose();
  }

  return { target, show, dispose };
}
