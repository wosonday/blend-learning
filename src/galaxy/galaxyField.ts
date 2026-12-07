import * as THREE from "three";
import {
  GALAXY_FRAGMENT_SHADER,
  GALAXY_VERTEX_SHADER,
  STARFIELD_FRAGMENT_SHADER,
  STARFIELD_VERTEX_SHADER,
} from "./galaxyShaders";

export interface GalaxyGenerationOptions {
  readonly count: number;
  readonly arms: number;
  readonly maxRadius: number;
  readonly coreRadius: number;
  readonly seed?: number;
}

export interface SpiralGalaxyAttributes {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly sizes: Float32Array;
  readonly radii: Float32Array;
  readonly angles: Float32Array;
  readonly twinkles: Float32Array;
}

export interface PointsLayerHandle {
  readonly points: THREE.Points;
  readonly count: number;
  setPixelRatio: (pixelRatio: number) => void;
  update: (elapsedSec: number, spinSpeed: number, opacity: number) => void;
  dispose: () => void;
}

const OUTER_ARM_HEX = [
  0x22d3ee,
  0x3b82f6,
  0xec4899,
  0xa855f7,
  0xfbbf24,
  0x34d399,
  0xfb7185,
  0xe879f9,
  0x60a5fa,
  0xf97316,
] as const;

const COSMOS_STAR_HEX = [
  0x3b82f6,
  0x60a5fa,
  0x22d3ee,
  0x2dd4bf,
  0x34d399,
  0xec4899,
  0xf472b6,
  0xe879f9,
  0xa855f7,
  0x818cf8,
  0xfbbf24,
  0xf97316,
  0xfb7185,
  0xfef08a,
] as const;

