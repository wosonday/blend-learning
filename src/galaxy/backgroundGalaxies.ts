import * as THREE from "three";
import { createSpiralGalaxyPoints, type PointsLayerHandle } from "./galaxyField";
import { createNebulaDiskGroup, type NebulaDiskHandle } from "./nebulaDisk";

export interface BackgroundGalaxySpec {
  readonly name: string;
  readonly position: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  readonly diameter: number;
  readonly starCount: number;
  readonly armTintHex: number;
  readonly knotTintHex: number;
  readonly phaseOffset: number;
  readonly spinDir: number;
  readonly seed: number;
  readonly nebulaOpacityScale: number;
  readonly starOpacityScale: number;
}

export interface BackgroundGalaxiesHandle {
  readonly group: THREE.Group;
  readonly galaxyCount: number;
  readonly starCount: number;
  setPixelRatio: (pixelRatio: number) => void;
  update: (elapsedSec: number, spinAngle: number, nebulaOpacity: number, starOpacity: number) => void;
  setVisible: (isVisible: boolean) => void;
  dispose: () => void;
}

interface BackgroundGalaxyEntry {
  readonly spec: BackgroundGalaxySpec;
  readonly root: THREE.Group;
  readonly nebula: NebulaDiskHandle;
  readonly stars: PointsLayerHandle;
}

/** Single host spiral galaxy hugging the Solar System plane with soft mist and bright stars. */
export const BACKGROUND_GALAXY_SPECS: readonly BackgroundGalaxySpec[] = [
  {
    name: "LocalHostSpiral",
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    diameter: 210,
    starCount: 42000,
    armTintHex: 0x2563eb,
    knotTintHex: 0xec4899,
    phaseOffset: 0.0,
    spinDir: 1,
    seed: 202612,
    nebulaOpacityScale: 0.78,
    starOpacityScale: 1.65,
  },
];

function createBackgroundGalaxyEntry(spec: BackgroundGalaxySpec): BackgroundGalaxyEntry {
  const root = new THREE.Group();
  root.name = spec.name;
  root.position.set(spec.position[0], spec.position[1], spec.position[2]);
  root.rotation.set(spec.rotation[0], spec.rotation[1], spec.rotation[2]);

  const nebula = createNebulaDiskGroup({
    diameter: spec.diameter,
    armTintHex: spec.armTintHex,
    knotTintHex: spec.knotTintHex,
    phaseOffset: spec.phaseOffset,
  });
  const stars = createSpiralGalaxyPoints(spec.starCount, spec.diameter * 0.48, spec.seed);
  root.add(nebula.group, stars.points);
  return { spec, root, nebula, stars };
}

/** Build the single host spiral galaxy embedded closely beneath the Solar System plane. */
export function createBackgroundGalaxiesGroup(): BackgroundGalaxiesHandle {
  const group = new THREE.Group();
  group.name = "BackgroundSpiralGalaxies";

  const entries: BackgroundGalaxyEntry[] = [];
  let totalStars = 0;

  for (const spec of BACKGROUND_GALAXY_SPECS) {
    const entry = createBackgroundGalaxyEntry(spec);
    group.add(entry.root);
    entries.push(entry);
    totalStars += entry.stars.count;
  }

  return {
    group,
    galaxyCount: entries.length,
    starCount: totalStars,
    setPixelRatio(pixelRatio: number): void {
      for (const entry of entries) {
        entry.stars.setPixelRatio(pixelRatio);
      }
    },
    update(elapsedSec: number, spinAngle: number, nebulaOpacity: number, starOpacity: number): void {
      for (const entry of entries) {
        const directedAngle = spinAngle * entry.spec.spinDir;
        entry.nebula.update(
          elapsedSec,
          directedAngle,
          Math.min(1, nebulaOpacity * entry.spec.nebulaOpacityScale)
        );
        entry.stars.update(
          elapsedSec,
          directedAngle,
          Math.min(1, starOpacity * entry.spec.starOpacityScale)
        );
      }
    },
    setVisible(isVisible: boolean): void {
      group.visible = isVisible;
    },
    dispose(): void {
      for (const entry of entries) {
        entry.nebula.dispose();
        entry.stars.dispose();
      }
    },
  };
}
