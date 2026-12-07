import * as THREE from "three";
import {
  COMPANION_PLANET_SPECS,
  EARTH_ORBIT_SPEC,
  SOLAR_PLANET_NAMES,
  SUN_CORONA_RADIUS,
  SUN_RADIUS,
  type SolarPlanetSpec,
} from "./solarCatalog";
import {
  CORONA_FRAGMENT_SHADER,
  PLANET_FRAGMENT_SHADER,
  PLANET_VERTEX_SHADER,
  RING_FRAGMENT_SHADER,
  RING_VERTEX_SHADER,
  SUN_FRAGMENT_SHADER,
  SUN_VERTEX_SHADER,
} from "./solarShaders";

export { SOLAR_PLANET_NAMES };

export interface CosmicPlanetsHandle {
  readonly group: THREE.Group;
  readonly earthMoonPivot: THREE.Group;
  readonly count: number;
  update: (elapsedSec: number, spinSpeed: number) => void;
  setVisible: (isVisible: boolean) => void;
  dispose: () => void;
}

interface PlanetEntry {
  readonly spec: SolarPlanetSpec;
  readonly spinGroup: THREE.Group;
  readonly uniforms: { uTime: { value: number } };
}

interface SharedSolarAssets {
  readonly sphere: THREE.SphereGeometry;
  readonly saturnRing: THREE.RingGeometry;
  readonly uranusRing: THREE.RingGeometry;
  readonly sunPos: THREE.Vector3;
  readonly disposables: { dispose: () => void }[];
}

/** Compute Hydro-Globe's heliocentric position around the Sun at (0, 0, 0). */
export function computeEarthOrbitPosition(
  elapsedSec: number,
  spinSpeed: number,
  phaseOffsetDeg: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const theta =
    EARTH_ORBIT_SPEC.anglePhase +
    THREE.MathUtils.degToRad(phaseOffsetDeg) +
    elapsedSec * EARTH_ORBIT_SPEC.orbitSpeed * Math.max(0.08, spinSpeed);
  return out.set(
    Math.cos(theta) * EARTH_ORBIT_SPEC.orbitRadius,
    0,
    Math.sin(theta) * EARTH_ORBIT_SPEC.orbitRadius
  );
}

function createSunMeshGroup(shared: SharedSolarAssets): {
  sunGroup: THREE.Group;
  sunUniforms: { uTime: { value: number } };
} {
  const sunGroup = new THREE.Group();
  sunGroup.name = "SolarSystemSun";
  const sunUniforms = { uTime: { value: 0 } };
  const sunMat = new THREE.ShaderMaterial({
    vertexShader: SUN_VERTEX_SHADER,
    fragmentShader: SUN_FRAGMENT_SHADER,
    uniforms: sunUniforms,
  });
  const sunBody = new THREE.Mesh(shared.sphere, sunMat);
  sunBody.scale.setScalar(SUN_RADIUS);

  const coronaMat = new THREE.ShaderMaterial({
    vertexShader: SUN_VERTEX_SHADER,
    fragmentShader: CORONA_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
  });
  const coronaMesh = new THREE.Mesh(shared.sphere, coronaMat);
  coronaMesh.scale.setScalar(SUN_CORONA_RADIUS);

  sunGroup.add(sunBody, coronaMesh);
  shared.disposables.push(sunMat, coronaMat);
  return { sunGroup, sunUniforms };
}

function createMoonPivot(shared: SharedSolarAssets, radius: number, orbitDist: number): THREE.Group {
  const pivot = new THREE.Group();
  pivot.name = "EarthMoonPivot";
  const moonMat = new THREE.ShaderMaterial({
    vertexShader: PLANET_VERTEX_SHADER,
    fragmentShader: PLANET_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uBandFreq: { value: 3 },
      uSunPos: { value: shared.sunPos },
      uColorA: { value: new THREE.Color(0x94a3b8) },
      uColorB: { value: new THREE.Color(0xcbd5e1) },
      uColorC: { value: new THREE.Color(0x475569) },
      uAtmosColor: { value: new THREE.Color(0x94a3b8) },
    },
  });
  const moonMesh = new THREE.Mesh(shared.sphere, moonMat);
  moonMesh.scale.setScalar(radius);
  moonMesh.position.set(orbitDist, 0.14, 0);
  pivot.add(moonMesh);
  shared.disposables.push(moonMat);
  return pivot;
}

