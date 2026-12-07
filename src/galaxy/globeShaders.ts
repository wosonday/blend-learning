/** Custom 3D procedural GLSL shaders for Hydrological Earth, storm clouds, and Fresnel atmosphere. */

const GLSL_NOISE_3D = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm3D(vec3 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amp * noise3D(p);
      p = p * 2.03 + vec3(1.7, 9.2, 4.1);
      amp *= 0.5;
    }
    return value;
  }
`;

export const EARTH_VERTEX_SHADER = /* glsl */ `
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

export const EARTH_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uCloudDensity;
  uniform vec3 uSunDir;

  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  ${GLSL_NOISE_3D}

  void main() {
    vec3 sphereDir = normalize(vLocalPos);
    float continent = fbm3D(sphereDir * 2.55 + vec3(1.2, -0.4, 2.1));
    float detail = fbm3D(sphereDir * 9.5 + vec3(4.3, 2.7, -1.5));
    float moisture = fbm3D(sphereDir * 4.2 + vec3(uTime * 0.03, 0.0, -uTime * 0.02));

    float landMask = smoothstep(0.495, 0.535, continent + (detail - 0.5) * 0.14);
    float latitude = abs(sphereDir.y);
    float polarMask = smoothstep(0.76, 0.90, latitude + (detail - 0.5) * 0.12);

    vec3 deepOcean = vec3(0.02, 0.08, 0.22);
    vec3 shelfOcean = vec3(0.05, 0.34, 0.58);
    float shelfFactor = smoothstep(0.32, 0.50, continent);
    vec3 oceanColor = mix(deepOcean, shelfOcean, shelfFactor);

    vec3 basinGreen = vec3(0.09, 0.32, 0.24);
    vec3 highlandRock = vec3(0.28, 0.33, 0.37);
    float highlandFactor = smoothstep(0.56, 0.74, continent + detail * 0.18);
    vec3 landColor = mix(basinGreen, highlandRock, highlandFactor);

    vec3 surfaceColor = mix(oceanColor, landColor, landMask);
    surfaceColor = mix(surfaceColor, vec3(0.86, 0.94, 1.0), polarMask);

    // Subtle glowing hydrological river / moisture convergence bands
    float riverBand = smoothstep(0.62, 0.72, moisture) * (1.0 - polarMask) * uCloudDensity;
    vec3 hydroGlow = vec3(0.18, 0.78, 0.98) * riverBand * (0.28 + landMask * 0.35);

    vec3 normalDir = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 sunDir = normalize(uSunDir);

    float ndotl = dot(normalDir, sunDir);
    float dayFactor = smoothstep(-0.18, 0.35, ndotl);
    float diffuse = max(ndotl, 0.0);

    vec3 halfVec = normalize(sunDir + viewDir);
    float oceanSpec = pow(max(dot(normalDir, halfVec), 0.0), 42.0) * (1.0 - landMask) * dayFactor;

    float fresnel = pow(1.0 - max(dot(normalDir, viewDir), 0.0), 3.2);
    vec3 rimGlow = vec3(0.18, 0.55, 0.98) * fresnel * (0.35 + 0.65 * dayFactor);

    // Night-side coastal & watershed station hubs
    float nightMask = 1.0 - dayFactor;
    float cityHubs = smoothstep(0.69, 0.75, detail) * landMask * (1.0 - polarMask) * nightMask;
    vec3 nightLights = vec3(0.25, 0.78, 1.0) * cityHubs * 0.85;

    vec3 litSurface = surfaceColor * (0.14 + 0.98 * diffuse) + vec3(0.55, 0.82, 1.0) * oceanSpec * 0.48;
    vec3 finalColor = litSurface + hydroGlow * (0.4 + 0.6 * dayFactor) + rimGlow + nightLights;
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const CLOUDS_VERTEX_SHADER = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;

  void main() {
    vLocalPos = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const CLOUDS_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uCloudDensity;
  uniform vec3 uSunDir;

  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;

  ${GLSL_NOISE_3D}

  void main() {
    vec3 dir = normalize(vLocalPos);
    vec3 drift = vec3(uTime * 0.045, 0.0, -uTime * 0.025);
    float baseClouds = fbm3D(dir * 3.6 + drift);
    float swirlClouds = fbm3D(dir * 7.2 - drift * 1.4);
    float combined = baseClouds * 0.68 + swirlClouds * 0.32;

    float threshold = mix(0.68, 0.44, clamp(uCloudDensity, 0.0, 1.0));
    float cloudAlpha = smoothstep(threshold, threshold + 0.22, combined) * (0.25 + 0.55 * uCloudDensity);
    if (cloudAlpha < 0.01) {
      discard;
    }

    float dayFactor = smoothstep(-0.2, 0.4, dot(normalize(vWorldNormal), normalize(uSunDir)));
    vec3 cloudColor = mix(vec3(0.12, 0.26, 0.48), vec3(0.86, 0.94, 1.0), dayFactor);
    gl_FragColor = vec4(cloudColor, cloudAlpha);
  }
`;

export const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = pow(clamp(0.65 - dot(normalize(vWorldNormal), viewDir), 0.0, 1.0), 3.0);
    float sunSide = 0.45 + 0.55 * smoothstep(-0.3, 0.6, dot(normalize(vWorldNormal), normalize(uSunDir)));
    vec3 glowColor = mix(vec3(0.15, 0.39, 0.92), vec3(0.22, 0.74, 0.97), sunSide);
    gl_FragColor = vec4(glowColor, rim * sunSide * 0.85);
  }
`;
