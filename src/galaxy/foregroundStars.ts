import * as THREE from "three";
import {
  createAmbientPointsLayer,
  createSeededRng,
  type PointsLayerHandle,
} from "./galaxyField";
import {
  FOREGROUND_STAR_FRAGMENT_SHADER,
  FOREGROUND_STAR_VERTEX_SHADER,
} from "./galaxyShaders";

const FOREGROUND_STAR_HEX = [
  0xffffff,
  0xe0f2fe,
  0xfef3c7,
  0x38bdf8,
  0xf472b6,
  0xc084fc,
  0xfbbf24,
  0x2dd4bf,
] as const;

function buildForegroundStarBuffers(count: number): {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  twinkles: Float32Array;
} {
  const rng = createSeededRng(77123);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const twinkles = new Float32Array(count);
  const palette = FOREGROUND_STAR_HEX.map((hex) => new THREE.Color(hex));
  const fallback = new THREE.Color(0xffffff);

  for (let i = 0; i < count; i += 1) {
    const isHero = i % 4 === 0;
    let px = (rng() * 2 - 1) * 14;
    let py = (rng() * 2 - 1) * 7.8;
    const centerDist = Math.hypot(px / 13, py / 7.2);
    if (isHero && centerDist < 0.42) {
      const pushScale = (0.52 + rng() * 0.4) / Math.max(centerDist, 0.05);
      px *= pushScale;
      py *= pushScale;
    }
    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = -16 - rng() * 8;

    const tint = palette[Math.floor(rng() * palette.length)] ?? fallback;
    colors[i * 3] = tint.r;
    colors[i * 3 + 1] = tint.g;
    colors[i * 3 + 2] = tint.b;
    sizes[i] = isHero ? 1.85 + rng() * 1.45 : 0.65 + rng() * 0.95;
    twinkles[i] = isHero ? 0.76 + rng() * 0.24 : rng() * 0.68;
  }
  return { positions, colors, sizes, twinkles };
}

/** Build 140 sparkling 4-point diamond stars & stardust framing the front of the screen. */
export function createForegroundAccentStars(count = 140): PointsLayerHandle {
  return createAmbientPointsLayer({
    name: "ForegroundDecorativeStars",
    count,
    buffers: buildForegroundStarBuffers(count),
    vertexShader: FOREGROUND_STAR_VERTEX_SHADER,
    fragmentShader: FOREGROUND_STAR_FRAGMENT_SHADER,
    initialOpacity: 0.88,
    isForegroundOverlay: true,
  });
}