function createPlanetRing(spec: SolarPlanetSpec, shared: SharedSolarAssets): THREE.Mesh | null {
  if (spec.ringKind === "none") {
    return null;
  }
  const isSaturn = spec.ringKind === "saturn";
  const ringMat = new THREE.ShaderMaterial({
    vertexShader: RING_VERTEX_SHADER,
    fragmentShader: RING_FRAGMENT_SHADER,
    uniforms: {
      uInnerColor: { value: new THREE.Color(isSaturn ? 0xfde68a : 0xa5f3fc) },
      uOuterColor: { value: new THREE.Color(isSaturn ? 0xd97706 : 0x38bdf8) },
      uInnerRadius: { value: isSaturn ? 1.38 : 1.25 },
      uOuterRadius: { value: isSaturn ? 2.42 : 1.65 },
      uOpacity: { value: isSaturn ? 0.78 : 0.32 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(isSaturn ? shared.saturnRing : shared.uranusRing, ringMat);
  ringMesh.rotation.set(Math.PI * 0.45, 0.1, 0.12);
  ringMesh.scale.setScalar(spec.radius);
  shared.disposables.push(ringMat);
  return ringMesh;
}

function createPlanetEntry(spec: SolarPlanetSpec, shared: SharedSolarAssets): PlanetEntry {
  const spinGroup = new THREE.Group();
  spinGroup.name = spec.name;
  spinGroup.rotation.z = spec.axialTilt;

  const uniforms = {
    uTime: { value: 0 },
    uBandFreq: { value: spec.bandFreq },
    uSunPos: { value: shared.sunPos },
    uColorA: { value: new THREE.Color(spec.colorA) },
    uColorB: { value: new THREE.Color(spec.colorB) },
    uColorC: { value: new THREE.Color(spec.colorC) },
    uAtmosColor: { value: new THREE.Color(spec.atmosColor) },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: PLANET_VERTEX_SHADER,
    fragmentShader: PLANET_FRAGMENT_SHADER,
    uniforms,
  });
  const body = new THREE.Mesh(shared.sphere, mat);
  body.scale.setScalar(spec.radius);
  spinGroup.add(body);
  shared.disposables.push(mat);

  const ringMesh = createPlanetRing(spec, shared);
  if (ringMesh !== null) {
    spinGroup.add(ringMesh);
  }
  return { spec, spinGroup, uniforms };
}

function updatePlanetEntries(
  planets: readonly PlanetEntry[],
  elapsedSec: number,
  spinSpeed: number
): void {
  for (const item of planets) {
    const theta = item.spec.anglePhase + elapsedSec * item.spec.orbitSpeed * Math.max(0.08, spinSpeed);
    item.spinGroup.position.set(
      Math.cos(theta) * item.spec.orbitRadius,
      0,
      Math.sin(theta) * item.spec.orbitRadius
    );
    item.spinGroup.rotation.y = elapsedSec * 0.25;
    item.uniforms.uTime.value = elapsedSec;
  }
}

/** Build the heliocentric Solar System (Sun at origin + 7 companion planets + Earth's Moon). */
export function createCosmicPlanetsGroup(): CosmicPlanetsHandle {
  const group = new THREE.Group();
  group.name = "SolarSystemGroup";

  const sphere = new THREE.SphereGeometry(1, 32, 24);
  const saturnRing = new THREE.RingGeometry(1.38, 2.42, 72);
  const uranusRing = new THREE.RingGeometry(1.25, 1.65, 48);
  const shared: SharedSolarAssets = {
    sphere,
    saturnRing,
    uranusRing,
    sunPos: new THREE.Vector3(0, 0, 0),
    disposables: [sphere, saturnRing, uranusRing],
  };

  const { sunGroup, sunUniforms } = createSunMeshGroup(shared);
  group.add(sunGroup);

  const planets: PlanetEntry[] = [];
  for (const spec of COMPANION_PLANET_SPECS) {
    const entry = createPlanetEntry(spec, shared);
    group.add(entry.spinGroup);
    planets.push(entry);
  }

  const earthMoonPivot = createMoonPivot(shared, 0.42, 4.85);

  return {
    group,
    earthMoonPivot,
    count: SOLAR_PLANET_NAMES.length,
    update(elapsedSec: number, spinSpeed: number): void {
      sunUniforms.uTime.value = elapsedSec;
      earthMoonPivot.rotation.y = elapsedSec * 0.22 * Math.max(0.12, spinSpeed);
      updatePlanetEntries(planets, elapsedSec, spinSpeed);
    },
    setVisible(isVisible: boolean): void {
      group.visible = isVisible;
      earthMoonPivot.visible = isVisible;
    },
    dispose(): void {
      for (const item of shared.disposables) {
        item.dispose();
      }
    },
  };
}
