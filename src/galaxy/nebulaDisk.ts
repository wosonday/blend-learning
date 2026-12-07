import * as THREE from "three";

export interface NebulaDiskOptions {
  readonly diameter?: number;
  readonly armTintHex?: number;
  readonly knotTintHex?: number;
  readonly phaseOffset?: number;
}

export interface NebulaDiskHandle {
  readonly group: THREE.Group;
  update: (elapsedSec: number, spinAngle: number, opacity: number) => void;
  dispose: () => void;
}

const NEBULA_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpinAngle;
  uniform float uOpacity;
  uniform float uLayerGain;
  uniform float uPhaseOffset;
  uniform vec3 uArmTint;
  uniform vec3 uKnotTint;

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm2D(vec2 p) {
    float total = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      total += amp * noise2D(p);
      p = p * 2.04 + vec2(3.1, 5.7);
      amp *= 0.5;
    }
    return total;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) {
      discard;
    }

    float theta = atan(p.y, p.x);
    float angle = theta + uSpinAngle + uPhaseOffset;

    vec2 rotatedCoord = vec2(cos(angle), sin(angle)) * r;
    float warp = fbm2D(rotatedCoord * 3.8 + vec2(1.4, -2.3));
    float fineCloud = fbm2D(rotatedCoord * 8.4 - vec2(4.1, 2.9));

    float logTwist = angle - 4.8 * log(r + 0.11);
    float primaryWave = 0.5 + 0.5 * sin(2.0 * logTwist + (warp - 0.5) * 3.4);
    float spurWave = 0.5 + 0.5 * sin(4.0 * logTwist - (fineCloud - 0.5) * 3.1 + 0.7);
    float wispMask = smoothstep(0.26, 0.78, fineCloud * 0.62 + warp * 0.38);
    float armDensity = (pow(primaryWave, 3.0) * 0.85 + pow(spurWave, 3.4) * 0.45) * (0.35 + 0.85 * wispMask);

    float dustWave = 0.5 + 0.5 * sin(2.0 * logTwist - 0.55 + (warp - 0.5) * 3.8);
    float dustRidge = pow(clamp(1.0 - abs(fineCloud * 2.0 - 1.0), 0.0, 1.0), 1.8);
    float dustLane = pow(dustWave, 2.2) * smoothstep(0.28, 0.78, dustRidge * 0.65 + warp * 0.35) * smoothstep(0.05, 0.22, r) * smoothstep(0.92, 0.35, r);
    armDensity *= (1.0 - dustLane * 0.65);

    float coreGlow = exp(-r * 13.5) * 0.48 + exp(-r * 28.0) * 0.36;
    float radialMask = smoothstep(1.0, 0.30, r);

    vec3 coreGold = mix(vec3(0.88, 0.62, 0.32), vec3(1.0, 0.92, 0.74), smoothstep(0.14, 0.0, r));
    vec3 innerOchre = vec3(0.78, 0.58, 0.38);
    vec3 cyanWisp = vec3(0.32, 0.80, 1.0);

    vec3 armColor = mix(innerOchre, uArmTint, smoothstep(0.16, 0.56, r));
    armColor = mix(armColor, cyanWisp, smoothstep(0.45, 0.88, r) * smoothstep(0.55, 0.82, warp) * 0.44);
    float knotMask = smoothstep(0.64, 0.84, fineCloud) * pow(primaryWave, 2.0) * smoothstep(0.14, 0.72, r) * (1.0 - smoothstep(0.70, 0.95, r));
    armColor = mix(armColor, uKnotTint, knotMask * 0.88);

    vec3 color = mix(armColor, coreGold, clamp(coreGlow, 0.0, 0.95)) * 1.62;

    float alpha = (armDensity * radialMask * 0.78 + coreGlow * 0.65) * uOpacity * uLayerGain;
    alpha = clamp(alpha, 0.0, 0.78);
    if (alpha < 0.008) {
      discard;
    }

    gl_FragColor = vec4(color, alpha);
  }
`;

interface NebulaLayer {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  readonly uniforms: {
    uTime: { value: number };
    uSpinAngle: { value: number };
    uOpacity: { value: number };
    uLayerGain: { value: number };
    uPhaseOffset: { value: number };
    uArmTint: { value: THREE.Color };
    uKnotTint: { value: THREE.Color };
  };
}

function createNebulaPlaneLayer(
  geometry: THREE.PlaneGeometry,
  yOffset: number,
  layerGain: number,
  options: Required<NebulaDiskOptions>
): NebulaLayer {
  const uniforms = {
    uTime: { value: 0 },
    uSpinAngle: { value: 0 },
    uOpacity: { value: 0.72 },
    uLayerGain: { value: layerGain },
    uPhaseOffset: { value: options.phaseOffset },
    uArmTint: { value: new THREE.Color(options.armTintHex) },
    uKnotTint: { value: new THREE.Color(options.knotTintHex) },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: NEBULA_VERTEX_SHADER,
    fragmentShader: NEBULA_FRAGMENT_SHADER,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = yOffset;
  return { mesh, material, uniforms };
}

/** Build a volumetric spiral nebula disk tinted for an individual distant galaxy. */
export function createNebulaDiskGroup(options: NebulaDiskOptions = {}): NebulaDiskHandle {
  const resolved: Required<NebulaDiskOptions> = {
    diameter: options.diameter ?? 44,
    armTintHex: options.armTintHex ?? 0x2563eb,
    knotTintHex: options.knotTintHex ?? 0xec4899,
    phaseOffset: options.phaseOffset ?? 0,
  };

  const group = new THREE.Group();
  group.name = "VolumetricSpiralNebula";

  const geometry = new THREE.PlaneGeometry(resolved.diameter, resolved.diameter, 1, 1);
  const primaryLayer = createNebulaPlaneLayer(geometry, 0, 0.68, resolved);
  const haloLayer = createNebulaPlaneLayer(geometry, resolved.diameter * 0.004, 0.24, resolved);
  haloLayer.mesh.rotation.z = 0.08;
  const layers = [primaryLayer, haloLayer];

  for (const layer of layers) {
    group.add(layer.mesh);
  }

  return {
    group,
    update(elapsedSec: number, spinAngle: number, opacity: number): void {
      for (const layer of layers) {
        layer.uniforms.uTime.value = elapsedSec;
        layer.uniforms.uSpinAngle.value = spinAngle;
        layer.uniforms.uOpacity.value = opacity;
      }
    },
    dispose(): void {
      geometry.dispose();
      for (const layer of layers) {
        layer.material.dispose();
      }
    },
  };
}
