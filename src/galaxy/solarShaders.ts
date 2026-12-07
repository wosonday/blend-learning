/** Custom GLSL shaders for the Sun, corona, heliocentric planets, and planetary rings. */

export const SUN_VERTEX_SHADER = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const SUN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 dir = normalize(vLocalPos);
    float granA = noise3D(dir * 5.2 + vec3(uTime * 0.18, -uTime * 0.12, uTime * 0.09));
    float granB = noise3D(dir * 12.0 - vec3(uTime * 0.25, uTime * 0.14, -uTime * 0.19));
    float plasma = clamp(granA * 0.65 + granB * 0.35, 0.0, 1.0);

    vec3 deepOrange = vec3(0.92, 0.34, 0.05);
    vec3 solarGold = vec3(0.98, 0.68, 0.14);
    vec3 hotCore = vec3(1.0, 0.96, 0.80);

    vec3 surface = mix(deepOrange, solarGold, smoothstep(0.2, 0.72, plasma));
    surface = mix(surface, hotCore, smoothstep(0.68, 0.95, plasma));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float limb = max(dot(normalize(vWorldNormal), viewDir), 0.0);
    surface *= 0.82 + 0.36 * pow(limb, 0.6);

    gl_FragColor = vec4(surface, 1.0);
  }
`;

export const CORONA_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = max(0.0, dot(normalize(-vWorldNormal), viewDir));
    float glow = pow(1.0 - rim, 2.2) * 0.72;
    gl_FragColor = vec4(vec3(1.0, 0.68, 0.24), glow);
  }
`;

export const PLANET_VERTEX_SHADER = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const PLANET_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBandFreq;
  uniform vec3 uSunPos;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform vec3 uAtmosColor;

  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 dir = normalize(vLocalPos);
    float swirl = noise3D(dir * 3.4 + vec3(uTime * 0.02, 0.0, -uTime * 0.015));
    float fine = noise3D(dir * 8.2 + vec3(2.4, 1.3, -3.7));
    float bandSignal = 0.5 + 0.5 * sin(dir.y * uBandFreq + swirl * 3.2);

    vec3 surface = mix(uColorA, uColorB, bandSignal);
    surface = mix(surface, uColorC, smoothstep(0.45, 0.85, fine));

    vec3 normalDir = normalize(vWorldNormal);
    vec3 toSun = normalize(uSunPos - vWorldPos);
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndotl = max(dot(normalDir, toSun), 0.0);
    float fresnel = pow(1.0 - max(dot(normalDir, viewDir), 0.0), 3.0);

    vec3 lit = surface * (0.14 + 0.94 * ndotl) + uAtmosColor * fresnel * (0.20 + 0.65 * ndotl);
    gl_FragColor = vec4(lit, 1.0);
  }
`;

export const RING_VERTEX_SHADER = /* glsl */ `
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const RING_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uInnerColor;
  uniform vec3 uOuterColor;
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  uniform float uOpacity;

  varying vec3 vLocalPos;

  void main() {
    float r = length(vLocalPos.xy);
    float radialNorm = clamp((r - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.01), 0.0, 1.0);
    float bandWave = 0.55 + 0.45 * sin(radialNorm * 40.0);
    float cassiniGap = smoothstep(0.04, 0.1, abs(radialNorm - 0.62));
    float edgeFade = smoothstep(0.0, 0.12, radialNorm) * smoothstep(1.0, 0.86, radialNorm);

    vec3 color = mix(uInnerColor, uOuterColor, radialNorm);
    float alpha = bandWave * cassiniGap * edgeFade * uOpacity;
    if (alpha < 0.01) {
      discard;
    }
    gl_FragColor = vec4(color, alpha);
  }
`;
