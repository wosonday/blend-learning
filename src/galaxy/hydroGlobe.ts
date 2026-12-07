import * as THREE from "three";
import { disposeObjectTree } from "./galaxyGlbAssets";
import {
  ATMOSPHERE_FRAGMENT_SHADER,
  ATMOSPHERE_VERTEX_SHADER,
  CLOUDS_FRAGMENT_SHADER,
  CLOUDS_VERTEX_SHADER,
  EARTH_FRAGMENT_SHADER,
  EARTH_VERTEX_SHADER,
} from "./globeShaders";

export interface HydroGlobeHandle {
  readonly group: THREE.Group;
  setCustomEarthModel: (model: THREE.Group | null) => void;
  setSunAngleDeg: (angleDeg: number) => void;
  setSunDirection: (unitDir: THREE.Vector3) => void;
  update: (elapsedSec: number, spinSpeed: number, cloudDensity: number) => void;
  setVisible: (isVisible: boolean) => void;
  dispose: () => void;
}

const GLOBE_RADIUS = 2.35;

function createGlobeLayers(sunDirection: THREE.Vector3): {
  earthGeo: THREE.SphereGeometry;
  earthMat: THREE.ShaderMaterial;
  earthUniforms: { uTime: { value: number }; uCloudDensity: { value: number }; uSunDir: { value: THREE.Vector3 } };
  cloudGeo: THREE.SphereGeometry;
  cloudMat: THREE.ShaderMaterial;
  cloudUniforms: { uTime: { value: number }; uCloudDensity: { value: number }; uSunDir: { value: THREE.Vector3 } };
  atmosGeo: THREE.SphereGeometry;
  atmosMat: THREE.ShaderMaterial;
  atmosUniforms: { uSunDir: { value: THREE.Vector3 } };
  earthMesh: THREE.Mesh;
  cloudMesh: THREE.Mesh;
  atmosMesh: THREE.Mesh;
} {
  const earthUniforms = { uTime: { value: 0 }, uCloudDensity: { value: 0.65 }, uSunDir: { value: sunDirection } };
  const cloudUniforms = { uTime: { value: 0 }, uCloudDensity: { value: 0.65 }, uSunDir: { value: sunDirection } };
  const atmosUniforms = { uSunDir: { value: sunDirection } };

  const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 96, 96);
  const earthMat = new THREE.ShaderMaterial({
    vertexShader: EARTH_VERTEX_SHADER,
    fragmentShader: EARTH_FRAGMENT_SHADER,
    uniforms: earthUniforms,
  });
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  earthMesh.name = "HydroEarthSurface";

  const cloudGeo = new THREE.SphereGeometry(2.41, 72, 72);
  const cloudMat = new THREE.ShaderMaterial({
    vertexShader: CLOUDS_VERTEX_SHADER,
    fragmentShader: CLOUDS_FRAGMENT_SHADER,
    uniforms: cloudUniforms,
    transparent: true,
    depthWrite: false,
  });
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  cloudMesh.name = "HydroCloudLayer";

  const atmosGeo = new THREE.SphereGeometry(2.6, 64, 64);
  const atmosMat = new THREE.ShaderMaterial({
    vertexShader: ATMOSPHERE_VERTEX_SHADER,
    fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
    uniforms: atmosUniforms,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
  atmosMesh.name = "HydroAtmosphere";

  return {
    earthGeo,
    earthMat,
    earthUniforms,
    cloudGeo,
    cloudMat,
    cloudUniforms,
    atmosGeo,
    atmosMat,
    atmosUniforms,
    earthMesh,
    cloudMesh,
    atmosMesh,
  };
}

function replaceCustomEarthModel(
  customEarthHolder: THREE.Group,
  layers: ReturnType<typeof createGlobeLayers>,
  model: THREE.Group | null
): void {
  disposeObjectTree(customEarthHolder);
  customEarthHolder.clear();
  if (model !== null) {
    customEarthHolder.add(model);
    customEarthHolder.visible = true;
    layers.earthMesh.visible = false;
    layers.cloudMesh.visible = false;
    return;
  }
  customEarthHolder.visible = false;
  layers.earthMesh.visible = true;
  layers.cloudMesh.visible = true;
}

/** Build the tilted 3D Hydrological Earth globe with animated cloud belts and Sun-synced lighting. */
export function createHydroGlobeRig(): HydroGlobeHandle {
  const group = new THREE.Group();
  group.name = "HydrologicalGlobeRig";
  group.rotation.z = THREE.MathUtils.degToRad(23.4);

  const spinGroup = new THREE.Group();
  group.add(spinGroup);

  const sunDirection = new THREE.Vector3(0.85, 0.45, 0.65).normalize();
  const layers = createGlobeLayers(sunDirection);
  const customEarthHolder = new THREE.Group();
  customEarthHolder.name = "CustomEarthGlbHolder";
  customEarthHolder.visible = false;

  spinGroup.add(layers.earthMesh, layers.cloudMesh, layers.atmosMesh, customEarthHolder);

  return {
    group,
    setCustomEarthModel(model: THREE.Group | null): void {
      replaceCustomEarthModel(customEarthHolder, layers, model);
    },
    setSunAngleDeg(angleDeg: number): void {
      const rad = THREE.MathUtils.degToRad(angleDeg);
      sunDirection.set(Math.cos(rad), 0.38, Math.sin(rad)).normalize();
    },
    setSunDirection(unitDir: THREE.Vector3): void {
      if (unitDir.lengthSq() > 1e-6) {
        sunDirection.copy(unitDir).normalize();
      }
    },
    update(elapsedSec: number, spinSpeed: number, cloudDensity: number): void {
      spinGroup.rotation.y = elapsedSec * 0.14 * Math.max(0.1, spinSpeed);
      layers.earthUniforms.uTime.value = elapsedSec;
      layers.earthUniforms.uCloudDensity.value = cloudDensity;
      layers.cloudUniforms.uTime.value = elapsedSec;
      layers.cloudUniforms.uCloudDensity.value = cloudDensity;
    },
    setVisible(isVisible: boolean): void {
      group.visible = isVisible;
    },
    dispose(): void {
      disposeObjectTree(customEarthHolder);
      layers.earthGeo.dispose();
      layers.earthMat.dispose();
      layers.cloudGeo.dispose();
      layers.cloudMat.dispose();
      layers.atmosGeo.dispose();
      layers.atmosMat.dispose();
    },
  };
}