function getSafePixelRatio(): number {
  return typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1;
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleGaussian(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Generate painterly spiral galaxy star attributes with warm golden core and colorful nebula arms. */
export function generateSpiralGalaxyAttributes(
  options: GalaxyGenerationOptions
): SpiralGalaxyAttributes {
  const { count, arms, maxRadius, coreRadius, seed = 202612 } = options;
  const rng = createSeededRng(seed);

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const radii = new Float32Array(count);
  const angles = new Float32Array(count);
  const twinkles = new Float32Array(count);

  const warmCoreColor = new THREE.Color(0xf5d08a);
  const amberCoreColor = new THREE.Color(0xc26d1f);
  const outerSwatches = OUTER_ARM_HEX.map((hex) => new THREE.Color(hex));
  const mixed = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const radialNorm = Math.pow(rng(), 0.85);
    const radius = coreRadius + radialNorm * (maxRadius - coreRadius);
    const armIndex = i % arms;
    const armOffset = (armIndex / arms) * Math.PI * 2;
    const spiralTwist = Math.log(radius + 1.4) * 3.4;
    const angularJitter = sampleGaussian(rng) * (0.14 + radialNorm * 0.28);
    const angle = armOffset + spiralTwist + angularJitter;

    const verticalSigma = 0.22 + (1 - radialNorm * 0.65) * 1.4;
    positions[i * 3] = Math.cos(angle) * radius + sampleGaussian(rng) * 0.3;
    positions[i * 3 + 1] = sampleGaussian(rng) * verticalSigma;
    positions[i * 3 + 2] = Math.sin(angle) * radius + sampleGaussian(rng) * 0.3;

    const armTint = outerSwatches[armIndex % outerSwatches.length] ?? amberCoreColor;
    const knotTint = outerSwatches[Math.floor(rng() * outerSwatches.length)] ?? armTint;

    if (radialNorm < 0.20) {
      mixed.copy(warmCoreColor).lerp(amberCoreColor, radialNorm / 0.20);
    } else {
      mixed.copy(amberCoreColor).lerp(armTint, Math.min(1, (radialNorm - 0.20) / 0.32));
      mixed.lerp(knotTint, rng() * 0.62);
    }

    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;

    sizes[i] = 0.45 + Math.pow(rng(), 2.8) * 1.85;
    radii[i] = radius;
    angles[i] = angle;
    twinkles[i] = rng();
  }

  return { positions, colors, sizes, radii, angles, twinkles };
}

/** Build a sparkling spiral galaxy star layer sized for distant off-center background galaxies. */
export function createSpiralGalaxyPoints(
  count = 4000,
  maxRadius = 22.0,
  seed = 202612
): PointsLayerHandle {
  const attrs = generateSpiralGalaxyAttributes({
    count,
    arms: 4,
    maxRadius,
    coreRadius: 0.45,
    seed,
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(attrs.positions, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(attrs.colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(attrs.sizes, 1));
  geometry.setAttribute("aRadius", new THREE.BufferAttribute(attrs.radii, 1));
  geometry.setAttribute("aAngle", new THREE.BufferAttribute(attrs.angles, 1));
  geometry.setAttribute("aTwinkle", new THREE.BufferAttribute(attrs.twinkles, 1));

  const uniforms = {
    uTime: { value: 0 },
    uSpinAngle: { value: 0 },
    uPixelRatio: { value: getSafePixelRatio() },
    uOpacity: { value: 0.62 },
    uMaxRadius: { value: maxRadius },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: GALAXY_VERTEX_SHADER,
    fragmentShader: GALAXY_FRAGMENT_SHADER,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.name = "SpiralGalaxyPoints";

  return {
    points,
    count,
    setPixelRatio(pixelRatio: number): void {
      uniforms.uPixelRatio.value = pixelRatio;
    },
    update(elapsedSec: number, spinAngle: number, opacity: number): void {
      uniforms.uTime.value = elapsedSec;
      uniforms.uSpinAngle.value = spinAngle;
      uniforms.uOpacity.value = opacity;
    },
    dispose(): void {
      geometry.dispose();
      material.dispose();
    },
  };
}

function sampleCosmosStarCoord(
  rng: () => number,
  coord: THREE.Vector3,
  bandTilt: THREE.Euler
): void {
  const layerPick = rng();
  const theta = rng() * Math.PI * 2;
  if (layerPick < 0.30) {
    const midRadius = 115 + rng() * 75;
    const phi = Math.acos(2 * rng() - 1);
    coord.set(
      midRadius * Math.sin(phi) * Math.cos(theta),
      midRadius * Math.cos(phi),
      midRadius * Math.sin(phi) * Math.sin(theta)
    );
    return;
  }
  if (layerPick < 0.60) {
    const bandRadius = 128 + rng() * 170;
    coord
      .set(Math.cos(theta) * bandRadius, sampleGaussian(rng) * 22, Math.sin(theta) * bandRadius)
      .applyEuler(bandTilt);
    return;
  }
  const deepRadius = 150 + rng() * 210;
  const phi = Math.acos(2 * rng() - 1);
  coord.set(
    deepRadius * Math.sin(phi) * Math.cos(theta),
    deepRadius * Math.cos(phi),
    deepRadius * Math.sin(phi) * Math.sin(theta)
  );
}

function buildCosmosStarBuffers(count: number): {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  twinkles: Float32Array;
} {
  const rng = createSeededRng(90421);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const twinkles = new Float32Array(count);

  const palette = COSMOS_STAR_HEX.map((hex) => new THREE.Color(hex));
  const fallbackColor = new THREE.Color(0xffffff);
  const starColor = new THREE.Color();
  const bandTilt = new THREE.Euler(0.38, 0, -0.22);
  const coord = new THREE.Vector3();

  for (let i = 0; i < count; i += 1) {
    sampleCosmosStarCoord(rng, coord, bandTilt);
    positions[i * 3] = coord.x;
    positions[i * 3 + 1] = coord.y;
    positions[i * 3 + 2] = coord.z;

    const baseIdx = Math.floor(rng() * palette.length);
    const base = palette[baseIdx] ?? fallbackColor;
    const accent = palette[(baseIdx + 1) % palette.length] ?? base;
    starColor.copy(base).lerp(accent, rng() * 0.25);
    colors[i * 3] = starColor.r;
    colors[i * 3 + 1] = starColor.g;
    colors[i * 3 + 2] = starColor.b;

    sizes[i] = 0.55 + Math.pow(rng(), 2.8) * 2.1;
    twinkles[i] = rng();
  }

  return { positions, colors, sizes, twinkles };
}

export function createAmbientPointsLayer(options: {
  readonly name: string;
  readonly count: number;
  readonly buffers: { positions: Float32Array; colors: Float32Array; sizes: Float32Array; twinkles: Float32Array };
  readonly vertexShader: string;
  readonly fragmentShader: string;
  readonly initialOpacity: number;
  readonly isForegroundOverlay: boolean;
}): PointsLayerHandle {
  const { positions, colors, sizes, twinkles } = options.buffers;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aTwinkle", new THREE.BufferAttribute(twinkles, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: getSafePixelRatio() },
    uOpacity: { value: options.initialOpacity },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: options.vertexShader,
    fragmentShader: options.fragmentShader,
    uniforms,
    transparent: true,
    depthTest: !options.isForegroundOverlay,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.name = options.name;
  if (options.isForegroundOverlay) {
    points.frustumCulled = false;
    points.renderOrder = 10;
  }

  return {
    points,
    count: options.count,
    setPixelRatio(pixelRatio: number): void {
      uniforms.uPixelRatio.value = pixelRatio;
    },
    update(elapsedSec: number, _spinSpeed: number, opacity: number): void {
      uniforms.uTime.value = elapsedSec;
      uniforms.uOpacity.value = opacity;
    },
    dispose(): void {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Build a sparse outer 360° starfield complementing the dense spiral galaxy stars. */
export function createDeepStarfieldPoints(count = 4000): PointsLayerHandle {
  return createAmbientPointsLayer({
    name: "CosmosStarfieldPoints",
    count,
    buffers: buildCosmosStarBuffers(count),
    vertexShader: STARFIELD_VERTEX_SHADER,
    fragmentShader: STARFIELD_FRAGMENT_SHADER,
    initialOpacity: 0.72,
    isForegroundOverlay: false,
  });
}
