/** Custom GLSL shaders for sparkling 4-point spiral galaxy stars and vivid cosmos starfield. */

export const GALAXY_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpinAngle;
  uniform float uPixelRatio;
  uniform float uMaxRadius;

  attribute float aSize;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aTwinkle;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSparkle;
  varying float vRadialFade;

  void main() {
    float deltaTheta = uSpinAngle;
    float cosTheta = cos(deltaTheta);
    float sinTheta = sin(deltaTheta);

    vec3 spun = vec3(
      position.x * cosTheta - position.z * sinTheta,
      position.y,
      position.x * sinTheta + position.z * cosTheta
    );

    vec4 mvPosition = modelViewMatrix * vec4(spun, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkleWave = 0.80 + 0.20 * sin(uTime * 1.8 + aTwinkle * 6.28318);
    float depthScale = 210.0 / max(-mvPosition.z, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * depthScale * twinkleWave, 1.1, 18.0);

    float normRadius = aRadius / max(uMaxRadius, 1.0);
    float coreDamp = mix(0.45, 1.0, smoothstep(0.0, 0.22, normRadius));

    vColor = aColor;
    vTwinkle = twinkleWave;
    vSparkle = aTwinkle;
    vRadialFade = coreDamp;
  }
`;

export const GALAXY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSparkle;
  varying float vRadialFade;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5 || vRadialFade < 0.01) {
      discard;
    }

    float radial = max(0.0, 1.0 - dist * 2.0);
    float core = pow(radial, 3.0);
    float halo = pow(radial, 1.6) * 0.28;

    float spike = 0.0;
    if (vSparkle > 0.78) {
      float spikeX = exp(-abs(centered.y) * 26.0) * exp(-abs(centered.x) * 6.5);
      float spikeY = exp(-abs(centered.x) * 26.0) * exp(-abs(centered.y) * 6.5);
      spike = (spikeX + spikeY) * 0.54;
    }

    float alpha = (core * 0.96 + halo * 0.86 + spike * 0.95) * uOpacity * vTwinkle * vRadialFade;
    vec3 finalColor = mix(vColor * 1.24, vColor * 1.45 + vec3(0.10), core * 0.40 + spike * 0.42);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export const STARFIELD_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aTwinkle;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSparkle;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float wave = 0.76 + 0.24 * sin(uTime * 1.4 + aTwinkle * 6.28318);
    gl_PointSize = clamp(aSize * uPixelRatio * (150.0 / max(-mvPosition.z, 1.0)) * wave, 1.1, 14.0);
    vColor = aColor;
    vTwinkle = wave;
    vSparkle = aTwinkle;
  }
`;

export const STARFIELD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSparkle;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) {
      discard;
    }

    float radial = max(0.0, 1.0 - dist * 2.0);
    float core = pow(radial, 2.8);
    float halo = pow(radial, 1.5) * 0.34;

    float spike = 0.0;
    if (vSparkle > 0.78) {
      float spikeX = exp(-abs(centered.y) * 24.0) * exp(-abs(centered.x) * 6.0);
      float spikeY = exp(-abs(centered.x) * 24.0) * exp(-abs(centered.y) * 6.0);
      spike = (spikeX + spikeY) * 0.50;
    }

    vec3 color = mix(vColor, vColor * 1.14, core * 0.35 + spike * 0.32);
    gl_FragColor = vec4(color, (core * 0.90 + halo + spike) * uOpacity * vTwinkle);
  }
`;

export const FOREGROUND_STAR_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aTwinkle;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSparkle;

  void main() {
    vec3 animated = vec3(
      position.x + sin(uTime * 0.45 + aTwinkle * 6.28318) * 0.14,
      position.y + cos(uTime * 0.38 + aTwinkle * 9.42) * 0.12,
      position.z
    );
    vec4 mvPosition = modelViewMatrix * vec4(animated, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float wave = 0.68 + 0.32 * sin(uTime * 1.9 + aTwinkle * 12.56);
    gl_PointSize = clamp(aSize * uPixelRatio * (165.0 / max(-mvPosition.z, 1.0)) * wave, 2.0, 28.0);
    vColor = aColor;
    vTwinkle = wave;
    vSparkle = aTwinkle;
  }
`;

export const FOREGROUND_STAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSparkle;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) {
      discard;
    }

    float radial = max(0.0, 1.0 - dist * 2.0);
    float core = pow(radial, 3.6);
    float halo = pow(radial, 1.8) * 0.28;

    float spikeX = exp(-abs(centered.y) * 28.0) * exp(-abs(centered.x) * 4.8);
    float spikeY = exp(-abs(centered.x) * 28.0) * exp(-abs(centered.y) * 4.8);
    float crossSpike = (spikeX + spikeY) * 0.72;

    float diagSpike = 0.0;
    if (vSparkle > 0.72) {
      vec2 diag = vec2(centered.x + centered.y, centered.x - centered.y) * 0.7071;
      float d1 = exp(-abs(diag.y) * 34.0) * exp(-abs(diag.x) * 9.0);
      float d2 = exp(-abs(diag.x) * 34.0) * exp(-abs(diag.y) * 9.0);
      diagSpike = (d1 + d2) * 0.28;
    }

    float glint = crossSpike + diagSpike;
    vec3 color = mix(vColor, vec3(1.0), core * 0.52 + glint * 0.32);
    float alpha = (core * 0.95 + halo + glint) * uOpacity * vTwinkle;
    gl_FragColor = vec4(color, alpha);
  }
`;
